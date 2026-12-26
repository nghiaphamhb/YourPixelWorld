/** Một hình pixel vẽ sẵn, dán được nhiều lần. Màu là số 0xRRGGBB; NONE là trong suốt. */
export const NONE = -1;

export const hex = (s: string) => parseInt(s, 16);

/** Sáng thêm (amount > 0) hoặc tối đi, mỗi kênh cộng cùng một lượng. */
export function tint(color: number, amount: number): number {
  const channel = (shift: number) => Math.max(0, Math.min(255, ((color >> shift) & 255) + amount)) << shift;
  return channel(16) | channel(8) | channel(0);
}

export class Stamp {
  readonly width: number;
  readonly height: number;
  /** Cột nằm đúng toạ độ x khi dán. Hàng cuối luôn là hàng chân. */
  readonly footX: number;
  readonly pixels: Int32Array;

  constructor(width: number, height: number, footX = width >> 1) {
    this.width = width;
    this.height = height;
    this.footX = footX;
    this.pixels = new Int32Array(width * height).fill(NONE);
  }

  get(x: number, y: number): number {
    return x < 0 || y < 0 || x >= this.width || y >= this.height ? NONE : this.pixels[y * this.width + x];
  }

  put(x: number, y: number, color: number): void {
    if (x >= 0 && y >= 0 && x < this.width && y < this.height) this.pixels[y * this.width + x] = color;
  }

  rect(x: number, y: number, w: number, h: number, color: number): void {
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) this.put(i, j, color);
  }

  /** Vẽ từ mảng chuỗi, mỗi ký tự một pixel; ký tự không có trong bảng màu là trong suốt. */
  rows(x: number, y: number, rows: string[], colors: Record<string, number>): void {
    rows.forEach((row, j) => [...row].forEach((ch, i) => ch in colors && this.put(x + i, y + j, colors[ch])));
  }
}
