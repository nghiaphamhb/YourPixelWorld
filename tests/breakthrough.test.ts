import { expect, test } from 'vitest';
import { Beast } from '../src/sim/beast.ts';
import { breakFactors, totalOdds } from '../src/sim/breakthrough.ts';
import { Character } from '../src/sim/character.ts';
import { stageById, STAGES } from '../src/sim/cultivation.ts';
import { POOR_ROOT } from '../src/sim/origins.ts';
import { Cultivator } from '../src/sim/cultivator.ts';
import { Navigator } from '../src/sim/navigator.ts';
import { canBreak } from '../src/sim/skills.ts';
import { SPECIES } from '../src/sim/species.ts';
import { SpiritSense } from '../src/sim/spiritSense.ts';
import { techniqueById } from '../src/sim/techniques.ts';

const navigator = new Navigator(4000, 3200, () => 1);
const half = () => 0.5;

/** Một người đang đứng trước cửa ải của bậc này. */
function hero(stage: string, qi = 1) {
  const body = new Character({ x: 1000, y: 1000 }, navigator, () => 1);
  const identity = { name: 'Thử', origin: 'Làng', age: 30, root: POOR_ROOT, stats: { bone: 10, wit: 10, soul: 10, agility: 10 } };
  const me = new Cultivator(identity, stageById(stage), body, new SpiritSense(stageById(stage)), () => ({ key: 'grassland', qi }));
  me.learn(techniqueById('truong-thanh'));
  me.progress = me.stage.need ?? 0;
  return me;
}

/** Vận khí rồi xung quan ba lần, lần nào cũng đúng lúc; roll là con số quyết định thành bại. */
function push(me: Cultivator, roll: number) {
  for (let n = 0; n < 3; n++) {
    const trial = me.trial!;
    for (let t = 0; t < 2000 && (trial.charge > 0 || Math.abs(trial.heat - trial.zone - trial.width / 2) > 0.03); t++) me.update(1 / 60);
    me.pushBreak(() => roll);
  }
  return me.update(1 / 60).events;
}

test('cảnh giới nào cũng gặp bình cảnh ở tầng 3, 6, 9; đầy tầng 10 là cửa ải lớn, trừ Nguyên Anh', () => {
  const gates = ['luyen-khi', 'truc-co', 'kim-dan', 'nguyen-anh'].map((realm) => STAGES.filter((s) => s.gate && s.id.startsWith(`${realm}-`)).map((s) => [s.tier, s.gate]));
  const minor = [[3, 'minor'], [6, 'minor'], [9, 'minor']];
  expect(gates).toEqual([[...minor, [10, 'major']], [...minor, [10, 'core']], [...minor, [10, 'soul']], minor]);
});

test('đầy tu vi ở bình cảnh thì dừng lại, báo một lần, không tự lên tầng', () => {
  const me = hero('luyen-khi-3');
  me.progress = me.stage.need! - 1;
  expect(me.gate).toBeUndefined();
  me.meditate();
  const events = [];
  for (let t = 0; t < 300; t++) events.push(...me.update(1 / 30).events);
  expect(events).toEqual(['bottleneck']);
  expect([me.stage.level, me.progress, me.meditating, me.meditationBlock]).toEqual([3, me.stage.need, false, 'bottleneck']);
});

test('đầy tu vi mà cạn linh lực thì vẫn ngồi hồi được; đang ngồi thì đột phá luôn được, đầy rồi thì tự đứng dậy', () => {
  for (const id of ['luyen-khi-3', 'luyen-khi-10', 'truc-co-10']) {
    const me = hero(id);
    expect([me.rested, me.meditationBlock, canBreak(me)]).toEqual([true, 'bottleneck', true]);
    me.mana = 0;
    // Ô Z lúc này là Thiền định, ngồi xuống rồi mới thành Đột phá.
    expect([me.meditationBlock, canBreak(me), me.meditate(), canBreak(me)]).toEqual([undefined, false, true, true]);
    const events = [];
    const { progress } = me;
    for (let t = 0; t < 2000 && me.meditating; t++) events.push(...me.update(1 / 10).events);
    expect(events).toEqual(['bottleneck']);
    expect([me.mana, me.progress, me.meditating, canBreak(me)]).toEqual([me.maxMana, progress, false, true]);
    me.mana = 0;
    me.meditate();
    expect(me.startBreak(false, half)).toBe(true);
  }
});

test('đang tích tu vi mà chạm bình cảnh thì dừng ngay, dù linh lực chưa đầy', () => {
  const me = hero('luyen-khi-3');
  me.progress = me.stage.need! - 1;
  me.mana = 0;
  me.meditate();
  const events = [];
  for (let t = 0; t < 60 && me.meditating; t++) events.push(...me.update(1 / 30).events);
  expect(events).toEqual(['bottleneck']);
  expect(me.mana).toBeLessThan(me.maxMana);
  expect(me.meditate()).toBe(true);
});

test('cơ hội cộng từ linh khí, thực chiến, cảm ngộ và đan dược, có trần', () => {
  const plain = hero('luyen-khi-10');
  expect(totalOdds(breakFactors(plain, 'major', false))).toBe(POOR_ROOT.odds);
  const ready = hero('luyen-khi-10', 4);
  ready.battles = 50;
  ready.failures = 1;
  expect(totalOdds(breakFactors(ready, 'major', true))).toBe(POOR_ROOT.odds + 10 + 10 + 10 + 40);
  ready.failures = 9;
  expect(totalOdds(breakFactors(ready, 'major', true))).toBe(90);
  // Lên cảnh giới cao thì bình cảnh khó hơn, Phá Chướng Đan cũng yếu đi.
  const pills = ['luyen-khi-3', 'truc-co-3', 'kim-dan-3', 'nguyen-anh-3'].map((id) => totalOdds(breakFactors(hero(id), 'minor', true)) - totalOdds(breakFactors(hero(id), 'minor', false)));
  expect(pills).toEqual([25, 18, 12, 8]);
});

