import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { expect, test } from 'vitest';
import { breakFactors, totalOdds } from '../src/sim/breakthrough.ts';
import { DEN_CLEAR } from '../src/sim/bosses.ts';
import { Character } from '../src/sim/character.ts';
import { LORE, STAGES, stageById } from '../src/sim/cultivation.ts';
import { Cultivator } from '../src/sim/cultivator.ts';
import { densOf } from '../src/sim/dens.ts';
import { Exploration } from '../src/sim/exploration.ts';
import type { ItemId } from '../src/sim/items.ts';
import { bury, epitaph, gather, graveSite, holds, inherit, isTomb, MOST_TOMBS, readTombs, teaches, tombTalk, type Graveyard, type Tomb } from '../src/sim/legacy.ts';
import { Navigator, type Point } from '../src/sim/navigator.ts';
import { POOR_ROOT, rootById, type SpiritRoot } from '../src/sim/origins.ts';
import { applySave, readSave, writeSave } from '../src/sim/saveGame.ts';
import { SpiritSense } from '../src/sim/spiritSense.ts';
import { techniqueById } from '../src/sim/techniques.ts';
import { WorldMap } from '../src/world/map.ts';

const flat = new Navigator(4000, 3200, () => 1);
function hero(stageId: string, { root = POOR_ROOT, name = 'Vô Danh', id = 'nay', age = 30 }: { root?: SpiritRoot; name?: string; id?: string; age?: number } = {}): Cultivator {
  const stage = stageById(stageId);
  const body = new Character({ x: 1000, y: 1000 }, flat, () => 1);
  const me = new Cultivator({ hero: id, name, origin: 'Làng', age, root, stats: { bone: 10, wit: 10, soul: 10, agility: 10 } }, stage, body, new SpiritSense(stage), () => ({ key: 'grassland', qi: 1 }));
  me.learn(techniqueById('truong-thanh'));
  return me;
}
const HERE = { x: 1000, y: 1000 };
function rich(stageId = 'truc-co-5', id = 'xua'): Cultivator {
  const me = hero(stageId, { name: 'Lâm Mộc', id, age: 67 });
  me.stones = 1001;
  for (const [item, count] of Object.entries({ 'flying-sword': 1, 'wind-fan': 1, 'mend-pill': 9, 'gate-pill': 2, 'core-pill': 1, 'qi-pill': 1, 'core-prime': 4 })) me.take(item as ItemId, count);
  me.equip('flying-sword');
  me.settings['flying-sword'] = { souls: { hoa: 2, tho: 1 }, lead: 'tho' };
  me.natal = { id: 'flying-sword', nurture: 500 };
  return me;
}

test('mộ giữ tên, bậc, tuổi, kẻ giết, 30% linh thạch, pháp bảo đang cầm và ba viên đan quý nhất', () => {
  const me = rich();
  const tomb = bury(me, 'Băng Giao', HERE);
  expect(tomb).toMatchObject({ hero: 'xua', name: 'Lâm Mộc', stage: 'truc-co-5', age: 67, foe: 'Băng Giao', stones: 300, taken: null });
  expect(tomb.treasure).toEqual({ id: 'flying-sword', setting: { souls: { hoa: 2, tho: 1 }, lead: 'tho' } });
  // Yêu đan không phải đan dược.
  expect(tomb.pills).toEqual({ 'core-pill': 1, 'gate-pill': 2 });
  expect(epitaph(tomb)).toBe(`${stageById('truc-co-5').name}, hưởng thọ 67 tuổi, chết dưới tay Băng Giao.`);
  me.ageDays = me.lifespan * 365;
  expect(epitaph(bury(me, 'Băng Giao', HERE))).toContain('toạ hoá');
  const poor = bury(hero('pham-nhan'), undefined, HERE);
  expect([poor.stones, poor.treasure, poor.pills, holds(poor, 'treasure'), holds(poor, 'pills'), holds(poor, 'lore')]).toEqual([0, null, {}, false, false, true]);
});

