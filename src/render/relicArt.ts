/** Hình ấn đá, lá cờ và chuông đồng khi đang ra đòn, vẽ bằng hàm vì có nhiều cỡ và nhiều trạng thái. Không cần màn hình; `RelicView` đưa lên bản đồ, `view-sprites` chụp ra xem. */
import { hash2 } from '../world/noise.ts';

const INK = 0x1b1626;

const clamp = (v: number, low = 0, high = 1) => Math.max(low, Math.min(high, v));

function mix(a: number, b: number, share: number): number {
  const channel = (shift: number) => Math.round(((a >> shift) & 255) + (((b >> shift) & 255) - ((a >> shift) & 255)) * share) << shift;
  return channel(16) | channel(8) | channel(0);
}

/** Ảnh RGBA; (footX, footY) là chỗ đặt trùng với chân trên bản đồ. */
export class RelicImage {
  readonly width: number;
  readonly height: number;
  readonly footX: number;
  readonly footY: number;
  readonly bytes: Uint8ClampedArray<ArrayBuffer>;

  constructor(width: number, height: number, footX: number, footY: number) {
    this.width = width;
    this.height = height;
    this.footX = footX;
    this.footY = footY;
    this.bytes = new Uint8ClampedArray(new ArrayBuffer(width * height * 4));
  }

  /** Toạ độ tính từ chân. */
  put(x: number, y: number, color: number, alpha = 1): void {
    const i = Math.round(x) + this.footX;
    const j = Math.round(y) + this.footY;
    if (i < 0 || j < 0 || i >= this.width || j >= this.height) return;
    this.bytes.set([(color >> 16) & 255, (color >> 8) & 255, color & 255, Math.round(alpha * 255)], (j * this.width + i) * 4);
  }

  rect(x: number, y: number, w: number, h: number, color: number): void {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.put(Math.round(x) + i, Math.round(y) + j, color);
  }
}

/** Ấn đá vuông, núm là quả núi ba đỉnh, mặt trước khắc triện son. size là 1 cho Trấn Áp, 2 cho Sơn Băng, nhỏ hơn 1 lúc bay về tay. */
export function sealImage(size: number): RelicImage {
  const width = Math.round(34 * size);
  const front = Math.round(17 * size);
  const depth = Math.round(9 * size);
  const knob = Math.round(19 * size);
  const left = -(width >> 1);
  const top = -front + 1;
  const image = new RelicImage(width + 4, front + depth + knob + 4, (width >> 1) + 2, front + depth + knob + 2);
  const stone = [0xb9b6c4, 0x918d9f, 0x716c80, 0x565064];
  for (let j = 0; j < front; j++) {
    for (let i = 0; i < width; i++) {
      const [u, v] = [i / width, j / front];
      let color = u < 0.06 ? stone[0] : u > 0.86 ? stone[3] : hash2(Math.floor(i / 3), j >> 1, 3) < 0.16 ? stone[3] : u > 0.62 ? mix(stone[2], stone[3], 0.45) : stone[2];
      // Hai nẹp đồng trên dưới.
      if (v < 0.14) color = u > 0.8 ? 0xa8742e : 0xe0b04c;
      if (v > 0.84) color = u > 0.8 ? 0x8a5a24 : 0xc98a2e;
      if (i === 0 || i === width - 1 || j === front - 1) color = mix(color, INK, 0.6);
      image.put(left + i, top + j, color);
    }
  }
  // Triện son: ba nét đứng trên một nét ngang, như chữ núi.
  const stroke = Math.max(1, Math.round(2 * size));
  const tall = Math.round(9 * size);
  const short = tall - Math.round(3 * size);
  const [x, y] = [Math.round(-7 * size), top + Math.round(4 * size)];
  for (const [at, high] of [[0, short], [6, tall], [12, short]]) image.rect(x + Math.round(at * size), y + tall - high, stroke, high, 0xd8432f);
  image.rect(x, y + tall - stroke, Math.round(12 * size) + stroke, stroke, 0xd8432f);
  // Mặt trên lùi dần vào.
  for (let j = 0; j < depth; j++) {
    const inset = Math.round((depth - j) * 0.55);
    for (let i = inset; i < width - inset; i++) image.put(left + i, top - depth + j, i === inset || i === width - inset - 1 || j === 0 ? mix(stone[1], INK, 0.5) : i < width * 0.35 ? stone[0] : stone[1]);
  }
  const ridge = (u: number) => Math.max(0, 1 - Math.abs(u) / 0.5, 0.62 - Math.abs(u + 0.52) / 0.62, 0.55 - Math.abs(u - 0.52) / 0.66);
  const base = top - Math.round(depth * 0.35);
  const half = Math.round(13 * size);
  for (let i = -half; i <= half; i++) {
    const high = Math.round(knob * ridge(i / half) + (hash2(i, 0, 9) - 0.5) * 1.6 * size);
    const sunny = ridge((i - 1) / half) < ridge((i + 1) / half);
    for (let j = 0; j < high; j++) {
      const v = j / knob;
      const color = v > 0.66 ? (sunny ? 0xffffff : 0xcfd8ea) : v > 0.3 ? (sunny ? 0x7fc0a4 : 0x3f7f72) : sunny ? 0x5fa08a : 0x2f6a62;
      image.put(i, base - j, j === high - 1 ? mix(color, INK, 0.45) : color);
    }
  }
  return image;
}

