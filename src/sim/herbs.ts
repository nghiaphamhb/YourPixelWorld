/**
 * Linh thảo mọc trên cả thế giới. Thế giới chia thành ô, mỗi ô có tối đa một cây;
 * loài và vị trí chỉ phụ thuộc vào bản đồ. Hái rồi thì một thời gian sau mới mọc lại.
 */
import { itemById, type HerbId } from './items.ts';
import type { Point } from './navigator.ts';
import type { Land } from './wilds.ts';
import { hash2 } from '../world/noise.ts';

export interface HerbSpecies {
  id: HerbId;
  /** Mã các vùng đất nó mọc, và cách gọi cho người chơi. */
  habitats: string[];
  home: string;
  /** Khả năng một ô hợp đất có cây này. */
  chance: number;
  regrowYears: number;
}

export const HERBS: HerbSpecies[] = [
  { id: 'blood-herb', habitats: ['grassland', 'forest', 'savanna', 'hill'], home: 'đồng cỏ, rừng, đồi, thảo nguyên', chance: 0.4, regrowYears: 1 },
  { id: 'qi-flower', habitats: ['spirit-land', 'jungle', 'mountain'], home: 'linh địa, rừng nhiệt đới, núi đá', chance: 0.4, regrowYears: 2 },
  { id: 'night-flower', habitats: ['swamp', 'blood-forest', 'demon-land'], home: 'đầm lầy, huyết lâm, ma thổ', chance: 0.4, regrowYears: 2 },
  { id: 'ice-lotus', habitats: ['high-mountain', 'snow-peak', 'ice'], home: 'núi cao, đỉnh tuyết, đất băng', chance: 0.12, regrowYears: 5 },
];

const CELL = 220;
/** Phải rộng hơn tầm quét thần thức. */
const NEAR = 1200;
/** Sân làng, sân tông môn không mọc linh thảo. */
const YARD = 180;
const DAYS_PER_YEAR = 365;

export interface Herb extends Point {
  readonly key: string;
  readonly species: HerbSpecies;
  readonly name: string;
}

/** Mã cây và ngày tuổi của người chơi lúc hái. */
export type Picked = Record<string, number>;

export class Garden {
  /** Những cây quanh đây chưa bị hái. */
  herbs: Herb[] = [];

  private readonly land: Land;
  private readonly picked: Picked;
  private readonly spots = new Map<string, Herb | undefined>();

  constructor(land: Land, picked: Picked = {}) {
    this.land = land;
    this.picked = { ...picked };
  }

  /** reach là tầm nhìn xa nhất lúc này. */
  update(eye: Point, day: number, reach = 0): void {
    const near = Math.max(NEAR, reach);
    this.herbs = [];
    for (let cy = Math.floor((eye.y - near) / CELL); cy <= (eye.y + near) / CELL; cy++) {
      for (let cx = Math.floor((eye.x - near) / CELL); cx <= (eye.x + near) / CELL; cx++) {
        const herb = this.herbIn(cx, cy);
        if (herb && this.isGrown(herb, day)) this.herbs.push(herb);
      }
    }
  }

  /** Hái một cây; trả về false nếu cây không còn ở đó. */
  pick(herb: Herb, day: number): boolean {
    if (!this.isGrown(herb, day)) return false;
    this.picked[herb.key] = day;
    this.herbs = this.herbs.filter((h) => h !== herb);
    return true;
  }

  /** Những cây chưa mọc lại, để lưu. */
  remembered(day: number): Picked {
    return Object.fromEntries(
      Object.entries(this.picked).filter(([key]) => {
        const [cx, cy] = key.split(',').map(Number);
        const herb = this.herbIn(cx, cy);
        return herb && !this.isGrown(herb, day);
      }),
    );
  }

  private isGrown(herb: Herb, day: number): boolean {
    const at = this.picked[herb.key];
    return at === undefined || day - at >= herb.species.regrowYears * DAYS_PER_YEAR;
  }

  private herbIn(cx: number, cy: number): Herb | undefined {
    const key = `${cx},${cy}`;
    if (!this.spots.has(key)) this.spots.set(key, this.plant(cx, cy, key));
    return this.spots.get(key);
  }

  private plant(cx: number, cy: number, key: string): Herb | undefined {
    const x = Math.floor((cx + hash2(cx, cy, 61)) * CELL);
    const y = Math.floor((cy + hash2(cx, cy, 62)) * CELL);
    const biome = this.land.biomeAt(x, y);
    const species = HERBS.find((h) => biome && h.habitats.includes(biome.key));
    if (!species || hash2(cx, cy, 63) >= species.chance || !this.land.canStand(x, y)) return undefined;
    if (this.land.havens.some((h) => Math.hypot(h.x - x, h.y - y) < YARD)) return undefined;
    return { key, species, name: itemById(species.id).name, x, y };
  }
}
