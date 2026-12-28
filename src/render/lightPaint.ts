/**
 * Mặt vẽ cho pháp bảo Nguyên Anh: vẽ đè như thường, hoặc cộng ánh sáng vào chỗ đang có. Không đụng tới DOM, nên chạy được trong test.
 * Bộ nhớ giữ màu đã nhân sẵn độ đục: cộng màu mà để nguyên độ đục thì khi đặt lên bản đồ nó sáng thêm chứ không che.
 */
import { hash2 } from '../world/noise.ts';
import { grain } from './pixelPaint.ts';

export const TAU = Math.PI * 2;
export const clamp = (v: number, low = 0, high = 1) => Math.max(low, Math.min(high, v));
export const lerp = (a: number, b: number, share: number) => a + (b - a) * share;
export const ease = (v: number) => clamp(v) ** 2 * (3 - 2 * clamp(v));
/** Đi được bao nhiêu phần từ lúc a tới lúc b. */
export const span = (t: number, a: number, b: number) => clamp((t - a) / (b - a));

export function mix(a: number, b: number, share: number): number {
  const channel = (shift: number) => Math.round(lerp((a >> shift) & 255, (b >> shift) & 255, share)) << shift;
  return channel(16) | channel(8) | channel(0);
}

export class LightPaint {
  readonly size: number;
  readonly bytes: Uint8ClampedArray<ArrayBuffer>;
  /** Có gì vẽ lên từ lần xoá trước không. */
  used = false;
  /** Góc trên trái của mặt vẽ nằm ở đâu trên bản đồ. */
  left = 0;
  top = 0;

  constructor(size: number) {
    this.size = size;
    this.bytes = new Uint8ClampedArray(new ArrayBuffer(size * size * 4));
  }

  /** Xoá sạch rồi đặt khung sao cho (x, y) nằm giữa theo chiều ngang và cách mép trên chừng above. */
  begin(x: number, y: number, above: number): void {
    if (this.used) this.bytes.fill(0);
    this.used = false;
    this.left = Math.round(x) - (this.size >> 1);
    this.top = Math.round(y) - above;
  }

  /** Mọi toạ độ là toạ độ bản đồ. */
  put(x: number, y: number, color: number, alpha = 1): void {
    const i = Math.round(x) - this.left;
    const j = Math.round(y) - this.top;
    if (i < 0 || j < 0 || i >= this.size || j >= this.size || alpha <= 0) return;
    const p = (j * this.size + i) * 4;
    const d = this.bytes;
    const a = Math.min(1, alpha);
    const rest = 1 - a;
    d[p] = d[p] * rest + ((color >> 16) & 255) * a;
    d[p + 1] = d[p + 1] * rest + ((color >> 8) & 255) * a;
    d[p + 2] = d[p + 2] * rest + (color & 255) * a;
    d[p + 3] = d[p + 3] * rest + 255 * a;
    this.used = true;
  }

  add(x: number, y: number, color: number, alpha: number): void {
    const i = Math.round(x) - this.left;
    const j = Math.round(y) - this.top;
    if (i < 0 || j < 0 || i >= this.size || j >= this.size || alpha <= 0) return;
    const p = (j * this.size + i) * 4;
    const d = this.bytes;
    d[p] += ((color >> 16) & 255) * alpha;
    d[p + 1] += ((color >> 8) & 255) * alpha;
    d[p + 2] += (color & 255) * alpha;
    this.used = true;
  }

  rect(x: number, y: number, w: number, h: number, color: number, alpha = 1): void {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.put(Math.round(x) + i, Math.round(y) + j, color, alpha);
  }

  line(x0: number, y0: number, x1: number, y1: number, color: number, alpha = 1, wide = 1): void {
    const steps = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
    for (let i = 0; i <= steps; i++) this.rect(lerp(x0, x1, i / steps), lerp(y0, y1, i / steps), wide, wide, color, alpha);
  }

  /** Vòng tròn nhìn nghiêng; dashes khác 0 thì đứt khúc và xoay theo turn. */
  ring(x: number, y: number, radius: number, color: number, alpha = 1, wide = 1, { dashes = 0, turn = 0, squash = 0.8 } = {}): void {
    const count = Math.max(8, Math.round(radius * 6));
    let last = NaN;
    for (let i = 0; i < count; i++) {
      if (dashes && ((((i / count) * dashes + turn) % 1) + 1) % 1 > 0.6) continue;
      const angle = (i / count) * TAU;
      const px = Math.round(x + Math.cos(angle) * radius);
      const py = Math.round(y + Math.sin(angle) * radius * squash);
      const key = px * 65536 + py;
      if (key !== last) this.rect(px, py, wide, wide, color, alpha);
      last = key;
    }
  }

