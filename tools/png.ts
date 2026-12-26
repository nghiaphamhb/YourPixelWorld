import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { PNG } from 'pngjs';

export interface Image {
  width: number;
  height: number;
  data: Uint8Array | Uint8ClampedArray;
}

export function encodePng(width: number, height: number, data: Uint8ClampedArray): Buffer {
  const png = new PNG({ width, height });
  png.data = Buffer.from(data.buffer, data.byteOffset, data.byteLength);
  return PNG.sync.write(png);
}

export const readPng = (url: URL): Image => PNG.sync.read(readFileSync(url));

/** Cắt một khung rồi phóng to (scale ≥ 1) hoặc thu nhỏ (scale < 1) kiểu pixel. */
export function crop(img: Image, x: number, y: number, w: number, h: number, scale: number): Image {
  const width = Math.round(w * scale);
  const height = Math.round(h * scale);
  const data = new Uint8ClampedArray(width * height * 4);
  for (let j = 0; j < height; j++) {
    for (let i = 0; i < width; i++) {
      const p = ((y + Math.floor(j / scale)) * img.width + x + Math.floor(i / scale)) * 4;
      data.set(img.data.subarray(p, p + 4), (j * width + i) * 4);
    }
  }
  return { width, height, data };
}

/** Ghi ảnh xem thử vào .preview/ (không đưa vào git) và in đường dẫn. */
export function savePreview(name: string, img: Image): void {
  const dir = new URL('../.preview/', import.meta.url);
  mkdirSync(dir, { recursive: true });
  const file = new URL(name, dir);
  writeFileSync(file, encodePng(img.width, img.height, new Uint8ClampedArray(img.data)));
  console.log(fileURLToPath(file));
}
