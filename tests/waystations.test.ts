import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { expect, test } from 'vitest';
import { ABODES, abodeAt, claim, claimBlock, CROPS, GATHERING, growthOf, isAbode, MOVE_PRICE, plant, reapBed, stationOf, upgrade, upgradeBlock } from '../src/sim/abode.ts';
import { Character } from '../src/sim/character.ts';
import { Combat } from '../src/sim/combat.ts';
import { stageById, STAGES } from '../src/sim/cultivation.ts';
import { Cultivator } from '../src/sim/cultivator.ts';
import { Exploration } from '../src/sim/exploration.ts';
import type { HerbId } from '../src/sim/items.ts';
import { Navigator, type Point } from '../src/sim/navigator.ts';
import { POOR_ROOT } from '../src/sim/origins.ts';
import { Peers } from '../src/sim/peers.ts';
import { Rover } from '../src/sim/rover.ts';
import { applySave, readSave, writeSave } from '../src/sim/saveGame.ts';
import { Bout, SPAR_YIELD } from '../src/sim/spar.ts';
import { SpiritSense } from '../src/sim/spiritSense.ts';
import { ABODE_STATION, fareOf, landingOf, stationsOf, travel, travelBlock } from '../src/sim/waystations.ts';
import { WAYSTONES } from '../src/world/fixtures.ts';
import { DETAIL, WorldMap } from '../src/world/map.ts';
import { ABODE, SPOTS } from '../src/world/scenery.ts';
import { signpostsOf } from '../src/world/signposts.ts';

const file = (name: string) => readFileSync(new URL(`../public/map/${name}`, import.meta.url));
const map = new WorldMap(JSON.parse(file('map.json').toString()), inflateSync(file('biomes.bin')));
const navigator = new Navigator(map.width, map.height, (x, y, size) => map.areaCost(x, y, size));
const costAt = (x: number, y: number) => map.moveCostAt(x, y);
const siteOf = (id: string) => map.sites.find((s) => s.id === id)!;
const apart = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const stations = stationsOf(map.sites);
const station = (id: string) => stations.find((s) => s.id === id)!;

function hero(stage: string, at: Point): Cultivator {
  const body = new Character({ x: at.x, y: at.y }, navigator, costAt);
  const me = new Cultivator({ name: 'Thử', origin: 'Làng', age: 16, root: POOR_ROOT, stats: { bone: 10, wit: 10, soul: 10, agility: 10 } }, stageById(stage), body, new SpiritSense(stageById(stage)), () => ({ key: 'grassland', qi: 1 }));
  me.health = me.maxHealth;
  return me;
}

test('trạm nào cũng có chỗ đứng trước đá và đi bộ ra được tới địa danh của nó', () => {
  expect(stations).toHaveLength(Object.keys(WAYSTONES).length);
  for (const s of [...stations, ...ABODES.map((a) => stationOf({ id: a.id, level: 1, plots: [] }))]) {
    const at = landingOf(s);
    expect(costAt(at.x, at.y), s.name).toBeGreaterThan(0);
    const goal = s.id === ABODE_STATION ? siteOf('phuong-thi-ben-da') : siteOf(s.id);
    if (s.id !== ABODE_STATION) expect(apart(navigator.findRoute(at, goal).end, goal), s.name).toBeLessThan(400);
  }
});

test('đi bằng trạm: trả đúng giá theo đường xa, hiện ra trước đá bên kia; chưa đủ điều kiện thì không mất gì', () => {
  const [from, to] = [station('phuong-thi-ben-da'), station('thien-do')];
  const me = hero('luyen-khi-3', landingOf(from));
  const fare = fareOf(from, to);
  expect(fare).toBeGreaterThan(fareOf(from, station('cang-vong-hai')));
  expect([fare, fare % 5]).toEqual([65, 0]);
  expect(travel(me, from, to)).toBe(false);
  me.stones = 100;
  expect(travelBlock(me, fare, true)).toBe('fighting');
  expect(travelBlock(hero('pham-nhan', from), 0, false)).toBe('mortal');
  expect(travel(me, from, to)).toBe(true);
  expect(me.stones).toBe(100 - fare);
  expect(apart(me.body, to)).toBeLessThan(30);
  expect(me.outside).toBeUndefined();
});

