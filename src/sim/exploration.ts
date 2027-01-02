import type { Vision } from './spiritSense.ts';

/** Những nơi nhân vật đã từng nhìn thấy. Phần còn lại của thế giới bị sương mù che. */

/** Mỗi ô lưới rộng chừng này pixel thế giới. */
export const FOG_CELL = 32;
/** Độ rõ từ mức này trở lên thì coi là đã khám phá. */
const SEEN = 128;

export class Exploration {
  readonly cols: number;
  readonly rows: number;
  /** Độ rõ của từng ô: 0 là sương dày, 255 là thấy hẳn. Chỉ tăng, không giảm. */
  readonly clarity: Uint8Array;
  /** Tăng mỗi khi có ô rõ thêm, để phần vẽ biết lúc nào cần cập nhật. */
  version = 0;

  constructor(width: number, height: number) {
    this.cols = Math.ceil(width / FOG_CELL);
    this.rows = Math.ceil(height / FOG_CELL);
    this.clarity = new Uint8Array(this.cols * this.rows);
  }

  /** Mở sương ở những chỗ nhìn thấy được từ (x, y). */
  reveal(x: number, y: number, vision: Vision): void {
    let changed = false;
    const reach = Math.ceil(vision.reach / FOG_CELL);
    const column = Math.floor(x / FOG_CELL);
    const row = Math.floor(y / FOG_CELL);
    for (let j = Math.max(0, row - reach); j <= Math.min(this.rows - 1, row + reach); j++) {
      for (let i = Math.max(0, column - reach); i <= Math.min(this.cols - 1, column + reach); i++) {
        const value = Math.round(vision.clarityAt((i + 0.5) * FOG_CELL - x, (j + 0.5) * FOG_CELL - y) * 255);
        const p = j * this.cols + i;
        if (value > this.clarity[p]) {
          this.clarity[p] = value;
          changed = true;
        }
      }
    }
    if (changed) this.version++;
  }

  /** Thay toàn bộ bằng phần đã lưu từ lần chơi trước. */
  restore(clarity: Uint8Array): void {
    this.clarity.set(clarity);
    this.version++;
  }

  isExplored(x: number, y: number): boolean {
    const i = Math.floor(x / FOG_CELL);
    const j = Math.floor(y / FOG_CELL);
    return i >= 0 && j >= 0 && i < this.cols && j < this.rows && this.clarity[j * this.cols + i] >= SEEN;
  }

  /** Trong vòng bán kính này quanh (x, y) đã có chỗ nào khám phá chưa? */
  hasGlimpsed(x: number, y: number, radius: number): boolean {
    const top = Math.max(0, Math.floor((y - radius) / FOG_CELL));
    const bottom = Math.min(this.rows - 1, Math.floor((y + radius) / FOG_CELL));
    const left = Math.max(0, Math.floor((x - radius) / FOG_CELL));
    const right = Math.min(this.cols - 1, Math.floor((x + radius) / FOG_CELL));
    for (let j = top; j <= bottom; j++) {
      for (let i = left; i <= right; i++) {
        if (this.clarity[j * this.cols + i] >= SEEN && Math.hypot((i + 0.5) * FOG_CELL - x, (j + 0.5) * FOG_CELL - y) <= radius) return true;
      }
    }
    return false;
  }

  /** Khung size×size có góc ở (x, y) có chỗ nào không bị sương che kín? */
  touches(x: number, y: number, size: number): boolean {
    // Nới một ô vì sương được làm mờ giữa các ô kề nhau.
    const x1 = Math.min(this.cols - 1, Math.floor((x + size - 1) / FOG_CELL) + 1);
    const y1 = Math.min(this.rows - 1, Math.floor((y + size - 1) / FOG_CELL) + 1);
    for (let j = Math.max(0, Math.floor(y / FOG_CELL) - 1); j <= y1; j++) {
      for (let i = Math.max(0, Math.floor(x / FOG_CELL) - 1); i <= x1; i++) {
        if (this.clarity[j * this.cols + i]) return true;
      }
    }
    return false;
  }
}
