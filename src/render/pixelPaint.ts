/** Mặt vẽ từng pixel cho hiệu ứng lớn: không đụng tới DOM, nên chạy được trong test. */

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

const packed = new Map<string, number>();
/** '#rrggbb' thành số theo thứ tự byte của ImageData, chưa có alpha. */
function pack(color: string): number {
  let value = packed.get(color);
  if (value === undefined) {
    const n = parseInt(color.slice(1), 16);
    value = ((n & 255) << 16) | (n & 0xff00) | (n >> 16);
    packed.set(color, value);
  }
  return value;
}

/** Ngưỡng chấm của một điểm, 0 tới 1. */
export const grain = (x: number, y: number) => BAYER[(y & 3) * 4 + (x & 3)] / 16;

export class PixelPaint {
  readonly width: number;
  readonly height: number;
  readonly bytes: Uint8ClampedArray<ArrayBuffer>;
  /** Có gì vẽ lên từ lần xoá trước không. */
  used = false;

  private readonly pixels: Uint32Array;

  constructor(width: number, height: number) {
    this.width = width;
    this.height = height;
    const buffer = new ArrayBuffer(width * height * 4);
    this.bytes = new Uint8ClampedArray(buffer);
    this.pixels = new Uint32Array(buffer);
  }

  clear(): void {
    this.pixels.fill(0);
    this.used = false;
  }

  dot(x: number, y: number, color: string, w = 1, h = 1, alpha = 1): void {
    const left = Math.round(x);
    const top = Math.round(y);
    const value = ((pack(color) | (Math.round(alpha * 255) << 24)) >>> 0);
    for (let j = Math.max(0, top); j < Math.min(this.height, top + h); j++) {
      for (let i = Math.max(0, left); i < Math.min(this.width, left + w); i++) this.pixels[j * this.width + i] = value;
    }
    this.used = true;
  }

  /** Chỗ thưa chỗ dày bằng chấm thay cho mờ dần; density từ 0 tới 1. */
  mist(x: number, y: number, color: string, density: number, alpha = 1): void {
    const i = Math.round(x);
    const j = Math.round(y);
    if (density > grain(i, j) + 0.03) this.dot(i, j, color, 1, 1, alpha);
  }
}
