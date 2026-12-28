import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { expect, test } from 'vitest';
import { CHUNK, chunkOrigin, chunksFor } from '../src/render/chunkPlan.ts';
import { DetailPainter } from '../src/render/detail/painter.ts';
import { DETAIL, WorldMap } from '../src/world/map.ts';
import { SPOTS } from '../src/world/scenery.ts';

const file = (name: string) => readFileSync(new URL(`../public/map/${name}`, import.meta.url));
const map = new WorldMap(JSON.parse(file('map.json').toString()), inflateSync(file('biomes.bin')));
const painter = new DetailPainter(map);

/** Những vùng được vẽ một lần rồi so với bốn ô vẽ riêng. */
const places: [string, number, number][] = [
  ...['lang-thanh-thach', 'van-an-tong', 'phuong-thi-ben-da', 'cang-vong-hai', 'thien-tru-son', 'thien-do', 'thai-hu-kiem-phai', 'han-nguyet-cung', 'ma-uyen'].map((id): [string, number, number] => {
    const s = map.sites.find((o) => o.id === id)!;
    return [id, s.x, s.y];
  }),
  // Cảnh vật, mỗi loại một chỗ; đường ghép chạy qua giữa hình.
  ...Object.entries(SPOTS).map(([kind, [[x, y]]]): [string, number, number] => [kind, x * DETAIL, y * DETAIL]),
];

test.each(places)('%s: các ô vẽ riêng ghép lại khít như vẽ một lần', (id, x, y) => {
  const [left, top, size] = [x - 243, y - 237, 240];
  const whole = painter.paint(left, top, size * 2, size * 2);
  for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
    const part = painter.paint(left + i * size, top + j * size, size, size);
    let wrong = 0;
    for (let y = 0; y < size; y++) {
      const p = (j * size + y) * size * 2 + i * size;
      const a = Buffer.from(whole.pixels.buffer, p * 4, size * 4);
      const b = Buffer.from(part.pixels.buffer, y * size * 4, size * 4);
      const c = Buffer.from(whole.depth.buffer, p, size);
      const d = Buffer.from(part.depth.buffer, y * size, size);
      const e = Buffer.from(whole.live.buffer, p, size);
      const f = Buffer.from(part.live.buffer, y * size, size);
      if (!a.equals(b) || !c.equals(d) || !e.equals(f)) wrong++;
    }
    expect(wrong, `${id} ô ${i},${j}`).toBe(0);
  }
});

test('ô cần nạp phủ kín màn hình, ô gần tâm trước, không ra ngoài thế giới', () => {
  const view = { x: 1000, y: 700, zoom: 2, viewWidth: 1200, viewHeight: 800, worldWidth: map.width, worldHeight: map.height };
  const boxes = chunksFor(view).map(chunkOrigin);
  for (const [x, y] of [[701, 501], [1299, 501], [701, 899], [1299, 899]]) {
    expect(boxes.some(([l, t]) => x >= l && x < l + CHUNK && y >= t && y < t + CHUNK)).toBe(true);
  }
  expect(boxes[0]).toEqual([768, 512]);
  for (const corner of [{ x: 0, y: 0 }, { x: map.width, y: map.height }]) {
    for (const [l, t] of chunksFor({ ...view, ...corner }).map(chunkOrigin)) {
      expect(l >= 0 && t >= 0 && l < map.width && t < map.height).toBe(true);
    }
  }
});
