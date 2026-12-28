/** Hình của Thiên Khung Bảng: cuộn lụa giữa hai trục gỗ, đèn lồng, ngọn lửa trên đỉnh, và trời đêm phía sau. Vẽ từng pixel rồi phóng to. */
type Ctx = CanvasRenderingContext2D;
type Palette = readonly string[];
export type Box = readonly [x: number, y: number, w: number, h: number];

// Mỗi bảng màu xếp từ tối tới sáng.
const GOLD = ['#5a2a08', '#8f4f12', '#c98222', '#eab23c', '#ffdc72', '#fff5c0'];
const RED = ['#3d0405', '#6d0c09', '#a3190f', '#cf3a24', '#f06a3c'];
const SILK = ['#a96a1c', '#c98a2a', '#dda540', '#ebba57', '#f5cc70'];
const JADE = ['#063a3a', '#0d6a63', '#1f9c8b', '#5fd3bd', '#c8fff0'];
const WOOD = ['#1c0806', '#3a130b', '#5e2413', '#8a3d20'];
const PEARL = ['#1c5a8a', '#3f93c8', '#86cdf0', '#d2f3ff', '#ffffff'];
const MIST = ['#5d74b4', '#90a8da', '#c3d4f4', '#ffffff'];
const GILT = ['#7a430b', '#d99a30', '#f6cd62', '#fff3bd'];
/** Huy hiệu vàng, bạc, đồng. */
const MEDALS = [GOLD, ['#3a4152', '#6b768c', '#a2aec4', '#d3dcec', '#f2f7ff', '#ffffff'], ['#45200c', '#7a3d18', '#b0622a', '#d98d4a', '#f3b878', '#ffe0b4']];
const DIGITS = [
  ['0110', '1110', '0110', '0110', '0110', '1111'],
  ['1110', '0011', '0111', '1100', '1100', '1111'],
  ['1110', '0011', '0110', '0011', '0011', '1110'],
];
const NIGHT = ['#0b1030', '#101842', '#172356', '#20316c', '#2b4182'];
const CLOUDS = [
  ['#141d4a', '#1b2759', '#26356e', '#3a4d8c'],
  ['#1c2a5e', '#2a3b78', '#3c5094', '#6079b8'],
  ['#33447f', '#4a5f9e', '#6b83c0', '#a9bfe6'],
];
/** Hồi văn chạy dọc mép trên và mép dưới. */
const FRET = ['111111110', '100000010', '101111010', '101001010', '101000010', '101111110'];
const TITLE = 'Thiên Khung Bảng';

const rect = (g: Ctx, x: number, y: number, w: number, h: number, color: string) => {
  g.fillStyle = color;
  g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
};
/** Đặt lại cỡ thì mặt vẽ cũng sạch luôn. */
const wipe = (canvas: HTMLCanvasElement, w: number, h: number): Ctx => {
  canvas.width = w;
  canvas.height = h;
  return canvas.getContext('2d')!;
};
const sheet = (w: number, h: number) => wipe(document.createElement('canvas'), w, h);

/** Quả cầu có ánh sáng rọi từ góc trên bên trái. */
function ball(g: Ctx, cx: number, cy: number, r: number, colors: Palette): void {
  for (let y = -r; y <= r; y++) {
    for (let x = -r; x <= r; x++) {
      const d = (x * x + y * y) / (r * r + r * 0.6);
      if (d > 1) continue;
      const light = ((-x * 0.55 - y * 0.7) / r) * 0.6 + Math.sqrt(1 - d) * 0.62;
      rect(g, cx + x, cy + y, 1, 1, colors[Math.max(0, Math.min(colors.length - 1, Math.floor((light + 0.25) * colors.length * 0.85)))]);
    }
  }
}