/** Số hình của một vòng cờ bay. */
export const FLAG_FRAMES = 12;

/** Cờ tam giác xanh tím viền vàng, thêu tia sét; lit là vừa có nhịp sét. */
export function flagImage(frame: number, lit = false): RelicImage {
  const image = new RelicImage(28, 38, 3, 35);
  const phase = (frame / FLAG_FRAMES) * Math.PI * 2;
  const [tall, long, high] = [27, 18, 13];
  image.rect(0, -tall, 1, tall + 1, 0x8a5a38);
  image.rect(1, -tall, 1, tall + 1, 0x4b3122);
  image.rect(0, -tall - 3, 2, 3, 0xffd25e);
  for (let i = 0; i < long; i++) {
    const u = i / long;
    const reach = high * (1 - u);
    const top = -tall + 1 + i * 0.22 + Math.sin(phase - i * 0.55) * u * 2.2;
    const fold = Math.sin(phase - i * 0.55 + 1);
    const thread = u < 0.28 ? 0.2 + (u - 0.12) * 1.4 : u < 0.36 ? 0.34 : 0.3 + (u - 0.36) * 1.6;
    for (let j = 0; j <= reach; j++) {
      let color = fold > 0.35 ? 0x8f86f2 : fold > -0.5 ? 0x6a5ed8 : 0x473ba6;
      if (j < 1 || j >= reach - 1) color = 0xffd25e;
      if (u > 0.12 && u < 0.5 && Math.abs(j / high - thread) < 0.09) color = 0xfff6c8;
      image.put(2 + i, top + j, lit ? mix(color, 0xffffff, 0.45) : color);
    }
  }
  return image;
}

/** Chuông đồng nhìn xuyên được vào trong: gờ vàng, núm đồng nổi, thêm một vết nứt sau mỗi đòn; lit là vừa bị đánh. */
export function bellImage(cracks: number, lit = false, golden = false): RelicImage {
  const image = new RelicImage(38, 50, 19, 46);
  const [tall, wide] = [40, 15.5];
  const top = -tall + 1;
  const tones = [0xb8f0d4, 0x6fc4a4, 0x3f957e, 0x256458, 0x17443f];
  for (let j = 0; j < tall; j++) {
    const v = j / (tall - 1);
    const half = Math.round(wide * (v < 0.16 ? 0.5 + Math.sqrt(v / 0.16) * 0.28 : 0.78 + ((v - 0.16) / 0.84) ** 2.4 * 0.22 + (v > 0.93 ? 0.04 : 0)));
    const band = [[0.2, 0.022], [0.56, 0.022], [0.9, 0.026]].some(([at, thick]) => Math.abs(v - at) < thick);
    for (let i = -half; i <= half; i++) {
      const u = i / half;
      const y = top + j + (v > 0.1 ? Math.sqrt(1 - u * u) * 2.4 - 1.2 : 0);
      let color = u < -0.78 ? tones[2] : u < -0.35 ? tones[u < -0.5 && u > -0.68 ? 0 : 1] : u < 0.3 ? tones[2] : u < 0.72 ? tones[3] : tones[4];
      let solid = band;
      if (band) color = u < -0.2 ? 0xffe08a : u < 0.45 ? 0xe0b04c : 0x9a6a22;
      const cell = ((Math.asin(clamp(u, -1, 1)) / (Math.PI / 2) + 1) * 4) % 1;
      if (v > 0.24 && v < 0.53 && Math.abs(cell - 0.5) < 0.17 && ((v - 0.24) * 10.3) % 1 < 0.45) {
        color = u < 0.1 ? 0xd8f0c0 : 0x9fc890;
        solid = true;
      }
      if (v > 0.6 && v < 0.86 && Math.abs(cell - 0.5) < 0.08) color = tones[u < 0 ? 0 : 1];
      if (golden) color = mix(color, 0xffd25e, 0.3);
      if (lit) color = mix(color, 0xffffff, 0.6);
      if (Math.abs(i) === half || j === tall - 1) {
        color = mix(color, INK, 0.35);
        solid = true;
      }
      image.put(i, y, color, solid ? 0.92 : (Math.abs(u) > 0.7 ? 0.59 : 0.34) + (lit ? 0.3 : 0));
    }
  }
  for (let i = 0; i <= 12; i++) {
    const angle = (Math.PI * i) / 12;
    for (const reach of [4, 5]) image.put(Math.cos(angle) * reach, top - Math.sin(angle) * reach, reach === 5 ? 0x9a6a22 : 0xffd25e);
  }
  for (const [n, [startX, startY]] of [[-6, 16], [7, 13], [0, 22], [-10, 24]].slice(0, cracks).entries()) {
    let [x, y] = [startX, top + startY];
    for (let i = 0; i < 14; i++) {
      image.put(x, y, 0x0e2624);
      image.put(x + 1, y, 0xeafff4, 0.85);
      x += (hash2(n, i, 4) - 0.5) * 3.4;
      y++;
    }
  }
  return image;
}