test('mỗi ngôi mộ chọn đúng một di vật, linh thạch luôn kèm theo, nhận rồi thì hết', () => {
  for (const what of ['treasure', 'pills', 'lore'] as const) {
    const tomb = bury(rich(), undefined, HERE);
    const me = hero('luyen-khi-2');
    expect(inherit(me, tomb, what)).toBe(true);
    expect([me.stones, tomb.taken]).toEqual([300, what]);
    expect([me.bag['flying-sword'] ?? 0, me.bag['core-pill'] ?? 0, me.bag['gate-pill'] ?? 0, me.lore?.id]).toEqual(what === 'treasure' ? [1, 0, 0, undefined] : what === 'pills' ? [0, 1, 2, undefined] : [0, 0, 0, 'truc-co-5']);
    expect(me.natal).toBeUndefined();
    for (const again of ['treasure', 'pills', 'lore'] as const) expect(inherit(me, tomb, again)).toBe(false);
    expect(me.stones).toBe(300);
  }
  const bare = bury(hero('luyen-khi-4', { id: 'xua' }), undefined, HERE);
  expect([inherit(hero('luyen-khi-1'), bare, 'treasure'), bare.taken]).toEqual([false, null]);
});

test('thú hồn theo pháp bảo sang đời sau; Thiên linh căn chỉ giữ viên đúng hệ, còn lại về túi', () => {
  const same = hero('truc-co-1');
  inherit(same, bury(rich(), undefined, HERE), 'treasure');
  same.equip('flying-sword');
  expect([same.settings['flying-sword'], same.elements]).toEqual([{ souls: { hoa: 2, tho: 1 }, lead: 'tho' }, ['tho', 'hoa']]);

  const fire = hero('truc-co-1', { root: rootById('hoa') });
  inherit(fire, bury(rich(), undefined, HERE), 'treasure');
  fire.equip('flying-sword');
  expect([fire.settings['flying-sword'], fire.elements, fire.bag['beast-soul-tho-1']]).toEqual([{ souls: { hoa: 2 }, lead: 'hoa' }, ['hoa'], 1]);

  const metal = hero('truc-co-1', { root: rootById('kim') });
  inherit(metal, bury(rich(), undefined, HERE), 'treasure');
  metal.equip('flying-sword');
  expect([metal.settings['flying-sword'], metal.elements, metal.bag['beast-soul-hoa-2'], metal.bag['beast-soul-tho-1']]).toEqual([undefined, [], 1, 1]);

  // Đang cầm sẵn một món cùng loại: viên của mình về túi, không mất.
  const owner = hero('truc-co-1');
  owner.take('flying-sword');
  owner.equip('flying-sword');
  owner.settings['flying-sword'] = { souls: { thuy: 3 }, lead: 'thuy' };
  inherit(owner, bury(rich(), undefined, HERE), 'treasure');
  expect([owner.bag['beast-soul-thuy-3'], owner.bag['flying-sword'], owner.elements]).toEqual([1, 2, ['tho', 'hoa']]);
});

test('pháp bảo vượt cảnh giới thì nhận được mà chưa cầm được', () => {
  const old = hero('nguyen-anh-2', { id: 'xua' });
  old.take('moon-mirror');
  old.equip('moon-mirror');
  const me = hero('luyen-khi-3');
  expect(inherit(me, bury(old, undefined, HERE), 'treasure')).toBe(true);
  expect([me.bag['moon-mirror'], me.equip('moon-mirror'), me.treasure]).toEqual([1, false, undefined]);
});