test('thành công thì lên bậc, mất đan, xoá thực chiến và cảm ngộ cũ', () => {
  const me = hero('luyen-khi-3');
  me.take('gate-pill');
  me.battles = 2;
  me.failures = 1;
  expect(me.startBreak(true, half)).toBe(true);
  expect([me.bag['gate-pill'], me.body.sitting, me.stealth]).toEqual([0, true, 2]);
  // Đang vận khí thì chưa xung quan được.
  me.pushBreak(() => 0);
  expect(me.trial?.strokes).toEqual([]);
  // 22 + 5 linh căn + 4 thực chiến + 10 cảm ngộ + 25 đan + 18 xung quan.
  expect(push(me, 0.83)).toEqual(['broke-through']);
  expect([me.stage.level, me.progress, me.battles, me.failures, me.trial, me.body.sitting]).toEqual([4, 0, 0, 0, undefined, false]);

  const top = hero('luyen-khi-10');
  top.startBreak(false, half);
  // 5 linh căn + 18 xung quan.
  expect(push(top, 0.22)).toEqual(['founded']);
  expect([top.stage.id, top.lifespan]).toEqual(['truc-co-1', 220]);

  const last = hero('truc-co-10');
  last.take('core-pill');
  last.startBreak(true, half);
  // 5 linh căn + 35 đan + 18 xung quan.
  expect(push(last, 0.57)).toEqual(['core-formed']);
  expect([last.stage.id, last.lifespan, last.gate]).toEqual(['kim-dan-1', 420, undefined]);
});

test('thất bại thì lùi một tầng, tu vi về 0, bị thương, nhưng không chết và được thêm cảm ngộ', () => {
  const minor = hero('luyen-khi-6');
  minor.startBreak(false, half);
  expect(push(minor, 0.99)).toEqual(['break-failed']);
  expect([minor.stage.id, minor.progress, minor.peak.id]).toEqual(['luyen-khi-5', 0, 'luyen-khi-6']);
  expect(minor.health / minor.maxHealth).toBeCloseTo(0.5, 1);
  expect([minor.failures, minor.gate]).toEqual([1, undefined]);

  const major = hero('luyen-khi-10');
  const { age } = major;
  major.startBreak(false, half);
  push(major, 0.99);
  expect(major.age - age).toBeGreaterThanOrEqual(3);
  expect(major.health / major.maxHealth).toBeCloseTo(0.1, 1);
  expect([major.dead, major.stage.id, major.breakBlock, canBreak(major)]).toEqual([false, 'luyen-khi-9', 'no-gate', false]);
  // Ngồi tích lại từ tầng 9; bình cảnh ở đó đã qua rồi nên đi thẳng tới cửa ải tầng 10.
  const events = [];
  expect(major.meditate()).toBe(true);
  for (let t = 0; t < 40000 && major.meditating; t++) events.push(...major.update(1 / 4).events);
  expect(events).toEqual(['advanced', 'bottleneck']);
  expect([major.stage.id, major.gate, major.failures, canBreak(major)]).toEqual(['luyen-khi-10', 'major', 1, true]);
});

test('đột phá hỏng lúc gần hết thọ nguyên thì già đi ít hơn, không chết ngay', () => {
  const me = hero('luyen-khi-10');
  me.ageDays = (me.lifespan - 2) * 365;
  me.startBreak(false, half);
  push(me, 0.99);
  expect([me.dead, me.failures]).toEqual([false, 1]);
  expect(me.lifespan - me.age).toBeLessThanOrEqual(1);
});

test('bị đánh, bước đi hay đứng dậy giữa chừng là thất bại; chết thì thôi', () => {
  for (const disturb of [(m: Cultivator) => m.takeHit(1), (m: Cultivator) => m.walkTo({ x: 1100, y: 1000 }), (m: Cultivator) => m.stopMeditating(), (m: Cultivator) => m.setHiding(true)]) {
    const me = hero('luyen-khi-9');
    me.startBreak(false, half);
    disturb(me);
    expect([me.trial, me.failures]).toEqual([undefined, 1]);
    expect(me.update(1 / 60).events).toEqual(['break-failed']);
  }
  const me = hero('luyen-khi-9');
  me.startBreak(false, half);
  me.takeHit(9999);
  expect(me.update(1 / 60).events).toEqual(['died']);
});

test('chưa đầy tu vi, đang bị thương hay không có đan thì không bắt đầu được', () => {
  const early = hero('luyen-khi-3');
  early.progress = 0;
  expect([early.breakBlock, early.startBreak(false, half)]).toEqual(['no-gate', false]);
  const hurt = hero('luyen-khi-3');
  hurt.health = hurt.maxHealth * 0.5;
  expect([hurt.breakBlock, hurt.startBreak(false, half)]).toEqual(['weak', false]);
  expect(hero('luyen-khi-3').startBreak(true, half)).toBe(false);
});

test('đang đột phá thì sói ở xa nhận ra và kịp tới cắn; bình thường thì không', () => {
  const bitten = (stealth: number) => {
    const wolf = new Beast(SPECIES.find((s) => s.id === 'wolf')!, 'thử', { x: 1300, y: 1000 }, 0, () => true);
    for (let t = 0; t < 20 * 60; t++) if (wolf.update(1 / 60, { x: 1000, y: 1000, stealth })) return true;
    return false;
  };
  const me = hero('luyen-khi-10');
  expect(bitten(me.stealth)).toBe(false);
  me.startBreak(false, half);
  expect(bitten(me.stealth)).toBe(true);
});
