import { expect, test } from 'vitest';
import { Character } from '../src/sim/character.ts';
import { stageById } from '../src/sim/cultivation.ts';
import { Cultivator } from '../src/sim/cultivator.ts';
import { Navigator } from '../src/sim/navigator.ts';
import { BACKGROUNDS, endow, POOR_ROOT, ROOTS, rootById, START_STATS, statsFrom, type SpiritRoot } from '../src/sim/origins.ts';
import { SpiritSense } from '../src/sim/spiritSense.ts';
import { techniqueById } from '../src/sim/techniques.ts';
import { bookStory } from '../src/sim/village.ts';

const flat = new Navigator(4000, 3200, () => 1);
function born(root: SpiritRoot, ground = 'grassland'): Cultivator {
  const stage = stageById('truc-co-1');
  const me = new Cultivator({ name: 'Thử', origin: 'Làng', age: 16, root, stats: START_STATS }, stage, new Character({ x: 1000, y: 1000 }, flat, () => 1), new SpiritSense(stage), () => ({ key: ground, qi: 1 }));
  me.learn(techniqueById('vo-anh'));
  return me;
}

test('linh căn một nguyên tố là Thiên linh căn, tu nhanh gấp rưỡi; Tạp linh căn bù lại dễ đột phá hơn', () => {
  const heavenly = ROOTS.filter((r) => r.heavenly);
  expect(heavenly.map((r) => r.element)).toEqual(['Kim', 'Mộc', 'Thuỷ', 'Hoả', 'Thổ']);
  const slow = born(POOR_ROOT).gainPerDay;
  for (const r of heavenly) {
    expect(r.name).toContain('Thiên linh căn');
    expect(born(r).gainPerDay).toBeCloseTo(slow * 1.5);
    expect(r.odds).toBe(0);
    expect(bookStory(r).join(' ')).toContain(`hệ ${r.element}`);
  }
  expect(POOR_ROOT.odds).toBeGreaterThan(0);
});

test('mỗi hệ có tác dụng riêng', () => {
  const plain = born(POOR_ROOT);
  expect(born(rootById('kim')).treasurePower).toBeCloseTo(plain.attackPower * 1.25);
  expect(born(rootById('kim')).attackPower).toBe(plain.attackPower);
  expect(born(rootById('hoa')).attackPower).toBeCloseTo(plain.attackPower * 1.1);
  expect(born(rootById('thuy')).maxMana).toBe(Math.round(plain.maxMana * 1.25));
  expect(born(rootById('tho')).maxHealth).toBeGreaterThan(plain.maxHealth * 1.1);
  expect(born(rootById('moc'), 'forest').qi).toBe(1.25);
  expect(born(rootById('moc'), 'grassland').qi).toBe(1);
  // Hợp cả công pháp lẫn linh căn thì nhân cả hai.
  expect(born(rootById('tho'), 'mountain').qi).toBeCloseTo(1.5 * 1.25);
});

test('mỗi xuất thân cho đúng món quà của nó', () => {
  const gifts = BACKGROUNDS.map((b) => {
    const me = born(POOR_ROOT);
    endow(me, b);
    return [statsFrom(START_STATS, b).bone - START_STATS.bone, me.bag, me.stones];
  });
  expect(gifts).toEqual([[1, {}, 0], [0, { 'mend-pill': 3 }, 0], [0, { pelt: 6 }, 0], [0, {}, 30]]);
});
