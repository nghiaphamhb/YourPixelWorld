/**
 * Bản đồ cố định, tải từ public/map/ (do `npm run build-map` sinh ra). Không phụ thuộc phần hiển thị.
 *
 * Có hai hệ toạ độ:
 *  - bản thiết kế: dùng trong data/ và public/map/, 2000×1250 ô
 *  - thế giới: dùng trong game, mỗi ô thiết kế thành DETAIL×DETAIL pixel
 * WorldMap đổi sang toạ độ thế giới ngay khi tạo; phần còn lại của game chỉ biết toạ độ thế giới.
 */
import { hasOwnLayout, siteLayout, solidParts, type Building, type GroundPatch, type Rect } from './buildings.ts';
import { isleGrounds } from './isle.ts';
import { createNoise } from './noise.ts';
import { railings, scenery } from './scenery.ts';

export const DETAIL = 16;

export type SiteType = 'village' | 'sect' | 'city' | 'ruin' | 'port' | 'cult';

export interface Site {
  id: string;
  name: string;
  type: SiteType;
  x: number;
  y: number;
  /** Chỉ có ý nghĩa với thành. */
  size: number;
  realm: string;
  description: string;
}

export interface Biome {
  key: string;
  name: string;
  color: string;
  /** Độ cao để tô bóng vách; 0 là nước. */
  level: number;
  /** 1 là bình thường, 2 là chậm một nửa, 0 là không đi được. */
  moveCost: number;
  /** Linh khí, nhân vào tốc độ tu luyện; đồng cỏ là 1, 0 là không ngồi thiền được. */
  qi: number;
}

/** Nội dung map.json, theo toạ độ bản thiết kế. */
export interface MapData {
  width: number;
  height: number;
  biomes: Biome[];
  regions: { name: string; x: number; y: number }[];
  sites: Site[];
  /** Mỗi đường là một dãy điểm. */
  roads: [number, number][][];
}

export interface Segment {
  ax: number;
  ay: number;
  bx: number;
  by: number;
}

/** Nhóm các vùng theo ô lưới để tìm nhanh những vùng gần một điểm. */
class RectIndex {
  private static readonly SIZE = 64;
  private readonly cells = new Map<number, Rect[]>();

  constructor(rects: Rect[]) {
    const S = RectIndex.SIZE;
    for (const r of rects) {
      for (let j = Math.floor(r.y / S); j <= Math.floor((r.y + r.h - 1) / S); j++) {
        for (let i = Math.floor(r.x / S); i <= Math.floor((r.x + r.w - 1) / S); i++) {
          const key = j * 65536 + i;
          const list = this.cells.get(key);
          if (list) list.push(r);
          else this.cells.set(key, [r]);
        }
      }
    }
  }

  near(x: number, y: number): Rect[] | undefined {
    const S = RectIndex.SIZE;
    return this.cells.get(Math.floor(y / S) * 65536 + Math.floor(x / S));
  }
}

const inside = (r: Rect, x: number, y: number) => x >= r.x && y >= r.y && x < r.x + r.w && y < r.y + r.h;

export class WorldMap {
  readonly width: number;
  readonly height: number;
  readonly biomes: Biome[];
  readonly sites: Site[];
  readonly regions: MapData['regions'];
  readonly roads: Segment[];
  /** Vẫn những con đường đó, mỗi đường là một dãy điểm từ đầu tới cuối. */
  readonly routes: { x: number; y: number }[][];
  readonly buildings: Building[] = [];
  readonly patches: GroundPatch[] = [];
  readonly clearings: Rect[] = [];
  /** Nơi có người ở. reach là bán kính khuôn viên của địa danh có bố cục riêng, 0 là cỡ thường; hostile là sào huyệt tà tu, không có tổ yêu thú nhưng chẳng yên ổn gì. */
  readonly havens: { x: number; y: number; reach: number; hostile?: boolean }[] = [];

  private readonly cols: number;
  private readonly rows: number;
  private readonly biomeIds: Uint8Array;
  private readonly noise = createNoise('chi-tiet');
  private readonly solids: RectIndex;
  private readonly piers: RectIndex;
  /** Sân, lối đi lát đá, bãi bùn khô: đi như đất bằng dù nằm trên núi, tuyết hay đầm lầy. */
  private readonly floors: RectIndex;

