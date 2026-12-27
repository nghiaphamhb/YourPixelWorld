import { expect, test } from 'vitest';
import { Camera } from '../src/render/camera.ts';
import { FocusView } from '../src/render/focusView.ts';
import { stageById, STAGES } from '../src/sim/cultivation.ts';
import { Exploration } from '../src/sim/exploration.ts';
import { EYESIGHT, MAX_ENERGY, SpiritSense } from '../src/sim/spiritSense.ts';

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

test('tập trung thì thấy xa phía trước, quanh người chỉ còn sát thân, diện tích không đổi', () => {
  const s = withRange(400);
  expect(s.clarityAt(-250, 0)).toBe(1);
  expect(s.clarityAt(700, 0)).toBe(0);
  expect(s.focus(0)).toBe(true);
  run(s, 1);
  expect(s.clarityAt(700, 0)).toBe(1);
  expect(s.clarityAt(-250, 0)).toBe(0);
  expect(s.clarityAt(0, 700)).toBe(0);
  expect(s.clarityAt(-60, 0)).toBe(0);
  expect(s.clarityAt(0, 60)).toBe(0);
  expect(s.clarityAt(-20, 0)).toBe(1);
  expect((Math.PI / 6) * s.fan ** 2).toBeCloseTo(Math.PI * 400 ** 2);
  s.release();
  run(s, 1);
  expect(s.clarityAt(-250, 0)).toBe(1);
  expect(s.reach).toBe(400);
});

test('viền cánh quạt gợn sóng và chuyển động, nhưng không thấy gì ngoài reach', () => {
  const s = withRange(400);
  s.focus(0);
  run(s, 1);
  /** Độ lệch của cạnh bên so với đường thẳng, dọc theo cánh quạt. */
  const edge = () =>
    Array.from({ length: 12 }, (_, i) => {
      const d = 300 + i * 50;
      let angle = 0;
      while (s.clarityAt(Math.cos(angle) * d, Math.sin(angle) * d) > 0) angle += 0.002;
      return Math.round(d * (angle - Math.PI / 6));
    });
  const before = edge();
  expect(Math.max(...before) - Math.min(...before)).toBeGreaterThan(20);
  expect(Math.max(...before.map(Math.abs))).toBeLessThan(45);
  run(s, 0.5);
  expect(edge()).not.toEqual(before);
  for (let a = 0; a < 6.3; a += 0.05) expect(s.clarityAt(Math.cos(a) * (s.reach + 1), Math.sin(a) * (s.reach + 1))).toBe(0);
});

test('cánh quạt xoay dần theo đường ngắn nhất, kể cả qua hướng tây', () => {
  const s = at('luyen-khi-1');
  s.focus(3);
  run(s, 1);
  s.aimAt(-3);
  s.update(0.05);
  expect(Math.abs(s.angle)).toBeGreaterThan(3);
  run(s, 0.5);
  expect(s.angle).toBeCloseTo(-3);
});

test('giữ lâu thì cạn, phải hồi bớt mới dùng lại được; phàm nhân không dùng được', () => {
  const s = at('luyen-khi-1');
  s.focus(0);
  run(s, 8.2);
  expect(s.focusing).toBe(false);
  expect(s.focus(0)).toBe(false);
  expect(s.blocked).toBe('exhausted');
  run(s, 6);
  expect(s.focus(0)).toBe(true);
  s.release();
  run(s, 25);
  expect(s.energy).toBe(MAX_ENERGY);
  expect(at('pham-nhan').focus(0)).toBe(false);
  s.focus(0);
  s.setStage(stageById('pham-nhan'));
  expect(s.focusing).toBe(false);
});

test('chỗ cánh quạt quét qua được tính là đã khám phá', () => {
  const e = new Exploration(4000, 3000);
  const s = withRange(240);
  s.focus(Math.PI / 2);
  run(s, 1);
  e.reveal(2000, 1000, s);
  expect(e.isExplored(2000, 1450)).toBe(true);
  expect(e.isExplored(2000, 550)).toBe(false);
  expect(e.isExplored(2450, 1000)).toBe(false);
});

test('khung nhìn thấy cả người lẫn đầu cánh quạt, thôi tập trung thì trở về như cũ', () => {
  const eye = { x: 8000, y: 5000 };
  for (const [w, h] of [[1280, 800], [375, 812]]) {
    for (const angle of [0, 1, Math.PI / 2, -2.5]) {
      const camera = new Camera(16000, 10000);
      camera.resize(w, h);
      camera.centerOn(eye.x, eye.y, 2);
      const view = new FocusView();
      const s = at('luyen-khi-10');
      expect(view.update(camera, s, eye)).toBe(false);
      s.focus(angle);
      run(s, 1);
      view.update(camera, s, eye);
      for (const d of [0, s.fan]) {
        const [x, y] = camera.toScreen(eye.x + Math.cos(angle) * d, eye.y + Math.sin(angle) * d);
        expect(x > 0 && y > 0 && x < w && y < h).toBe(true);
      }
      s.release();
      run(s, 1);
      expect(view.update(camera, s, eye)).toBe(true);
      expect([camera.x, camera.y, camera.zoom]).toEqual([eye.x, eye.y, 2]);
      expect(view.update(camera, s, eye)).toBe(false);
    }
  }
});