test('cột chỉ đường: mỗi cột hai ván, trỏ về hai nơi khác nhau, đúng hướng và đúng nơi cuối đường', () => {
  const posts = signpostsOf(SPOTS.signpost.map(([x, y]) => ({ x: x * DETAIL, y: y * DETAIL })), map.routes, map.sites);
  for (const { arms } of posts) {
    expect(new Set(arms.map((a) => a.site.id)).size).toBe(2);
    expect(arms[0].arrow).not.toBe(arms[1].arrow);
    for (const a of arms) expect(a.metres).toBeGreaterThan(0);
  }
  const [first] = posts;
  expect(first.arms.map((a) => a.site.id).sort()).toEqual(['lang-thanh-thach', 'van-an-tong']);
});

test('nhận động phủ: cần Trúc Cơ và linh thạch; dọn nhà thì giữ bậc trận, mất cây', () => {
  const [first, second] = ABODES;
  const me = hero('luyen-khi-8', first);
  me.stones = 5000;
  expect(claimBlock(me, first)).toBe('level');
  me.setStage(stageById('truc-co-1'));
  expect(me.stealth).toBe(1);
  expect(claim(me, first)).toBe(true);
  expect([me.stones, me.stealth, me.atHome]).toEqual([4500, 0, true]);
  expect(claimBlock(me, first)).toBe('owned');
  expect(upgradeBlock(me)).toBe('level');
  me.setStage(stageById('kim-dan-1'));
  expect(upgrade(me)).toBe(true);
  me.take('blood-herb');
  expect(plant(me, 0, 'blood-herb')).toBe(true);
  const before = me.stones;
  expect(claim(me, second)).toBe(true);
  expect(before - me.stones).toBe(MOVE_PRICE);
  expect(me.abode).toEqual({ id: second.id, level: 2, plots: [null, null, null, null] });
  expect(me.atHome).toBe(false);
});

test('giữa tụ linh trận là linh địa, ngoài trận thì không; ra tay trước cửa thì lộ mình một lúc', () => {
  const site = ABODES[1];
  const me = hero('truc-co-1', { x: site.x + ABODE.array[0], y: site.y + ABODE.array[1] });
  expect(me.qi).toBe(1);
  me.stones = 500;
  claim(me, site);
  expect(me.qi).toBe(GATHERING[0].qi);
  me.swing();
  expect(me.stealth).toBe(1);
  for (let t = 0; t < 13; t += 0.5) me.update(0.5);
  expect(me.stealth).toBe(0);
  me.body.x = site.x + 120;
  expect([me.qi, me.stealth]).toEqual([1, 0]);
  me.body.x = site.x + 400;
  expect(me.stealth).toBe(1);
  expect(abodeAt(me.body)).toBeUndefined();
});

test('luống đất: trồng một cây, đủ năm thì hái được cả khóm, chưa đủ thì không', () => {
  const site = ABODES[2];
  const me = hero('truc-co-1', site);
  me.stones = 500;
  claim(me, site);
  expect(plant(me, 0, 'ice-lotus')).toBe(false);
  for (const [herb, { years, count }] of Object.entries(CROPS) as [HerbId, (typeof CROPS)[HerbId]][]) {
    me.take(herb);
    expect(plant(me, 1, herb)).toBe(true);
    expect(plant(me, 1, herb)).toBe(false);
    me.ageDays += years * 365 - 1;
    expect(reapBed(me, 1)).toBeUndefined();
    me.ageDays += 1;
    expect(growthOf(me.abode!.plots[1]!, me.ageDays)).toBe(1);
    expect(reapBed(me, 1)).toEqual({ herb, count });
    expect(me.bag[herb]).toBe(count);
  }
});

