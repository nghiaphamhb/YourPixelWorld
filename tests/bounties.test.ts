import { expect, test } from 'vitest';
import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { soulId } from '../src/sim/beastSouls.ts';
import { Bounties, BOARD_SITE, CONTRACTS, ESCORT_TO, isBoardRecord, JOB_KINDS, newBoard, quarryName, type BoardRecord, type Job } from '../src/sim/bounties.ts';
import { Character } from '../src/sim/character.ts';
import { Combat } from '../src/sim/combat.ts';
import { stageById, STAGES } from '../src/sim/cultivation.ts';
import { Cultivator } from '../src/sim/cultivator.ts';
import { densOf } from '../src/sim/dens.ts';
import { Escort, journeyFrom, LEASH, LEFT_SECONDS, lengthOf, trailBetween } from '../src/sim/escort.ts';
import { Exploration } from '../src/sim/exploration.ts';
import { MERCHANTS } from '../src/sim/market.ts';
import { Navigator, type Point } from '../src/sim/navigator.ts';
import { POOR_ROOT } from '../src/sim/origins.ts';
import { CALM_RADIUS } from '../src/sim/roads.ts';
import { Rover } from '../src/sim/rover.ts';
import { applySave, readSave, writeSave } from '../src/sim/saveGame.ts';
import { SPECIES } from '../src/sim/species.ts';
import { SpiritSense } from '../src/sim/spiritSense.ts';
import { BOARDS } from '../src/world/fixtures.ts';
import { hash2 } from '../src/world/noise.ts';
import { WorldMap } from '../src/world/map.ts';

const STEP = 1 / 30;
const file = (name: string) => readFileSync(new URL(`../public/map/${name}`, import.meta.url));
const map = new WorldMap(JSON.parse(file('map.json').toString()), inflateSync(file('biomes.bin')));
const navigator = new Navigator(map.width, map.height, (x, y, size) => map.areaCost(x, y, size));
const dens = densOf(map.sites).map((h) => h.at);
const isCalm = (p: Point) => map.havens.some((h) => Math.hypot(h.x - p.x, h.y - p.y) < Math.max(CALM_RADIUS, h.reach ?? 0));
const canStand = (x: number, y: number) => map.moveCostAt(x, y) > 0;
const costAt = (x: number, y: number) => map.moveCostAt(x, y);
const siteOf = (id: string) => map.sites.find((s) => s.id === id)!;
const market = siteOf(BOARD_SITE);
const ground = { navigator, biomeAt: (x: number, y: number) => map.biomeAt(x, y), canStand, isCalm, dens };
const boards = Object.entries(BOARDS).map(([id, [dx, dy]]) => ({ id, x: siteOf(id).x, y: siteOf(id).y, board: { x: siteOf(id).x + dx, y: siteOf(id).y + dy } }));
const board = (hero = 'thu', record?: BoardRecord) => new Bounties(hero, boards, ground, record);
const apart = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const dice = (seed: number) => {
  let n = 0;
  return () => hash2(seed, n++, 77);
};

function hero(stage: string, at: Point = market): Cultivator {
  const body = new Character({ x: at.x, y: at.y }, navigator, costAt);
  const me = new Cultivator({ name: 'Thử', origin: 'Làng', age: 16, root: POOR_ROOT, stats: { bone: 10, wit: 10, soul: 10, agility: 10 } }, stageById(stage), body, new SpiritSense(stageById(stage)), () => ({ key: 'grassland', qi: 1 }));
  me.health = me.maxHealth;
  return me;
}

test('mỗi năm ba tờ, mỗi loại một tờ; tải lại trang không đổi, sang năm thì đổi; phàm nhân chỉ hái thuốc được', () => {
  const me = hero('luyen-khi-5');
  const posts = board().posts(me, 3);
  expect(posts.map((p) => p.kind)).toEqual(JOB_KINDS);
  expect(board().posts(me, 3)).toEqual(posts);
  expect(new Set([1, 2, 3, 4, 5].map((y) => JSON.stringify(board().posts(me, y)))).size).toBeGreaterThan(3);
  const mortal = hero(STAGES[0].id);
  const bounties = board();
  expect(JOB_KINDS.map((k) => bounties.takeBlock(mortal, k, 0))).toEqual([undefined, 'mortal', 'mortal']);
  expect(bounties.take(mortal, 'hunt', 0)).toBeUndefined();
  for (let y = 0; y < 6; y++) expect(board().posts(mortal, y)[0]).toMatchObject({ herb: 'blood-herb' });
});

