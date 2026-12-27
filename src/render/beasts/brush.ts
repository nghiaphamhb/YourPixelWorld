/**
 * Bộ cọ vẽ yêu thú: thân ghép từ khối bầu dục, ống và mảng phẳng; tự đánh sáng từ trên bên trái, tự viền.
 * Toạ độ là pixel của bản vẽ cỡ thường. Con đầu đàn vẽ cùng nét ở cỡ lớn hơn, không phải phóng to ảnh.
 */
export const NONE = -1;
export const INK = 0x1b1626;
export const hex = (s: string) => parseInt(s, 16);

export const mix = (a: number, b: number, t: number) =>
  [16, 8, 0].reduce((o, s) => o | (Math.round(((a >> s) & 255) * (1 - t) + ((b >> s) & 255) * t) << s), 0);

/** Năm sắc của một chất liệu, từ sáng nhất tới tối nhất. */
export type Ramp = number[];
export const ramp = (color: string, hot = 'fff2d0', cold = '2a2050'): Ramp => {
  const base = hex(color);
  return [mix(base, hex(hot), 0.5), mix(base, hex(hot), 0.24), base, mix(base, hex(cold), 0.32), mix(base, mix(hex(cold), INK, 0.6), 0.6)];
};
/** Phần ở phía xa thì tối hơn. */
export const far = (r: Ramp, t = 0.38): Ramp => r.map((c) => mix(c, 0x241c3e, t));

/** Số giả ngẫu nhiên từ 0 tới 1, cố định theo chỗ. */
export const rnd = (x: number, y: number, salt = 0) => {
  let n = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(salt, 1274126177);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
};

/** Ba số: hướng mặt (x, y, z), hoặc toạ độ kèm bán kính. */
export type Triple = [number, number, number];
/** Một khối: trả về hướng mặt tại chỗ đó, undefined là nằm ngoài. */
export interface Shape {
  (x: number, y: number): Triple | undefined;
  /** Khung bao: trái, trên, phải, dưới. Ngoài khung thì khỏi hỏi. */
  box: [number, number, number, number];
}
const shape = (at: (x: number, y: number) => Triple | undefined, box: Shape['box']): Shape => Object.assign(at, { box });

/** Bầu dục, có thể xoay; tufts là số chỏm lông quanh rìa. */
export function ell(cx: number, cy: number, rx: number, ry = rx, turn = 0, tufts = 0): Shape {
  const c = Math.cos(turn);
  const s = Math.sin(turn);
  // Chỏm lông nhô ra ngoài hình bầu dục một chút.
  const reach = Math.max(rx, ry) * (tufts ? 1.15 : 1);
  return shape((x, y) => {
    const u = ((x - cx) * c + (y - cy) * s) / rx;
    const v = (-(x - cx) * s + (y - cy) * c) / ry;
    let d = u * u + v * v;
    if (tufts) {
      const t = (Math.atan2(v, u) / Math.PI) * tufts;
      d /= 1 + 0.42 * (Math.abs((((t % 1) + 1) % 1) - 0.5) * 2 - 0.35);
    }
    return d > 1 ? undefined : [u * c - v * s, u * s + v * c, Math.sqrt(1 - d)];
  }, [cx - reach, cy - reach, cx + reach, cy + reach]);
}

/** Làm mềm một đường gấp khúc. */
export function curve(points: Triple[], steps = 7): Triple[] {
  const out: Triple[] = [];
  for (let i = 0; i < points.length - 1; i++) {
    const near = [points[Math.max(0, i - 1)], points[i], points[i + 1], points[Math.min(points.length - 1, i + 2)]];
    for (let k = 0; k < steps; k++) {
      const t = k / steps;
      out.push([0, 1, 2].map((axis) => {
        const [a, b, c, d] = near.map((p) => p[axis]);
        return 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
      }) as Triple);
    }
  }
  out.push(points[points.length - 1]);
  return out;
}

