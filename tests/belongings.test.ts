import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { expect, test } from 'vitest';
import { BOSSES } from '../src/sim/bosses.ts';
import { Character } from '../src/sim/character.ts';
import { Combat, type Target } from '../src/sim/combat.ts';
import { stageById } from '../src/sim/cultivation.ts';
import { Cultivator } from '../src/sim/cultivator.ts';
import { Exploration } from '../src/sim/exploration.ts';
import { GEAR, GEAR_SLOTS, isOutfit, relicOf, VIRTUES } from '../src/sim/gear.ts';
import { itemById } from '../src/sim/items.ts';
import { Market, MERCHANTS, PAYS } from '../src/sim/market.ts';
import { Navigator } from '../src/sim/navigator.ts';
import { POOR_ROOT } from '../src/sim/origins.ts';
import { adopt, buyable, feed, FODDER, GROWTH, isGrown, isPet, PET_TOP, petCap, petDesign, PETS, petShare, rear, TAMER } from '../src/sim/pet.ts';
import { applySave, readSave, writeSave } from '../src/sim/saveGame.ts';
import { SpiritSense } from '../src/sim/spiritSense.ts';
import { WorldMap } from '../src/world/map.ts';

const open = new Navigator(4000, 4000, () => 1);
function hero(stage: string): Cultivator {
  const me = new Cultivator({ name: 'Thử', origin: 'Làng', age: 16, root: POOR_ROOT, stats: { bone: 10, wit: 10, soul: 10, agility: 10 } }, stageById(stage), new Character({ x: 2000, y: 2000 }, open, () => 1), new SpiritSense(stageById(stage)), () => ({ key: 'grassland', qi: 1 }));
  me.health = me.maxHealth;
  me.mana = me.maxMana;
  return me;
}

/** Một bao cát biết đau; shoves, blows để xem linh thú và trang bị làm gì nó. */
type Sack = Target & { health: number; down: boolean; taken: number[]; dazes: number };
function dummy(x: number, more: Partial<Target> = {}): Sack {
  const sack = {
    x, y: 2000, name: 'Bao cát', health: 1e6, maxHealth: 1e6, lethal: true, down: false, girth: 10, height: 24, threat: 0, alarm: 0, bound: 0, taken: [], dazes: 0,
    hurt(this: Sack, amount: number) {
      const dealt = Math.min(this.health, amount);
      this.health -= dealt;
      this.down = this.health <= 0;
      this.taken.push(dealt);
      return dealt;
    },
    shove(this: Sack, _dx: number, _dy: number, daze: number) {
      if (daze) this.dazes++;
    },
    update: () => undefined,
    ...more,
  };
  return sack as unknown as Sack;
}
const run = (combat: Combat, me: Cultivator, seconds: number) => {
  for (let t = 0; t < seconds; t += 1 / 30) {
    me.update(1 / 30);
    combat.update(1 / 30);
  }
};

test('nhận nuôi: phàm nhân không được, thiếu linh thạch không được, mỗi người một con', () => {
  const [wolf, fox] = PETS;
  const me = hero('pham-nhan');
  me.stones = 1000;
  expect(buyable(me, wolf)).toBe('mortal');
  me.setStage(stageById('luyen-khi-1'));
  me.stones = wolf.price - 1;
  expect(buyable(me, wolf)).toBe('poor');
  me.stones = 1000;
  expect(adopt(me, wolf)).toBe(true);
  expect([me.stones, me.pet?.level, me.pet?.out]).toEqual([1000 - wolf.price, 1, true]);
  expect(buyable(me, fox)).toBe('raising');
});

test('linh thú lớn theo năm và yêu đan, nhưng không vượt cảnh giới của chủ', () => {
  const me = hero('luyen-khi-9');
  me.keepPet({ kind: 'wolf', level: 1, growth: 0, out: true });
  me.take('core-top', 30);
  expect(petCap(me.stage)).toBe(1);
  expect(feed(me, 'core-top')).toBe(true);
  expect(feed(me, 'core-top')).toBe(true);
  // Đủ rồi thì không ăn nữa, khỏi phí yêu đan.
  expect([me.pet!.level, me.pet!.growth, isGrown(me.pet!, me.stage), feed(me, 'core-top'), me.bag['core-top']]).toEqual([1, GROWTH[0], true, false, 28]);
  me.setStage(stageById('nguyen-anh-1'));
  while (!isGrown(me.pet!, me.stage)) expect(feed(me, 'core-top')).toBe(true);
  expect(me.pet!.level).toBe(PET_TOP);
  expect(me.bag['core-top']).toBeGreaterThan(5);
  const young = { kind: 'fox' as const, level: 1, growth: 0, out: true };
  expect(rear(young, GROWTH[0] + GROWTH[1] + 3, stageById('kim-dan-1'))).toBe(true);
  expect(young).toMatchObject({ level: 3, growth: 3 });
  expect(Object.keys(FODDER)).toHaveLength(4);
});