  constructor(data: MapData, biomeIds: Uint8Array) {
    if (biomeIds.length !== data.width * data.height) {
      throw new Error('biomes.bin không khớp kích thước trong map.json, hãy chạy lại npm run build-map');
    }
    const toWorld = <T extends { x: number; y: number }>(p: T): T => ({ ...p, x: p.x * DETAIL, y: p.y * DETAIL });
    this.cols = data.width;
    this.rows = data.height;
    this.width = data.width * DETAIL;
    this.height = data.height * DETAIL;
    this.biomes = data.biomes;
    this.biomeIds = biomeIds;
    this.sites = data.sites.map(toWorld);
    this.regions = data.regions.map(toWorld);
    this.routes = data.roads.map((points) => points.map(([x, y]) => ({ x: x * DETAIL, y: y * DETAIL })));
    this.roads = data.roads.flatMap((points) =>
      points.slice(1).map(([bx, by], i) => ({
        ax: points[i][0] * DETAIL,
        ay: points[i][1] * DETAIL,
        bx: bx * DETAIL,
        by: by * DETAIL,
      })),
    );
    for (const s of this.sites) {
      const layout = siteLayout(s.type, s.size, s.id);
      const move = <T extends { x: number; y: number }>(p: T): T => ({ ...p, x: p.x + s.x, y: p.y + s.y });
      this.buildings.push(...layout.buildings.map(move).filter((b) => b.kind === 'ship' || (this.isDry(b) && !this.isOnRoad(b))));
      this.patches.push(...layout.patches.map(move));
      this.clearings.push(...layout.clearings.map(move));
      const far = (p: Rect) => Math.hypot(Math.max(-p.x, p.x + p.w), Math.max(-p.y, p.y + p.h));
      if (s.type !== 'ruin') this.havens.push({ x: s.x, y: s.y, reach: hasOwnLayout(s.id) ? Math.max(...layout.patches.map(far)) : 0, ...(s.type === 'cult' ? { hostile: true } : {}) });
    }
    const scenes = scenery(DETAIL);
    this.buildings.push(...scenes.buildings, ...railings(this.roads, (x, y) => this.biomeAt(x, y)?.key === 'river'));
    this.patches.push(...scenes.patches);
    this.clearings.push(...scenes.clearings);
    const isle = isleGrounds(DETAIL);
    this.patches.push(...isle.patches);
    this.clearings.push(...isle.clearings);
    this.solids = new RectIndex(this.buildings.flatMap(solidParts));
    this.floors = new RectIndex(this.patches.filter((p) => p.kind === 'paving' || p.kind === 'stairs' || p.kind === 'mire'));
    this.piers = new RectIndex(this.patches.filter((p) => p.kind === 'pier'));
  }

  /**
   * Dựng lại những phần này của sơn môn đổ nát; phần nào không có trong danh sách thì vẫn đổ nát. figure là tượng giữa sân.
   * Chỉ đổi hình, không đổi chỗ chắn đường. Ảnh toàn cảnh thì vẫn là hình đổ nát.
   */
  rebuild(parts: readonly string[], figure?: string): void {
    for (const thing of [...this.buildings, ...this.patches]) if (thing.part) thing.worn = !parts.includes(thing.part);
    for (const b of this.buildings) if (b.kind === 'statue') b.figure = figure;
  }

  /**
   * Số hiệu vùng đất của một pixel thế giới. Ranh giới giữa các ô thiết kế được làm cong
   * cho tự nhiên, nhưng kết quả luôn là vùng đất của chính ô đó hoặc một ô kề bên;
   * areaCost dựa vào điều này.
   */
  biomeIdAt(x: number, y: number): number {
    const u = (x + 0.5) / DETAIL - 1 + this.wobble(x, y);
    const v = (y + 0.5) / DETAIL - 1 + this.wobble(x + 1700, y + 900);
    const i = Math.floor(u);
    const j = Math.floor(v);
    const a = this.cell(i, j);
    const b = this.cell(i + 1, j);
    const c = this.cell(i, j + 1);
    const d = this.cell(i + 1, j + 1);
    if (a === b && a === c && a === d) return a;
    const fu = u - i;
    const fv = v - j;
    const wa = (1 - fu) * (1 - fv);
    const wb = fu * (1 - fv);
    const wc = (1 - fu) * fv;
    const wd = fu * fv;
    // Vùng đất nào chiếm phần lớn nhất trong bốn ô quanh điểm này thì thắng.
    const total = (k: number) => (a === k ? wa : 0) + (b === k ? wb : 0) + (c === k ? wc : 0) + (d === k ? wd : 0);
    let best = a;
    let bestTotal = total(a);
    for (const k of [b, c, d]) {
      const t = total(k);
      if (t > bestTotal) {
        best = k;
        bestTotal = t;
      }
    }
    return best;
  }

  /** Vùng đất tại một điểm, hoặc undefined nếu ở ngoài bản đồ. */
  biomeAt(x: number, y: number): Biome | undefined {
    if (x < 0 || y < 0 || x >= this.width || y >= this.height) return undefined;
    return this.biomes[this.biomeIdAt(Math.floor(x), Math.floor(y))];
  }