test('mỗi lúc một việc; bỏ thì mất tờ đó, sang năm mới có lại; việc đang giữ không có hạn', () => {
  const me = hero('luyen-khi-5');
  const bounties = board();
  const job = bounties.take(me, 'gather', 2)!;
  expect(bounties.take(me, 'hunt', 2)).toBeUndefined();
  expect(bounties.takeBlock(me, 'hunt', 2)).toBe('busy');
  expect(bounties.posts(me, 2).map((p) => p.kind)).toEqual(['hunt', 'escort']);
  expect(bounties.posts(me, 9)).toHaveLength(3);
  expect(bounties.job).toBe(job);
  bounties.drop();
  expect(bounties.takeBlock(me, 'gather', 2)).toBe('gone');
  expect(bounties.takeBlock(me, 'gather', 3)).toBeUndefined();
});

test('hái thuốc: đủ mới nộp được, nộp thì trừ đúng số; mua ở chợ rồi đem nộp thì lỗ', () => {
  const prices = new Map(MERCHANTS.flatMap((m) => m.sells).map((o) => [o.item as string, o.price]));
  for (const stage of ['luyen-khi-5', 'truc-co-5', 'kim-dan-5', 'nguyen-anh-5']) {
    const me = hero(stage);
    for (let year = 0; year < 8; year++) {
      const bounties = board();
      const job = bounties.take(me, 'gather', year) as Extract<Job, { kind: 'gather' }>;
      expect(job.stones).toBeLessThanOrEqual(prices.get(job.herb)! * job.count * 0.85);
      me.take(job.herb, -(me.bag[job.herb] ?? 0));
      me.take(job.herb, job.count - 1);
      expect(bounties.collect(me)).toBeUndefined();
      me.take(job.herb, 3);
      const before = me.stones;
      expect(bounties.target(me)).toEqual(boards.find((b) => b.id === BOARD_SITE)!.board);
      expect(bounties.collect(me)).toEqual({ stones: job.stones, item: undefined });
      expect([me.stones - before, me.bag[job.herb], bounties.job]).toEqual([job.stones, 2, undefined]);
      expect(bounties.collect(me)).toBeUndefined();
    }
  }
});

test('ác thú nằm ngoài hoang dã, đúng đất của loài nó, xa boss, đi bộ tới được', () => {
  for (const stage of ['luyen-khi-1', 'truc-co-5', 'nguyen-anh-5']) {
    const me = hero(stage);
    const kinds = new Set<string>();
    for (let year = 0; year < 15; year++) {
      const job = board(`h${stage}`).posts(me, year).find((p) => p.kind === 'hunt') as Extract<Job, { kind: 'hunt' }>;
      const species = SPECIES.find((s) => s.id === job.species)!;
      kinds.add(job.species);
      expect(species.habitats).toContain(map.biomeAt(job.x, job.y)!.key);
      expect(isCalm(job)).toBe(false);
      expect(Math.min(...dens.map((d) => apart(d, job)))).toBeGreaterThan(800);
      expect(apart(job, market)).toBeGreaterThan(2300);
      expect(apart(job, market)).toBeLessThan(7300);
      expect(apart(navigator.findRoute(market, job).end, job)).toBeLessThan(13);
      expect(job.soul.startsWith(soulId(species.soul!.element, 1).slice(0, -1))).toBe(true);
    }
    expect(kinds.size).toBeGreaterThan(2);
  }
});

test('săn ác thú: tới gần mới hiện, đi xa thì cất, hạ xong phải về bảng mới được thưởng', () => {
  const me = hero('luyen-khi-8');
  const bounties = board();
  const job = bounties.take(me, 'hunt', 1) as Extract<Job, { kind: 'hunt' }>;
  bounties.update([market]);
  expect(bounties.beasts).toHaveLength(0);
  bounties.update([{ x: job.x + 300, y: job.y }]);
  const [beast] = bounties.beasts;
  expect(beast.name).toBe(quarryName(job));
  expect(beast.chief).toBe(true);
  expect(beast.species.loot).toEqual([]);
  bounties.update([market]);
  expect(bounties.beasts).toHaveLength(0);
  bounties.update([job]);
  bounties.beasts[0].hurt(1e6);
  expect(bounties.collect(me)).toBeUndefined();
  expect(bounties.update([job])?.name).toBe(quarryName(job));
  expect(bounties.update([job])).toBeUndefined();
  // Đã hạ thì tải lại trang vẫn còn, và nó không hiện ra lần nữa.
  const later = board('thu', JSON.parse(JSON.stringify(bounties.remembered())));
  later.update([job]);
  expect(later.beasts).toHaveLength(0);
  expect(later.collect(me)).toEqual({ stones: job.stones, item: job.soul });
  expect(me.bag[job.soul]).toBe(1);
});

