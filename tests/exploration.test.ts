import { expect, test } from 'vitest';
import { stageById } from '../src/sim/cultivation.ts';
import { Exploration } from '../src/sim/exploration.ts';
import { SpiritSense } from '../src/sim/spiritSense.ts';

const sense = new SpiritSense(stageById('luyen-khi-1'));

test('đi tới đâu mở sương tới đó, chỗ đã mở thì không đóng lại', () => {
  const e = new Exploration(4000, 3000);
  expect(e.isExplored(1000, 1000)).toBe(false);
  e.reveal(1000, 1000, sense);
  expect(e.isExplored(1000, 1000)).toBe(true);
  expect(e.isExplored(1000 + sense.range + 40, 1000)).toBe(false);
  e.reveal(2500, 1000, sense);
  expect(e.isExplored(1000, 1000)).toBe(true);
  expect(e.isExplored(2500, 1000)).toBe(true);
  expect(e.isExplored(1750, 1000)).toBe(false);
});

test('chỉ những ô chạm vào phần đã mở mới cần vẽ', () => {
  const e = new Exploration(4000, 3000);
  expect(e.touches(768, 768, 256)).toBe(false);
  e.reveal(1000, 1000, sense);
  expect(e.touches(768, 768, 256)).toBe(true);
  expect(e.touches(2048, 768, 256)).toBe(false);
});

test('đứng yên thì không báo thay đổi, ở góc thế giới không lỗi', () => {
  const e = new Exploration(4000, 3000);
  e.reveal(0, 0, sense);
  const { version } = e;
  e.reveal(0, 0, sense);
  expect(e.version).toBe(version);
  e.reveal(3999, 2999, sense);
  expect(e.isExplored(3999, 2999)).toBe(true);
  expect(e.isExplored(-5, 10)).toBe(false);
});

test('thấy một góc của địa danh là biết, tâm còn che cũng được; khôi phục bản lưu vẫn còn', () => {
  const map = new Exploration(3200, 3200);
  map.reveal(1000, 1000, { reach: 60, clarityAt: (x, y) => (Math.hypot(x, y) < 60 ? 1 : 0) });
  expect([map.isExplored(1200, 1000), map.hasGlimpsed(1200, 1000, 200), map.hasGlimpsed(1200, 1000, 100)]).toEqual([false, true, false]);
  const again = new Exploration(3200, 3200);
  expect(again.hasGlimpsed(1200, 1000, 200)).toBe(false);
  again.restore(map.clarity);
  expect(again.hasGlimpsed(1200, 1000, 200)).toBe(true);
});
