import { expect, test } from 'vitest';
import { soulId } from '../src/sim/beastSouls.ts';
import { Character } from '../src/sim/character.ts';
import { stageById } from '../src/sim/cultivation.ts';
import { Cultivator, type Measures, type Swap } from '../src/sim/cultivator.ts';
import { GEAR, GEAR_SLOTS, VIRTUE_WORDS, VIRTUES } from '../src/sim/gear.ts';
import { itemById } from '../src/sim/items.ts';
import { Navigator } from '../src/sim/navigator.ts';
import { POOR_ROOT } from '../src/sim/origins.ts';
import { SpiritSense } from '../src/sim/spiritSense.ts';
import { TREASURES } from '../src/sim/treasures.ts';

const open = new Navigator(4000, 4000, () => 1);
function hero(stage: string): Cultivator {
  const me = new Cultivator({ name: 'Thử', origin: 'Làng', age: 16, root: POOR_ROOT, stats: { bone: 10, wit: 10, soul: 10, agility: 10 } }, stageById(stage), new Character({ x: 2000, y: 2000 }, open, () => 1), new SpiritSense(stageById(stage)), () => ({ key: 'grassland', qi: 1 }));
  me.health = me.maxHealth;
  me.mana = me.maxMana;
  return me;
}

/** Mọi thứ mà việc xem trước không được đụng tới. */
const standing = (me: Cultivator) => structuredClone({ health: me.health, mana: me.mana, outfit: me.outfit, settings: me.settings, bag: me.bag, treasure: me.treasure?.id, measures: me.measures });

/** Xem trước rồi đổi thật: hai bên phải ra cùng một bộ số. */
function agree(me: Cultivator, swap: Swap, change: () => unknown): Measures {
  const before = standing(me);
  const told = me.foresee(swap);
  expect(standing(me)).toEqual(before);
  change();
  expect(me.measures).toEqual(told);
  return told;
}

test('xem trước trang bị ra đúng chỉ số sau khi mặc, thay và cởi', () => {
  const me = hero('nguyen-anh-5');
  for (const { id } of GEAR) {
    me.take(id);
    const bare = me.measures;
    agree(me, { gear: id }, () => me.wearGear(id));
    expect(me.measures, id).not.toEqual(bare);
  }
  for (const { id } of GEAR_SLOTS) {
    const worn = me.outfit[id]!;
    expect(worn).toBeDefined();
    agree(me, { gear: worn }, () => me.wearGear(worn));
    expect(me.outfit[id]).toBeUndefined();
  }
});

test('xem trước pháp bảo và thú hồn ra đúng chỉ số sau khi đổi', () => {
  const me = hero('nguyen-anh-5');
  for (const { id } of TREASURES) me.take(id);
  for (const element of ['kim', 'thuy', 'moc', 'hoa', 'tho'] as const) for (const grade of [1, 2, 3] as const) me.take(soulId(element, grade));
  agree(me, { treasure: 'flying-sword' }, () => me.equip('flying-sword'));
  const plain = me.measures;
  const told = agree(me, { soul: soulId('tho', 1) }, () => me.inlay('flying-sword', soulId('tho', 1)));
  expect(told.health).toBeGreaterThan(plain.health);
  agree(me, { soul: soulId('tho', 3) }, () => me.inlay('flying-sword', soulId('tho', 3)));
  for (const element of ['kim', 'thuy', 'moc', 'hoa'] as const) agree(me, { soul: soulId(element, 2) }, () => me.inlay('flying-sword', soulId(element, 2)));
  expect(me.cycling).toBe(true);
  expect(me.measures.healing).toBeGreaterThan(0);
  agree(me, { treasure: 'cloud-gourd' }, () => me.equip('cloud-gourd'));
  agree(me, { treasure: 'flying-sword' }, () => me.equip('flying-sword'));
  for (const element of ['kim', 'hoa'] as const) agree(me, { pry: element }, () => me.pry('flying-sword', element));
});

test('thứ chưa dùng được thì xem trước không đổi gì', () => {
  const me = hero('truc-co-2');
  for (const { id } of TREASURES) me.take(id);
  me.equip('flying-sword');
  const now = me.measures;
  const heavy = TREASURES.find((t) => t.grade === 2)!.id;
  expect(me.foresee({ treasure: heavy })).toEqual(now);
  for (const gear of GEAR.filter((g) => me.outranks(g.grade))) expect(me.foresee({ gear: gear.id }), gear.id).toEqual(now);
  // Không có viên đó trong túi thì cũng không hứa hẹn gì.
  expect(me.foresee({ soul: soulId('tho', 1) })).toEqual(now);
  expect(me.settings['flying-sword']).toBeUndefined();
  const mortal = hero('luyen-khi-3');
  expect(mortal.foresee({ soul: soulId('tho', 1) })).toEqual(mortal.measures);
});

test('số hiện ở khung trang bị là số đang chạy trong luật chơi', () => {
  const me = hero('kim-dan-5');
  me.take('turtle-armour');
  me.take('moon-jade');
  me.wearGear('turtle-armour');
  me.wearGear('moon-jade');
  const { armour, recovery } = me.measures;
  expect(armour).toBeCloseTo(0.04);
  expect(recovery).toBeGreaterThan(0);
  expect(me.takeHit(100)).toBeCloseTo(100 * (1 - armour));

  const bare = hero('kim-dan-5');
  const gain = (who: Cultivator) => {
    who.mana = 0;
    who.update(1);
    return who.mana;
  };
  expect(gain(me) / gain(bare)).toBeCloseTo((1 + recovery) / (1 + bare.measures.recovery));
});

test('chữ linh tính tính từ luật và khớp mô tả trong túi đồ', () => {
  const numbers = (text: string) => text.match(/\d+(?:,\d+)?/g) ?? [];
  for (const words of Object.values(VIRTUE_WORDS)) for (const n of numbers(words)) expect(n.length, words).toBeLessThan(4);
  const relics = GEAR.filter((g) => g.virtue);
  expect(new Set(relics.map((g) => g.virtue))).toEqual(new Set(Object.keys(VIRTUES)));
  for (const { id, virtue } of relics) for (const n of numbers(VIRTUE_WORDS[virtue!])) expect(numbers(itemById(id).description), `${id}: ${n}`).toContain(n);
});