  shadow(x: number, y: number, rx: number, ry: number, alpha: number): void {
    for (let j = -ry; j <= ry; j++) for (let i = -rx; i <= rx; i++) if ((i / rx) ** 2 + (j / ry) ** 2 <= 1) this.put(x + i, y + j, 0x10142a, alpha);
  }

  /** Quầng sáng chia nấc bằng chấm, đúng kiểu pixel. */
  glow(x: number, y: number, radius: number, color: number, alpha = 1, squash = 1): void {
    if (radius < 1 || alpha <= 0) return;
    const [cx, cy] = [Math.round(x), Math.round(y)];
    const high = Math.ceil(radius * squash);
    for (let j = -high; j <= high; j++) {
      const v = j / squash / radius;
      if (Math.abs(v) >= 1) continue;
      const half = Math.floor(Math.sqrt(1 - v * v) * radius);
      for (let i = -half; i <= half; i++) {
        const near = 1 - Math.sqrt((i / radius) ** 2 + v * v);
        const level = Math.floor(near * near * 7 + grain(cx + i, cy + j)) / 7;
        if (level > 0) this.add(cx + i, cy + j, color, alpha * level);
      }
    }
  }

  /** Chớp sáng bốn cánh. */
  star(x: number, y: number, reach: number, color: number, alpha = 1): void {
    for (let i = -reach; i <= reach; i++) {
      const k = alpha * (1 - Math.abs(i) / (reach + 1));
      this.add(x + i, y, color, k);
      this.add(x, y + i, color, k);
      if (Math.abs(i) >= reach * 0.45) continue;
      this.add(x + i, y + i, color, k * 0.6);
      this.add(x + i, y - i, color, k * 0.6);
    }
    this.rect(x - 1, y - 1, 3, 3, 0xffffff, alpha);
  }

  rays(x: number, y: number, count: number, from: number, to: number, turn: number, color: number, alpha: number): void {
    for (let k = 0; k < count; k++) {
      const angle = turn + (k / count) * TAU;
      const reach = to * (0.7 + 0.3 * hash2(k, 3, 0));
      for (let r = from; r < reach; r++) this.add(x + Math.cos(angle) * r, y + Math.sin(angle) * r, color, alpha * (1 - (r - from) / (reach - from)));
    }
  }

  /** Mảnh đất đá bắn tung lên rồi rơi xuống quanh một chỗ. */
  debris(x: number, y: number, age: number, reach: number, colors: readonly number[]): void {
    const t = age / 0.7;
    if (t < 0 || t >= 1) return;
    const count = Math.round(reach * 1.1);
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * TAU;
      const r = Math.min(1, t * 2.6) * reach * (0.7 + (i % 4) * 0.1);
      const up = Math.sin(Math.min(1, t * 1.8) * Math.PI) * (3 + (i % 5) * 3);
      this.rect(x + Math.cos(angle) * r, y - up + Math.sin(angle) * r * 0.8, 2 + (i % 2), 2 + (i % 2), colors[i % colors.length], 1 - t);
    }
  }

  /** Trận pháp nằm trên mặt đất: sao nhiều cánh trong ba vòng, chữ triện chạy quanh. */
  sigil(x: number, y: number, radius: number, points: number, skip: number, turn: number, color: number, hot: number, alpha: number): void {
    const flat = 0.55;
    this.ring(x, y, radius, color, alpha, 2, { squash: flat });
    this.ring(x, y, radius - 5, hot, alpha * 0.9, 1, { squash: flat });
    this.ring(x, y, radius + 5, color, alpha * 0.6, 1, { dashes: 28, turn, squash: flat });
    const at = (k: number, reach: number): [number, number] => {
      const angle = turn + (k / points) * TAU;
      return [x + Math.cos(angle) * reach, y + Math.sin(angle) * reach * flat];
    };
    for (let k = 0; k < points; k++) {
      this.line(...at(k, radius - 6), ...at(k + skip, radius - 6), color, alpha * 0.7);
      const [sx, sy] = at(k, radius - 2);
      this.rect(sx - 1, sy - 1, 3, 3, 0xffffff, alpha);
      this.glow(sx, sy, 7, color, alpha * 0.8);
    }
    for (let k = 0; k < 18; k++) {
      const angle = -turn * 1.4 + (k / 18) * TAU;
      const [gx, gy] = [x + Math.cos(angle) * (radius + 11), y + Math.sin(angle) * (radius + 11) * flat];
      for (let b = 0; b < 9; b++) if (hash2(k, b, 21) > 0.42) this.put(gx + (b % 3) - 1, gy + Math.floor(b / 3) - 1, hot, alpha * 0.9);
    }
  }
}
