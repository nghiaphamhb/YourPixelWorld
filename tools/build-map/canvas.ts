/**
 * Hai lớp ảnh chồng nhau:
 *  - ground:  mặt đất, đường, bóng đổ, sân (nhân vật đi bên trên)
 *  - objects: cây, nhà, tháp trên nền trong suốt
 * Chỉ dùng cho ảnh toàn cảnh; hình khi xem gần nằm ở src/render/detail/.
 */
export type Rgb = readonly [number, number, number];

export const rgb = (hex: string): Rgb => [
  parseInt(hex.slice(0, 2), 16),
  parseInt(hex.slice(2, 4), 16),
  parseInt(hex.slice(4, 6), 16),
];

export class MapCanvas {
  readonly width: number;
  readonly height: number;
  readonly ground: Uint8ClampedArray;
  readonly objects: Uint8ClampedArray;

  constructor(width: number, height: number) {
    this.width = width;
    this.height = height;
    this.ground = new Uint8ClampedArray(width * height * 4);
    this.objects = new Uint8ClampedArray(width * height * 4);
  }

  private index(x: number, y: number): number {
    return x < 0 || y < 0 || x >= this.width || y >= this.height ? -1 : (y * this.width + x) * 4;
  }

  /** Tô mặt đất; xoá vật thể đang che đúng pixel đó (đường đi dọn cây). */
  putGround(x: number, y: number, c: Rgb): void {
    const p = this.index(x, y);
    if (p < 0) return;
    this.ground.set(c, p);
    this.ground[p + 3] = 255;
    this.objects.fill(0, p, p + 4);
  }

  putObject(x: number, y: number, c: Rgb): void {
    const p = this.index(x, y);
    if (p < 0) return;
    this.objects.set(c, p);
    this.objects[p + 3] = 255;
  }

  /** Làm tối pixel đang nhìn thấy. */
  shade(x: number, y: number, factor: number): void {
    const p = this.index(x, y);
    if (p < 0) return;
    const layer = this.objects[p + 3] ? this.objects : this.ground;
    for (let j = 0; j < 3; j++) layer[p + j] *= factor;
  }

  groundRect(x: number, y: number, w: number, h: number, hex: string): void {
    const c = rgb(hex);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.putGround(x + i, y + j, c);
  }

  objectRect(x: number, y: number, w: number, h: number, hex: string): void {
    const c = rgb(hex);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.putObject(x + i, y + j, c);
  }
}

/** Chồng objects lên ground thành một ảnh để xem. */
export function flatten(ground: Uint8Array | Uint8ClampedArray, objects: Uint8Array | Uint8ClampedArray): Uint8ClampedArray {
  const out = new Uint8ClampedArray(ground);
  for (let p = 0; p < out.length; p += 4) {
    if (objects[p + 3]) for (let j = 0; j < 4; j++) out[p + j] = objects[p + j];
  }
  return out;
}