test('bảng treo thưởng có trong bản lưu; bản 26 chưa có thì thành bảng trống; đang hộ tống mà tải lại là hỏng; sổ hỏng thì báo', () => {
  const me = hero('luyen-khi-8');
  const bounties = board();
  bounties.take(me, 'escort', 1);
  const exploration = () => new Exploration(map.width, map.height);
  const text = writeSave(me, exploration(), { slain: {}, picked: {}, trade: { year: 0, bought: {} }, bounties: bounties.remembered() });
  const save = readSave(text);
  applySave(save, hero('luyen-khi-8'), exploration(), () => true);
  const later = board('thu', save.bounties);
  expect([later.lapsed, later.job, later.takeBlock(me, 'escort', 1)]).toEqual([true, undefined, 'gone']);
  expect(board('thu', later.remembered()).lapsed).toBe(false);
  const { bounties: record, ...rest } = JSON.parse(text);
  expect(readSave(JSON.stringify({ ...rest, version: 26 })).bounties).toEqual(newBoard());
  // Bản 27 chỉ có bảng ở Bến Đá: tờ đã gỡ và việc đang giữ thuộc về bảng đó.
  const old = readSave(JSON.stringify({ ...rest, version: 27, bounties: { year: 3, gone: ['hunt'], job: { kind: 'gather', herb: 'blood-herb', count: 12, stones: 60 } } }));
  expect(old.bounties).toEqual({ year: 3, gone: [`${BOARD_SITE}/hunt`], job: { kind: 'gather', herb: 'blood-herb', count: 12, stones: 60, site: BOARD_SITE } });
  for (const broken of [null, { ...record, year: -1 }, { ...record, gone: ['x'] }, { ...record, job: { kind: 'x', stones: 1 } }, { ...record, job: { kind: 'hunt', stones: 1 } }, { ...record, job: { kind: 'gather', stones: 5, count: 1, herb: 'x' } }]) {
    expect(() => readSave(JSON.stringify({ ...rest, bounties: broken }))).toThrow();
  }
  for (const kind of JOB_KINDS) {
    const held = board();
    held.take(me, kind, 4);
    expect(isBoardRecord(held.remembered())).toBe(true);
  }
});

test('bảng ở nơi khác có tờ riêng, gỡ tờ bảng này không mất tờ bảng kia; xong việc thì về bảng gần nhất đã thấy', () => {
  const me = hero('truc-co-5');
  const bounties = board();
  const sheets = boards.map(({ id }) => bounties.posts(me, 3, id));
  expect(sheets.map((s) => s.length)).toEqual(boards.map(({ id }) => (CONTRACTS[id].to ? 3 : 2)));
  expect(new Set(sheets.map((s) => JSON.stringify(s.find((p) => p.kind === 'hunt')))).size).toBe(boards.length);
  for (const sheet of sheets) for (const job of sheet) expect(isBoardRecord({ year: 3, gone: [], job })).toBe(true);
  bounties.take(me, 'gather', 3, 'thien-do');
  expect(bounties.posts(me, 3, 'thien-do').map((p) => p.kind)).toEqual(['hunt', 'escort']);
  expect(bounties.posts(me, 3)).toHaveLength(3);
  expect(bounties.takeBlock(me, 'gather', 3)).toBe('busy');
  const job = bounties.job as Extract<Job, { kind: 'gather' }>;
  me.take(job.herb, job.count);
  // Đứng ở Bến Đá mà mới chỉ biết bảng Thiên Đô thì mũi tên chỉ về Thiên Đô.
  expect(bounties.target(me)).toEqual(boards.find((b) => b.id === 'thien-do')!.board);
  const informed = new Bounties('thu', boards, { ...ground, knows: () => true }, bounties.remembered());
  expect(informed.target(me)).toEqual(boards.find((b) => b.id === BOARD_SITE)!.board);
});

test('đường hộ tống từ bảng nào cũng liền mạch, tới gần nơi phải đến; đường dài thì bị chặn ba lần', () => {
  for (const { id, x, y, board: at } of boards) {
    const { to } = CONTRACTS[id];
    if (!to) continue;
    const trail = journeyFrom({ routes: map.routes, costAt, navigator }, { x, y }, siteOf(to), { x: at.x, y: at.y + 20 });
    expect(apart(trail[0], { x, y })).toBeLessThan(420);
    expect(apart(trail.at(-1)!, siteOf(to))).toBeLessThan(600);
    for (let i = 1; i < trail.length; i++) expect(apart(trail[i - 1], trail[i]), id).toBeLessThan(160);
    expect(lengthOf(trail)).toBeLessThan(8000);
    expect(lengthOf(trail) > 5000).toBe(id === 'vuong-truong-thuong-lang');
  }
});

