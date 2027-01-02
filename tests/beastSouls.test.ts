import { expect, test } from 'vitest';
import { BEAST_SOULS, CYCLE, ELEMENTS, elementById, OVERCOME, overcomes, readSoul, soulId, type ElementId, type SoulGrade } from '../src/sim/beastSouls.ts';
import { Beast } from '../src/sim/beast.ts';
import { BOSSES } from '../src/sim/bosses.ts';
import { Character } from '../src/sim/character.ts';
import { Combat } from '../src/sim/combat.ts';
import { stageById } from '../src/sim/cultivation.ts';
import { Cultivator } from '../src/sim/cultivator.ts';
import { Exploration } from '../src/sim/exploration.ts';
import { itemById } from '../src/sim/items.ts';
import { Navigator } from '../src/sim/navigator.ts';
import { ROOTS, rootById } from '../src/sim/origins.ts';
import { applySave, readSave, writeSave } from '../src/sim/saveGame.ts';
import { rollLoot, SPECIES } from '../src/sim/species.ts';
import { SpiritSense } from '../src/sim/spiritSense.ts';
import { techniqueById } from '../src/sim/techniques.ts';

const ALL = ELEMENTS.map((e) => e.id);

function hero(stage: string, root = 'tap'): Cultivator {
  const body = new Character({ x: 1000, y: 1000 }, new Navigator(4000, 3200, () => 1), () => 1);
  const identity = { name: 'Thử', origin: 'Làng', age: 16, root: rootById(root), stats: { bone: 10, wit: 10, soul: 10, agility: 10 } };
  const me = new Cultivator(identity, stageById(stage), body, new SpiritSense(stageById(stage)), () => ({ key: 'spirit-land', qi: 4 }));
  me.learn(techniqueById('truong-thanh'));
  me.take('flying-sword');
  me.equip('flying-sword');
  return me;
}

/** Khảm mỗi hệ một viên vào món đang cầm. */
function adorn(me: Cultivator, elements: readonly ElementId[], grade: SoulGrade = 3): Cultivator {
  for (const id of elements) {
    me.take(soulId(id, grade));
    me.inlay(me.treasure!.id, soulId(id, grade));
  }
  return me;
}

const measure = (me: Cultivator) => ({ health: me.maxHealth, mana: me.maxMana, attack: me.attackPower, treasure: me.treasurePower / me.attackPower });

test('năm hệ khắc nhau thành một vòng kín', () => {
  let id: ElementId = 'kim';
  const seen = ALL.map(() => (id = elementById(id).beats));
  expect(new Set(seen).size).toBe(5);
  expect(id).toBe('kim');
  expect(overcomes('kim', 'moc')).toBe(true);
  expect(overcomes('moc', 'kim')).toBe(false);
  expect([overcomes(undefined, 'moc'), overcomes('kim', undefined)]).toEqual([false, false]);
});

test('hệ nào cũng có yêu thú dễ và yêu thú khó, hệ nào cũng có boss', () => {
  for (const id of ALL) {
    const grades = SPECIES.filter((s) => s.soul?.element === id).map((s) => s.soul!.grade);
    expect(grades, id).toEqual(expect.arrayContaining([1, 2]));
    expect(BOSSES.some((b) => b.element === id), id).toBe(true);
  }
});

test('con đầu đàn chắc chắn rơi thú hồn, con thường thì tuỳ lúc', () => {
  for (const s of SPECIES) {
    const has = (random: number, chief: boolean) => rollLoot(s, () => random, chief).some((i) => readSoul(i));
    expect([has(0, false), has(0.99, false), has(0.99, true)], s.id).toEqual([!!s.soul, false, !!s.soul]);
  }
});

test('mỗi viên tăng đúng thứ của nó, và chữ mô tả khớp với số thật', () => {
  const grown: Record<ElementId, string> = { kim: 'treasure', thuy: 'mana', moc: '', hoa: 'attack', tho: 'health' };
  const plain = measure(hero('nguyen-anh-10'));
  for (const id of ALL) {
    const after = measure(adorn(hero('nguyen-anh-10'), [id]));
    const changed = (Object.keys(plain) as (keyof typeof plain)[]).filter((k) => Math.abs(after[k] / plain[k] - 1) > 0.001);
    expect(changed.join(), id).toBe(grown[id]);
    const shown = Number(/\+(\d+)%/.exec(itemById(soulId(id, 3)).description)![1]);
    for (const k of changed) expect((after[k] / plain[k] - 1) * 100, id).toBeCloseTo(shown, 0);
  }
});

test('hồn hệ Mộc làm khí huyết hồi nhanh hơn', () => {
  const healed = (me: Cultivator) => {
    me.health = 10;
    me.update(1);
    return me.health - 10;
  };
  expect(healed(adorn(hero('nguyen-anh-1'), ['moc'])) / healed(hero('nguyen-anh-1'))).toBeCloseTo(1.2, 5);
});

