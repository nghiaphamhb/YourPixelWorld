import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { expect, test } from 'vitest';
import { breakFactors, totalOdds } from '../src/sim/breakthrough.ts';
import { Character } from '../src/sim/character.ts';
import { Combat } from '../src/sim/combat.ts';
import { stageById } from '../src/sim/cultivation.ts';
import { Cultivator } from '../src/sim/cultivator.ts';
import { Exploration } from '../src/sim/exploration.ts';
import { deedBlock, DEEDS, describeHearsay, FORTUNE_STONES, giftsOf, grant, hearOf, placesOf, SEAL, sealWait, STELE, stelesRead, type Deed, type FortuneKind, type Place } from '../src/sim/fortunes.ts';
import { itemById } from '../src/sim/items.ts';
import { Keepers } from '../src/sim/keepers.ts';
import { Navigator } from '../src/sim/navigator.ts';
import { POOR_ROOT } from '../src/sim/origins.ts';
import { applySave, readSave, writeSave } from '../src/sim/saveGame.ts';
import { Scan } from '../src/sim/scan.ts';
import { SpiritSense } from '../src/sim/spiritSense.ts';
import { techniqueById } from '../src/sim/techniques.ts';
import { WorldMap } from '../src/world/map.ts';

const file = (name: string) => readFileSync(new URL(`../public/map/${name}`, import.meta.url));
const map = new WorldMap(JSON.parse(file('map.json').toString()), inflateSync(file('biomes.bin')));
const home = map.sites.find((s) => s.id === 'lang-thanh-thach')!;
const places = placesOf(home);
const canStand = (x: number, y: number) => map.moveCostAt(x, y) > 0;
const placeOf = (kind: FortuneKind, rank: number): Place => places.find((p) => p.kind === kind && p.rank === rank)!;

const flat = new Navigator(4000, 3200, () => 1);
function hero(stageId: string, id = 'nay'): Cultivator {
  const stage = stageById(stageId);
  const body = new Character({ x: 1000, y: 1000 }, flat, () => 1);
  const me = new Cultivator({ hero: id, name: 'Thử', origin: 'Làng', age: 30, root: POOR_ROOT, stats: { bone: 10, wit: 10, soul: 10, agility: 10 } }, stage, body, new SpiritSense(stage), () => ({ key: 'grassland', qi: 1 }));
  me.learn(techniqueById('truong-thanh'));
  me.health = me.maxHealth;
  me.mana = me.maxMana;
  return me;
}
/** Chạy chừng này giây, gom mọi sự kiện. */
const pass = (me: Cultivator, seconds: number) => Array.from({ length: Math.round(seconds * 20) }, () => me.update(0.05).events).flat();
/** Bấm đúng hay cố ý bấm trượt một lần. */
function strike(me: Cultivator, hit: boolean): string | undefined {
  for (let i = 0; i < 2000; i++) {
    const { heat, zone, width } = me.seal!;
    if ((heat > zone + 0.01 && heat < zone + width - 0.01) === hit) return me.strikeSeal();
    me.update(0.01);
  }
  throw new Error('Không canh được lúc');
}

test('ba mươi tư chỗ, hạng theo khoảng cách tới làng, mã không trùng', () => {
  expect(places.length).toBe(34);
  expect(new Set(places.map((p) => p.id)).size).toBe(34);
  expect([1, 2, 3].map((rank) => places.filter((p) => p.rank === rank).length)).toEqual([10, 13, 11]);
  const counts = Object.fromEntries((['cave', 'ruin', 'stele', 'tree', 'grave'] as const).map((kind) => [kind, places.filter((p) => p.kind === kind).length]));
  expect(counts).toEqual({ cave: 7, ruin: 7, stele: 4, tree: 7, grave: 9 });
});

test('chỗ nào cũng đi bộ từ làng tới được, và đứng đủ gần để mở bảng', () => {
  const navigator = new Navigator(map.width, map.height, (x, y, size) => map.areaCost(x, y, size));
  for (const p of places) {
    const end = navigator.nearestGround({ x: p.x, y: p.y + (p.kind === 'cave' ? 36 : 14) });
    expect(Math.hypot(end.x - p.x, end.y - p.y), p.id).toBeLessThan(55);
    expect(navigator.joined(home, end), p.id).toBe(true);
  }
});

