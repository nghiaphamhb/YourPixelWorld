import { expect, test } from 'vitest';
import { Exploration, SIGHT } from '../src/sim/exploration.ts';

test('đi tới đâu mở sương tới đó, chỗ đã mở thì không đóng lại', () => {
  const e = new Exploration(4000, 3000);
  expect(e.isExplored(1000, 1000)).toBe(false);
  e.reveal(1000, 1000);
  expect(e.isExplored(1000, 1000)).toBe(true);
  expect(e.isExplored(1000 + SIGHT + 40, 1000)).toBe(false);
  e.reveal(2500, 1000);
  expect(e.isExplored(1000, 1000)).toBe(true);
  expect(e.isExplored(2500, 1000)).toBe(true);
  expect(e.isExplored(1750, 1000)).toBe(false);
});

test('chỉ những ô chạm vào phần đã mở mới cần vẽ', () => {
  const e = new Exploration(4000, 3000);
  expect(e.touches(768, 768, 256)).toBe(false);
  e.reveal(1000, 1000);
  expect(e.touches(768, 768, 256)).toBe(true);
  expect(e.touches(2048, 768, 256)).toBe(false);
});

test('đứng yên thì không báo thay đổi, ở góc thế giới không lỗi', () => {
  const e = new Exploration(4000, 3000);
  e.reveal(0, 0);
  const { version } = e;
  e.reveal(0, 0);
  expect(e.version).toBe(version);
  e.reveal(3999, 2999);
  expect(e.isExplored(3999, 2999)).toBe(true);
  expect(e.isExplored(-5, 10)).toBe(false);
});
