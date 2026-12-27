import { expect, test } from 'vitest';
import { Beast } from '../src/sim/beast.ts';
import { Character } from '../src/sim/character.ts';
import { Combat, type ArtSlot } from '../src/sim/combat.ts';
import { stageById } from '../src/sim/cultivation.ts';
import { POOR_ROOT } from '../src/sim/origins.ts';
import { Cultivator } from '../src/sim/cultivator.ts';
import { Navigator } from '../src/sim/navigator.ts';
import { lockReason } from '../src/sim/skills.ts';
import { SPECIES, type SpeciesId } from '../src/sim/species.ts';
import { SpiritSense } from '../src/sim/spiritSense.ts';
import { techniqueById } from '../src/sim/techniques.ts';
import { RESPAWN_DAYS, Wilds } from '../src/sim/wilds.ts';

const navigator = new Navigator(4000, 3200, () => 1);
const speciesOf = (id: SpeciesId) => SPECIES.find((s) => s.id === id)!;

/** Người ở (1000, 1000), yêu thú cách một quãng về bên phải. */
function meet(id: SpeciesId, distance: number, technique = 'truong-thanh', stage = 'luyen-khi-7') {
  const body = new Character({ x: 1000, y: 1000 }, navigator, () => 1);
  const identity = { name: 'Thử', origin: 'Làng', age: 16, root: POOR_ROOT, stats: { bone: 10, wit: 10, soul: 10, agility: 10 } };
  const me = new Cultivator(identity, stageById(stage), body, new SpiritSense(stageById(stage)), () => ({ key: 'grassland', qi: 1 }));
  me.learn(techniqueById(technique));
  me.mana = me.maxMana;
  me.health = me.maxHealth;
  const beast = new Beast(speciesOf(id), 'thu', { x: 1000 + distance, y: 1000 }, 0, () => true);
  const combat = new Combat(me, () => [beast]);
  const run = (seconds: number, each = () => {}) => {
    for (let t = 0; t < seconds * 60; t++) {
      each();
      me.update(1 / 60);
      combat.update(1 / 60);
    }
  };
  /** Chạy tới khi yêu thú sắp ra đòn. */
  const untilThreat = () => {
    for (let t = 0; t < 1200 && !beast.threat; t++) run(1 / 60);
    expect(beast.threat).toBeGreaterThan(0);
  };
  return { me, body, beast, combat, run, untilThreat };
}

test('yêu thú thấy người thì đuổi, báo trước rồi mới đánh trúng', () => {
  const { me, beast, run, untilThreat } = meet('wolf', 90);
  run(0.1);
  expect([beast.hostile, beast.alarm > 0]).toEqual([true, true]);
  untilThreat();
  expect(me.health).toBe(me.maxHealth);
  run(0.6);
  expect(me.health).toBeLessThan(me.maxHealth - 5);
});

test('lùi ra khỏi tầm hoặc nhảy đúng lúc thì đòn hụt', () => {
  const away = meet('bear', 60);
  away.untilThreat();
  away.me.walkTo({ x: 800, y: 1000 });
  away.run(0.95);
  expect(away.me.health).toBe(away.me.maxHealth);
  const hop = meet('bear', 60);
  hop.untilThreat();
  hop.run(0.65);
  hop.me.jump();
  hop.run(0.3);
  expect(hop.me.health).toBe(hop.me.maxHealth);
  expect(hop.combat.effects.some((e) => e.kind === 'dodged')).toBe(true);
});

test('liễm tức thì lẻn qua được; chạy đủ xa thì yêu thú bỏ cuộc, về tổ và hồi máu', () => {
  const sneak = meet('wolf', 80);
  sneak.me.setHiding(true);
  sneak.run(1);
  expect(sneak.beast.hostile).toBe(false);
  const { me, body, beast, run } = meet('bear', 60);
  run(0.1);
  beast.hurt(50);
  expect(beast.hostile).toBe(true);
  me.walkTo({ x: 200, y: 1000 });
  run(12);
  expect(beast.hostile).toBe(false);
  expect(me.health).toBeGreaterThan(0);
  run(12);
  expect(beast.health).toBe(beast.maxHealth);
  expect(Math.hypot(beast.x - 1060, beast.y - 1000)).toBeLessThan(90);
  expect(body.x).toBeCloseTo(200, 0);
});

test('sói bị thương nặng thì bỏ chạy', () => {
  const { beast, run } = meet('wolf', 40);
  run(0.1);
  beast.hurt(33);
  const { x } = beast;
  run(1);
  expect(beast.x).toBeGreaterThan(x + 30);
  expect(beast.hostile).toBe(false);
});

test('rắn cắn thì trúng độc, đỡ được thì không; Hồi Xuân giải độc', () => {
  const bitten = meet('snake', 40);
  bitten.untilThreat();
  bitten.run(0.7);
  expect(bitten.me.venom).toBeGreaterThan(0);
  expect(bitten.combat.useArt('art1')).toBeUndefined();
  expect(bitten.me.venom).toBe(0);
  const guarded = meet('snake', 40);
  guarded.untilThreat();
  guarded.me.setGuard(true);
  guarded.run(0.7);
  expect(guarded.me.venom).toBe(0);
  expect(guarded.me.health).toBeLessThan(guarded.me.maxHealth);
});

