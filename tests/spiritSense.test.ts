import { expect, test } from 'vitest';
import { stageById, STAGES } from '../src/sim/cultivation.ts';
import { Exploration } from '../src/sim/exploration.ts';
import { EYESIGHT, MARK_SECONDS, MAX_ENERGY, SpiritSense, WAVE_COST, WAVE_REACH } from '../src/sim/spiritSense.ts';

const at = (id: string) => new SpiritSense(stageById(id));
const run = (s: SpiritSense, seconds: number) => {
  for (let t = 0; t < seconds; t += 1 / 60) s.update(1 / 60);
};
/** Bán kính cố định, để chỉnh bảng tu vi không làm hỏng test về hình dạng vùng nhìn. */
const withRange = (sense: number) => new SpiritSense({ ...stageById('luyen-khi-1'), sense });

test('tu vi càng cao nhìn càng xa, phàm nhân chỉ có mắt thường', () => {
  const ranges = STAGES.map((s) => new SpiritSense(s).range);
  expect(ranges).toEqual([...ranges].sort((a, b) => a - b));
  expect(new Set(ranges).size).toBe(ranges.length);
  expect(ranges[0]).toBe(EYESIGHT);
  expect([at('luyen-khi-1').range, at('luyen-khi-5').range, at('luyen-khi-10').range, at('truc-co-1').range]).toEqual([180, 240, 315, 375]);
  const gifted = at('luyen-khi-1');
  gifted.multiplier = 1.5;
  expect(gifted.range).toBe(270);
});

test('sóng lan dần ra mọi phía tới 2,5 lần tầm nhìn rồi tan, quanh người vẫn thấy như thường', () => {
  const s = withRange(400);
  expect(s.pulse()).toBe(true);
  run(s, 0.45);
  expect(s.front).toBeGreaterThan(400);
  expect(s.front).toBeLessThan(600);
  expect(s.clarityAt(800, 0)).toBe(0);
  run(s, 0.55);
  expect(s.front).toBe(400 * WAVE_REACH);
  for (const angle of [0, 1.5, 3, 4.5]) expect(s.clarityAt(Math.cos(angle) * 850, Math.sin(angle) * 850)).toBe(1);
  expect([s.clarityAt(-250, 0), s.clarityAt(s.reach + 1, 0)]).toEqual([1, 0]);
  run(s, 2);
  expect([s.waving, s.reach, s.clarityAt(850, 0), s.clarityAt(-250, 0)]).toEqual([false, 400, 0, 1]);
  // Dấu còn thì mọi thứ trong vùng vừa quét vẫn phải có mặt.
  expect(s.span).toBe(1000);
  run(s, MARK_SECONDS);
  expect(s.span).toBe(400);
});

test('mỗi làn sóng tốn 25 thần thức, thiếu hay đang có sóng thì không phóng được; phàm nhân thì không có', () => {
  const s = at('luyen-khi-1');
  expect([s.pulse(), s.energy, s.pulse()]).toEqual([true, MAX_ENERGY - WAVE_COST, false]);
  s.energy = 10;
  run(s, 2.7);
  expect([s.waving, s.pulse()]).toEqual([false, false]);
  run(s, 1);
  expect(s.pulse()).toBe(true);
  run(s, 25);
  expect(s.energy).toBe(MAX_ENERGY);
  expect(at('pham-nhan').pulse()).toBe(false);
  s.pulse();
  s.setStage(stageById('pham-nhan'));
  expect(s.waving).toBe(false);
});

test('chỗ sóng quét qua được tính là đã khám phá', () => {
  const e = new Exploration(4000, 3000);
  const s = withRange(240);
  s.pulse();
  run(s, 1);
  e.reveal(2000, 1000, s);
  expect([e.isExplored(2000, 1450), e.isExplored(2000, 550), e.isExplored(2450, 1000)]).toEqual([true, true, true]);
  expect(e.isExplored(2000, 1700)).toBe(false);
});