  /** Bán kính khuôn viên của địa danh có bố cục riêng; 0 là cỡ thường. */
  yardOf({ x, y }: Site): number {
    return this.havens.find((h) => h.x === x && h.y === y)?.reach ?? 0;
  }

  /** Có phải nền do người làm: sân, lối đi, ruộng. */
  isPaved(x: number, y: number): boolean {
    return this.patches.some((p) => inside(p, x, y));
  }

  /** Độ khó đi tại một điểm; 0 là không đi được. */
  moveCostAt(x: number, y: number): number {
    const px = Math.floor(x);
    const py = Math.floor(y);
    if (this.solids.near(px, py)?.some((r) => inside(r, px, py))) return 0;
    if (this.piers.near(px, py)?.some((r) => inside(r, px, py))) return 1;
    const cost = this.biomeAt(px, py)?.moveCost ?? 0;
    return cost > 1 && this.floors.near(px, py)?.some((r) => inside(r, px, py)) ? 1 : cost;
  }

  /**
   * Độ khó của cả ô vuông size×size có góc ở (x, y); 0 nếu có thể có pixel không đi được.
   * Chỉ xem bản thiết kế nên đủ nhanh để tính cho cả thế giới. x, y, size chia hết cho DETAIL.
   */
  areaCost(x: number, y: number, size: number): number {
    const overlaps = (r: Rect) => r.x < x + size && r.y < y + size && r.x + r.w > x && r.y + r.h > y;
    if (this.solids.near(x, y)?.some(overlaps)) return 0;
    const pier = this.piers.near(x, y)?.some((r) => inside(r, x, y) && inside(r, x + size - 1, y + size - 1));
    if (pier) return 1;
    const i0 = x / DETAIL;
    const j0 = y / DETAIL;
    const n = size / DETAIL;
    let sum = 0;
    for (let j = j0 - 1; j <= j0 + n; j++) {
      for (let i = i0 - 1; i <= i0 + n; i++) {
        const c = this.biomes[this.cell(i, j)].moveCost;
        if (c <= 0) return 0;
        if (i >= i0 && j >= j0 && i < i0 + n && j < j0 + n) sum += c;
      }
    }
    const floor = this.floors.near(x, y)?.some((r) => inside(r, x, y) && inside(r, x + size - 1, y + size - 1));
    return floor ? Math.min(1, sum / (n * n)) : sum / (n * n);
  }

  /** Trong [0, 1): khúc lượn lớn cộng răng cưa nhỏ. */
  private wobble(x: number, y: number): number {
    return this.noise.value(x / 19, y / 19) * 0.72 + this.noise.value(x / 5, y / 5) * 0.28;
  }

  /** Ô thiết kế, ngoài mép thì lấy ô ở mép. */
  private cell(i: number, j: number): number {
    const x = i < 0 ? 0 : i >= this.cols ? this.cols - 1 : i;
    const y = j < 0 ? 0 : j >= this.rows ? this.rows - 1 : j;
    return this.biomeIds[y * this.cols + x];
  }

  /** Tường thành chừa lối ở chỗ có đường chạy qua. */
  private isOnRoad({ kind, x, y, w, d }: Building): boolean {
    if (kind !== 'wall') return false;
    return this.roads.some(({ ax, ay, bx, by }) => {
      for (let k = 0; k <= 8; k++) {
        const px = ax + ((bx - ax) * k) / 8;
        const py = ay + ((by - ay) * k) / 8;
        if (Math.abs(px - x) < w / 2 + 10 && py > y - d - 8 && py < y + 8) return true;
      }
      return false;
    });
  }

  private isDry({ x, y, w, d }: Building): boolean {
    for (const py of [y - d, y + 2]) {
      for (const px of [x - w / 2, x, x + w / 2]) {
        const b = this.biomeAt(px, py);
        if (!b || b.level === 0 || b.moveCost === 0) return false;
      }
    }
    return true;
  }
}

export interface MapFiles {
  data: MapData;
  biomeIds: Uint8Array;
}

export async function loadMapFiles(baseUrl: string): Promise<MapFiles> {
  const get = async (file: string) => {
    const res = await fetch(baseUrl + file);
    if (!res.ok) throw new Error(`Không tải được ${file} (${res.status})`);
    return res;
  };
  const inflate = async (file: string) => {
    const stream = (await (await get(file)).blob()).stream().pipeThrough(new DecompressionStream('deflate'));
    return new Uint8Array(await new Response(stream).arrayBuffer());
  };
  const [json, biomeIds] = await Promise.all([get('map.json'), inflate('biomes.bin')]);
  return { data: (await json.json()) as MapData, biomeIds };
}