const boxOf = (points: Triple[]): Shape['box'] => [
  Math.min(...points.map(([x, , r]) => x - r)),
  Math.min(...points.map(([, y, r]) => y - r)),
  Math.max(...points.map(([x, , r]) => x + r)),
  Math.max(...points.map(([, y, r]) => y + r)),
];

/** Ống qua các điểm (x, y, bán kính). */
export const tube = (points: Triple[]): Shape => shape((x, y) => {
  let best: Triple | undefined;
  let nearest = 1;
  for (let i = 0; i < Math.max(1, points.length - 1); i++) {
    const [ax, ay, ar] = points[i];
    const [bx, by, br] = points[i + 1] ?? points[i];
    const dx = bx - ax;
    const dy = by - ay;
    const long = dx * dx + dy * dy;
    const t = long ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / long)) : 0;
    const r = Math.max(0.5, ar + (br - ar) * t);
    const ox = x - ax - dx * t;
    const oy = y - ay - dy * t;
    const d = Math.hypot(ox, oy) / r;
    if (d > nearest) continue;
    nearest = d;
    best = [ox / r, oy / r, Math.sqrt(1 - d * d)];
  }
  return best;
}, boxOf(points.map(([x, y, r]) => [x, y, Math.max(0.5, r)])));

/** Mảng phẳng; facing là hướng mặt, quyết định sáng hay tối. */
export const poly = (points: [number, number][], facing: Triple = [-0.1, -0.35, 0.9]): Shape => shape((x, y) => {
  let inside = false;
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const [xi, yi] = points[i];
    const [xj, yj] = points[j];
    const dx = xj - xi;
    const dy = yj - yi;
    const long = dx * dx + dy * dy;
    const t = long ? Math.max(0, Math.min(1, ((x - xi) * dx + (y - yi) * dy) / long)) : 0;
    if (Math.hypot(x - xi - dx * t, y - yi - dy * t) < 0.36) return facing;
    if (yi > y !== yj > y && x < (dx * (y - yi)) / dy + xi) inside = !inside;
  }
  return inside ? facing : undefined;
}, boxOf(points.map(([x, y]) => [x, y, 0.5])));

export interface Look {
  /** Cộng thêm độ sáng. */
  lift?: number;
  /** Hoa văn: trả về bảng màu khác, hoặc số để cộng độ sáng. */
  skin?: (x: number, y: number, facing: Triple) => Ramp | number | undefined;
  /** Vệt lông thưa. */
  fur?: number;
  /** Không kẻ nét tối ở chỗ đè lên phần vẽ trước. */
  soft?: boolean;
}

export class Art {
  readonly width: number;
  readonly height: number;
  readonly pixels: Int32Array;
  private readonly scale: number;

  constructor(w: number, h: number, scale = 1) {
    this.scale = scale;
    this.width = Math.round(w * scale);
    this.height = Math.round(h * scale);
    this.pixels = new Int32Array(this.width * this.height).fill(NONE);
  }

  /** Các pixel thật ứng với một pixel của bản vẽ: từ đâu tới trước đâu. */
  private span(n: number): [number, number] {
    const at = Math.round(n);
    return [Math.ceil(at * this.scale - 0.5), Math.ceil((at + 1) * this.scale - 0.5)];
  }

  isEmpty(x: number, y: number): boolean {
    const [i] = this.span(x);
    const [j] = this.span(y);
    return this.at(i, j) === NONE;
  }

  put(x: number, y: number, color: number): void {
    const [i0, i1] = this.span(x);
    const [j0, j1] = this.span(y);
    for (let j = Math.max(0, j0); j < Math.min(this.height, j1); j++) {
      for (let i = Math.max(0, i0); i < Math.min(this.width, i1); i++) this.pixels[j * this.width + i] = color;
    }
  }

  dots(list: [number, number][], color: number): void {
    for (const [x, y] of list) this.put(x, y, color);
  }