/** Mây: chồng các hình tròn trên một đáy phẳng, sáng mép trên, tối mép dưới, có thể có vòng xoáy. */
function cloud(g: Ctx, x: number, y: number, size: number, colors: Palette, swirls = true): void {
  const puffs = [[0, 0, 9], [-11, 3, 7], [12, 2, 8], [-21, 6, 4], [23, 5, 5]].map((p) => p.map((v) => v * size));
  const base = 9 * size;
  const inside = (u: number, v: number) => v <= base && (puffs.some(([a, b, r]) => (u - a) ** 2 + (v - b) ** 2 <= r * r) || (v > base - 3 * size && Math.abs(u) < (34 - (base - v) * 2) * size));
  for (let v = Math.trunc(-10 * size); v <= base; v++) {
    for (let u = Math.trunc(-36 * size); u <= 36 * size; u++) {
      if (!inside(u, v)) continue;
      const shade = !inside(u, v - 1) ? 3 : !inside(u - 1, v - 1) || !inside(u, v - 2) ? 2 : v > base - 2 ? 0 : 1;
      rect(g, x + u, y + v, 1, 1, colors[shade]);
    }
  }
  if (!swirls) return;
  for (const [a, b, r] of puffs.slice(0, 3)) {
    for (let turn = 0; turn < 9; turn += 0.12) {
      const reach = r * 0.62 * (1 - turn / 10);
      rect(g, x + a + Math.cos(turn - 1.2) * reach, y + b + 1 + Math.sin(turn - 1.2) * reach, 1, 1, colors[0]);
    }
  }
}

/** Trời đêm: trăng lớn sau bảng, sao nhấp nháy, ba lớp mây trôi. Trăng và mây vẽ sẵn một lần cho nhẹ. */
export class NightSky {
  private readonly canvas: HTMLCanvasElement;
  private backdrop = sheet(1, 1).canvas;
  private readonly puffs: HTMLCanvasElement[][];

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.puffs = CLOUDS.map((colors, layer) =>
      [0, 1, 2, 3].map((n) => {
        const g = sheet(150, 44);
        cloud(g, 75, 22, 1.1 + n * 0.28, colors, layer > 0);
        return g.canvas;
      }),
    );
  }

  resize(w: number, h: number, wide: boolean): void {
    this.canvas.width = w;
    this.canvas.height = h;
    const g = sheet(w, h);
    this.backdrop = g.canvas;
    for (let y = 0; y < h; y++) rect(g, 0, y, w, 1, NIGHT[Math.min(4, Math.floor((y / h) * 5))]);
    const cx = Math.round(w / 2);
    const cy = Math.round(h * (wide ? 0.27 : 0.2));
    const r = wide ? Math.min(h * 0.46, w * 0.3) : w * 0.44;
    const seas = [[-0.35, -0.5, 0.16], [0.45, -0.55, 0.11], [0.72, 0.1, 0.13], [-0.7, 0.05, 0.12], [0.1, -0.78, 0.07]];
    const reach = Math.ceil(r * 1.25);
    for (let y = -reach; y < reach; y++) {
      for (let x = -reach; x < reach; x++) {
        const d = Math.hypot(x, y) / r;
        if (d < 1) rect(g, cx + x, cy + y, 1, 1, seas.some(([a, b, s]) => Math.hypot(x / r - a, y / r - b) < s) ? '#ecd48c' : d > 0.93 ? '#f3dc98' : '#fff0bd');
        else if (d < 1.1) rect(g, cx + x, cy + y, 1, 1, '#3b4a86');
        else if (d < 1.22 && (x + y) & 1) rect(g, cx + x, cy + y, 1, 1, '#334380');
      }
    }
  }

  draw(time: number): void {
    const { width: w, height: h } = this.canvas;
    const g = this.canvas.getContext('2d')!;
    g.drawImage(this.backdrop, 0, 0);
    for (let i = 0; i < 150; i++) {
      const x = ((i * 0.61803) % 1) * w;
      const y = ((i * i * 0.0731) % 1) * h * 0.8;
      const lit = (Math.floor(time * 1.6) + i) % 9 > 0;
      rect(g, x, y, 1, 1, lit ? '#aebbe8' : '#4a5a96');
      if (i % 17 || !lit) continue;
      rect(g, x - 1, y, 3, 1, '#dfe8ff');
      rect(g, x, y - 1, 1, 3, '#dfe8ff');
    }
    const count = Math.ceil(w / 46) + 2;
    this.puffs.forEach((sizes, layer) => {
      for (let i = 0; i < count; i++) {
        const x = Math.floor((i * 46 + layer * 23 + time * (layer + 1) * 1.5) % (count * 46)) - 46;
        g.drawImage(sizes[(i * 7 + layer * 3) % 4], x - 75, h - 34 + layer * 13 + ((i * 5 + layer) % 3) * 4 - 22);
      }
      rect(g, 0, h - 24 + layer * 13, w, 40, CLOUDS[layer][1]);
    });
  }
}