test('kỹ năng mở ở tầng 1, 4 và 7', () => {
  const locks = (stage: string) => (['art1', 'art2', 'art3'] as ArtSlot[]).map((id) => lockReason(id, meet('wolf', 500, 'xich-viem', stage).me) === undefined);
  expect(locks('luyen-khi-3')).toEqual([true, false, false]);
  expect(locks('luyen-khi-4')).toEqual([true, true, false]);
  expect(locks('luyen-khi-7')).toEqual([true, true, true]);
});

test('Đằng Trói giữ chân yêu thú, Quy Tức làm nó bỏ đi và cử động là lộ', () => {
  const a = meet('wolf', 80);
  a.run(0.1);
  expect(a.combat.useArt('art2')).toBeUndefined();
  const { x } = a.beast;
  a.run(3.5);
  expect(a.beast.x).toBe(x);
  a.run(1);
  expect(a.beast.x).toBeLessThan(x);
  expect(meet('wolf', 300).combat.useArt('art2')).toBe('no-target');

  const b = meet('wolf', 80);
  b.run(0.1);
  expect(b.combat.useArt('art3')).toBeUndefined();
  b.run(1);
  expect([b.me.feigning, b.beast.hostile]).toEqual([true, false]);
  b.me.walkTo({ x: 900, y: 1000 });
  expect(b.me.feigning).toBe(false);

  // Giả chết lúc nó sắp ra đòn cũng kịp.
  const c = meet('bear', 40);
  c.untilThreat();
  c.combat.useArt('art3');
  c.run(2);
  expect([c.me.feigning, c.me.health]).toEqual([true, c.me.maxHealth]);
});

test('Viêm Giáp đốt lại kẻ đánh trúng, Bạo Viêm đánh quanh người', () => {
  const a = meet('bear', 40, 'xich-viem');
  a.combat.useArt('art2');
  a.untilThreat();
  a.run(1);
  expect(a.beast.health).toBeCloseTo(a.beast.maxHealth - a.me.attackPower);
  const b = meet('bear', 50, 'xich-viem');
  b.combat.useArt('art3');
  expect(b.beast.health).toBeCloseTo(b.beast.maxHealth - b.me.attackPower * 3);
});

test('Thế Thân hút yêu thú vào bóng, Nhất Kích chỉ dùng khi liễm tức', () => {
  const a = meet('wolf', 80, 'vo-anh');
  a.run(0.1);
  expect(a.combat.useArt('art2')).toBeUndefined();
  a.me.walkTo({ x: 1000, y: 1060 });
  a.run(4.5);
  expect(a.me.health).toBe(a.me.maxHealth);
  expect(Math.abs(a.beast.y - 1000)).toBeLessThan(10);

  const b = meet('bear', 26, 'vo-anh');
  expect(b.combat.useArt('art3')).toBe('not-hidden');
  b.me.setHiding(true);
  expect(b.combat.useArt('art3')).toBeUndefined();
  b.run(0.3);
  expect(b.beast.health).toBeCloseTo(b.beast.maxHealth - b.me.attackPower * 3);
});

test('luyện hoá yêu đan được tu vi, mất khí huyết, bị thương thì không cho', () => {
  const { me } = meet('wolf', 500, 'truong-thanh', 'luyen-khi-5');
  expect(me.refine('core-low')).toBe('none');
  me.take('core-low');
  me.take('core-low');
  me.take('pelt');
  expect(me.refine('pelt')).toBe('none');
  const { progress } = me;
  expect(me.refine('core-low')).toBeUndefined();
  expect(me.progress).toBe(progress + 150);
  expect(me.health).toBeCloseTo(me.maxHealth * 0.85);
  me.health = me.maxHealth * 0.2;
  expect(me.refine('core-low')).toBe('weak');
  expect(me.bag['core-low']).toBe(1);
});

test('tổ yêu thú cố định theo bản đồ, tránh nơi có người ở, và chỉ có con mới sau hai năm khi người chơi ở xa', () => {
  const land = { biomeAt: () => ({ key: 'forest' }), canStand: () => true, havens: [{ x: 5000, y: 5000 }] };
  const eye = { x: 5000, y: 5000 };
  const wilds = new Wilds(land);
  wilds.update(eye, 0);
  expect(wilds.beasts.length).toBeGreaterThan(5);
  const spots = (w: Wilds) => w.beasts.map((b) => `${b.key} ${b.x} ${b.y} ${b.species.id}`);
  const again = new Wilds(land);
  again.update(eye, 0);
  expect(spots(again)).toEqual(spots(wilds));
  for (const b of wilds.beasts) expect(Math.hypot(b.x - 5000, b.y - 5000)).toBeGreaterThan(400);

  const [prey] = wilds.beasts;
  prey.hurt(999);
  expect(wilds.update(eye, 100)).toEqual([prey]);
  expect(wilds.update(eye, 100)).toEqual([]);
  prey.fallen = 10;
  wilds.update(eye, 100);
  const alive = () => wilds.beasts.some((b) => b.key === prey.key);
  expect(alive()).toBe(false);
  // Tải lại trang cũng không làm nó sống lại.
  const reloaded = new Wilds(land, wilds.remembered(200));
  reloaded.update(eye, 200);
  expect(reloaded.beasts.some((b) => b.key === prey.key)).toBe(false);
  wilds.update({ x: prey.x, y: prey.y }, 100 + RESPAWN_DAYS);
  expect(alive()).toBe(false);
  wilds.update(eye, 100 + RESPAWN_DAYS);
  expect(alive()).toBe(true);
});