/** Một chuyến hộ tống trên con đường thật từ Bến Đá tới Cảng Vọng Hải. */
function journey(seed: number) {
  const trail = trailBetween({ routes: map.routes, costAt }, market, siteOf(ESCORT_TO));
  const me = hero('luyen-khi-8', trail[0]);
  const people: Rover[] = [];
  const random = dice(seed);
  const escort = new Escort(trail, STAGES.indexOf(me.stage), { canStand, isCalm, bring: (design, path) => people[people.push(new Rover(design, path, 0, 1, { navigator, costAt, isCalm }, random)) - 1] }, random);
  const combat = new Combat(me, () => [...escort.beasts, ...people]);
  /** Đi sát thương nhân cho tới khi until đúng, hoặc hết giờ. */
  const walk = (until: () => boolean, limit = 400, follow = true): number => {
    let t = 0;
    for (; t < limit && escort.going && !until(); t += STEP) {
      me.health = me.maxHealth;
      if (follow && apart(me.body, escort.rover) > 40) me.walkTo(escort.rover);
      me.update(STEP);
      combat.update(STEP);
      escort.update(STEP, me.body, true);
    }
    return t;
  };
  return { trail, me, escort, people, walk };
}

test('hộ tống trên đường thật: bị chặn đúng hai lần, qua cả hai thì tới cảng và được trả công', () => {
  const { trail, me, escort, walk } = journey(3);
  const harbour = siteOf(ESCORT_TO);
  expect(apart(trail[0], market)).toBeLessThan(400);
  expect(apart(trail.at(-1)!, harbour)).toBeLessThan(400);
  let time = walk(() => escort.ambushed !== undefined);
  expect(escort.ambushed).toBe('beasts');
  expect(isCalm(escort.rover)).toBe(false);
  escort.beasts.forEach((b) => b.hurt(1e6));
  time += walk(() => escort.ambushed === 'robber');
  expect(escort.ambushed).toBe('robber');
  escort.robber!.hurt(1);
  escort.robber!.hurt(1e6);
  time += walk(() => false);
  expect(escort.ending).toBe('delivered');
  expect(apart(escort.rover, harbour)).toBeLessThan(500);
  expect(time).toBeGreaterThan(60);
  expect(time).toBeLessThan(240);
  const bounties = board();
  bounties.take(me, 'escort', 1);
  const before = me.stones;
  expect(bounties.conclude(me, escort.ending!)).toEqual({ stones: me.stones - before, item: undefined });
  expect(me.stones - before).toBe(100);
});

test('hộ tống: nộp linh thạch thì kiếp tu cho qua', () => {
  const { me, escort, walk } = journey(5);
  walk(() => escort.ambushed !== undefined);
  escort.beasts.forEach((b) => b.hurt(1e6));
  walk(() => escort.ambushed === 'robber');
  const robber = escort.robber!;
  me.stones = 500;
  walk(() => robber.bargains, 20);
  robber.settle(me);
  walk(() => escort.ambushed === undefined, 5);
  expect([escort.going, escort.ambushed]).toEqual([true, undefined]);
});

test('hộ tống hỏng khi không giúp, khi bỏ đi xa, khi trở mặt; hỏng thì không có tiền, chỉ mất tờ đó', () => {
  const idle = journey(3);
  idle.walk(() => idle.escort.ambushed !== undefined);
  idle.walk(() => false, 120, false);
  expect(idle.escort.ending).toBe('mauled');

  const gone = journey(3);
  const far = { x: gone.escort.rover.x + LEASH + 50, y: gone.escort.rover.y };
  for (let t = 0; t < LEFT_SECONDS - 1; t += STEP) gone.escort.update(STEP, far, true);
  expect([gone.escort.going, gone.escort.slack! < 2]).toEqual([true, true]);
  gone.escort.update(STEP, gone.escort.rover, true);
  expect(gone.escort.slack).toBeUndefined();
  for (let t = 0; t < LEFT_SECONDS + 1; t += STEP) gone.escort.update(STEP, far, true);
  expect(gone.escort.ending).toBe('left');

  const false1 = journey(3);
  false1.escort.rover.hurt(5);
  false1.walk(() => false, 1);
  expect(false1.escort.ending).toBe('betrayed');

  const me = hero('luyen-khi-8');
  const bounties = board();
  bounties.take(me, 'escort', 1);
  const before = me.stones;
  expect(bounties.conclude(me, 'mauled')).toBeUndefined();
  expect([me.stones, bounties.job, bounties.takeBlock(me, 'escort', 1)]).toEqual([before, undefined, 'gone']);
});