test('động phủ có trong bản lưu; bản 27 chưa có; động phủ lạ thì báo hỏng', () => {
  const me = hero('kim-dan-1', ABODES[0]);
  me.stones = 2000;
  claim(me, ABODES[0]);
  upgrade(me);
  me.take('qi-flower');
  plant(me, 3, 'qi-flower');
  const exploration = () => new Exploration(map.width, map.height);
  const text = writeSave(me, exploration(), { slain: {}, picked: {}, trade: { year: 0, bought: {} } });
  const later = hero('kim-dan-1', ABODES[0]);
  applySave(readSave(text), later, exploration(), () => true);
  expect(later.abode).toEqual(me.abode);
  const { abode, ...rest } = JSON.parse(text);
  expect(readSave(JSON.stringify({ ...rest, version: 27, bounties: { year: 0, gone: [], job: null } })).abode).toBeNull();
  for (const broken of [undefined, { ...abode, id: 'x' }, { ...abode, level: 9 }, { ...abode, plots: [] }]) {
    expect(isAbode(broken)).toBe(false);
    expect(() => readSave(JSON.stringify({ ...rest, abode: broken }))).toThrow();
  }
});

/** Một trận luận bàn với một đồng đạo cùng bậc, ngoài hoang dã. */
function match(stage: string) {
  const at = ABODES[1];
  const me = hero(stage, at);
  const peers = new Peers('thu', me.ageDays);
  const mine = STAGES.indexOf(me.stage);
  const id = peers.living[0].id;
  peers.living[0].rank = peers.living[0].peak = mine;
  peers.meet(id, mine);
  const design = { kind: 'drifter' as const, name: 'Đối Thủ', look: peers.living[0].look, robe: 0, rank: mine, level: STAGES[mine].level, peer: { id, lines: ['…'], grudging: false } };
  const rover = new Rover(design, [{ x: at.x + 40, y: at.y + 60 }], 0, 1, { navigator, costAt, isCalm: () => true }, () => 0.5);
  const combat = new Combat(me, () => [rover]);
  return { me, peers, id, rover, combat, mine };
}

test('luận bàn: thắng thì không ai chết, không thành thù; mỗi năm một trận, lần đầu thắng có quà', () => {
  const { me, peers, id, rover, mine } = match('luyen-khi-5');
  me.health *= 0.8;
  const before = me.health;
  expect(peers.spars(id)).toBe(true);
  expect(rover.challenge()).toBe(true);
  expect(peers.beginSpar(id)).toBe(true);
  const bout = new Bout(me, rover);
  expect([rover.peaceful, rover.lethal]).toEqual([false, false]);
  me.health *= 0.5;
  expect(bout.update()).toBeUndefined();
  rover.hurt(1e6);
  expect(rover.health).toBeGreaterThan(0);
  expect(bout.update()).toBe('won');
  expect([rover.peaceful, rover.verdict, me.health]).toEqual([true, undefined, before]);
  // Đòn còn đang bay tới thì không tính, kẻo thành đánh lén.
  rover.hurt(5);
  expect([rover.peaceful, rover.verdict]).toEqual([true, undefined]);
  expect(peers.endSpar(id, 'won', mine)).toEqual({ insight: 0.2, item: 'qi-pill' });
  expect(peers.spars(id)).toBe(false);
  // Năm sau đấu lại được, nhưng không còn quà.
  const later = new Peers('thu', me.ageDays, { ...structuredClone(peers.record()), clock: peers.clock + 1 });
  expect(later.beginSpar(id)).toBe(true);
  expect(later.endSpar(id, 'won', mine).item).toBeUndefined();
});

test('luận bàn: đứng yên chịu đòn thì thua ở một phần năm khí huyết, không chết; người lạ và người mang thù thì không đấu', () => {
  const { me, peers, id, rover, combat, mine } = match('luyen-khi-5');
  rover.challenge();
  const bout = new Bout(me, rover);
  let outcome;
  let least = 1;
  for (let t = 0; t < 120 && !outcome; t += 1 / 30) {
    me.update(1 / 30);
    combat.update(1 / 30);
    least = Math.min(least, me.health / me.maxHealth);
    outcome = bout.update();
  }
  expect(outcome).toBe('lost');
  expect(least).toBeGreaterThan(0);
  expect(least).toBeLessThanOrEqual(SPAR_YIELD);
  expect(me.health).toBeGreaterThan(me.maxHealth * 0.95);
  expect(peers.spars(peers.living[1].id)).toBe(false);
  peers.wrong(id, mine);
  expect(peers.spars(id)).toBe(false);
});
