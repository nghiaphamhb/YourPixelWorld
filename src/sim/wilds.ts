/**
 * Yêu thú trên cả thế giới. Thế giới chia thành ô, mỗi ô có tối đa một tổ, vị trí và loài
 * chỉ phụ thuộc vào bản đồ. Chỉ những tổ gần người chơi mới có yêu thú thật.
 */
import { Beast } from './beast.ts';
import type { Point } from './navigator.ts';
import { SPECIES, type Species } from './species.ts';
import { hash2 } from '../world/noise.ts';

const CELL = 480;
const DENSITY = 0.65;
/** Quanh làng, thành, tông môn chừng này thì không có tổ. */
const SAFE_RADIUS = 420;
/** Tổ gần người chơi hơn chừng này thì có yêu thú; xa hơn FAR thì cất đi. Phải rộng hơn tầm tập trung thần thức. */
const NEAR = 1200;
const FAR = 1500;
/** Yêu thú không hiện ra ngay trước mặt người chơi. */
const UNSEEN = 260;
const UNSEEN_AT_START = 130;
/** Bị hạ rồi thì bao nhiêu ngày sau tổ mới có con khác. */
export const RESPAWN_DAYS = 730;
const CORPSE_SECONDS = 2;

/** Mã tổ và ngày tuổi của người chơi lúc hạ nó. */
export type Slain = Record<string, number>;

interface Lair extends Point {
  species: Species;
  count: number;
}

export interface Land {
  biomeAt(x: number, y: number): { key: string } | undefined;
  canStand(x: number, y: number): boolean;
  /** Tâm những nơi có người ở; reach là bán kính khuôn viên nếu rộng hơn bình thường. */
  havens: (Point & { reach?: number })[];
}

export class Wilds {
  readonly beasts: Beast[] = [];

  private readonly land: Land;
  private readonly slain: Slain;
  private readonly lairs = new Map<string, Lair | undefined>();
  private started = false;

  constructor(land: Land, slain: Slain = {}) {
    this.land = land;
    this.slain = { ...slain };
  }

  /**
   * Thêm bớt yêu thú theo chỗ đứng; trả về những con vừa bị hạ. Hành động của từng con do Combat gọi.
   * reach là tầm nhìn xa nhất lúc này, soul là chỗ nguyên anh nếu nó đang ở ngoài.
   */
  update(eye: Point, day: number, reach = 0, soul?: Point): Beast[] {
    const eyes = soul ? [eye, soul] : [eye];
    const near = Math.max(NEAR, reach + 100);
    const apart = (p: Point) => Math.min(...eyes.map((e) => Math.hypot(p.x - e.x, p.y - e.y)));
    const felled = this.beasts.filter((b) => b.down && !(b.key in this.slain));
    for (const b of felled) this.slain[b.key] = day;
    for (let i = this.beasts.length - 1; i >= 0; i--) {
      const b = this.beasts[i];
      if (b.fallen > CORPSE_SECONDS || apart(b) > near + FAR - NEAR) this.beasts.splice(i, 1);
    }
    const unseen = this.started ? UNSEEN : UNSEEN_AT_START;
    this.started = true;
    for (const at of eyes) this.populate(at, near, unseen, day, apart);
    return felled;
  }

  private populate(at: Point, near: number, unseen: number, day: number, apart: (p: Point) => number): void {
    for (let cy = Math.floor((at.y - near) / CELL); cy <= (at.y + near) / CELL; cy++) {
      for (let cx = Math.floor((at.x - near) / CELL); cx <= (at.x + near) / CELL; cx++) {
        const lair = this.lairIn(cx, cy);
        if (!lair || apart(lair) > near || apart(lair) < unseen) continue;
        for (let n = 0; n < lair.count; n++) {
          const key = `${cx},${cy},${n}`;
          if (this.beasts.some((b) => b.key === key)) continue;
          if (key in this.slain) {
            if (day - this.slain[key] < RESPAWN_DAYS) continue;
            delete this.slain[key];
          }
          const side = lair.count > 1 ? n * 2 - 1 : 0;
          this.beasts.push(new Beast(lair.species, key, { x: lair.x + n * 14, y: lair.y }, side, this.land.canStand));
        }
      }
    }
  }

  /** Những con chưa tới hạn xuất hiện lại, để lưu. */
  remembered(day: number): Slain {
    return Object.fromEntries(Object.entries(this.slain).filter(([, at]) => day - at < RESPAWN_DAYS));
  }

  private lairIn(cx: number, cy: number): Lair | undefined {
    const key = `${cx},${cy}`;
    if (!this.lairs.has(key)) this.lairs.set(key, this.placeLair(cx, cy));
    return this.lairs.get(key);
  }

  private placeLair(cx: number, cy: number): Lair | undefined {
    if (hash2(cx, cy, 41) > DENSITY) return undefined;
    const x = Math.floor((cx + hash2(cx, cy, 42)) * CELL);
    const y = Math.floor((cy + hash2(cx, cy, 43)) * CELL);
    const biome = this.land.biomeAt(x, y);
    if (!biome || !this.land.canStand(x, y) || !this.land.canStand(x + 14, y)) return undefined;
    if (this.land.havens.some((h) => Math.hypot(h.x - x, h.y - y) < Math.max(SAFE_RADIUS, h.reach ?? 0))) return undefined;
    const kinds = SPECIES.filter((s) => s.habitats.includes(biome.key));
    if (!kinds.length) return undefined;
    const species = kinds[Math.floor(hash2(cx, cy, 44) * kinds.length)];
    if (hash2(cx, cy, 46) >= (species.rarity ?? 1)) return undefined;
    return { x, y, species, count: hash2(cx, cy, 45) < species.pairs ? 2 : 1 };
  }
}