test('tâm đắc: tu nhanh hơn và dễ qua bình cảnh nhỏ, chỉ tới bậc đời trước từng đạt, không cộng dồn', () => {
  const me = hero('luyen-khi-3');
  const [pace, odds] = [me.gainPerDay, totalOdds(breakFactors(me, 'minor', false))];
  const tomb = bury(rich('luyen-khi-6'), undefined, HERE);
  expect(teaches(tomb, me)).toBe(true);
  inherit(me, tomb, 'lore');
  expect(me.gainPerDay / pace).toBeCloseTo(1 + LORE.speed);
  expect(totalOdds(breakFactors(me, 'minor', false)) - odds).toBe(LORE.odds);
  expect(totalOdds(breakFactors(me, 'major', false))).toBe(totalOdds(breakFactors(hero('luyen-khi-3'), 'major', false)));
  me.setStage(stageById('luyen-khi-5'));
  expect(me.guided).toBe(true);
  // Đời trước chưa qua nổi bình cảnh tầng 6 thì không chỉ được cách qua.
  me.setStage(stageById('luyen-khi-6'));
  expect([me.guided, totalOdds(breakFactors(me, 'minor', false))]).toEqual([false, odds]);

  const pupil = hero('luyen-khi-1');
  inherit(pupil, bury(rich('kim-dan-2', 'a'), undefined, HERE), 'lore');
  const lesser = bury(rich('luyen-khi-8', 'b'), undefined, HERE);
  expect(teaches(lesser, pupil)).toBe(false);
  inherit(pupil, lesser, 'lore');
  expect(pupil.lore?.id).toBe('kim-dan-2');
});

test('giữ ba ngôi mới nhất; hai bản của cùng một ngôi thì bản đã nhận thắng', () => {
  const graves = ['a', 'b', 'c', 'd'].map((id) => bury(rich('truc-co-1', id), undefined, HERE));
  expect(gather(graves.slice(0, 3), [graves[3]]).map((t) => t.hero)).toEqual(['b', 'c', 'd']);
  const taken: Tomb = { ...graves[1], taken: 'lore' };
  expect(gather([taken], [graves[1]])).toEqual([taken]);
  expect(gather([graves[1]], [taken])).toEqual([taken]);
  expect(MOST_TOMBS).toBe(3);
});

test('mộ và tâm đắc nằm trong bản lưu; bản 23 chưa có; hỏng thì báo lỗi', () => {
  const me = hero('luyen-khi-2');
  const tombs = [bury(rich('truc-co-5', 'a'), 'Băng Giao', HERE), bury(hero('pham-nhan', { id: 'b' }), undefined, HERE)];
  inherit(me, tombs[0], 'lore');
  const text = writeSave(me, new Exploration(4000, 3200), { slain: {}, picked: {}, trade: { year: 0, bought: {} }, tombs });
  const save = readSave(text);
  expect([save.tombs, save.lore]).toEqual([tombs, 'truc-co-5']);
  const again = hero('luyen-khi-2');
  applySave(save, again, new Exploration(4000, 3200), () => true);
  expect(again.lore?.id).toBe('truc-co-5');
  expect(readTombs(JSON.stringify(tombs))).toEqual(tombs);

  const good = JSON.parse(text);
  const old = readSave(JSON.stringify({ ...good, version: 23, tombs: undefined, lore: undefined }));
  expect([old.tombs, old.lore]).toEqual([[], null]);
  const [a] = tombs;
  for (const bad of [{ tombs: undefined }, { tombs: [null] }, { tombs: [a, a, a, a] }, { lore: 'khong-co' }, ...[{ stones: -1 }, { stage: 'la' }, { x: null }, { taken: 'vang' }, { pills: { pelt: 2 } }, { pills: { 'gate-pill': 0.5 } }, { treasure: { id: 'pelt', setting: null } }, { treasure: { id: 'wind-fan', setting: { souls: { hoa: 9 } } } }].map((change) => ({ tombs: [{ ...a, ...change }] }))]) {
    expect(() => readSave(JSON.stringify({ ...good, ...bad })), JSON.stringify(bad).slice(0, 90)).toThrow();
  }
  for (const bad of [null, '', '{', '5', '[null, 3]']) expect(readTombs(bad)).toEqual([]);
});

