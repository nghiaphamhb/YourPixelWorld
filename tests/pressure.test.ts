import { expect, test } from 'vitest';
import { Beast } from '../src/sim/beast.ts';
import { Character } from '../src/sim/character.ts';
import { Combat, type Target } from '../src/sim/combat.ts';
import { stageById, STAGES } from '../src/sim/cultivation.ts';
import { Cultivator } from '../src/sim/cultivator.ts';
import { createBoss } from '../src/sim/dens.ts';
import { BOSSES } from '../src/sim/bosses.ts';
import { Navigator } from '../src/sim/navigator.ts';
import { POOR_ROOT } from '../src/sim/origins.ts';
import { PRESS, PRESS_RANGE, pressureOn } from '../src/sim/pressure.ts';
import { lockReason } from '../src/sim/skills.ts';
import { SPECIES } from '../src/sim/species.ts';
import { SpiritSense } from '../src/sim/spiritSense.ts';
import { techniqueById } from '../src/sim/techniques.ts';
import { TrainingDummy } from '../src/sim/trainingDummy.ts';

const navigator = new Navigator(4000, 3200, () => 1);
const rankOf = (id: string) => STAGES.findIndex((s) => s.id === id);

function meet(stage: string, make: (x: number, y: number) => Target, away = 100) {
  const body = new Character({ x: 1000, y: 1000 }, navigator, () => 1);
  const identity = { name: 'Thử', origin: 'Làng', age: 30, root: POOR_ROOT, stats: { bone: 10, wit: 10, soul: 10, agility: 10 } };
  const me = new Cultivator(identity, stageById(stage), body, new SpiritSense(stageById(stage)), () => ({ key: 'grassland', qi: 1 }));
  me.learn(techniqueById('truong-thanh'));
  me.health = me.maxHealth;
  me.mana = me.maxMana;
  const foe = make(1000 + away, 1000);
  const combat = new Combat(me, () => [foe]);
  const run = (seconds: number) => {
    for (let t = 0; t < seconds; t += 0.05) {
      combat.update(0.05);
      me.update(0.05);
    }
  };
  return { me, foe, combat, run };
}
const beast = (id: string) => (x: number, y: number) => new Beast(SPECIES.find((s) => s.id === id)!, 'thử', { x, y }, 0, () => true);

test('kém từ ba tầng thì quỵ, kém cả cảnh giới thì lâu hơn, ngang sức thì chậm, hơn từ ba tầng thì phản phệ', () => {
  const mine = rankOf('truc-co-8');
  expect(pressureOn(mine, mine - 3, false)).toEqual({ kind: 'kneel', seconds: 3 });
  expect(pressureOn(mine, rankOf('luyen-khi-9'), false)).toEqual({ kind: 'kneel', seconds: 5 });
  for (const gap of [-2, 0, 2]) expect(pressureOn(mine, mine + gap, false).kind).toBe('weigh');
  for (const rank of [mine + 3, Infinity]) expect(pressureOn(mine, rank, false).kind).toBe('backlash');
  // Boss yếu hơn hẳn cũng chỉ chậm lại, boss mạnh hơn hẳn thì vẫn phản phệ.
  expect(pressureOn(mine, 2, true)).toMatchObject({ kind: 'weigh', pace: 0.8 });
  expect(pressureOn(mine, mine + 3, true).kind).toBe('backlash');
});

test('Trúc Cơ mới dùng được, tốn thần thức chứ không tốn linh lực', () => {
  expect(lockReason('press', meet('luyen-khi-10', beast('wolf')).me)).toBeDefined();
  const { me, combat, foe } = meet('truc-co-5', beast('wolf'));
  const [energy, mana] = [me.sense.energy, me.mana];
  expect(combat.useArt('press')).toBeUndefined();
  expect([energy - me.sense.energy, mana - me.mana, combat.cooldowns.press]).toEqual([PRESS.sense, 0, PRESS.cooldown]);
  expect(combat.lock.target).toBe(foe);
  expect(combat.useArt('press')).toBe('cooldown');
});

test('sói quỵ xuống không nhúc nhích, hết giờ thì lao vào người', () => {
  const { foe, combat, run } = meet('truc-co-5', beast('wolf'));
  combat.useArt('press');
  const { x } = foe;
  run(4.5);
  expect([foe.x, foe.health]).toEqual([x, foe.maxHealth]);
  expect(combat.burdens.size).toBe(1);
  run(1.5);
  expect(foe.x).toBeLessThan(x);
  expect(combat.burdens.size).toBe(0);
});

test('kẻ ngang sức đuổi theo chậm hẳn lại', () => {
  const chase = (pressed: boolean) => {
    const { foe, combat, run } = meet('truc-co-2', beast('fiend'), 130);
    if (pressed) expect(combat.useArt('press')).toBeUndefined();
    else foe.hurt(0);
    const from = foe.x;
    run(0.8);
    return from - foe.x;
  };
  const [free, slow] = [chase(false), chase(true)];
  expect(free).toBeGreaterThan(10);
  expect(slow / free).toBeGreaterThan(0.45);
  expect(slow / free).toBeLessThan(0.65);
});

test('đè kẻ hơn hẳn thì mất máu nhưng không chết, và nó biết có người', () => {
  const { me, foe, combat } = meet('truc-co-1', (x, y) => createBoss(BOSSES.at(-1)!, { x, y }, () => true));
  const before = me.health;
  expect(combat.useArt('press')).toBeUndefined();
  expect(before - me.health).toBeCloseTo(me.maxHealth * 0.12);
  expect([foe.health, combat.burdens.size]).toEqual([foe.maxHealth, 0]);
  me.health = me.maxHealth * 0.05;
  combat.cooldowns.press = 0;
  combat.useArt('press');
  expect(me.health).toBeCloseTo(me.maxHealth * 0.05);
});

test('cọc gỗ, người không gây sự và kẻ ở xa thì không đè được, không mất thần thức', () => {
  const post = meet('truc-co-5', (x, y) => new TrainingDummy({ x, y }));
  const calm = meet('truc-co-5', (x, y) => Object.assign(beast('wolf')(x, y), { peaceful: true }));
  calm.combat.lock.hold(calm.foe);
  const far = meet('truc-co-5', beast('wolf'), PRESS_RANGE + 60);
  far.combat.lock.hold(far.foe);
  expect([post, calm, far].map(({ combat }) => combat.useArt('press'))).toEqual(['no-will', 'peaceful', 'too-far']);
  for (const { me } of [post, calm, far]) expect(me.sense.energy).toBe(100);
});
