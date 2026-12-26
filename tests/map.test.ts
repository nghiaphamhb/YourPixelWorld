import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { beforeAll, expect, test } from 'vitest';
import { buildMap, type BuiltMap } from '../tools/build-map/build.ts';
import { biomes, design, regions, sites } from '../tools/build-map/design.ts';
import { mapData, mapJson, OUTPUT_DIR, overview } from '../tools/build-map/output.ts';
import { canPlace } from '../tools/build-map/places.ts';
import { FLORA } from '../tools/build-map/sprites.ts';
import { readPng } from '../tools/png.ts';
import { DETAIL, WorldMap } from '../src/world/map.ts';

let built: BuiltMap;
beforeAll(() => {
  built = buildMap();
}, 60_000);

const output = (file: string) => readFileSync(new URL(file, OUTPUT_DIR));
// So bằng Buffer.equals vì expect().toEqual rất chậm với hàng triệu phần tử.
const same = (a: Uint8Array | Uint8ClampedArray, b: Uint8Array | Uint8ClampedArray) =>
  Buffer.from(a.buffer, a.byteOffset, a.byteLength).equals(Buffer.from(b.buffer, b.byteOffset, b.byteLength));

test('public/map/ khớp với data/ (nếu lỗi: chạy npm run build-map)', () => {
  expect(output('map.json').toString()).toBe(mapJson(built));
  expect(same(inflateSync(output('biomes.bin')), built.terrain.biome)).toBe(true);
  expect(same(readPng(new URL('overview.png', OUTPUT_DIR)).data, overview(built))).toBe(true);
});

test('mọi địa danh đứng trên ô hợp lệ và không chồng nhau', () => {
  for (const s of built.places) expect(canPlace(built.terrain, s, s.x, s.y), s.name).toBe(true);
  for (const [i, a] of built.places.entries()) {
    for (const b of built.places.slice(i + 1)) {
      expect(Math.hypot(a.x - b.x, a.y - b.y), `${a.name} và ${b.name}`).toBeGreaterThan(40);
    }
  }
});

test('mã không trùng, tên vùng nằm trong bản đồ, cây chỉ thuộc vùng đất có thật', () => {
  expect(new Set(sites.map((s) => s.id)).size).toBe(sites.length);
  expect(new Set(biomes.map((b) => b.key)).size).toBe(biomes.length);
  for (const r of regions) {
    expect(r.x > 0 && r.x < design.width && r.y > 0 && r.y < design.height, r.name).toBe(true);
  }
  const keys = biomes.map((b) => b.key);
  for (const key of Object.keys(FLORA)) expect(keys).toContain(key);
});

test('game đọc đúng vùng đất', () => {
  const map = new WorldMap(mapData(built), built.terrain.biome);
  expect([map.width, map.height]).toEqual([design.width * DETAIL, design.height * DETAIL]);
  // Giữa một mảng cùng loại đất thì vùng đất phải đúng như bản thiết kế.
  const { biome, width } = built.terrain;
  for (let y = 1; y < design.height - 1; y += 7) {
    for (let x = 1; x < width - 1; x += 11) {
      const b = biome[y * width + x];
      const uniform = [-1, 0, 1].every((j) => [-1, 0, 1].every((i) => biome[(y + j) * width + x + i] === b));
      if (uniform && map.biomeIdAt(x * DETAIL + 1, y * DETAIL + 5) !== b) expect.fail(`sai ở ${x},${y}`);
    }
  }
  expect(map.biomeAt(0, 0)).toBeDefined();
  expect(map.biomeAt(-1, 0)).toBeUndefined();
  expect(map.biomeAt(0, map.height)).toBeUndefined();
});