const file = (name: string) => readFileSync(new URL(`../public/map/${name}`, import.meta.url));
const map = new WorldMap(JSON.parse(file('map.json').toString()), inflateSync(file('biomes.bin')));
const home = map.sites.find((s) => s.id === 'lang-thanh-thach')!;
const dens = densOf(map.sites).map((d) => d.at);
const navigator = new Navigator(map.width, map.height, (x, y, size) => map.areaCost(x, y, size));
const yard: Graveyard = { home, dens, navigator, havens: map.havens, roads: map.roads, canStand: (x, y) => map.moveCostAt(x, y) > 0, isPaved: (x, y) => map.isPaved(x, y), biomeAt: (x, y) => map.biomeAt(x, y) };

test('chết ở đâu cũng có chỗ đắp mộ đi bộ tới được, tránh thành, đường lớn và chỗ nằm của boss', () => {
  const deaths: Point[] = [...map.sites, ...dens, ...map.routes.map((r) => r[r.length >> 1]), { x: 20, y: 20 }, { x: 31990, y: 19990 }, { x: 17000, y: 19000 }, { x: 9000, y: 9000 }];
  for (let k = 0; k < 60; k++) deaths.push({ x: (k * 7919) % map.width, y: (k * 6131) % map.height });
  const island = map.sites.find((s) => s.id === 'dao-van-thu')!;
  for (const died of deaths) {
    const at = graveSite(died, yard);
    const where = `${died.x},${died.y} → ${at.x},${at.y}`;
    expect(yard.canStand(at.x, at.y) && yard.canStand(at.x, at.y + 10), where).toBe(true);
    expect(map.isPaved(at.x, at.y), where).toBe(false);
    for (const d of dens) expect(Math.hypot(d.x - at.x, d.y - at.y), where).toBeGreaterThanOrEqual(DEN_CLEAR);
    for (const h of map.havens) expect(Math.hypot(h.x - at.x, h.y - at.y), where).toBeGreaterThan(h.reach);
    expect(navigator.joined(home, at) || navigator.joined(navigator.nearestGround(died), at), where).toBe(true);
  }
  // Chết trên đảo thì mộ vẫn ở đảo.
  const there = graveSite(island, yard);
  expect(Math.hypot(there.x - island.x, there.y - island.y)).toBeLessThan(1500);
  // Chỗ trống giữa đồng thì đúng nơi ngã xuống; ngôi thứ hai nằm cạnh chứ không đè lên.
  const field = graveSite({ x: 9000, y: 9000 }, yard);
  expect(graveSite(field, yard)).toEqual(field);
  const beside = graveSite(field, yard, [field]);
  expect(Math.hypot(beside.x - field.x, beside.y - field.y)).toBeGreaterThanOrEqual(90);
}, 60_000);

test('Lão Khương kể hướng và vùng lớn của những ngôi chưa ai nhận, không lộ tên địa danh', () => {
  const at = (x: number, y: number, id: string) => bury(rich('truc-co-5', id), undefined, { x: home.x + x, y: home.y + y });
  const talk = (tomb: Tomb) => tombTalk([tomb], home, map.regions)[0];
  for (const [x, y, wind] of [[900, 0, 'đông'], [900, 900, 'đông nam'], [0, 900, 'nam'], [-900, 0, 'tây'], [0, -900, 'bắc'], [-900, -900, 'tây bắc']] as const) expect(talk(at(x, y, 'a'))).toContain(`Ở phía ${wind},`);
  const tombs = [at(900, 0, 'a'), { ...at(0, 900, 'b'), taken: 'lore' as const }, at(20000, -3000, 'c')];
  const lines = tombTalk(tombs, home, map.regions);
  expect(lines).toHaveLength(2);
  expect(lines[0]).toContain('xa lắm');
  for (const site of map.sites) for (const line of lines) expect(line).not.toContain(site.name);
  expect(isTomb(tombs[0]) && STAGES.length > 0).toBe(true);
});
