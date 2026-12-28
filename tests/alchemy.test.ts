import { expect, test } from 'vitest';
import { Brew, RECIPES } from '../src/sim/alchemy.ts';
import { Character } from '../src/sim/character.ts';
import { stageById } from '../src/sim/cultivation.ts';
import { POOR_ROOT } from '../src/sim/origins.ts';
import { Cultivator } from '../src/sim/cultivator.ts';
import { Garden, HERBS } from '../src/sim/herbs.ts';
import { Navigator } from '../src/sim/navigator.ts';
import { SpiritSense } from '../src/sim/spiritSense.ts';
import { techniqueById } from '../src/sim/techniques.ts';

const navigator = new Navigator(4000, 3200, () => 1);
function hero(stage = 'luyen-khi-5') {
  const body = new Character({ x: 1000, y: 1000 }, navigator, () => 1);
  const identity = { name: 'Thử', origin: 'Làng', age: 16, root: POOR_ROOT, stats: { bone: 10, wit: 10, soul: 10, agility: 10 } };
  const me = new Cultivator(identity, stageById(stage), body, new SpiritSense(stageById(stage)), () => ({ key: 'grassland', qi: 1 }));
  me.learn(techniqueById('truong-thanh'));
  return me;
}
const mend = RECIPES[0];
const half = () => 0.5;

/** Chờ ngọn lửa vào giữa vùng vàng rồi thêm lửa. */
function stokeWell(me: Cultivator) {
  const middle = me.brew!.zone + me.brew!.width / 2;
  for (let t = 0; t < 600 && Math.abs(me.brew!.heat - middle) > 0.03; t++) me.update(1 / 60);
  return me.stoke();
}

test('mọi linh thảo đều dùng trong một đan phương, mọi đan phương đều kiếm đủ nguyên liệu', () => {
  for (const h of HERBS) expect(RECIPES.some((r) => r.needs.some((n) => n.item === h.id)), h.id).toBe(true);
});

test('luyện đan: tốn nguyên liệu và linh lực, trúng lửa mấy lần được mấy viên', () => {
  const me = hero();
  expect(me.brewBlock(mend)).toBe('ingredients');
  for (let i = 0; i < 3; i++) me.take('blood-herb');
  const { mana } = me;
  expect(me.startBrew(mend, half)).toBe(true);
  expect([me.bag['blood-herb'], me.mana, me.body.sitting]).toEqual([1, mana - mend.mana, true]);
  expect(stokeWell(me)).toBeUndefined();
  // Thêm lửa ngay lập tức thì lửa còn ở đầu thang: trượt.
  expect(me.stoke()).toBeUndefined();
  expect(stokeWell(me)?.hits).toBe(2);
  expect([me.bag['mend-pill'], me.brew, me.body.sitting]).toEqual([2, undefined, false]);
});

test('bước đi, bị đánh hay ra đòn giữa chừng thì hỏng mẻ đan; phàm nhân không luyện được', () => {
  for (const disturb of [(m: Cultivator) => m.walkTo({ x: 1100, y: 1000 }), (m: Cultivator) => m.takeHit(1), (m: Cultivator) => m.swing(), (m: Cultivator) => m.setGuard(true)]) {
    const me = hero();
    me.take('blood-herb');
    me.take('blood-herb');
    me.startBrew(mend, half);
    disturb(me);
    expect(me.brew).toBeUndefined();
    expect(me.update(1 / 60).events).toContain('brew-spoiled');
    expect(me.bag['mend-pill']).toBeUndefined();
  }
  expect(hero('pham-nhan').brewBlock(mend)).toBe('mortal');
});

test('ngộ tính cao thì vùng lửa rộng hơn, vùng luôn nằm trong thang', () => {
  expect(new Brew(mend, 20, half).width).toBeGreaterThan(new Brew(mend, 8, half).width);
  for (const r of [0, 0.999]) {
    const brew = new Brew(mend, 20, () => r);
    expect(brew.zone).toBeGreaterThan(0.1);
    expect(brew.zone + brew.width).toBeLessThanOrEqual(1);
  }
});

test('tác dụng từng loại đan', () => {
  const me = hero();
  const drink = (id: 'mend-pill' | 'qi-pill' | 'sense-pill' | 'life-pill') => {
    me.take(id);
    return me.swallow(id);
  };
  expect(me.swallow('mend-pill')).toBe('none');
  expect(drink('mend-pill')).toBe('full-health');
  me.health = 10;
  me.venom = 5;
  expect(me.swallow('mend-pill')).toBeUndefined();
  expect([me.health, me.venom]).toEqual([10 + me.maxHealth * 0.5, 0]);

  const pace = me.gainPerDay;
  expect(drink('qi-pill')).toBeUndefined();
  expect(me.gainPerDay).toBeCloseTo(pace * 1.5);
  expect(drink('qi-pill')).toBe('active');
  me.update(1);
  expect(me.boosts['qi-pill']).toEqual({ left: 365, power: 0.5 });
  me.meditate();
  for (let i = 0; i < 46 * 10; i++) me.update(0.1);
  expect([me.boosts['qi-pill'], me.gainPerDay]).toEqual([undefined, pace]);
  me.stopMeditating();
  for (let i = 0; i < 100; i++) me.update(0.1);

  const { range } = me.sense;
  expect(drink('sense-pill')).toBeUndefined();
  expect(me.update(0.1).visionChanged).toBe(true);
  expect(me.sense.range).toBeCloseTo(range * 1.25);
  for (let i = 0; i < 1810; i++) me.update(0.1);
  expect(me.sense.range).toBeCloseTo(range);

  const { lifespan } = me;
  for (let i = 0; i < 3; i++) expect(drink('life-pill')).toBeUndefined();
  expect(drink('life-pill')).toBe('no-effect');
  expect(me.lifespan).toBe(lifespan + 15);
  expect(hero('pham-nhan').swallow('qi-pill')).toBe('none');
});