test('linh thú chỉ cắn kẻ đang đánh nhau với chủ; kẻ không gây sự thì nó mặc kệ', () => {
  const me = hero('truc-co-5');
  me.keepPet({ kind: 'wolf', level: 2, growth: 0, out: true });
  const calm = dummy(2060);
  const combat = new Combat(me, () => [calm]);
  run(combat, me, 3);
  expect(combat.pets.companion).toBeDefined();
  expect(calm.taken).toHaveLength(0);
  combat.pets.sic(calm);
  run(combat, me, 5);
  expect(calm.taken.length).toBeGreaterThan(2);
  const share = me.attackPower * petShare(me.pet!);
  expect(Math.min(...calm.taken)).toBeCloseTo(share, 5);
  // Chủ thôi đánh thì một lúc sau nó cũng thôi.
  run(combat, me, 4);
  const count = calm.taken.length;
  run(combat, me, 6);
  expect(calm.taken.length).toBe(count);
});

test('ngón riêng của từng con; cất đi hay đang bay thì nó không có mặt; không xen vào luận bàn', () => {
  for (const { kind, trick, every } of PETS) {
    const me = hero('kim-dan-5');
    me.keepPet({ kind, level: 3, growth: 0, out: true });
    const [foe, beside] = [dummy(2050), dummy(2060)];
    const combat = new Combat(me, () => [foe, beside]);
    run(combat, me, 0.1);
    for (let t = 0; t < every + 3; t++) {
      combat.pets.sic(foe);
      run(combat, me, 1);
    }
    const best = Math.max(...foe.taken) / (me.attackPower * petShare(me.pet!));
    if (trick === 'rend') expect(best).toBeCloseTo(3, 5);
    if (trick === 'maul') expect(foe.dazes).toBeGreaterThan(0);
    if (trick === 'chill') expect(combat.burdens.size + Number(best > 0)).toBeGreaterThan(0);
    expect(beside.taken.length > 0).toBe(trick === 'swoop');
    me.callPet(false);
    run(combat, me, 0.1);
    expect(combat.pets.companion).toBeUndefined();
  }
  const me = hero('kim-dan-5');
  me.keepPet({ kind: 'bear', level: 3, growth: 0, out: true });
  const rival = dummy(2050, { sparring: true });
  const combat = new Combat(me, () => [rival]);
  run(combat, me, 0.1);
  combat.pets.sic(rival);
  run(combat, me, 4);
  expect(rival.taken).toHaveLength(0);
  me.takeOff();
  run(combat, me, 0.1);
  expect([me.flying, combat.pets.companion]).toEqual([true, undefined]);
});

test('Xích Vũ Ưng làm thần thức xa hơn, chỉ khi được gọi ra', () => {
  const me = hero('truc-co-1');
  const before = me.sense.multiplier;
  me.keepPet({ kind: 'eagle', level: 1, growth: 0, out: true });
  expect(me.sense.multiplier / before).toBeCloseTo(1 + petDesign('eagle').sight!, 5);
  me.callPet(false);
  expect(me.sense.multiplier).toBeCloseTo(before, 5);
});

test('người bán linh thú đứng ở chỗ đi tới được', () => {
  const file = (name: string) => readFileSync(new URL(`../public/map/${name}`, import.meta.url));
  const map = new WorldMap(JSON.parse(file('map.json').toString()), inflateSync(file('biomes.bin')));
  const site = map.sites.find((s) => s.id === TAMER.site)!;
  const at = { x: site.x + TAMER.dx, y: site.y + TAMER.dy };
  const navigator = new Navigator(map.width, map.height, (x, y, size) => map.areaCost(x, y, size));
  const { end } = navigator.findRoute({ x: site.x, y: site.y + 260 }, { x: at.x - 18, y: at.y + 4 });
  expect(Math.hypot(end.x - at.x, end.y - at.y)).toBeLessThan(30);
  for (const { dx, dy } of TAMER.cubs) expect(map.moveCostAt(site.x + dx, site.y + dy)).toBeGreaterThan(0);
});