test('mỗi chỗ một lần, linh thạch và vật phẩm theo hạng', () => {
  for (const [kind, deed] of [['ruin', 'unseal'], ['grave', 'rob']] as [FortuneKind, Deed][]) {
    for (const rank of [1, 2, 3] as const) {
      const [me, place] = [hero('luyen-khi-5'), placeOf(kind, rank)];
      expect(grant(me, place, deed)?.stones).toBe(FORTUNE_STONES[rank]);
      const [{ item, count }] = giftsOf(place, deed);
      expect([me.stones, me.bag[item], deedBlock(me, place, deed)]).toEqual([FORTUNE_STONES[rank], count, 'done']);
      expect(grant(me, place, deed)).toBeUndefined();
      expect([me.stones, me.bag[item]]).toEqual([FORTUNE_STONES[rank], count]);
    }
  }
});

test('phá cấm chế: trúng hai trong ba là mở, không mất máu', () => {
  const [me, { id }] = [hero('luyen-khi-5'), placeOf('ruin', 1)];
  expect(me.startSeal(id, () => 0.5)).toBe(true);
  expect([strike(me, true), strike(me, false)]).toEqual([undefined, undefined]);
  expect([strike(me, true), me.seal, me.body.sitting, me.health]).toEqual([id, undefined, false, me.maxHealth]);
});

test('phá hỏng hoặc bị ngắt: mất 30% khí huyết, không chết, một năm sau mới thử lại được', () => {
  const place = placeOf('ruin', 2);
  for (const spoil of [(me: Cultivator) => [false, true, false].forEach((hit) => strike(me, hit)), (me: Cultivator) => void me.walkTo({ x: 1100, y: 1000 })]) {
    const me = hero('luyen-khi-5');
    me.startSeal(place.id, () => 0.5);
    spoil(me);
    expect(me.health / me.maxHealth).toBeCloseTo(0.7, 1);
    expect(pass(me, 0.1)).toContain('seal-failed');
    expect([deedBlock(me, place, 'unseal'), me.startSeal(place.id, () => 0.5)]).toEqual(['shut', false]);
    me.ageDays += SEAL.years * 365;
    expect([deedBlock(me, place, 'unseal'), me.startSeal(place.id, () => 0.5)]).toEqual([undefined, true]);
  }
  const weak = hero('luyen-khi-5');
  weak.health = 3;
  weak.startSeal(place.id, () => 0.5);
  weak.stopMeditating();
  expect([weak.health, weak.dead]).toEqual([3, false]);
  // Đoạt xá thì trẻ lại, không phải chờ mấy chục năm.
  weak.ageDays -= 3650;
  expect(sealWait(weak.fortunes, place.id, weak.ageDays)).toBe(0);
});

test('tải lại trang giữa lúc phá cấm chế không được thử lại ngay', () => {
  const [me, place] = [hero('luyen-khi-5'), placeOf('ruin', 1)];
  me.startSeal(place.id, () => 0.5);
  const text = writeSave(me, new Exploration(4000, 3200), { slain: {}, picked: {}, trade: { year: 0, bought: {} } });
  const later = hero('luyen-khi-5');
  applySave(readSave(text), later, new Exploration(4000, 3200), () => true);
  expect([later.seal, deedBlock(later, place, 'unseal')]).toEqual([undefined, 'shut']);
});

test('tham ngộ bia cổ: ngồi yên 20 giây, bị ngắt thì làm lại, mỗi tấm +2% cho mọi lần đột phá', () => {
  const steles = places.filter((p) => p.kind === 'stele');
  const me = hero('luyen-khi-3');
  const odds = () => totalOdds(breakFactors(me, 'minor', false));
  const before = odds();
  me.ponder(steles[0].id);
  pass(me, STELE.seconds - 1);
  me.takeHit(1);
  expect(pass(me, 2)).toContain('stele-broken');
  expect([stelesRead(me.fortunes), odds()]).toEqual([0, before]);
  for (const { id } of steles) {
    expect(me.ponder(id)).toBe(true);
    expect([me.body.sitting, me.occupied]).toEqual([true, true]);
    expect(pass(me, STELE.seconds + 0.2)).toContain('stele-read');
    expect(me.ponder(id)).toBe(false);
  }
  expect([stelesRead(me.fortunes), odds(), me.body.sitting]).toEqual([4, before + 8, false]);
  expect(deedBlock(hero('pham-nhan'), steles[0], 'ponder')).toBe('mortal');
});