export interface Layout {
  wide: boolean;
  w: number;
  h: number;
  /** Tấm lụa, giữa hai trục. */
  cloth: Box;
  /** Ba ô của người đứng đầu. */
  podium: readonly Box[];
  list: Box;
  foot: Box;
}

/** Chia chỗ trên bảng, tính bằng pixel của hình. Danh sách luôn cao đúng bội số của một hàng. */
export function layoutOf(w: number, h: number, wide: boolean): Layout {
  const cloth: Box = wide ? [34, 38, w - 68, h - 58] : [9, 44, w - 18, h - 64];
  const [x, y, cw, ch] = cloth;
  const middle = w / 2;
  const top = y + (wide ? 49 : 42);
  const half = Math.floor((cw - 30) / 2);
  const podium: Box[] = wide
    ? [[middle - 48, top - 5, 96, 37], [middle - 134, top + 1, 80, 31], [middle + 54, top + 1, 80, 31]]
    : [[middle - 52, top, 104, 34], [x + 13, top + 44, half, 34], [middle + 2, top + 44, half, 34]];
  const edge = wide ? 32 : 12;
  const from = podium[2][1] + podium[2][3] + 5;
  const foot = y + ch - 27;
  return { wide, w, h, cloth, podium, list: [x + edge, from, cw - edge * 2, Math.floor((foot - 3 - from) / 13) * 13], foot: [x + edge, foot, cw - edge * 2, 14] };
}

/** Tấm lụa với viền, góc đồng, ba ô người đứng đầu và tên bảng. */
export function drawCloth(canvas: HTMLCanvasElement, { wide, w: W, h: H, cloth: [x, y, w, h], podium }: Layout): void {
  const g = wipe(canvas, W, H);
  rect(g, x, y, w, h, GOLD[0]);
  rect(g, x, y + 1, w, h - 2, GOLD[4]);
  rect(g, x, y + 2, w, h - 4, GOLD[2]);
  rect(g, x, y + 3, w, h - 6, RED[1]);
  rect(g, x, y + 4, w, 1, RED[2]);
  for (const top of [y + 4, y + h - 10]) {
    for (let i = x + 4; i < x + w - 4; i++) for (let r = 0; r < 6; r++) if (FRET[r][(i - x - 4) % 9] === '1') rect(g, i, top + r, 1, 1, GOLD[3]);
  }
  const edge = wide ? 12 : 6;
  const [a, b, c, d] = [x + edge, y + 12, w - edge * 2, h - 24];
  rect(g, a - 2, b - 2, c + 4, d + 4, GOLD[0]);
  rect(g, a - 1, b - 1, c + 2, d + 2, GOLD[4]);
  rect(g, a, b, c, d, SILK[1]);
  rect(g, a + 2, b + 2, c - 4, d - 4, SILK[2]);
  rect(g, a + 4, b + 3, c - 8, d - 6, SILK[3]);
  // Hoa chìm trên nền lụa.
  const petals = [[-1, -4, 3, 2], [-1, 3, 3, 2], [-4, -1, 2, 3], [3, -1, 2, 3], [-3, -3, 1, 1], [3, -3, 1, 1], [-3, 3, 1, 1], [3, 3, 1, 1], [0, 0, 1, 1], [-9, -1, 2, 3], [8, -1, 2, 3]];
  for (let row = 0; 22 * row + 22 < d; row++) {
    for (let i = a + 16 + (row % 2) * 17; i < a + c - 12; i += 34) for (const [u, v, s, t] of petals) rect(g, i + u, b + 14 + row * 22 + v, s, t, '#e3b04c');
  }
  // Góc bọc đồng.
  for (const [u, v, s, t] of [[a, b, 1, 1], [a + c - 1, b, -1, 1], [a, b + d - 1, 1, -1], [a + c - 1, b + d - 1, -1, -1]]) {
    for (let i = 0; i < 13; i++) {
      for (let j = 0; j < 13 - i; j++) {
        const band = i + j > 8 && i + j < 11;
        const stud = i >= 4 && i < 6 && j >= 4 && j < 6;
        if (j < 2 || i < 2 || band || stud) rect(g, u + i * s, v + j * t, 1, 1, !j || !i ? GOLD[1] : GOLD[2]);
      }
    }
  }
  podium.forEach((box, i) => drawPlaque(g, box, i));
  drawTitle(g, W, y + (wide ? 5 : 4), wide);
}

