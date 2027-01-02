import { expect, test } from 'vitest';
import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { Character } from '../src/sim/character.ts';
import { Combat } from '../src/sim/combat.ts';
import { stageById, STAGES } from '../src/sim/cultivation.ts';
import { Cultivator } from '../src/sim/cultivator.ts';
import { densOf } from '../src/sim/dens.ts';
import { Navigator } from '../src/sim/navigator.ts';
import { POOR_ROOT } from '../src/sim/origins.ts';
import { CALL_GAP, isPeersRecord, PEER_COUNT, Peers, type PeersRecord } from '../src/sim/peers.ts';
import { CALM_RADIUS } from '../src/sim/roads.ts';
import { Rover } from '../src/sim/rover.ts';
import { rollSpoils } from '../src/sim/rovers.ts';
import { SpiritSense } from '../src/sim/spiritSense.ts';
import { findSeat, Vigil, WAIT_SECONDS, WAVE_COUNT } from '../src/sim/vigil.ts';
import { hash2 } from '../src/world/noise.ts';
import { WorldMap } from '../src/world/map.ts';

const STEP = 1 / 30;
const flat = new Navigator(4000, 3200, () => 1);
const days = (years: number) => (16 + years) * 365;
const dice = (seed: number) => {
  let n = 0;
  return () => hash2(seed, n++, 77);
};
const copy = (record: PeersRecord): PeersRecord => JSON.parse(JSON.stringify(record));

/** Cho thế gian trôi tới lúc có người chờ độ kiếp gần người chơi ở bậc mine. */
function awaited(hero: string, mine: number) {
  const peers = new Peers(hero, days(0));
  let year = 0;
  while (!peers.calling && year < 300) peers.pass(days(++year), new Set(), mine);
  return { peers, year };
}

function scene(stage = 'luyen-khi-8', hero = 'thu') {
  const mine = STAGES.indexOf(stageById(stage));
  const { peers } = awaited(hero, mine);
  const design = peers.caller(mine)!;
  const kind = peers.begin()!;
  const body = new Character({ x: 1000, y: 1000 }, flat, () => 1);
  const identity = { name: 'Thử', origin: 'Làng', age: 16, root: POOR_ROOT, stats: { bone: 10, wit: 10, soul: 10, agility: 10 } };
  const me = new Cultivator(identity, stageById(stage), body, new SpiritSense(stageById(stage)), () => ({ key: 'grassland', qi: 1 }));
  me.health = me.maxHealth;
  const rover = new Rover(design, [{ x: 1040, y: 1000 }], 0, 1, { navigator: flat, costAt: () => 1, isCalm: () => false }, dice(2));
  const vigil = new Vigil(rover, kind, mine, () => true, dice(3));
  const combat = new Combat(me, () => [...vigil.beasts, rover]);
  let felled = 0;
  const run = (seconds: number, each = () => {}) => {
    for (let t = 0; t < seconds && vigil.going; t += STEP) {
      me.update(STEP);
      combat.update(STEP);
      felled += vigil.update(STEP, body, true).length;
      each();
    }
  };
  return { peers, design, rover, vigil, combat, me, mine, body, run, felled: () => felled };
}

test('không cho biết bậc người chơi thì không ai chờ; có thì chỉ chờ cửa ải lớn, bậc không quá xa', () => {
  const alone = new Peers('thu', days(0));
  for (let y = 1; y < 200; y++) {
    alone.pass(days(y));
    expect(alone.calling).toBeUndefined();
  }
  for (const mine of [3, 8, 15, 25, 35]) {
    const { peers } = awaited('thu', mine);
    const caller = peers.byId(peers.calling!.id)!;
    expect(['major', 'core', 'soul']).toContain(STAGES[caller.rank].gate);
    expect(Math.abs(caller.rank - mine)).toBeLessThanOrEqual(10);
  }
  for (let y = 1; y < 200; y++) alone.pass(days(200 + y), new Set(), 0);
  expect(alone.calling).toBeUndefined();
});

test('đang chờ thì đứng yên trước cửa ải; chờ mãi không được thì tự phá', () => {
  const { peers, year } = awaited('thu', 8);
  const { id } = peers.calling!;
  const { rank } = peers.byId(id)!;
  for (let y = 1; y < 10; y++) {
    peers.pass(days(year + y), new Set([id]), 8);
    expect([peers.calling?.id, peers.byId(id)!.rank]).toEqual([id, rank]);
  }
  peers.pass(days(year + 10), new Set([id]), 8);
  expect(peers.calling?.id).not.toBe(id);
  expect(peers.byId(id)!.rank).not.toBe(rank);
});

test('người đang chờ thì không đi ngang, không tới trả thù, và chết thì thôi chờ', () => {
  const { peers } = awaited('thu', 8);
  const { id } = peers.calling!;
  const random = dice(9);
  for (let i = 0; i < 300; i++) expect(peers.passerby(8, new Set(), random)?.peer?.id).not.toBe(id);
  peers.wrong(id, 8);
  expect(peers.avenger(8, new Set())?.peer?.id).not.toBe(id);
  peers.slay(id);
  expect(peers.calling).toBeUndefined();
  expect(peers.conclude(3)).toBe(false);
  expect(peers.living).toHaveLength(PEER_COUNT);
});