test('linh quả cho nửa tầng tu vi; đầy tu vi thì chưa hái được, quả vẫn còn', () => {
  const tree = placeOf('tree', 1);
  const me = hero('luyen-khi-3');
  me.progress = me.stage.need;
  expect(deedBlock(me, tree, 'eat')).toBe('full');
  me.setStage(stageById('luyen-khi-4'));
  const { need } = me.stage;
  expect(deedBlock(me, tree, 'eat')).toBeUndefined();
  expect([grant(me, tree, 'eat')?.cultivation, me.progress]).toEqual([Math.round(need / 2), Math.round(need / 2)]);
  expect(grant(me, placeOf('tree', 2), 'eat')?.cultivation).toBe(Math.round(need / 2));
  expect(me.stage.id).toBe('luyen-khi-5');
  expect(deedBlock(hero('pham-nhan'), tree, 'eat')).toBe('mortal');
});

test('mộ cổ: viếng thì bớt sát nghiệp và được phù hộ đúng một lần đột phá, không cộng dồn; đào hai ngôi là bị truy sát', () => {
  const graves = places.filter((p) => p.kind === 'grave');
  const me = hero('luyen-khi-3');
  me.progress = me.stage.need;
  const before = totalOdds(breakFactors(me, 'minor', false));
  me.sin = 8;
  grant(me, graves[0], 'honour');
  grant(me, graves[1], 'honour');
  expect([me.sin, totalOdds(breakFactors(me, 'minor', false))]).toEqual([0, before + 5]);
  expect(me.startBreak(false, () => 0.5)).toBe(true);
  expect(me.trial!.odds).toBe(before + 5);
  me.stopMeditating();
  expect(me.fortunes.blessed).toBe(false);
  // Đã viếng thì không đào được nữa.
  expect([deedBlock(me, graves[0], 'rob'), grant(me, graves[0], 'rob')]).toEqual(['done', undefined]);
  me.sin = 0;
  grant(me, graves[2], 'rob');
  grant(me, graves[3], 'rob');
  expect(me.sin).toBe(20);
});

test('bay hay đang bận thì không làm được gì', () => {
  const me = hero('luyen-khi-5');
  me.ponder(placeOf('stele', 1).id);
  for (const p of places) for (const deed of DEEDS[p.kind]) expect(deedBlock(me, p, deed), p.id).toBe('busy');
  expect(me.breakBlock).toBeDefined();
});

test('con canh hang: cấp thú hồn bằng hạng, đứng được ở cửa hang, hạ thì báo đúng một lần', () => {
  const keepers = new Keepers(places, canStand);
  expect(keepers.lairs.length).toBe(7);
  for (const lair of keepers.lairs) {
    expect(lair.soul.endsWith(`-${lair.place.rank}`), lair.place.id).toBe(true);
    expect(itemById(lair.soul).name).toBeTruthy();
    keepers.rouse(lair);
    keepers.rouse(lair);
  }
  const out = keepers.beasts;
  expect(out.length).toBe(7);
  for (const b of out) expect([canStand(b.x, b.y), b.chief, b.hostile, b.rank], b.key).toEqual([true, true, true, keepers.lairs.find((l) => l.place.id === b.key)!.rank]);
  const [first] = out;
  const eye = { x: first.x, y: first.y };
  first.hurt(1e6);
  expect(keepers.update(eye).map((f) => f.lair.place.id)).toEqual([first.key]);
  expect(keepers.update(eye)).toEqual([]);
  // Những con ở xa thì đã về hang, con vừa gục còn nằm đó một lúc.
  expect(keepers.beasts).toEqual([first]);
});