test('mỗi loại trang bị mặc một món; chưa đủ cảnh giới thì không mặc được; mặc hay cởi vẫn giữ phần khí huyết', () => {
  const me = hero('truc-co-5');
  const [health, attack] = [me.maxHealth, me.attackPower];
  me.health = health / 2;
  for (const { id } of GEAR) me.take(id);
  expect(me.wearGear('turtle-armour')).toBe(false);
  expect(me.wearGear('vine-armour')).toBe(true);
  expect(me.maxHealth / health).toBeCloseTo(1.08, 2);
  expect(me.health / me.maxHealth).toBeCloseTo(0.5, 5);
  me.wearGear('copper-ring');
  expect(me.attackPower / attack).toBeCloseTo(1.04, 5);
  me.wearGear('blood-fang');
  expect(me.outfit).toEqual({ armour: 'vine-armour', ring: 'blood-fang' });
  me.wearGear('vine-armour');
  expect([me.maxHealth, me.outfit.armour]).toEqual([health, undefined]);
  // Rơi xuống dưới cảnh giới đòi hỏi thì món đó nằm yên, không mất.
  me.wearGear('blood-fang');
  me.wearGear('blood-fang');
  me.setStage(stageById('luyen-khi-10'));
  expect([me.hasVirtue('execute'), me.outfit.ring]).toEqual([false, 'blood-fang']);
});

test('linh tính của thần khí', () => {
  const armed = (id: (typeof GEAR)[number]['id']) => {
    const me = hero('nguyen-anh-5');
    me.take(id);
    expect(me.wearGear(id)).toBe(true);
    return me;
  };
  // Nha Nguyệt Giới: kẻ sắp gục trúng đòn nặng hơn.
  const hunter = armed('blood-fang');
  const weak = dummy(2030, { health: 2e5 });
  new Combat(hunter, () => [weak]).attack();
  const strong = dummy(2030);
  const hit = (me: Cultivator, foe: ReturnType<typeof dummy>) => {
    const combat = new Combat(me, () => [foe]);
    combat.attack();
    run(combat, me, 0.5);
    return foe.taken[0];
  };
  expect(hit(hunter, weak) / hit(armed('blood-fang'), strong)).toBeCloseTo(1 + VIRTUES.execute.more, 5);
  // Bích Thiềm Bội: hạ được thì hồi máu.
  const drinker = armed('toad-jade');
  drinker.health = drinker.maxHealth / 2;
  hit(drinker, dummy(2030, { health: 1 }));
  expect(drinker.health / drinker.maxHealth).toBeGreaterThan(0.5 + VIRTUES.siphon.share - 0.001);
  // Thạch Khôi Giáp: còn ít máu thì chịu đòn nhẹ hơn.
  const wall = armed('stone-armour');
  const full = wall.takeHit(50);
  wall.health = wall.maxHealth * 0.3;
  expect(wall.takeHit(50) / full).toBeCloseTo(1 - VIRTUES.bulwark.less, 5);
});

test('boss nào cũng giữ một thần khí; món thường đều có chỗ bán; không món nào bán lại được', () => {
  expect(new Set(BOSSES.map((b) => relicOf(b.id))).size).toBe(BOSSES.length);
  const sold = new Set(MERCHANTS.flatMap((m) => m.sells).map((o) => o.item));
  for (const { id, boss, slot } of GEAR) {
    expect(sold.has(id), id).toBe(boss === undefined);
    expect(PAYS[id]).toBeUndefined();
    expect(itemById(id).description).toMatch(/Cần (Trúc Cơ|Kim Đan|Nguyên Anh)\.$/);
    expect(GEAR_SLOTS.some((s) => s.id === slot)).toBe(true);
  }
  const me = hero('truc-co-1');
  me.stones = 1000;
  const offer = MERCHANTS.flatMap((m) => m.sells).find((o) => o.item === 'dew-jade')!;
  const market = new Market();
  expect(market.buy(me, offer)).toBe(true);
  expect(market.buyBlock(me, offer)).toBe('owned');
});

test('linh thú và trang bị có trong bản lưu; bản 27 chưa có; bản lạ thì báo hỏng', () => {
  const me = hero('kim-dan-1');
  me.keepPet({ kind: 'fox', level: 2, growth: 7.5, out: false });
  me.take('sun-ring');
  me.wearGear('sun-ring');
  const text = writeSave(me, new Exploration(4000, 4000), { slain: {}, picked: {}, trade: { year: 0, bought: {} } });
  const later = hero('kim-dan-1');
  applySave(readSave(text), later, new Exploration(4000, 4000), () => true);
  expect([later.pet, later.outfit, later.attackPower]).toEqual([me.pet, { ring: 'sun-ring' }, me.attackPower]);
  const { pet, outfit, ...rest } = JSON.parse(text);
  expect(readSave(JSON.stringify({ ...rest, version: 27, bounties: { year: 0, gone: [], job: null } }))).toMatchObject({ pet: null, outfit: {} });
  expect([isPet({ ...pet, kind: 'dragon' }), isPet({ ...pet, level: 9 }), isPet(undefined), isOutfit(undefined), isOutfit({ jade: 'sun-ring' })]).toEqual([false, false, false, false, false]);
  expect(() => readSave(JSON.stringify({ ...rest, pet, outfit: { ring: 'vine-armour' } }))).toThrow();
});