test('hai lần độ kiếp gần người chơi cách nhau đủ năm', () => {
  const { peers, year } = awaited('thu', 8);
  peers.begin();
  peers.conclude(0);
  let next = year;
  while (!peers.calling) peers.pass(days(++next), new Set(), 8);
  expect(next - year).toBeGreaterThanOrEqual(CALL_GAP);
});

test('giữ được càng nhiều đợt thì càng dễ qua, bị đánh gãy thì chắc chắn hỏng', () => {
  const rate = (kept: number, broken = false) => {
    let passed = 0;
    for (let i = 0; i < 120; i++) {
      const { peers } = awaited(`n${i}`, 8);
      peers.begin();
      if (peers.conclude(kept, broken)) passed++;
    }
    return passed / 120;
  };
  const [none, all] = [rate(0), rate(3)];
  expect(none).toBeGreaterThan(0.3);
  expect(none).toBeLessThan(0.6);
  expect(all - none).toBeGreaterThan(0.15);
  expect(rate(3, true)).toBe(0);
});

test('tải lại trang giữa chừng thì như bỏ đi: cơ hội gốc, không ơn', () => {
  for (let i = 0; i < 20; i++) {
    const { peers } = awaited(`t${i}`, 8);
    const { id } = peers.calling!;
    const waiting = new Peers(`t${i}`, 0, copy(peers.record()));
    expect(waiting.calling?.id).toBe(id);
    peers.begin();
    const saved = copy(peers.record());
    expect(isPeersRecord(saved)).toBe(true);
    const back = new Peers(`t${i}`, 0, saved);
    peers.conclude(0);
    expect(back.record()).toEqual(peers.record());
    expect([back.calling, back.byId(id)?.bond]).toEqual([undefined, undefined]);
  }
});

test('bản lưu chưa có phần này vẫn đọc được, ghi hỏng thì nhận ra', () => {
  const { peers } = awaited('thu', 8);
  const { calling: _, calledAt: __, ...old } = copy(peers.record());
  expect(isPeersRecord(old)).toBe(true);
  expect(new Peers('thu', 0, old).calling).toBeUndefined();
  expect(isPeersRecord({ ...copy(peers.record()), calling: { id: -5, since: 1 } })).toBe(false);
});

test('mang ơn thì gặp lại trả linh thạch một lần, và tới canh một lần', () => {
  const { peers } = awaited('thu', 8);
  const { id } = peers.calling!;
  peers.begin();
  const passed = peers.conclude(3);
  expect(peers.thank(id, passed, 8)).toBe(true);
  expect(peers.linesFor(id, 8).join()).toContain('đứng canh');
  const thanks = peers.repay(id)!;
  expect(thanks.stones).toBeGreaterThan(60);
  expect(thanks.item).toBeUndefined();
  expect(peers.repay(id)).toBeUndefined();
  expect(peers.sentinel(8, new Set())?.peer?.id).toBe(id);
  expect(isPeersRecord(copy(peers.record()))).toBe(true);
  peers.fulfil(id);
  expect(peers.sentinel(8, new Set())).toBeUndefined();
});

test('đang mang thù mà được hộ pháp thì chỉ xoá thù; đánh người mang ơn thì mất cả lời hứa', () => {
  const { peers } = awaited('thu', 8);
  const { id } = peers.calling!;
  peers.wrong(id, 8);
  peers.begin();
  expect(peers.thank(id, peers.conclude(2), 8)).toBe(false);
  expect(peers.byId(id)!.bond).toBeUndefined();
  peers.thank(id, true, 8);
  peers.wrong(id, 8);
  expect(peers.sentinel(8, new Set())).toBeUndefined();
  expect(peers.repay(id)).toBeUndefined();
});

test('viên đan đang giữ được dùng lúc độ kiếp, và được trả cùng ơn hộ pháp', () => {
  const { peers } = awaited('thu', 8);
  const { id } = peers.calling!;
  expect(peers.wants(id)).toBe('foundation-pill');
  peers.gift(id, 8);
  peers.begin();
  peers.thank(id, peers.conclude(1), 8);
  expect(peers.byId(id)!.bond!.used).toBeDefined();
  const thanks = peers.repay(id)!;
  expect(thanks.item).toBeDefined();
  expect(peers.repay(id)).toBeUndefined();
});

test('không tới thì hết giờ chờ là tự độ kiếp; tới rồi bỏ đi cũng vậy', () => {
  const { vigil } = scene();
  for (let t = 0; t < WAIT_SECONDS + 1; t += STEP) vigil.update(STEP, { x: 3000, y: 1000 }, true);
  expect([vigil.ending, vigil.started, vigil.beasts.length]).toEqual(['ignored', false, 0]);
  const again = scene().vigil;
  for (let t = 0; t < 8; t += STEP) again.update(STEP, { x: 1000, y: 1000 }, true);
  expect(again.beasts.length).toBeGreaterThan(0);
  for (let t = 0; t < 6; t += STEP) again.update(STEP, { x: 3000, y: 1000 }, true);
  expect(again.ending).toBe('ignored');
});

