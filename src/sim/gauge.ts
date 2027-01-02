/** Thanh canh lúc: một vạch chạy qua chạy lại, bấm khi nó nằm trong vùng vàng. Luyện đan và đột phá cùng dùng. */

/** Số lần bấm của một lượt. */
export const STROKES = 3;
/** Số giây vạch đi từ đầu này sang đầu kia, nhanh dần. */
const SWEEP_SECONDS = [1.2, 1, 0.8];
/** Bề rộng vùng vàng: phần cố định, cộng thêm theo ngộ tính. */
const ZONE_BASE = 0.14;
const ZONE_PER_WIT = 0.009;
const WIDEST = 0.4;

export class Gauge {
  /** Bề rộng vùng vàng, trên thang 0–1. */
  readonly width: number;
  /** Mép trái của vùng vàng. */
  zone = 0;
  /** Từng lần bấm có trúng không. */
  readonly strokes: boolean[] = [];

  private time = 0;
  private readonly random: () => number;

  constructor(wit: number, random: () => number, wide = 1) {
    this.random = random;
    this.width = Math.min(WIDEST, (ZONE_BASE + ZONE_PER_WIT * wit) * wide);
    this.moveZone();
  }

  /** Vạch đang ở đâu trên thang 0–1; chạy qua chạy lại. */
  get heat(): number {
    const t = (this.time / SWEEP_SECONDS[Math.min(this.strokes.length, STROKES - 1)]) % 2;
    return t < 1 ? t : 2 - t;
  }

  get done(): boolean {
    return this.strokes.length >= STROKES;
  }

  get hits(): number {
    return this.strokes.filter(Boolean).length;
  }

  update(seconds: number): void {
    this.time += seconds;
  }

  /** Bấm ngay lúc này. */
  press(): void {
    if (this.done) return;
    const { heat } = this;
    this.strokes.push(heat >= this.zone && heat <= this.zone + this.width);
    this.time = 0;
    this.moveZone();
  }

  /** Vùng vàng không nằm sát đầu trái, để còn kịp nhìn. */
  private moveZone(): void {
    this.zone = 0.25 + this.random() * (0.75 - this.width);
  }
}
