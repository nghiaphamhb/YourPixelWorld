/**
 * Yêu thú trên cả thế giới. Thế giới chia thành ô, mỗi ô có tối đa một tổ cho mỗi lượt đặt,
 * vị trí và loài chỉ phụ thuộc vào bản đồ. Loài thêm sau nằm ở lượt 2 nên tổ cũ vẫn ở nguyên chỗ. Chỉ những tổ gần người chơi mới có yêu thú thật.
 */
import { Beast } from './beast.ts';
import { DEN_CLEAR } from './bosses.ts';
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
/** Chừng này phần số tổ có con đầu đàn, nhưng không ở gần làng khởi đầu. */
const CHIEF_SHARE = 0.07;
const CHIEF_REMOTE = 1600;

/** Mỗi lượt đặt tổ dùng bộ số riêng của `hash2` và phần đầu mã tổ riêng. */
const WAVES = [
  { salt: 40, prefix: '', kinds: SPECIES.filter((s) => !s.wave) },
  { salt: 80, prefix: 'b', kinds: SPECIES.filter((s) => s.wave === 2) },
];
type Wave = (typeof WAVES)[number];

/** Mã tổ và ngày tuổi của người chơi lúc hạ nó. */
export type Slain = Record<string, number>;

interface Lair extends Point {
  species: Species;
  count: number;
  /** Con đầu tiên của tổ là đầu đàn. */
  chief: boolean;
}

export interface Land {
  biomeAt(x: number, y: number): { key: string } | undefined;
  canStand(x: number, y: number): boolean;
  /** Tâm những nơi có người ở; reach là bán kính khuôn viên nếu rộng hơn bình thường. */
  havens: (Point & { reach?: number })[];
  /** Làng khởi đầu: loài mạnh không làm tổ gần đó. */
  home?: Point;
  /** Chỗ nằm của boss: không loài nào làm tổ quanh đó. */
  dens?: Point[];
}

export class Wilds {
  /** Những con thật; ảo ảnh thì nằm ở `images` của chủ nó. */
  private readonly real: Beast[] = [];
  private readonly land: Land;
  private readonly slain: Slain;
  private readonly lairs = new Map<string, Lair | undefined>();
  private started = false;

  constructor(land: Land, slain: Slain = {}) {
    this.land = land;
    this.slain = { ...slain };
  }

  /** Mọi con đang ở quanh đây, kể cả ảo ảnh. */
  get beasts(): Beast[] {
    return this.real.flatMap((b) => (b.images.length ? [b, ...b.images.filter((image) => !image.down)] : b));
  }

  /**
   * Thêm bớt yêu thú theo chỗ đứng; trả về những con vừa bị hạ. Hành động của từng con do Combat gọi.
   * reach là tầm nhìn xa nhất lúc này, soul là chỗ nguyên anh nếu nó đang ở ngoài.
   */
  update(eye: Point, day: number, reach = 0, soul?: Point): Beast[] {
    const eyes = soul ? [eye, soul] : [eye];
    const near = Math.max(NEAR, reach + 100);
    const apart = (p: Point) => Math.min(...eyes.map((e) => Math.hypot(p.x - e.x, p.y - e.y)));
    const felled = this.real.filter((b) => b.down && !(b.key in this.slain));
    for (const b of felled) this.slain[b.key] = day;
    for (let i = this.real.length - 1; i >= 0; i--) {
      const b = this.real[i];
      if (b.fallen > CORPSE_SECONDS || apart(b) > near + FAR - NEAR) this.real.splice(i, 1);
    }
    const unseen = this.started ? UNSEEN : UNSEEN_AT_START;
    this.started = true;
    for (const at of eyes) this.populate(at, near, unseen, day, apart);
    return felled;
  }

  private populate(at: Point, near: number, unseen: number, day: number, apart: (p: Point) => number): void {
    for (let cy = Math.floor((at.y - near) / CELL); cy <= (at.y + near) / CELL; cy++) {
      for (let cx = Math.floor((at.x - near) / CELL); cx <= (at.x + near) / CELL; cx++) {
        for (const wave of WAVES) {
          const lair = this.lairIn(cx, cy, wave);
          if (!lair || apart(lair) > near || apart(lair) < unseen) continue;
          for (let n = 0; n < lair.count; n++) this.settle(lair, n, `${wave.prefix}${cx},${cy},${n}`, day);
        }
      }
    }
  }

  /** Cho con thứ n của một tổ hiện ra, nếu nó chưa có mặt và chưa bị hạ gần đây. */
  private settle(lair: Lair, n: number, key: string, day: number): void {
    if (this.real.some((b) => b.key === key)) return;
    if (key in this.slain) {
      if (day - this.slain[key] < RESPAWN_DAYS) return;
      delete this.slain[key];
    }
    // Đi đôi thì mỗi con một bên; cả đàn thì bên nào gần cứ vào.
    const side = lair.count === 2 ? n * 2 - 1 : 0;
    this.real.push(new Beast(lair.species, key, { x: lair.x + (n % 3) * 14, y: lair.y + Math.floor(n / 3) * 14 }, side, this.land.canStand, lair.chief && n === 0));
  }

  /** Những con chưa tới hạn xuất hiện lại, để lưu. */
  remembered(day: number): Slain {
    return Object.fromEntries(Object.entries(this.slain).filter(([, at]) => day - at < RESPAWN_DAYS));
  }

  private lairIn(cx: number, cy: number, wave: Wave): Lair | undefined {
    const key = `${wave.prefix}${cx},${cy}`;
    if (!this.lairs.has(key)) this.lairs.set(key, this.placeLair(cx, cy, wave));
    return this.lairs.get(key);
  }

  private placeLair(cx: number, cy: number, { salt, kinds: all }: Wave): Lair | undefined {
    const pick = (n: number) => hash2(cx, cy, salt + n);
    if (pick(1) > DENSITY) return undefined;
    const x = Math.floor((cx + pick(2)) * CELL);
    const y = Math.floor((cy + pick(3)) * CELL);
    const biome = this.land.biomeAt(x, y);
    if (!biome || !this.land.canStand(x, y) || !this.land.canStand(x + 14, y)) return undefined;
    if (this.land.havens.some((h) => Math.hypot(h.x - x, h.y - y) < Math.max(SAFE_RADIUS, h.reach ?? 0))) return undefined;
    if (this.land.dens?.some((d) => Math.hypot(d.x - x, d.y - y) < DEN_CLEAR)) return undefined;
    const { home } = this.land;
    const far = home ? Math.hypot(home.x - x, home.y - y) : Infinity;
    const kinds = all.filter((s) => s.habitats.includes(biome.key) && far >= (s.remote ?? 0));
    if (!kinds.length) return undefined;
    const species = kinds[Math.floor(pick(4) * kinds.length)];
    if (pick(6) >= (species.rarity ?? 1)) return undefined;
    const [least, most] = species.flock ?? [1, 1];
    const count = species.flock ? least + Math.floor(pick(5) * (most - least + 1)) : pick(5) < species.pairs ? 2 : 1;
    return { x, y, species, count, chief: far >= CHIEF_REMOTE && pick(7) < CHIEF_SHARE };
  }
}