test('chạy thoát thì nó về hang, đánh động lại thì đầy máu như cũ', () => {
  const place: Place = { ...placeOf('cave', 1), x: 1100, y: 1000 };
  const keepers = new Keepers([place], () => true);
  const me = hero('luyen-khi-10');
  const combat = new Combat(me, () => keepers.beasts);
  const [lair] = keepers.lairs;
  keepers.rouse(lair);
  keepers.beasts[0].hurt(20);
  me.body.x = 1900;
  for (let i = 0; i < 60 * 30 && keepers.beasts.length; i++) {
    combat.update(1 / 60);
    keepers.update(me.body);
  }
  expect([keepers.beasts.length, keepers.isOut(lair)]).toEqual([0, false]);
  keepers.rouse(lair);
  expect(keepers.beasts[0].health).toBe(keepers.beasts[0].maxHealth);
});

test('quét thần thức từ ngoài cửa hang thì biết con bên trong mạnh hay yếu hơn mình', () => {
  const place: Place = { ...placeOf('cave', 1), x: 1060, y: 1000 };
  const { lairs } = new Keepers([place], () => true);
  for (const [stage, kind] of [['luyen-khi-1', 'strong'], ['luyen-khi-6', 'even'], ['truc-co-3', 'weak']] as const) {
    const [me, scan] = [hero(stage), new Scan()];
    expect(me.scan(), stage).toBe(true);
    for (let i = 0; i < 120; i++) {
      me.update(1 / 60);
      scan.update(1 / 60, me, [], [], lairs);
    }
    expect(scan.marks.get(lairs[0])?.kind, stage).toBe(kind);
    scan.update(1 / 60, me, [], [], []);
    expect(scan.marks.size).toBe(0);
  }
});

test('tin đồn: chỉ về chỗ chưa thấy và không quá sức, nhiều nhất ba tin, tải lại trang không đổi', () => {
  const tell = (seen: (p: Place) => boolean) => {
    const me = hero('luyen-khi-5');
    const heard = Array.from({ length: 60 }, (_, year) => hearOf(me, places, year, seen)).filter((p) => p !== undefined);
    return { me, heard };
  };
  const { me, heard } = tell(() => false);
  expect(heard.length).toBe(3);
  expect(heard.every((p) => p.rank === 1)).toBe(true);
  expect(tell(() => false).heard).toEqual(heard);
  expect(me.fortunes.told.map((t) => t.id)).toEqual(heard.map((p) => p.id).reverse());
  expect(tell(() => true).heard).toEqual([]);
  // Đã tìm ra thì tin cũ được bỏ đi.
  hearOf(me, places, 99, (p) => p.id === heard[0].id);
  expect(me.fortunes.told.some((t) => t.id === heard[0].id)).toBe(false);
  for (const p of places) {
    const words = describeHearsay(p, home, map.regions);
    expect(words).toContain('Làng Thanh Thạch');
    for (const site of map.sites) if (site !== home) expect(words, p.id).not.toContain(site.name);
  }
});

test('sổ cơ duyên có trong bản lưu; bản 24 được nguyên cả bản đồ; sổ hỏng thì báo', () => {
  const me = hero('luyen-khi-5');
  grant(me, placeOf('grave', 1), 'honour');
  me.fortunes.told.push({ id: placeOf('tree', 1).id, at: 3 });
  const exploration = () => new Exploration(4000, 3200);
  const text = writeSave(me, exploration(), { slain: {}, picked: {}, trade: { year: 0, bought: {} } });
  const later = hero('luyen-khi-5');
  applySave(readSave(text), later, exploration(), () => true);
  expect(later.fortunes).toEqual(me.fortunes);
  const { fortunes, ...rest } = JSON.parse(text);
  const old = readSave(JSON.stringify({ ...rest, version: 24 }));
  expect([old.version, old.fortunes]).toEqual([25, { done: {}, tried: {}, told: [], blessed: false }]);
  for (const broken of [null, { ...fortunes, done: { a: 'x' } }, { ...fortunes, told: [{ id: 1, at: 2 }] }, { ...fortunes, blessed: 1 }, { ...fortunes, tried: [] }]) {
    expect(() => readSave(JSON.stringify({ ...rest, fortunes: broken }))).toThrow();
  }
});
