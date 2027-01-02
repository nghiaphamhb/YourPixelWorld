/** Từ thiết kế (đất, núi, khí hậu) ra vùng đất cho từng pixel. */
import { ID, isHighland, isSea, type MapDesign } from './design.ts';
import { ISLE, ISLE_SEA, ISLE_SHALLOWS } from '../../src/world/isle.ts';
import type { Noise } from '../../src/world/noise.ts';

export interface Terrain {
  width: number;
  height: number;
  /** Số hiệu vùng đất của từng pixel. */
  biome: Uint8Array;
  /** Độ cao so với mặt biển; âm là biển. */
  elevation: Float32Array;
  /** Độ núi, 0 là đất bằng. */
  ridge: Float32Array;
}

export function buildTerrain(design: MapDesign, noise: Noise): Terrain {
  const { width, height } = design;
  const { value, fbm } = noise;
  const biome = new Uint8Array(width * height);
  const elevation = new Float32Array(width * height);
  const ridge = new Float32Array(width * height);

  const segments = design.mountains.flatMap((m) =>
    m.points.slice(1).map(([x, y], i) => {
      const [x0, y0] = m.points[i];
      return { reach: m.width * 1.7, x: x0, y: y0, dx: x - x0, dy: y - y0 };
    }),
  );

  for (let y = 0, p = 0; y < height; y++) {
    for (let x = 0; x < width; x++, p++) {
      // Bẻ cong toạ độ để bờ biển và ranh giới không trơn như hình elip.
      const wx = x + (value(x / 45, y / 45 + 70) - 0.5) * 44;
      const wy = y + (value(x / 45 + 90, y / 45) - 0.5) * 44;

      let base = -9;
      for (const l of design.land) {
        const u = (wx - l.x) / l.rx;
        const v = (wy - l.y) / l.ry;
        const q = u * u + v * v;
        if (q < 9) base = Math.max(base, (1 - Math.sqrt(q)) * (l.rx < 130 ? 0.6 : 1));
      }
      const e = (elevation[p] =
        base < -2 ? -2 : base + (fbm(x / 75, y / 75, 5) - 0.5) * (base < 0.35 ? 0.95 : 0.4));

      let temperature = 0;
      let wetness = 0;
      let weight = 0;
      for (const c of design.climate) {
        const u = wx - c.x;
        const v = wy - c.y;
        const q = u * u + v * v + 3000;
        const g = 1 / (q * q);
        temperature += c.temperature * g;
        wetness += c.wetness * g;
        weight += g;
      }
      temperature = temperature / weight + (fbm(x / 60 + 40, y / 60 + 8, 3) - 0.5) * 0.35;
      wetness = wetness / weight + (fbm(x / 60 + 120, y / 60 + 31, 3) - 0.5) * 0.9;

      if (e < 0) {
        biome[p] =
          temperature < 0.12 && e > -0.3 ? ID.seaIce
          : e < -0.5 ? ID.deepSea
          : e < -0.17 ? ID.ocean
          : ID.shallows;
        continue;
      }

      let m = 0;
      for (const s of segments) {
        const a = wx - s.x;
        const b = wy - s.y;
        const k = Math.min(1, Math.max(0, (a * s.dx + b * s.dy) / (s.dx * s.dx + s.dy * s.dy)));
        m = Math.max(m, 1.2 - Math.hypot(a - k * s.dx, b - k * s.dy) / s.reach);
      }
      if (m > 0) m += (fbm(x / 28 + 77, y / 28 + 15, 4) - 0.5) * 1.3;
      m = Math.min(m, 1.3) * Math.min(1, e * 9);
      ridge[p] = Math.max(0, m);

      const edge = (fbm(x / 40 + 9, y / 40, 3) - 0.5) * 0.6;
      const demonic = design.demonLand.some(
        (d) => Math.hypot((wx - d.x) / d.rx, (wy - d.y) / d.ry) + edge < 1,
      );
      biome[p] =
        m > 1.13 ? ID.snowPeak
        : m > 0.72 ? ID.highMountain
        : m > 0.5 ? ID.mountain
        : m > 0.33 ? ID.hill
        : demonic ? ID.demonLand
        : e < 0.045 && temperature > 0.2 ? ID.beach
        : flatBiome(temperature, wetness);
    }
  }
  return { width, height, biome, elevation, ridge };
}

function flatBiome(temperature: number, wetness: number): number {
  if (temperature < 0.17) return ID.ice;
  if (temperature < 0.36) return ID.tundra;
  if (temperature > 0.8) {
    return wetness < 0.32 ? ID.desert : wetness < 0.5 ? ID.savanna : ID.jungle;
  }
  if (wetness < 0.16) return ID.savanna;
  if (wetness < 0.55) return ID.grassland;
  return wetness < 0.9 ? ID.forest : ID.swamp;
}

/** Đảo bí cảnh đè lên biển trống. Làm sau khi sông đã chảy xong, kẻo cả bản đồ đổi dòng. */
export function addIsle(t: Terrain, noise: Noise): void {
  const { x: cx, y: cy, rx, ry } = ISLE;
  for (let y = cy - 2 * ry; y <= Math.min(t.height - 1, cy + 2 * ry); y++) {
    for (let x = Math.max(0, cx - 2 * rx); x <= cx + 2 * rx; x++) {
      const d = Math.hypot((x - cx) / rx, (y - cy) / ry) + (noise.fbm(x / 14, y / 14, 3) - 0.5) * 0.5;
      const p = y * t.width + x;
      if (d >= ISLE_SEA) continue;
      if (!isSea(t.biome[p])) throw new Error(`Đảo bí cảnh đè lên đất liền ở ${x},${y}`);
      t.biome[p] = d < 0.94 ? ID.spiritLand : d < 1 ? ID.beach : d < ISLE_SHALLOWS ? ID.shallows : ID.ocean;
    }
  }
}

/** Núi lửa, linh địa, rừng máu: các mảng tròn viền răng cưa đè lên vùng đất có sẵn. */
export function addSpecialLands(t: Terrain, design: MapDesign, noise: Noise): void {
  const blob = (
    c: { x: number; y: number; radius: number },
    change: (distance: number, biome: number) => number,
  ) => {
    for (let j = -2 * c.radius; j <= 2 * c.radius; j++) {
      for (let i = -2 * c.radius; i <= 2 * c.radius; i++) {
        const x = c.x + i;
        const y = c.y + j;
        if (x < 0 || y < 0 || x >= t.width || y >= t.height) continue;
        const d = Math.hypot(i, j) / c.radius + (noise.fbm(x / 16, y / 16, 3) - 0.5) * 1.7;
        const p = y * t.width + x;
        if (d < 1 && !isSea(t.biome[p]) && t.biome[p] !== ID.river) {
          t.biome[p] = change(d, t.biome[p]);
        }
      }
    }
  };
  for (const c of design.volcanoes) {
    blob(c, (d, b) => (d < 0.3 ? ID.lava : d < 0.85 ? ID.volcanicRock : b));
  }
  for (const c of design.spiritLands) {
    blob(c, (_, b) => (isHighland(b) || b === ID.lava ? b : ID.spiritLand));
  }
  for (const c of design.bloodForests) blob(c, () => ID.bloodForest);
}
