import { expect, test } from 'vitest';
import { sitAway } from '../src/sim/away.ts';
import { Character } from '../src/sim/character.ts';
import { stageById } from '../src/sim/cultivation.ts';
import { Cultivator } from '../src/sim/cultivator.ts';
import { Navigator } from '../src/sim/navigator.ts';
import { POOR_ROOT } from '../src/sim/origins.ts';
import { SpiritSense } from '../src/sim/spiritSense.ts';
import { techniqueById } from '../src/sim/techniques.ts';

function hero(stage = 'luyen-khi-1', age = 16): Cultivator {
  const body = new Character({ x: 1000, y: 1000 }, new Navigator(4000, 3200, () => 1), () => 1);
  const identity = { name: 'Thử', origin: 'Làng', age, root: POOR_ROOT, stats: { bone: 10, wit: 10, soul: 10, agility: 10 } };
  const c = new Cultivator(identity, stageById(stage), body, new SpiritSense(stageById(stage)), () => ({ key: 'grassland', qi: 1 }));
  c.learn(techniqueById('truong-thanh'));
  return c;
}

const leave = (c: Cultivator, seconds: number, hunted = () => false) => sitAway(c, seconds, hunted, (s) => void c.update(s));

test('vắng mặt mà đang thiền thì tu vi và tuổi vẫn tăng đúng như khi ngồi nhìn', () => {
  const c = hero();
  c.meditate();
  expect(leave(c, 10)).toBeCloseTo(10);
  expect(c.progress).toBeCloseTo(25);
  expect(c.ageDays).toBeCloseTo(16 * 365 + 50);
});

test('vắng mặt mà không thiền thì thời gian đứng yên', () => {
  const c = hero();
  expect(leave(c, 60)).toBe(0);
  expect(c.ageDays).toBe(16 * 365);
});

test('có yêu thú phát hiện ra thì dừng ngay, chờ người chơi về', () => {
  const c = hero();
  c.meditate();
  let steps = 0;
  expect(leave(c, 60, () => ++steps > 4)).toBeCloseTo(1);
  expect(c.meditating).toBe(true);
});

test('chạm bình cảnh thì đứng dậy và thời gian dừng theo', () => {
  const c = hero('luyen-khi-3');
  c.meditate();
  c.progress = c.stage.need! - 1;
  expect(leave(c, 60)).toBeLessThan(2);
  expect(c.gate).toBe('minor');
});

test('không ai chết già lúc vắng mặt, và máy ngủ cả đêm không tính', () => {
  const old = hero();
  old.ageDays = (old.lifespan - 1.2) * 365;
  old.meditate();
  for (let i = 0; i < 20; i++) {
    old.meditate();
    leave(old, 60);
  }
  expect(old.dead).toBe(false);

  const young = hero();
  young.meditate();
  expect(leave(young, 8 * 3600)).toBeCloseTo(120);
});