function drawPlaque(g: Ctx, [left, y, w, h]: Box, rank: number): void {
  const x = Math.round(left);
  rect(g, x + 2, y + h, w - 1, 3, SILK[1]);
  rect(g, x + 1, y, w - 2, h, GOLD[0]);
  rect(g, x, y + 1, w, h - 2, GOLD[0]);
  rect(g, x + 1, y + 1, w - 2, h - 2, GOLD[4]);
  rect(g, x + 2, y + 2, w - 4, h - 4, GOLD[2]);
  rect(g, x + 3, y + 3, w - 6, h - 6, RED[1]);
  rect(g, x + 4, y + 4, w - 8, h - 10, RED[2]);
  rect(g, x + 4, y + 4, w - 8, 3, RED[3]);
  for (const [u, v] of [[x + 4, y + 4], [x + w - 7, y + 4], [x + 4, y + h - 7], [x + w - 7, y + h - 7]]) {
    rect(g, u, v, 3, 3, GOLD[2]);
    rect(g, u + 1, v + 1, 1, 1, GOLD[5]);
  }
  const cx = Math.round(x + w / 2);
  const r = rank ? 7 : 9;
  const metal = MEDALS[rank];
  ball(g, cx, y + 1, r + 1, [metal[0]]);
  ball(g, cx, y + 1, r, metal.slice(1, 5));
  DIGITS[rank].forEach((line, v) => [...line].forEach((bit, u) => bit === '1' && rect(g, cx - 2 + u, y - 2 + v, 1, 1, metal[0])));
}

/** Chữ thường của máy, đọc lại từng điểm để thành chữ pixel có viền sáng và bóng. */
function drawTitle(g: Ctx, W: number, top: number, wide: boolean): void {
  const height = 40;
  const ink = sheet(W, height);
  ink.font = `700 ${wide ? 21 : 14}px 'Palatino Linotype', 'Noto Serif', serif`;
  ink.textAlign = 'center';
  ink.fillText(TITLE, Math.round(W / 2), 28);
  const { data } = ink.getImageData(0, 0, W, height);
  const on = (x: number, y: number) => x >= 0 && y >= 0 && x < W && y < height && data[(y * W + x) * 4 + 3] > 118;
  const near = (x: number, y: number) => [-1, 0, 1].some((i) => [-1, 0, 1].some((j) => on(x + i, y + j)));
  for (let v = 0; v < height; v++) {
    for (let u = 0; u < W; u++) {
      if (on(u, v)) rect(g, u, top + v, 1, 1, v < (wide ? 17 : 19) ? RED[3] : v < (wide ? 24 : 25) ? RED[2] : RED[1]);
      else if (near(u, v)) rect(g, u, top + v, 1, 1, GOLD[5]);
      else if (on(u - 1, v - 2) || on(u, v - 2)) rect(g, u, top + v, 1, 1, SILK[0]);
    }
  }
}

