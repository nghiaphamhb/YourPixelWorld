import { expect, test } from 'vitest';
import { Camera, MAX_ZOOM } from '../src/render/camera.ts';

function makeCamera() {
  const camera = new Camera(2000, 1250);
  camera.resize(1000, 600);
  camera.centerOn(800, 600, 2);
  return camera;
}

test('zoom giữ nguyên điểm bản đồ dưới con trỏ', () => {
  const camera = makeCamera();
  const before = camera.toWorld(700, 200);
  camera.zoomAt(1.5, 700, 200);
  const after = camera.toWorld(700, 200);
  expect(after[0]).toBeCloseTo(before[0]);
  expect(after[1]).toBeCloseTo(before[1]);
});

test('toScreen và toWorld là hai chiều ngược nhau', () => {
  const camera = makeCamera();
  const [x, y] = camera.toWorld(...camera.toScreen(123, 456));
  expect(x).toBeCloseTo(123);
  expect(y).toBeCloseTo(456);
});

test('không kéo ra ngoài mép bản đồ', () => {
  const camera = makeCamera();
  camera.panBy(1e6, 1e6);
  expect(camera.toWorld(0, 0)).toEqual([0, 0]);
  camera.panBy(-1e6, -1e6);
  expect(camera.toWorld(1000, 600)).toEqual([2000, 1250]);
});

test('zoom bị chặn hai đầu, toàn cảnh thấy trọn bản đồ', () => {
  const camera = makeCamera();
  camera.zoomAt(1e6);
  expect(camera.zoom).toBe(MAX_ZOOM);
  camera.fit();
  const [left, top] = camera.toScreen(0, 0);
  const [right, bottom] = camera.toScreen(2000, 1250);
  expect(left).toBeGreaterThanOrEqual(0);
  expect(top).toBeGreaterThanOrEqual(0);
  expect(right).toBeLessThanOrEqual(1000);
  expect(bottom).toBeLessThanOrEqual(600);
});
