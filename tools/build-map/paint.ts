/** Tô màu mặt đất, trồng cây, kẻ đường. */
import { rgb, type MapCanvas } from './canvas.ts';
import { ID, isHighland, isSea, type MapDesign } from './design.ts';
import type { Noise } from '../../src/world/noise.ts';
import type { Biome } from '../../src/world/map.ts';
import type { Placed } from './places.ts';
import { drawPlant, FLORA } from './sprites.ts';
import type { Terrain } from './terrain.ts';

export function paintGround(c: MapCanvas, t: Terrain, biomes: Biome[], noise: Noise): void {
  const { width, height, biome } = t;
  const colors = biomes.map((b) => rgb(b.color));
  const levels = biomes.map((b) => b.level);

  for (let y = 0, p = 0; y < height; y++) {
    for (let x = 0; x < width; x++, p++) {
      const b = biome[p];
      const openSea = isSea(b) && b !== ID.seaIce;
      let tone = noise.hash(x * 31 + y * 977) > 0.72 ? -7 : 0;
      if (openSea) tone = noise.value(x / 5, y / 2.5) > 0.72 ? 6 : 0;
      else if (noise.value(x / 11 + 50, y / 11) > 0.6) tone -= 5;

      const here = levels[b];
      const below = y < height - 1 ? levels[biome[p + width]] : here;
      const below2 = y < height - 2 ? levels[biome[p + 2 * width]] : here;
      const above = y ? levels[biome[p - width]] : here;
      if (here > 1 && (below < here || below2 < here)) tone -= 38; // chân vách
      else if (here > 1 && above < here) tone += 16; // mép trên bắt sáng
      else if (here === 1 && below < 1) tone -= 26; // bờ nước

      if (b === ID.shallows) {
        const left = x ? levels[biome[p - 1]] : 0;
        const right = x < width - 1 ? levels[biome[p + 1]] : 0;
        if ((y && above) || left || right || below) tone += 34; // bọt sóng
      }
      const [r, g, bl] = colors[b];
      c.putGround(x, y, [r + tone, g + tone, bl + tone]);
    }
  }
}

export function plantFlora(c: MapCanvas, t: Terrain, biomes: Biome[], noise: Noise): void {
  const { width, height, biome } = t;
  const flora = biomes.map((b) => FLORA[b.key]);
  for (let y = 6; y < height - 1; y++) {
    for (let x = 3; x < width - 3; x++) {
      const p = y * width + x;
      const f = flora[biome[p]];
      if (!f) continue;
      const clump = noise.value(x / 14 + 200, y / 14 + 60) > 0.5 ? 1.7 : 0.45;
      if (noise.random() > f.density * clump) continue;
      if (biome[p + 2] !== biome[p] || biome[p - 2] !== biome[p]) continue;
      drawPlant(c, x, y, f.plants[noise.random() < 0.5 ? 0 : 1]);
    }
  }
}

/** Tính các điểm đường đi qua, mỗi điểm cách nhau một ô. */
export function routeRoads(roads: MapDesign['roads'], places: Placed[], noise: Noise): [number, number][][] {
  const find = (id: string) => {
    const i = places.findIndex((s) => s.id === id);
    if (i < 0) throw new Error(`Đường đi trỏ tới địa danh không tồn tại: "${id}"`);
    return i;
  };
  return roads.map((road) => {
    const a = find(road.from);
    const b = find(road.to);
    const [leaveX, leaveY] = road.leave ?? [0, 0];
    const [arriveX, arriveY] = road.arrive ?? [0, 0];
    const x = places[a].x + leaveX;
    const y = places[a].y + leaveY;
    const dx = places[b].x + arriveX - x;
    const dy = places[b].y + arriveY - y;
    const length = Math.hypot(dx, dy);
    const points: [number, number][] = [];
    for (let i = 0; i < length; i++) {
      const q = i / length;
      const bend = Math.sin(q * Math.PI) * (noise.value(a * 9 + i / 30, b * 7) - 0.5) * 46 * (road.bend ?? 1);
      points.push([x + dx * q - (dy / length) * bend, y + dy * q + (dx / length) * bend]);
    }
    return points;
  });
}

export function paintRoads(c: MapCanvas, t: Terrain, roads: [number, number][][]): void {
  for (const points of roads) {
    for (const [x, y] of points) {
      const px = x | 0;
      const py = y | 0;
      const g = t.biome[py * t.width + px];
      if (isSea(g)) continue;
      c.groundRect(px, py, 2, 2, g === ID.river ? '8a5a38' : isHighland(g) ? 'a59a86' : 'c7a873');
    }
  }
}