/** Trục gỗ ở một mép, quấn lụa, hai đầu nạm ngọc. */
export function drawRoller(canvas: HTMLCanvasElement, { wide, w: W, h: H, cloth: [, y, , h] }: Layout, cx: number): void {
  const g = wipe(canvas, W, H);
  const r = wide ? 9 : 5;
  const [top, end] = [y - 9, y + h + 9];
  const band = (from: number, to: number, half: number, colors: Palette) => {
    for (let u = -half; u <= half; u++) {
      const q = u / half;
      const shade = q < -0.75 ? 1 : q < -0.2 ? colors.length - 1 : q < 0.25 ? colors.length - 2 : q < 0.7 ? 1 : 0;
      rect(g, cx + u, from, 1, to - from, colors[shade]);
    }
  };
  band(top, end, r - 3, WOOD);
  band(top - 2, top + 1, r - 1, GOLD);
  band(end - 1, end + 2, r - 1, GOLD);
  ball(g, cx, top - 6, r - 3, JADE);
  ball(g, cx, end + 5, r - 3, JADE);
  rect(g, cx - 1, top - 4 - r, 3, 2, GOLD[3]);
  band(y - 3, y + h + 3, r, SILK);
  for (const [from, to] of [[y - 3, y], [y + h, y + h + 3], [y + 11, y + 13], [y + h - 13, y + h - 11]]) band(from, to, r, GOLD.slice(0, 5));
  for (const from of [y + 3, y + h - 10]) band(from, from + 7, r, RED);
}

function lantern(g: Ctx, x: number, y: number, sway: number): void {
  rect(g, x, y - 9, 1, 9, GOLD[1]);
  for (const end of [y, y + 18]) {
    rect(g, x - 4 + sway, end, 9, 2, GOLD[3]);
    rect(g, x - 4 + sway, end + 2, 9, 1, GOLD[1]);
  }
  [5, 7, 8, 9, 9, 10, 10, 10, 10, 10, 9, 9, 8, 7, 5].forEach((r, row) => {
    for (let u = -r; u <= r; u++) {
      const q = Math.abs(u) / r;
      const color = u % 4 === 0 && q < 0.95 ? RED[2] : q < 0.35 ? (row > 3 && row < 11 ? '#ffc95a' : RED[4]) : q < 0.75 ? RED[3] : RED[2];
      rect(g, x + sway + u, y + 3 + row, 1, 1, color);
    }
  });
  for (const u of [-3, -1, 1, 3]) rect(g, x + sway * 2 + u, y + 21, 1, 9, RED[3]);
}

function tongue(g: Ctx, x: number, y: number, h: number, w: number, lean: number, color: string): void {
  for (let i = 0; i < h; i++) {
    const t = i / h;
    const r = w * (1 - t) ** 0.75 * (t < 0.2 ? 0.75 + t * 1.25 : 1);
    rect(g, x + lean * t * t - r / 2, y - i, Math.max(1, r), 1, color);
  }
}

/** Phần động đậy phía trước: lửa quanh viên ngọc trên đỉnh, đèn lồng đung đưa, mây ở chân bảng. */
export function drawCrown(canvas: HTMLCanvasElement, { wide, w: W, h: H, cloth: [, y] }: Layout, time: number): void {
  const g = wipe(canvas, W, H);
  const cx = Math.round(W / 2);
  const cy = y - 14;
  const beat = Math.floor(time * 5);
  if (wide) {
    for (const x of [2, W - 26]) {
      rect(g, x, y + 12, 24, 2, WOOD[2]);
      rect(g, x, y + 12, 24, 1, WOOD[3]);
    }
    lantern(g, 13, y + 22, Math.round(Math.sin(time * 1.3)));
    lantern(g, W - 14, y + 22, Math.round(Math.sin(time * 1.3 + 1)));
  }
  const layers: [string, number][] = [[RED[2], 1], [RED[4], 0.78], ['#ffc04a', 0.55], ['#fff0a8', 0.3]];
  for (const [color, k] of layers) {
    for (const [u, h, lean] of [[0, 26, 0], [-7, 21, -5], [7, 21, 5], [-11, 14, -7], [11, 14, 7]]) {
      tongue(g, cx + u * (0.6 + k * 0.4), cy + 8, (h + ((beat + Math.abs(u)) % 3)) * k, 12 * k, lean * k + ((beat + Math.abs(u)) % 2), color);
    }
  }
  ball(g, cx, cy + 2, 9, [GOLD[0]]);
  ball(g, cx, cy + 2, 8, PEARL);
  cloud(g, cx, cy + 12, 0.8, GILT);
  const feet = wide ? [[38, 14, 1.15], [W - 40, 13, 1.2], [82, 8, 0.8], [W - 86, 8, 0.85]] : [[20, 12, 0.8], [W - 20, 12, 0.8]];
  for (const [x, up, size] of feet) cloud(g, x, H - up, size, MIST);
}