test('Luyện Khí chưa khảm được, Tạp linh căn được hai, ba, năm viên', () => {
  const held = (stage: string) => adorn(hero(stage), ALL).elements.length;
  expect(['luyen-khi-10', 'truc-co-1', 'kim-dan-1', 'nguyen-anh-1'].map(held)).toEqual([0, 2, 3, 5]);
  const me = hero('truc-co-1');
  adorn(me, ['kim', 'moc']);
  me.take(soulId('hoa', 1));
  expect(me.inlayBlock('flying-sword', soulId('hoa', 1))).toBe('full');
});

test('Thiên linh căn chỉ khảm một viên đúng hệ, sức gấp đôi, và đòn luôn mang hệ của mình', () => {
  for (const { id, heavenly } of ROOTS.filter((r) => r.heavenly)) {
    const me = hero('nguyen-anh-1', id);
    expect([heavenly, me.strikeElement]).toEqual([true, id]);
    adorn(me, ALL);
    expect(me.elements).toEqual([id]);
    expect(me.inlayBlock('flying-sword', soulId(ALL.find((e) => e !== id)!, 3))).toBe('alien');
  }
  const plain = hero('nguyen-anh-1', 'hoa');
  expect(adorn(hero('nguyen-anh-1', 'hoa'), ['hoa']).attackPower / plain.attackPower).toBeCloseTo(1.16, 5);
});

test('khảm viên tốt hơn thì viên cũ về túi, tháo ra không mất, viên kém hơn thì không khảm đè', () => {
  const me = adorn(hero('truc-co-1'), ['hoa'], 1);
  adorn(me, ['hoa'], 2);
  expect([me.settings['flying-sword']!.souls.hoa, me.bag[soulId('hoa', 1)], me.bag[soulId('hoa', 2)]]).toEqual([2, 1, 0]);
  expect(me.inlayBlock('flying-sword', soulId('hoa', 1))).toBe('better');
  expect(me.pry('flying-sword', 'hoa')).toBe(true);
  expect([me.elements, me.bag[soulId('hoa', 2)], me.strikeElement]).toEqual([[], 1, undefined]);
  expect(me.pry('flying-sword', 'hoa')).toBe(false);
});

test('chỉ món đang cầm có tác dụng, đổi món thì phần khí huyết đang có giữ nguyên', () => {
  const me = adorn(hero('nguyen-anh-1'), ['tho', 'thuy']);
  const strong = me.maxHealth;
  me.health = strong / 2;
  me.mana = me.maxMana / 4;
  me.take('wind-fan');
  me.equip('wind-fan');
  expect(me.maxHealth).toBeLessThan(strong);
  expect([me.health / me.maxHealth, me.mana / me.maxMana]).toEqual([0.5, 0.25]);
  me.equip('flying-sword');
  expect([me.maxHealth, me.health / me.maxHealth]).toEqual([strong, 0.5]);
});

test('Tạp linh căn chọn viên làm chủ để đổi hệ của đòn', () => {
  const me = adorn(hero('kim-dan-1'), ['kim', 'hoa']);
  expect(me.strikeElement).toBe('kim');
  expect(me.setLead('flying-sword', 'hoa')).toBe(true);
  expect(me.strikeElement).toBe('hoa');
  expect(me.setLead('flying-sword', 'tho')).toBe(false);
  me.pry('flying-sword', 'hoa');
  expect(me.strikeElement).toBe('kim');
});

test('đủ năm hệ thì Ngũ Hành Luân Chuyển: đánh mạnh hơn, chịu ít hơn', () => {
  const four = adorn(hero('nguyen-anh-1'), ['kim', 'moc', 'thuy', 'hoa']);
  const five = adorn(hero('nguyen-anh-1'), ALL);
  expect([four.cycling, five.cycling]).toEqual([false, true]);
  expect(five.attackPower / four.attackPower).toBeCloseTo((1.08 + CYCLE.attack) / 1.08, 5);
  expect(five.takeHit(100) / four.takeHit(100)).toBeCloseTo(1 - CYCLE.armor, 5);
});

test('lùi cảnh giới thì viên thừa nằm yên chứ không mất, viên làm chủ vẫn dùng được', () => {
  const me = adorn(hero('nguyen-anh-1'), ALL);
  me.setLead('flying-sword', 'tho');
  me.setStage(stageById('kim-dan-8'));
  expect([me.elements.length, me.elements[0], me.cycling]).toEqual([3, 'tho', false]);
  expect(Object.keys(me.settings['flying-sword']!.souls)).toHaveLength(5);
  me.setStage(stageById('nguyen-anh-1'));
  expect(me.cycling).toBe(true);
});