test('đan tăng cường: thêm sức đánh, bớt sát thương, hồi linh lực; hai loại khắc nhau không uống cùng lúc', () => {
  const me = hero();
  for (const id of ['rage-pill', 'iron-pill', 'mana-pill'] as const) for (let i = 0; i < 6; i++) me.take(id);
  const wait = (seconds: number) => { for (let t = 0; t < seconds; t++) me.update(1); };
  const power = me.attackPower;
  expect(me.swallow('rage-pill')).toBeUndefined();
  expect(me.attackPower).toBeCloseTo(power * 1.25);
  expect([me.swallow('rage-pill'), me.swallow('iron-pill'), me.bag['iron-pill']]).toEqual(['active', 'clash', 6]);
  wait(60);
  expect(me.attackPower).toBeCloseTo(power);
  expect(me.swallow('iron-pill')).toBeUndefined();
  expect([me.takeHit(10), me.swallow('rage-pill')]).toEqual([8, 'clash']);
  wait(60);
  expect(me.takeHit(10)).toBe(10);
  expect([me.potency('rage-pill'), me.potency('iron-pill')]).toEqual([0.2, 0.15]);
  wait(120);
  expect([me.potency('rage-pill'), me.potency('iron-pill')]).toEqual([0.25, 0.2]);

  me.mana = me.maxMana;
  expect(me.swallow('mana-pill')).toBe('full-mana');
  const gains = [1, 2, 3, 4, 5].map(() => {
    me.mana = 0;
    me.swallow('mana-pill');
    return Math.round((me.mana / me.maxMana) * 100);
  });
  expect(gains).toEqual([40, 30, 20, 10, 10]);
});

test('uống liền nhiều viên thì nhờn, để lâu hoặc lên bậc mới thì hết', () => {
  const me = hero();
  for (let i = 0; i < 20; i++) for (const id of ['mend-pill', 'qi-pill', 'sense-pill', 'core-low'] as const) me.take(id);
  const wait = (seconds: number) => { for (let t = 0; t < seconds; t++) me.update(1); };

  const healed = [1, 2, 3, 4, 5, 6].map(() => {
    me.health = 1;
    me.swallow('mend-pill');
    return Math.round(((me.health - 1) / me.maxHealth) * 100);
  });
  expect(healed).toEqual([50, 40, 30, 20, 10, 10]);
  wait(59);
  expect(me.potency('mend-pill')).toBe(0.1);
  wait(2);
  expect(me.potency('mend-pill')).toBe(0.2);
  wait(300);
  expect([me.potency('mend-pill'), me.doses['mend-pill']]).toEqual([0.5, undefined]);

  // Viên trước còn tác dụng thì chưa bớt nhờn, nên uống nối tiếp vẫn yếu dần.
  const senses = [1, 2, 3, 4, 5].map(() => {
    me.swallow('sense-pill');
    const power = me.boostOf('sense-pill');
    wait(180);
    return power;
  });
  expect(senses).toEqual([0.25, 0.2, 0.15, 0.1, 0.1]);

  const speeds = [1, 2, 3, 4, 5].map(() => {
    expect(me.swallow('qi-pill')).toBeUndefined();
    const power = me.boostOf('qi-pill');
    delete me.boosts['qi-pill'];
    return power;
  });
  expect([speeds, me.swallow('qi-pill'), me.bag['qi-pill']]).toEqual([[0.5, 0.4, 0.3, 0.2, 0.1], 'dulled', 15]);

  const gains = [1, 2, 3, 4, 5].map(() => {
    me.health = me.maxHealth;
    const { progress } = me;
    me.refine('core-low');
    return me.progress - progress;
  });
  expect(gains).toEqual([150, 113, 75, 38, 38]);
  // Lên tầng mới thì yêu đan lại đủ sức, còn Tụ Khí Đan phải chờ cảnh giới mới.
  me.progress = me.stage.need - 1;
  me.meditate();
  me.update(1);
  expect([me.stage.id, me.potency('core-low'), me.potency('qi-pill')]).toEqual(['luyen-khi-6', 1, 0]);
});

test('linh thảo cố định theo bản đồ, không mọc giữa sân làng, hái rồi thì tới hạn mới mọc lại', () => {
  const land = { biomeAt: () => ({ key: 'forest' }), canStand: () => true, havens: [{ x: 5000, y: 5000 }] };
  const eye = { x: 5000, y: 5000 };
  const garden = new Garden(land);
  garden.update(eye, 0);
  expect(garden.herbs.length).toBeGreaterThan(20);
  for (const h of garden.herbs) expect(Math.hypot(h.x - 5000, h.y - 5000)).toBeGreaterThanOrEqual(180);
  const [herb] = garden.herbs;
  expect([garden.pick(herb, 100), garden.pick(herb, 100)]).toEqual([true, false]);
  const has = (g: Garden, day: number) => {
    g.update(eye, day);
    return g.herbs.some((h) => h.key === herb.key);
  };
  expect([has(garden, 101), has(new Garden(land, garden.remembered(200)), 200), has(garden, 465)]).toEqual([false, false, true]);
  expect(garden.remembered(465)).toEqual({});
});
