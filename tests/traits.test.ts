import { expect, test } from 'vitest';
import { Character } from '../src/sim/character.ts';
import { stageById, STAGES } from '../src/sim/cultivation.ts';
import { Cultivator } from '../src/sim/cultivator.ts';
import { Exploration } from '../src/sim/exploration.ts';
import { Navigator } from '../src/sim/navigator.ts';
import { POOR_ROOT } from '../src/sim/origins.ts';
import { applySave, readSave, writeSave } from '../src/sim/saveGame.ts';
import { SpiritSense } from '../src/sim/spiritSense.ts';
import { techniqueById } from '../src/sim/techniques.ts';
import { spentOn, TRAIT_MOST, TRAITS } from '../src/sim/traits.ts';

function hero(stage: string): Cultivator {
  const body = new Character({ x: 1000, y: 1000 }, new Navigator(4000, 3200, () => 1), () => 1);
  const identity = { name: 'Thử', origin: 'Làng', age: 16, root: POOR_ROOT, stats: { bone: 10, wit: 10, soul: 10, agility: 10 } };
  const me = new Cultivator(identity, stageById(stage), body, new SpiritSense(stageById(stage)), () => ({ key: 'spirit-land', qi: 4 }));
  me.learn(techniqueById('truong-thanh'));
  return me;
}

const land = { slain: {}, picked: {}, trade: { year: 0, bought: {} } };
const reload = (me: Cultivator, change: object = {}) => {
  const exploration = new Exploration(4000, 3200);
  const save = readSave(JSON.stringify({ ...JSON.parse(writeSave(me, exploration, land)), ...change }));
  const after = hero('pham-nhan');
  applySave(save, after, exploration, () => true);
  return after;
};

test('mỗi tầng được một điểm, cả đời bốn mươi điểm, không dồn hết vào một chỗ được', () => {
  expect(hero('pham-nhan').traitsLeft).toBe(0);
  expect(hero('pham-nhan').train('might')).toBe(false);
  expect(hero('luyen-khi-1').traitsLeft).toBe(1);
  const me = hero('nguyen-anh-10');
  expect(me.traitsLeft).toBe(40);
  for (let i = 0; i < 50; i++) me.train('might');
  expect([me.traits.might, me.traitsLeft]).toEqual([TRAIT_MOST, 20]);
});

test('ngồi thiền lên tầng thì có thêm điểm', () => {
  const me = hero('luyen-khi-1');
  me.meditate();
  while (me.stage.tier < 3) me.update(1 / 4);
  expect(me.traitsLeft).toBe(3);
});

test('mỗi thuộc tính tăng đúng thứ của nó, không đụng tới tốc độ tu luyện', () => {
  const measure = (me: Cultivator) => ({ health: me.maxHealth, attack: me.attackPower, mana: me.maxMana, sense: me.sense.multiplier, pace: me.body.pace, gain: me.gainPerDay });
  const before = measure(hero('nguyen-anh-10'));
  const grown = { bone: ['health'], might: ['attack'], soul: ['mana', 'sense'], agility: ['pace'] };
  for (const { id, gains } of TRAITS) {
    const me = hero('nguyen-anh-10');
    for (let i = 0; i < 20; i++) me.train(id);
    const after = measure(me);
    const changed = (Object.keys(before) as (keyof typeof before)[]).filter((k) => after[k] !== before[k]);
    expect(changed.sort(), id).toEqual(grown[id]);
    // Chữ trên bảng nhân vật phải khớp với số thật.
    const real = changed.map((k) => Math.round((after[k] / before[k] - 1) * 1000) / 10).sort((a, b) => a - b);
    const shown = gains.map((g) => g.percent * 20).sort((a, b) => a - b);
    real.forEach((v, i) => expect(v, id).toBeCloseTo(shown[i], 0));
  }
});

test('cộng căn cốt không hồi máu, chỉ giữ nguyên phần khí huyết đang có; đã chết thì không cộng được', () => {
  const me = hero('kim-dan-1');
  me.health = me.maxHealth / 2;
  me.train('bone');
  expect(me.health / me.maxHealth).toBeCloseTo(0.5);
  me.health = 0;
  expect(me.train('bone')).toBe(false);
});

test('đột phá hỏng hay dựng lại thân xác rồi leo lại thì không được thêm điểm, cũng không mất điểm đã cộng', () => {
  const me = hero('nguyen-anh-3');
  for (let i = 0; i < 20; i++) me.train('bone');
  expect(me.traitsLeft).toBe(13);
  me.setStage(stageById('kim-dan-8'));
  expect([me.traitsLeft, me.traits.bone]).toEqual([13, 20]);
  me.setStage(stageById('nguyen-anh-3'));
  expect(me.traitsLeft).toBe(13);
  me.setStage(stageById('nguyen-anh-4'));
  expect(me.traitsLeft).toBe(14);
});

test('lưu rồi mở lại thì điểm còn nguyên, kể cả khi đã tụt bậc', () => {
  const me = hero('nguyen-anh-3');
  for (const id of ['bone', 'might', 'might', 'soul', 'agility'] as const) me.train(id);
  me.setStage(stageById('kim-dan-8'));
  me.health = me.maxHealth;
  const after = reload(me);
  expect(after.traits).toEqual({ bone: 1, might: 2, soul: 1, agility: 1 });
  expect([after.traitsLeft, after.summit.id, after.stage.id]).toEqual([28, 'nguyen-anh-3', 'kim-dan-8']);
  expect([after.health, after.sense.multiplier, after.body.pace]).toEqual([me.maxHealth, me.sense.multiplier, me.body.pace]);
});

test('người chơi cũ được bù đủ điểm theo bậc cao nhất từng đạt', () => {
  const after = reload(hero('truc-co-4'), { version: 18, stage: 'truc-co-3', peak: 'truc-co-4', summit: undefined, traits: undefined });
  expect([after.traitsLeft, spentOn(after.traits)]).toEqual([STAGES.indexOf(stageById('truc-co-4')), 0]);
});

test('bản lưu có điểm thuộc tính sai thì báo lỗi', () => {
  const me = hero('luyen-khi-3');
  const none = { bone: 0, might: 0, soul: 0, agility: 0 };
  for (const change of [{ traits: null }, { traits: { ...none, bone: 4 } }, { traits: { ...none, bone: -1 } }, { traits: { ...none, might: 0.5 } }, { traits: { bone: 1 } }, { summit: 'luyen-khi-2' }, { summit: 'khong-co' }]) {
    expect(() => reload(me, change), JSON.stringify(change)).toThrow();
  }
});
