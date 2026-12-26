/** Luyện đan: các đan phương, và một mẻ đan đang luyện. */
import type { ItemId, PillId } from './items.ts';

export interface Recipe {
  pill: PillId;
  needs: { item: ItemId; count: number }[];
  mana: number;
}

export const RECIPES: Recipe[] = [
  { pill: 'mend-pill', needs: [{ item: 'blood-herb', count: 2 }], mana: 15 },
  { pill: 'qi-pill', needs: [{ item: 'qi-flower', count: 2 }, { item: 'core-low', count: 1 }], mana: 25 },
  { pill: 'sense-pill', needs: [{ item: 'night-flower', count: 2 }], mana: 20 },
  { pill: 'life-pill', needs: [{ item: 'ice-lotus', count: 2 }, { item: 'core-high', count: 1 }], mana: 40 },
];

/** Mỗi mẻ thêm lửa chừng này lần; trúng lửa bao nhiêu lần thì được bấy nhiêu viên. */
export const STOKES = 3;
/** Số giây ngọn lửa đi từ đầu này sang đầu kia, nhanh dần. */
const SWEEP_SECONDS = [1.2, 1, 0.8];
/** Bề rộng vùng lửa vừa: phần cố định, cộng thêm theo ngộ tính. */
const ZONE_BASE = 0.14;
const ZONE_PER_WIT = 0.009;

export class Brew {
  readonly recipe: Recipe;
  /** Bề rộng vùng lửa vừa, trên thang 0–1. */
  readonly width: number;
  /** Mép trái của vùng lửa vừa. */
  zone = 0;
  /** Từng lần thêm lửa có trúng không. */
  readonly strokes: boolean[] = [];

  private time = 0;
  private readonly random: () => number;

  constructor(recipe: Recipe, wit: number, random: () => number) {
    this.recipe = recipe;
    this.random = random;
    this.width = Math.min(0.4, ZONE_BASE + ZONE_PER_WIT * wit);
    this.moveZone();
  }

  /** Ngọn lửa đang ở đâu trên thang 0–1; chạy qua chạy lại. */
  get heat(): number {
    const t = (this.time / SWEEP_SECONDS[Math.min(this.strokes.length, STOKES - 1)]) % 2;
    return t < 1 ? t : 2 - t;
  }

  get done(): boolean {
    return this.strokes.length >= STOKES;
  }

  /** Số viên thành đan. */
  get yield(): number {
    return this.strokes.filter(Boolean).length;
  }

  update(seconds: number): void {
    this.time += seconds;
  }

  /** Thêm lửa ngay lúc này. */
  stoke(): void {
    if (this.done) return;
    const { heat } = this;
    this.strokes.push(heat >= this.zone && heat <= this.zone + this.width);
    this.time = 0;
    this.moveZone();
  }

  /** Vùng lửa vừa không nằm sát đầu trái, để còn kịp nhìn. */
  private moveZone(): void {
    this.zone = 0.25 + this.random() * (0.75 - this.width);
  }
}