test('đứng nhìn thì người độ kiếp bị cắn tới gãy, người chơi không bị gì và họ không chết', () => {
  const { run, vigil, rover, me } = scene();
  run(60);
  expect([vigil.ending, vigil.kept, rover.down]).toEqual(['broken', 0, false]);
  expect(me.health).toBe(me.maxHealth);
  expect(rover.vigor).toBeLessThanOrEqual(0.11);
});

test('hạ hết từng đợt thì giữ trọn, mỗi con tính một lần và không rơi gì', () => {
  const { run, vigil, felled, rover } = scene();
  run(60, () => vigil.beasts.forEach((b) => !b.down && b.hurt(1e6)));
  expect([vigil.ending, vigil.kept, vigil.strokes.length]).toEqual(['watched', WAVE_COUNT, WAVE_COUNT]);
  expect(felled()).toBeGreaterThanOrEqual(6);
  expect(vigil.beasts.every((b) => !b.species.loot.length)).toBe(true);
  expect(rover.vigor).toBe(1);
});

test('yêu thú bị người chơi đánh thì quay sang người chơi một lúc', () => {
  const { run, vigil } = scene();
  run(6);
  const [beast] = vigil.beasts;
  expect(beast.quarry).toBeDefined();
  beast.hurt(1);
  expect(beast.quarry).toBeUndefined();
  run(4.5);
  expect(beast.quarry).toBeDefined();
});

test('đòn đánh lạc không trúng người độ kiếp; ấn đánh hai lần thì gãy ngay và ghi thù', () => {
  const { run, vigil, rover, combat } = scene();
  run(1);
  expect([rover.peaceful, rover.body.sitting]).toEqual([true, true]);
  combat.attack();
  run(1);
  expect(vigil.going).toBe(true);
  rover.hurt(1);
  expect(rover.verdict).toBe('wronged');
  expect(rover.vigor).toBeLessThanOrEqual(0.25);
  run(0.2);
  expect(vigil.ending).toBe('betrayed');
  expect(rollSpoils(rover.design, dice(1)).stones).toBeGreaterThan(0);
});

test('xong thì yêu thú bỏ chạy rồi biến mất, không đánh ai', () => {
  const { run, vigil, combat, me, body } = scene();
  run(6);
  const [rover] = [vigil.rover];
  rover.hurt(1);
  run(0.2);
  const before = me.health;
  for (let t = 0; t < 40; t += STEP) {
    combat.update(STEP);
    vigil.update(STEP, body, true);
    if (vigil.beasts.length) expect(vigil.beasts.every((b) => b.quarry === undefined)).toBe(true);
    body.x = 3000;
  }
  expect(vigil.beasts).toHaveLength(0);
  expect(me.health).toBe(before);
});

test('có người canh thì động tĩnh lúc đột phá chỉ còn một nửa', () => {
  const { me } = scene('luyen-khi-10');
  me.progress = me.stage.need;
  me.startBreak(false, dice(5));
  const loud = me.stealth;
  me.warded = true;
  expect(me.stealth).toBe(loud / 2);
});

test('chỗ ngồi độ kiếp trên bản đồ thật: xa nơi có người và boss, đi bộ tới được', () => {
  const file = (name: string) => readFileSync(new URL(`../public/map/${name}`, import.meta.url));
  const map = new WorldMap(JSON.parse(file('map.json').toString()), inflateSync(file('biomes.bin')));
  const navigator = new Navigator(map.width, map.height, (x, y, size) => map.areaCost(x, y, size));
  const dens = densOf(map.sites).map((h) => h.at);
  const isCalm = (p: { x: number; y: number }) => map.havens.some((h) => Math.hypot(h.x - p.x, h.y - p.y) < Math.max(CALM_RADIUS, h.reach ?? 0));
  const canStand = (x: number, y: number) => map.moveCostAt(x, y) > 0;
  const random = dice(11);
  let found = 0;
  const spots = map.routes.flat().filter((p, i) => i % 9 === 0 && canStand(p.x, p.y) && !isCalm(p)).slice(0, 40);
  for (const me of spots) {
    const seat = findSeat(me, { navigator, canStand, isCalm, dens }, random);
    if (!seat) continue;
    found++;
    expect(isCalm(seat)).toBe(false);
    expect(dens.every((d) => Math.hypot(d.x - seat.x, d.y - seat.y) >= 800)).toBe(true);
    const { end } = navigator.findRoute(me, seat);
    expect(Math.hypot(end.x - seat.x, end.y - seat.y)).toBeLessThan(8);
  }
  expect(found).toBeGreaterThan(spots.length * 0.6);
});
