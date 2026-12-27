/** Sông: nước chảy ngược từ biển lên theo độ cao, nhánh nào gom đủ nước thì thành sông. */
import { ID, isSea } from './design.ts';
import type { Noise } from '../../src/world/noise.ts';
import type { Rect } from '../../src/world/buildings.ts';
import type { Terrain } from './terrain.ts';

/** Tính trên lưới thô, mỗi ô CELL×CELL pixel. */
const CELL = 4;
const LEVELS = 1025;
const NEIGHBORS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]];

/** Lượng nước cần gom để thành sông: đất càng khô càng cần nhiều. */
function threshold(biome: number): number {
  return biome === ID.desert ? 900 : biome === ID.ice ? 260 : 85;
}

/** yards: những khu đất coi như gò cao để sông chảy vòng quanh. */
export function carveRivers(t: Terrain, noise: Noise, yards: Rect[] = []): void {
  const { width, height, biome } = t;
  const w = Math.floor(width / CELL);
  const h = Math.floor(height / CELL);
  const count = w * h;
  const corner = (i: number) => Math.floor(i / w) * CELL * width + (i % w) * CELL;
  const center = (i: number) => corner(i) + 2 * width + 2;
  const inYard = (i: number) => {
    const x = (i % w) * CELL + 2;
    const y = Math.floor(i / w) * CELL + 2;
    return yards.some((r) => x >= r.x && y >= r.y && x < r.x + r.w && y < r.y + r.h);
  };
  const level = (i: number, raised: boolean) => {
    if (raised && inYard(i)) return LEVELS - 1;
    const p = center(i);
    const v = ((t.elevation[p] * 0.6 + t.ridge[p] * 0.4) * 1000) | 0;
    return Math.max(0, Math.min(LEVELS - 1, v));
  };

  const UNSEEN = -2;
  const SEA = -1;
  // Độ gồ ghề của từng ô rút một lần theo địa hình gốc, nên thêm khuôn viên chỉ đổi sông quanh đó.
  const rough = new Float64Array(count).fill(-1);
  const jitter = (j: number) => (rough[j] < 0 ? (rough[j] = noise.random()) : rough[j]);
  const drain = (raised: boolean) => {
    const downstream = new Int32Array(count).fill(UNSEEN);
    const buckets: number[][] = Array.from({ length: LEVELS }, () => []);
    const order: number[] = [];

    for (let i = 0; i < count; i++) {
      if (isSea(biome[center(i)])) {
        downstream[i] = SEA;
        buckets[0].push(i);
      }
    }
    for (let l = 0; l < LEVELS; l++) {
      // buckets[l] còn dài thêm trong lúc duyệt.
      for (let z = 0; z < buckets[l].length; z++) {
        const i = buckets[l][z];
        order.push(i);
        for (const [dx, dy] of NEIGHBORS) {
          const x = (i % w) + dx;
          const y = Math.floor(i / w) + dy;
          if (x < 0 || y < 0 || x >= w || y >= h) continue;
          const j = y * w + x;
          if (downstream[j] !== UNSEEN) continue;
          downstream[j] = i;
          const next = Math.min(LEVELS - 1, level(j, raised) + ((jitter(j) * 14) | 0));
          buckets[Math.max(l, next)].push(j);
        }
      }
    }
    return { downstream, order };
  };
  let { downstream, order } = drain(false);
  if (yards.length) ({ downstream, order } = drain(true));

  const flow = new Float32Array(count).fill(1);
  for (let z = order.length - 1; z >= 0; z--) {
    const i = order[z];
    if (downstream[i] >= 0) flow[downstream[i]] += flow[i];
  }

  const point = (i: number): [number, number] => [
    (i % w) * CELL + 2 + (noise.hash(i) - 0.5) * 4,
    Math.floor(i / w) * CELL + 2 + (noise.hash(i * 7) - 0.5) * 4,
  ];
  const wet = (x: number, y: number) => {
    if (x < 0 || y < 0 || x >= width || y >= height) return;
    const p = y * width + x;
    const b = biome[p];
    if (!isSea(b) && b !== ID.highMountain && b !== ID.snowPeak) biome[p] = ID.river;
  };
  for (let i = 0; i < count; i++) {
    if (downstream[i] < 0 || flow[i] <= threshold(biome[corner(i)]) || inYard(i)) continue;
    const [ax, ay] = point(i);
    const [bx, by] = point(downstream[i]);
    const r = Math.min(2.6, 0.7 + Math.sqrt(flow[i] / 700));
    for (let k = 0; k <= 8; k++) {
      const x = ax + ((bx - ax) * k) / 8;
      const y = ay + ((by - ay) * k) / 8;
      for (let py = Math.ceil(y - r); py <= y + r; py++) {
        for (let px = Math.ceil(x - r); px <= x + r; px++) wet(px, py);
      }
    }
  }
}
