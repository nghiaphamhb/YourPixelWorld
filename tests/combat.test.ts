import { expect, test } from 'vitest';
import { Character } from '../src/sim/character.ts';
import { Combat } from '../src/sim/combat.ts';
import { stageById } from '../src/sim/cultivation.ts';
import { POOR_ROOT } from '../src/sim/origins.ts';
import { Cultivator } from '../src/sim/cultivator.ts';
import { Navigator } from '../src/sim/navigator.ts';
import { techniqueById } from '../src/sim/techniques.ts';
import { TrainingDummy } from '../src/sim/trainingDummy.ts';
import { SpiritSense } from '../src/sim/spiritSense.ts';

/** Có một bức tường đứng ở x từ 1300 tới 1332. */
const wall = (x: number) => x >= 1300 && x < 1332;
const navigator = new Navigator(4000, 3200, (x, _, size) => (x < 1332 && x + size > 1300 ? 0 : 1));

function arena(technique?: string, stage = 'luyen-khi-1') {
  const body = new Character({ x: 1000, y: 1000 }, navigator, (x) => (wall(x) ? 0 : 1));
  const identity = { name: 'Thử', origin: 'Làng', age: 16, root: POOR_ROOT, stats: { bone: 10, wit: 10, soul: 10, agility: 10 } };
  const me = new Cultivator(identity, stageById(stage), body, new SpiritSense(stageById(stage)), () => ({ key: 'grassland', qi: 1 }));
  if (technique) me.learn(techniqueById(technique));
  const dummy = new TrainingDummy({ x: 1100, y: 1000 });
  const combat = new Combat(me, () => [dummy]);
  const run = (seconds: number, each = () => {}) => {
    for (let t = 0; t < seconds * 60; t++) {
      me.update(1 / 60);
      combat.update(1 / 60);
      each();
    }
  };
  return { me, body, dummy, combat, run };
}

test('chém trúng thứ ngay trước mặt; đứng xa, quay lưng hay lệch hàng thì hụt', () => {
  const swingFrom = (x: number, y: number, left = false) => {
    const { body, dummy, combat, run } = arena();
    Object.assign(body, { x, y, facingLeft: left });
    expect(combat.attack()).toBe(true);
    expect(dummy.health).toBe(60);
    run(0.3);
    return dummy.health < 60;
  };
  expect(swingFrom(1082, 1000)).toBe(true);
  expect(swingFrom(1118, 1000, true)).toBe(true);
  expect(swingFrom(1070, 1000)).toBe(false);
  expect(swingFrom(1082, 1000, true)).toBe(false);
  expect(swingFrom(1082, 1015)).toBe(false);
});

test('mỗi lần ấn một nhát, phải chờ mới chém tiếp; bước đi hoặc đỡ giữa chừng là bỏ nhát chém', () => {
  const { me, body, dummy, combat, run } = arena();
  body.x = 1082;
  expect([combat.attack(), combat.attack()]).toEqual([true, false]);
  run(0.6);
  expect(dummy.health).toBe(60 - me.attackPower);
  combat.attack();
  me.setGuard(true);
  run(0.6);
  expect(combat.attack()).toBe(false);
  me.setGuard(false);
  combat.attack();
  me.walkTo({ x: 1000, y: 1000 });
  run(0.6);
  expect(dummy.health).toBe(60 - me.attackPower);
});

test('cọc gỗ đánh trả, đỡ thì chịu ít hơn, không đánh chết người, gục rồi tự dựng lại', () => {
  const fight = (guard: boolean, health = 100) => {
    const a = arena();
    a.body.x = 1082;
    a.me.health = health;
    let fell = false;
    a.run(12, () => {
      a.me.setGuard(guard && a.dummy.windup > 0);
      if (!fell) a.combat.attack();
      fell ||= a.dummy.down;
    });
    expect([fell, a.dummy.health]).toEqual([true, 60]);
    return a.me.health;
  };
  expect(fight(true)).toBeGreaterThan(fight(false));
  expect(fight(false, 12)).toBeGreaterThan(0);
});

test('nhảy đúng lúc thì né được đòn; phải nghỉ mới nhảy tiếp, đang đỡ thì không nhảy được', () => {
  const { me, body, dummy, combat, run } = arena();
  body.x = 1082;
  while (!dummy.windup) {
    combat.attack();
    run(1 / 60);
  }
  const before = me.health;
  run(0.6);
  expect(me.jump()).toBe(true);
  run(0.3);
  expect([dummy.windup, me.health]).toEqual([0, before]);
  expect(combat.effects.some((e) => e.kind === 'dodged')).toBe(true);
  expect(body.lift).toBeGreaterThan(0);
  run(0.3);
  expect([body.lift, me.jump()]).toEqual([0, false]);
  run(0.5);
  me.setGuard(true);
  expect(me.jump()).toBe(false);
  me.setGuard(false);
  me.walkTo({ x: 1000, y: 1000 });
  me.jump();
  const { x } = body;
  run(0.2);
  expect(body.x).toBeLessThan(x);
});

test('Hồi Xuân hồi khí huyết, tốn linh lực và phải chờ', () => {
  const { me, combat } = arena('truong-thanh');
  expect(combat.useArt('art1')).toBe('full-health');
  me.health = 20;
  const { mana } = me;
  expect(combat.useArt('art1')).toBeUndefined();
  expect(me.health).toBeCloseTo(20 + me.maxHealth * 0.35);
  expect(me.mana).toBe(mana - 15);
  expect(combat.useArt('art1')).toBe('cooldown');
  expect(arena(undefined).combat.useArt('art1')).toBe('locked');
  expect(arena('truong-thanh', 'pham-nhan').combat.useArt('art1')).toBe('locked');
});

test('Hoả Đạn bay thẳng: trúng thứ đầu tiên trên đường, nhắm lệch thì trượt, làm lộ người đang liễm tức', () => {
  const { me, body, dummy, combat, run } = arena('xich-viem');
  me.setHiding(true);
  expect(combat.useArt('art1')).toBeUndefined();
  expect(me.hiding).toBe(false);
  expect(dummy.health).toBe(60);
  run(1);
  expect(dummy.health).toBeCloseTo(60 - me.attackPower * 2.2);
  run(5);
  expect(dummy.health).toBe(60);
  combat.useArt('art1', { x: 1100, y: 1060 });
  run(3.2);
  combat.useArt('art1', { x: 900, y: 993 });
  expect(body.facingLeft).toBe(true);
  run(2);
  expect([dummy.health, combat.bolts.length]).toEqual([60, 0]);
});

test('Phong Bộ lướt nhanh nhưng không xuyên tường', () => {
  const { me, body, combat, run } = arena('vo-anh');
  expect(combat.useArt('art1', { x: 1000, y: 1500 })).toBeUndefined();
  run(0.3);
  expect([body.x, Math.round(body.y)]).toEqual([1000, 1072]);
  body.x = 1270;
  run(5);
  expect(combat.useArt('art1', { x: 1600, y: body.y })).toBeUndefined();
  run(0.3);
  expect(body.x).toBeLessThan(1300);
  run(5);
  const { mana } = me;
  expect(combat.useArt('art1', { x: 1600, y: body.y })).toBe('no-room');
  expect(me.mana).toBe(mana);
});