test('ba viên cùng loại ghép thành một viên cấp cao hơn, tới cấp 3 là hết', () => {
  const me = hero('luyen-khi-1');
  me.take(soulId('kim', 1), 2);
  expect(me.merge(soulId('kim', 1))).toBe(undefined);
  me.take(soulId('kim', 1), 7);
  for (let i = 0; i < 3; i++) expect(me.merge(soulId('kim', 1))).toBe(soulId('kim', 2));
  expect(me.merge(soulId('kim', 2))).toBe(soulId('kim', 3));
  expect(BEAST_SOULS.map((s) => me.bag[s.id] ?? 0).reduce((a, b) => a + b)).toBe(1);
  me.take(soulId('kim', 3), 5);
  expect(me.merge(soulId('kim', 3))).toBe(undefined);
  const mortal = hero('pham-nhan');
  mortal.take(soulId('kim', 1), 3);
  expect(mortal.canMerge(soulId('kim', 1))).toBe(false);
});

test('đánh trúng hệ mình khắc thì mạnh thêm, đánh hệ khác thì như thường', () => {
  const blow = (lead: ElementId | undefined, id: 'snake' | 'wolf' | 'bear') => {
    const me = hero('truc-co-1');
    if (lead) adorn(me, [lead], 1);
    const beast = new Beast({ ...SPECIES.find((s) => s.id === id)!, health: 9999 }, 'thu', { x: 1020, y: 1000 }, 0, () => true);
    const combat = new Combat(me, () => [beast]);
    combat.attack();
    for (let i = 0; i < 60; i++) {
      me.update(1 / 60);
      combat.update(1 / 60);
    }
    const hit = combat.effects.find((e) => e.kind === 'hit') as { amount: number; keen?: boolean };
    return { share: hit.amount / me.attackPower, keen: !!hit.keen };
  };
  // Rắn hệ Mộc bị Kim khắc.
  expect(blow('kim', 'snake').share).toBeCloseTo(1 + OVERCOME, 5);
  expect(blow('kim', 'snake').keen).toBe(true);
  expect(blow('kim', 'wolf')).toEqual({ share: expect.closeTo(1, 5), keen: false });
  expect(blow('tho', 'snake').share).toBeCloseTo(1, 5);
  expect(blow(undefined, 'snake').share).toBeCloseTo(1, 5);
  expect(blow('moc', 'bear').keen).toBe(true);
});

test('dung luyện thì thú hồn sang món mới, viên khảm sẵn ở món mới về túi', () => {
  const me = adorn(hero('kim-dan-1'), ['kim', 'hoa']);
  me.setLead('flying-sword', 'hoa');
  me.natal = { id: 'flying-sword', nurture: 0 };
  me.take('mountain-seal');
  me.take(soulId('tho', 1));
  me.inlay('mountain-seal', soulId('tho', 1));
  me.take('core-top', 9);
  me.take('demon-horn', 9);
  me.take('core-high', 9);
  me.mana = me.maxMana;
  expect([me.forgeBlock('mountain-seal'), me.startForge('mountain-seal', () => 0.5)]).toEqual([undefined, true]);
  while (me.forge) {
    const { forge } = me;
    for (let i = 0; i < 2000 && Math.abs(forge.heat - forge.zone - forge.width / 2) > 0.03; i++) me.update(1 / 120);
    me.temper();
  }
  expect(me.natal?.id).toBe('mountain-seal');
  expect(me.settings).toEqual({ 'mountain-seal': { souls: { kim: 3, hoa: 3 }, lead: 'hoa' } });
  expect([me.bag[soulId('tho', 1)], me.strikeElement]).toEqual([1, 'hoa']);
});

const land = { slain: {}, picked: {}, trade: { year: 0, bought: {} } };

test('lưu rồi đọc lại thì thú hồn và khí huyết còn nguyên, bản 19 chưa có thú hồn', () => {
  const me = adorn(hero('nguyen-anh-1'), ALL);
  me.setLead('flying-sword', 'thuy');
  me.health = me.maxHealth;
  me.mana = me.maxMana;
  const exploration = new Exploration(4000, 3200);
  const text = writeSave(me, exploration, land);
  const load = (change: object) => {
    const after = hero('pham-nhan');
    applySave(readSave(JSON.stringify({ ...JSON.parse(text), ...change })), after, exploration, () => true);
    return after;
  };
  const after = load({});
  expect([after.settings, after.health, after.mana, after.strikeElement]).toEqual([me.settings, me.maxHealth, me.maxMana, 'thuy']);
  expect(load({ version: 19, settings: undefined }).settings).toEqual({});
  for (const settings of [undefined, { sword: { souls: {} } }, { 'flying-sword': { souls: { bang: 1 } } }, { 'flying-sword': { souls: { kim: 4 } } }, { 'flying-sword': { souls: { kim: 1 }, lead: 'hoa' } }]) {
    expect(() => load({ settings }), JSON.stringify(settings)).toThrow('Thú hồn');
  }
});
