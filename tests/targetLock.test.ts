import { expect, test } from 'vitest';
import { Beast } from '../src/sim/beast.ts';
import { Character } from '../src/sim/character.ts';
import { Combat } from '../src/sim/combat.ts';
import { stageById } from '../src/sim/cultivation.ts';
import { Cultivator } from '../src/sim/cultivator.ts';
import { Navigator } from '../src/sim/navigator.ts';
import { POOR_ROOT } from '../src/sim/origins.ts';
import { SPECIES } from '../src/sim/species.ts';
import { SpiritSense } from '../src/sim/spiritSense.ts';
import { techniqueById } from '../src/sim/techniques.ts';
import { TrainingDummy } from '../src/sim/trainingDummy.ts';

/** Người ở (1000, 1000); mỗi cọc gỗ cách một quãng. blocked là chỗ không đứng được. */
function arena(at: [number, number][], { technique = 'xich-viem', stage = 'luyen-khi-7', blocked = (_x: number, _y: number): boolean => false } = {}) {
  const navigator = new Navigator(4000, 3200, (x, y, size) => (blocked(x + size / 2, y + size / 2) ? 0 : 1));
  const body = new Character({ x: 1000, y: 1000 }, navigator, (x, y) => (blocked(x, y) ? 0 : 1));
  const identity = { name: 'Thử', origin: 'Làng', age: 16, root: POOR_ROOT, stats: { bone: 10, wit: 10, soul: 10, agility: 10 } };
  const me = new Cultivator(identity, stageById(stage), body, new SpiritSense(stageById(stage)), () => ({ key: 'grassland', qi: 1 }));
  me.learn(techniqueById(technique));
  me.mana = me.maxMana;
  const dummies = at.map(([x, y]) => new TrainingDummy({ x: 1000 + x, y: 1000 + y }));
  const targets: (TrainingDummy | Beast)[] = [...dummies];
  const combat = new Combat(me, () => targets);
  const run = (seconds: number, each = () => {}) => {
    for (let t = 0; t < seconds * 60; t++) {
      each();
      me.update(1 / 60);
      combat.update(1 / 60);
    }
  };
  return { me, body, dummies, targets, combat, run };
}

test('bấm đánh thì khoá kẻ gần nhất, tự bước tới, quay mặt và chém đúng một nhát', () => {
  const { me, body, dummies, combat, run } = arena([[-60, 30], [75, 0]]);
  combat.press();
  expect([combat.lock.target, combat.lock.chasing]).toEqual([dummies[0], true]);
  run(4);
  expect(dummies.map((d) => d.maxHealth - d.health)).toEqual([me.attackPower, 0]);
  expect([body.facingLeft, body.destination, combat.lock.chasing]).toEqual([true, undefined, false]);
});

test('quanh đây không có ai thì chém vào không khí, không chạy đi đâu', () => {
  const { body, combat, run } = arena([[120, 0]]);
  combat.press();
  expect(combat.lock.target).toBeUndefined();
  expect(body.swinging).toBeGreaterThan(0);
  run(1);
  expect(body.x).toBe(1000);
});

test('đuổi kịp yêu thú đang chạy và chém trúng', () => {
  const { me, combat, targets, run } = arena([]);
  const wolf = new Beast(SPECIES.find((s) => s.id === 'wolf')!, 'thu', { x: 1060, y: 1040 }, 0, () => true);
  targets.push(wolf);
  combat.press();
  run(4);
  expect(wolf.maxHealth - wolf.health).toBeGreaterThanOrEqual(me.attackPower);
});