  line(x0: number, y0: number, x1: number, y1: number, color: number): void {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let i = 0; i <= n; i++) this.put(x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, color);
  }

  /** Tô một phần thân: các khối nhập làm một, chỗ đè lên phần trước có nét tối. */
  part(colors: Ramp, shapes: Shape[], look: Look = {}): void {
    const { width, height, pixels, scale } = this;
    const filled = new Uint8Array(width * height);
    const edge = (n: number, limit: number) => Math.max(0, Math.min(limit, Math.round((n + 0.5) * scale - 0.5)));
    const left = edge(Math.min(...shapes.map((s) => s.box[0])) - 1, width);
    const top = edge(Math.min(...shapes.map((s) => s.box[1])) - 1, height);
    const right = edge(Math.max(...shapes.map((s) => s.box[2])) + 2, width);
    const bottom = edge(Math.max(...shapes.map((s) => s.box[3])) + 2, height);
    for (let j = top; j < bottom; j++) {
      for (let i = left; i < right; i++) {
        const x = (i + 0.5) / scale - 0.5;
        const y = (j + 0.5) / scale - 0.5;
        let facing: Triple | undefined;
        for (const at of shapes) {
          const hit = at(x, y);
          if (hit && (!facing || hit[2] > facing[2])) facing = hit;
        }
        if (!facing) continue;
        let light = -0.42 * facing[0] - 0.74 * facing[1] + 0.5 * facing[2] + (look.lift ?? 0);
        const pattern = look.skin?.(Math.round(x), Math.round(y), facing);
        if (typeof pattern === 'number') light += pattern;
        if (look.fur) {
          const strand = rnd(Math.floor((i + j) / 3), Math.floor(j / 3), 5);
          if (strand < look.fur && (i + j) % 3 === 0) light += strand < look.fur / 2 ? -0.42 : 0.36;
        }
        const tone = light > 0.9 ? 0 : light > 0.62 ? 1 : light > 0.14 ? 2 : light > -0.26 ? 3 : 4;
        filled[j * width + i] = 1;
        // Nét tối tính trên phần vẽ trước nên phải kẻ sau; ở đây chỉ ghi đè chỗ của mình.
        pixels[j * width + i] = (Array.isArray(pattern) ? pattern : colors)[tone];
      }
    }
    if (look.soft) return;
    for (let j = 0; j < height; j++) {
      for (let i = 0; i < width; i++) {
        const p = j * width + i;
        if (filled[p] || pixels[p] === NONE) continue;
        if ((i && filled[p - 1]) || (i < width - 1 && filled[p + 1]) || (j && filled[p - width]) || (j < height - 1 && filled[p + width])) pixels[p] = mix(pixels[p], INK, 0.5);
      }
    }
  }

  /** Viền quanh cả hình: màu bên cạnh làm tối hẳn. */
  outline(): void {
    const { width, height } = this;
    const edge: [number, number][] = [];
    for (let j = 0; j < height; j++) {
      for (let i = 0; i < width; i++) {
        if (this.at(i, j) !== NONE) continue;
        const near = [this.at(i, j + 1), this.at(i + 1, j), this.at(i - 1, j), this.at(i, j - 1)].find((c) => c !== NONE);
        if (near !== undefined) edge.push([j * width + i, mix(near, INK, 0.78)]);
      }
    }
    for (const [p, color] of edge) this.pixels[p] = color;
  }

  private at(i: number, j: number): number {
    return i < 0 || j < 0 || i >= this.width || j >= this.height ? NONE : this.pixels[j * this.width + i];
  }
}

/** Đứng, bước trái, giữa bước, bước phải, lấy đà, ra đòn, gục. */
export const POSES = ['stand', 'stepA', 'pass', 'stepB', 'windup', 'strike', 'down'] as const;
export type Pose = (typeof POSES)[number];

/** Một loài: quay sang phải, hàng cuối là viền dưới chân. */
export interface Drawing {
  /** Cột nằm giữa thân, đặt vào đúng chỗ đứng. */
  footX: number;
  draw(pose: Pose, scale: number): Art;
}
