import { expect, test } from 'vitest';
import { DAY_SECONDS, Sky } from '../src/render/sky.ts';

test('một vòng ngày đêm quay về chỗ cũ, sáng tối đổi từ từ, ngày dài hơn đêm', () => {
  const sky = new Sky();
  const start = [...sky.light, sky.lamps];
  let before = start;
  let nights = 0;
  for (let i = 0; i < DAY_SECONDS; i++) {
    sky.advance(1, false);
    const now = [...sky.light, sky.lamps];
    now.forEach((v, k) => expect(Math.abs(v - before[k])).toBeLessThan(0.05));
    if (sky.lamps === 1) nights++;
    before = now;
  }
  before.forEach((v, k) => expect(v).toBeCloseTo(start[k], 5));
  expect(nights).toBeGreaterThan(DAY_SECONDS * 0.15);
  expect(nights).toBeLessThan(DAY_SECONDS * 0.4);
});