test('ra lệnh khác giữa đường là thôi áp sát, nhưng đi chỗ khác vẫn giữ khoá', () => {
  const { me, body, dummies, combat, run } = arena([[70, 0]]);
  combat.press();
  run(0.2);
  me.walkTo({ x: 950, y: 1000 });
  run(3);
  expect([body.x, dummies[0].health, combat.lock.target]).toEqual([950, 60, dummies[0]]);
  // Đứng lại thì quay mặt về kẻ đang khoá.
  expect(body.facingLeft).toBe(false);
  combat.press();
  run(0.2);
  me.setGuard(true);
  run(2);
  expect([me.guarding, combat.lock.chasing, dummies[0].health]).toEqual([true, false, 60]);
  // Đang đỡ thì bấm đánh không làm hạ thế đỡ.
  combat.press();
  expect([me.guarding, combat.lock.chasing]).toEqual([true, false]);
});

test('mục tiêu gục, biến mất, khuất khỏi thần thức hay mình bỏ mạng thì mất khoá', () => {
  const held = (change: (a: ReturnType<typeof arena>) => void) => {
    const a = arena([[60, 0]]);
    a.combat.lock.hold(a.dummies[0]);
    a.run(0.1);
    expect(a.combat.lock.target).toBe(a.dummies[0]);
    change(a);
    a.run(0.1);
    return a.combat.lock.target;
  };
  expect(held((a) => a.dummies[0].hurt(999))).toBeUndefined();
  expect(held((a) => (a.targets.length = 0))).toBeUndefined();
  expect(held((a) => (a.body.x = 3000))).toBeUndefined();
  expect(held((a) => a.me.takeHit(1e9))).toBeUndefined();
});

test('kẻ đang khoá đứng trong chỗ bị chặn một bên thì sang bên kia; bị chặn cả hai thì thôi', () => {
  const left = arena([[60, 0]], { blocked: (x, y) => x > 1016 && x < 1056 && Math.abs(y - 1000) < 24 });
  left.combat.press();
  let lowest = 60;
  // Cọc tự hồi sau vài giây nên phải ghi lại lúc thấp nhất.
  left.run(8, () => (lowest = Math.min(lowest, left.dummies[0].health)));
  expect(lowest).toBeLessThan(60);
  const shut = arena([[60, 0]], { blocked: (x, y) => Math.hypot(x - 1060, y - 1000) < 48 });
  shut.combat.press();
  lowest = 60;
  shut.run(10, () => (lowest = Math.min(lowest, shut.dummies[0].health)));
  expect([lowest, shut.combat.lock.chasing]).toEqual([60, false]);
});

test('Hoả Đạn bay về kẻ đang khoá dù con trỏ chỉ nơi khác, và không đuổi theo', () => {
  const { dummies, targets, combat, run } = arena([[50, 90]]);
  combat.lock.hold(dummies[0]);
  expect(combat.useArt('art1', { x: 500, y: 500 })).toBeUndefined();
  run(1);
  expect(dummies[0].health).toBeLessThan(60);
  const moving = arena([[50, 90]]);
  moving.combat.lock.hold(moving.dummies[0]);
  moving.combat.useArt('art1');
  const moved = new TrainingDummy({ x: 1150, y: 1090 });
  moving.targets[0] = moved;
  moving.run(1);
  expect([moved.health, targets.length]).toEqual([60, 1]);
});

test('Phong Bộ không chỉ đâu thì lùi khỏi kẻ đang khoá, Nhất Kích thì lẻn tới rồi mới tốn linh lực', () => {
  const a = arena([[40, 0]], { technique: 'vo-anh' });
  a.combat.lock.hold(a.dummies[0]);
  a.run(0.1);
  expect(a.combat.useArt('art1')).toBeUndefined();
  a.run(0.5);
  expect(a.body.x).toBeLessThan(990);

  const b = arena([[70, 0]], { technique: 'vo-anh' });
  b.me.setHiding(true);
  expect(b.combat.useArt('art3')).toBeUndefined();
  expect([b.combat.cooldowns.art3, b.me.hiding]).toEqual([0, true]);
  b.run(4);
  expect(b.dummies[0].health).toBe(Math.max(0, 60 - b.me.attackPower * 3));
  expect(b.combat.cooldowns.art3).toBeGreaterThan(0);
});
