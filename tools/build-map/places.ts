/** Dời từng địa danh tới ô hợp lệ gần nhất với vị trí mong muốn. */
import { ID, isBuildable, isSea, isWater, type SiteDesign } from './design.ts';
import { cityHalfSize, extentOf, hasOwnLayout, siteLayout } from '../../src/world/buildings.ts';
import { DETAIL } from '../../src/world/map.ts';
import type { Rect } from '../../src/world/buildings.ts';
import type { Terrain } from './terrain.ts';

const SEARCH = 90;
/** Bờ sông cách khuôn viên chừng này ô. */
const BANK = 5;

export interface Placed extends SiteDesign {
  /** Khoảng cách đã dời, tính bằng pixel. */
  moved: number;
}

/** Khu đất quanh tâm không được có sông hồ: [nửa rộng, phía trên, phía dưới]. */
function dryGround(type: SiteDesign['type'], size: number): [number, number, number] | undefined {
  if (type === 'village') return [18, 12, 12];
  if (type === 'sect') return [24, 12, 18];
  const [halfWidth, halfHeight] = cityHalfSize(size).map((v) => Math.ceil(v / DETAIL));
  if (type === 'city') return [halfWidth, halfHeight, halfHeight];
  return undefined;
}

/** Khuôn viên của những nơi bắt sông chảy vòng, theo ô thiết kế. */
export function yardsOf(sites: SiteDesign[]): Rect[] {
  return sites.filter((s) => s.dry && hasOwnLayout(s.id)).map((s) => {
    const { x, y, w, h } = extentOf(siteLayout(s.type, s.size ?? 2, s.id));
    return { x: s.x + x / DETAIL - BANK, y: s.y + y / DETAIL - BANK, w: w / DETAIL + BANK * 2, h: h / DETAIL + BANK * 2 };
  });
}

export function canPlace(t: Terrain, { type, size = 2 }: Pick<SiteDesign, 'type' | 'size'>, x: number, y: number): boolean {
  if (x < 50 || y < 50 || x > t.width - 50 || y > t.height - 50) return false;
  const at = (px: number, py: number) => t.biome[py * t.width + px];
  if (type === 'port') return at(x, y) === ID.beach && isSea(at(x, y + 8)) && at(x, y + 8) !== ID.seaIce;
  if (!isBuildable(at(x, y)) || isWater(at(x, y + 8)) || isSea(at(x - 10, y)) || isSea(at(x + 10, y))) return false;
  const ground = dryGround(type, size);
  if (!ground) return true;
  const [half, above, below] = ground;
  for (let j = y - above; j <= y + below; j++) {
    for (let i = x - half; i <= x + half; i++) if (isWater(at(i, j)) || at(i, j) === ID.lava) return false;
  }
  return true;
}

export function placeSites(t: Terrain, sites: SiteDesign[]): Placed[] {
  return sites.map((site) => {
    let best: Placed | undefined;
    let bestD = Infinity;
    for (let j = -SEARCH; j <= SEARCH; j++) {
      for (let i = -SEARCH; i <= SEARCH; i++) {
        const d = i * i + j * j;
        if (d < bestD && canPlace(t, site, site.x + i, site.y + j)) {
          bestD = d;
          best = { ...site, x: site.x + i, y: site.y + j, moved: Math.round(Math.sqrt(d)) };
        }
      }
    }
    if (!best) {
      throw new Error(
        `Không tìm được chỗ cho "${site.name}" (${site.type}) trong ${SEARCH} pixel quanh ${site.x},${site.y}`,
      );
    }
    return best;
  });
}
