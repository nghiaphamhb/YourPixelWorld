/**
 * Khung chung để ghép mọi hình người: đầu to, viền tối, nhìn gần chính diện, hơi quay sang phải.
 * Mỗi người là một `Spec` (tóc, mũ, áo, đồ cầm tay); ai mặc gì ở `people.ts`.
 * Lưới 34×27, giữa người ở cột 13, hàng cuối là viền dưới gót chân. Ánh sáng từ trên bên trái.
 */
import type { CharacterSprite } from './characterSprites.ts';

const W = 34, H = 27;
export const FOOT_X = 13;
type Pose = 'idle' | 'step1' | 'step2' | 'sit' | 'guard' | 'raise' | 'cut';
type Hair = 'topknot' | 'pony' | 'long' | 'halfup' | 'twinbuns' | 'loops' | 'short' | 'bald' | 'coiffure' | 'wild' | 'braid' | 'bun' | 'sidebun' | 'crane';
type Hat = 'helmet' | 'straw' | 'official' | 'scarf' | 'band' | 'guan' | 'scholar' | 'hood' | 'fur' | 'blind' | 'tiara' | 'flowers' | 'phoenix';
type Beard = 'long' | 'full' | 'goatee' | 'mustache' | 'stubble';
type Outfit = 'robe' | 'coat' | 'armor' | 'short' | 'dress' | 'cape' | 'apron' | 'daoist';
type Item = 'sword' | 'spear' | 'broom' | 'staff' | 'fan' | 'book' | 'hammer' | 'basket' | 'umbrella' | 'lantern' | 'pole' | 'whisk' | 'cup' | 'cloth' | 'herb' | 'scroll' | 'twig' | 'bell' | 'candy' | 'featherfan' | 'crooked';
type Back = 'sword' | 'pack' | 'gourd' | 'twin' | 'greatsword' | 'basket';
/** Màu viết dạng rrggbb, không có dấu #. */
export interface Spec {
  hair: Hair;
  /** Màu tóc và râu. */
  hc?: string;
  /** Trâm cài, dải buộc, ngọc bội. */
  orn?: string;
  hat?: Hat;
  hatc?: string;
  skin?: string;
  eye?: string;
  /** Mi dài, má hồng. */
  lash?: boolean;
  brow?: string;
  /** Mày rậm. */
  heavy?: boolean;
  beard?: Beard;
  /** Mắt nhắm. */
  shut?: boolean;
  blush?: boolean;
  scar?: boolean;
  wrinkle?: boolean;
  /** Dấu giữa trán. */
  mark?: string;
  smile?: boolean;
  fit: Outfit;
  /** Màu áo chính, áo trong, viền áo, đai, quần. */
  c: string;
  in?: string;
  trim?: string;
  sash?: string;
  pants?: string;
  item?: Item;
  /** Màu đồ cầm tay hoặc đeo lưng. */
  ic?: string;
  back?: Back;
  child?: boolean;
  stout?: boolean;
}
const N = -1;
const h = (s: string) => parseInt(s, 16);
const mix = (a: number, b: number, t: number) => [16, 8, 0].reduce((o, s) => o | (Math.round(((a >> s) & 255) * (1 - t) + ((b >> s) & 255) * t) << s), 0);
/** Sáng, gốc, tối, rất tối cùng tông. */
interface Ramp { l: number; b: number; d: number; x: number }
const ramp = (c: string | number): Ramp => {
  const b = typeof c === 'string' ? h(c) : c;
  return { l: mix(b, 0xfff2d0, 0.3), b, d: mix(b, 0x2a2050, 0.34), x: mix(b, 0x17122a, 0.62) };
};
const INK = 0x1b1626;

class Grid {
  p = new Int32Array(W * H).fill(N);
  put(x: number, y: number, c: number) { if (x >= 0 && y >= 0 && x < W && y < H) this.p[y * W + x] = c; }
  get(x: number, y: number) { return x < 0 || y < 0 || x >= W || y >= H ? N : this.p[y * W + x]; }
  /** Hàng y từ x0 tới x1: trái sáng, phải tối. */
  span(x0: number, x1: number, y: number, r: Ramp, lit = 1, dim = 2) {
    for (let x = x0; x <= x1; x++) this.put(x, y, x - x0 < lit ? r.l : x1 - x < dim ? r.d : r.b);
  }
  flat(x0: number, x1: number, y0: number, y1: number, c: number) { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) this.put(x, y, c); }
  dots(list: [number, number][], c: number) { for (const [x, y] of list) this.put(x, y, c); }
  /** Viền: ô trống kề bốn phía, màu là màu bên cạnh làm tối hẳn. */
  outline() {
    const add: [number, number, number][] = [];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      if (this.get(x, y) !== N) continue;
      const near = [this.get(x, y + 1), this.get(x + 1, y), this.get(x - 1, y), this.get(x, y - 1)].filter((c) => c !== N);
      if (near.length) add.push([x, y, mix(near[0], INK, 0.78)]);
    }
    for (const [x, y, c] of add) this.put(x, y, c);
  }
  over(top: Grid) { top.p.forEach((c, i) => { if (c !== N) this.p[i] = c; }); }
}

function item(g: Grid, kind: Item, x: number, y: number, tone?: string) {
  // (x, y) là bàn tay cầm.
  const wood = ramp('8a5a38'), steel = ramp('b9c6d4'), gold = ramp('e0b04c');
  const pole = (y0: number, y1: number, r = wood) => { for (let j = y0; j <= y1; j++) g.put(x, j, j % 5 === 0 ? r.d : r.b); };
  const c = ramp(tone ?? 'c9513d');
  if (kind === 'sword') {
    for (let j = y - 12; j <= y - 2; j++) { g.put(x, j, 0xe6eef5); g.put(x + 1, j, j === y - 12 ? N : 0x9fb0c2); }
    g.flat(x - 1, x + 2, y - 2, y - 2, gold.b); g.flat(x, x + 1, y - 1, y + 1, c.d); g.put(x, y + 2, gold.b);
  } else if (kind === 'spear') {
    pole(4, 25);
    g.dots([[x, 0], [x, 1], [x, 2], [x - 1, 2], [x + 1, 2], [x, 3]], steel.l);
    g.put(x + 1, 2, steel.d);
    g.dots([[x - 1, 4], [x, 4], [x + 1, 4], [x + 1, 5], [x - 1, 5]], h('d8432f'));
  } else if (kind === 'broom') {
    pole(9, 20);
    g.flat(x - 1, x + 1, 21, 21, h('9c4a35'));
    g.flat(x - 1, x + 1, 22, 22, h('d9b45a'));
    g.flat(x - 2, x + 2, 23, 25, h('d9b45a'));
    g.dots([[x - 1, 24], [x + 1, 24], [x + 1, 25], [x - 1, 25], [x + 2, 23]], h('a8823a'));
  } else if (kind === 'staff') {
    pole(6, 25); g.dots([[x - 1, 5], [x + 1, 5], [x - 1, 4], [x + 1, 4], [x, 3]], gold.b); g.put(x, 5, c.l); g.put(x, 4, c.b);
  } else if (kind === 'crooked') {
    pole(7, 25, ramp('6f5236'));
    g.dots([[x, 6], [x + 1, 5], [x + 2, 5], [x + 3, 6], [x + 3, 7]], h('6f5236'));
    g.dots([[x + 1, 4], [x + 2, 4]], h('8d6b46'));
    g.dots([[x + 1, 11], [x + 1, 10]], h('6fae5a'));
  } else if (kind === 'fan') {
    g.dots([[x, y - 1], [x, y]], wood.d);
    [[1, 2], [2, 3], [3, 4], [3, 5]].forEach(([w, up]) => { for (let i = -w; i <= w; i++) g.put(x + i, y - up, i % 2 ? c.d : c.l); });
    g.flat(x - 2, x + 2, y - 6, y - 6, c.b);
  } else if (kind === 'featherfan') {
    g.dots([[x, y - 1], [x, y]], wood.b); g.put(x, y - 2, gold.b);
    [[1, 3], [2, 4], [3, 5], [3, 6], [3, 7], [2, 8]].forEach(([w, up]) => { for (let i = -w; i <= w; i++) g.put(x + i, y - up, i % 2 ? 0xc9ccd6 : 0xf6f3ea); });
  } else if (kind === 'book') {
    g.flat(x - 1, x + 3, y - 4, y, c.b);
    g.flat(x, x + 3, y - 3, y - 1, 0xf3ecd6);
    g.flat(x - 1, x - 1, y - 4, y, c.d);
    g.dots([[x + 1, y - 3], [x + 2, y - 2], [x + 1, y - 1]], 0x9a8f7c);
  } else if (kind === 'scroll') {
    g.flat(x - 1, x + 2, y - 5, y, 0xf3ecd6);
    g.flat(x - 1, x + 2, y - 6, y - 6, wood.b);
    g.flat(x - 1, x + 2, y + 1, y + 1, wood.b);
    g.dots([[x, y - 4], [x + 1, y - 3], [x, y - 2], [x + 1, y - 1]], 0x6a5f55);
  } else if (kind === 'hammer') {
    pole(y - 6, y + 2);
    g.flat(x - 2, x + 2, y - 10, y - 7, steel.d);
    g.flat(x - 2, x + 1, y - 10, y - 9, 0x8d9bab);
    g.flat(x - 2, x - 1, y - 10, y - 10, steel.l);
  } else if (kind === 'basket') {
    const r = ramp('c79a55');
    g.dots([[x - 2, y], [x - 1, y - 1], [x, y - 1], [x + 1, y - 1], [x + 2, y]], r.d);
    g.flat(x - 2, x + 2, y + 1, y + 1, r.l);
    g.flat(x - 2, x + 2, y + 2, y + 3, r.b);
    g.dots([[x - 1, y + 2], [x + 1, y + 2], [x, y + 3], [x + 2, y + 3]], r.d);
    g.dots([[x - 1, y], [x, y], [x + 1, y]], c.b);
    g.put(x, y, c.l);
  } else if (kind === 'umbrella') {
    pole(16, y + 1);
  } else if (kind === 'lantern') {
    g.flat(x - 1, x + 2, y - 5, y - 5, wood.b);
    g.put(x + 2, y - 4, wood.d);
    g.flat(x + 1, x + 3, y - 3, y, h('ffb84a'));
    g.put(x + 2, y - 2, 0xfff3c4);
    g.put(x + 2, y - 1, 0xfff3c4);
    g.dots([[x + 1, y - 3], [x + 3, y - 3], [x + 1, y], [x + 3, y]], c.b);
    g.put(x + 2, y + 1, c.b);
    for (let j = y - 5; j <= y; j++) g.put(x, j, wood.b);
  } else if (kind === 'whisk') {
    pole(y - 3, y + 1);
    g.put(x, y - 4, gold.b);
    g.dots([[x, y - 5], [x + 1, y - 5], [x + 2, y - 4], [x + 2, y - 3], [x + 2, y - 2], [x + 3, y - 3], [x + 3, y - 2], [x + 3, y - 1], [x + 2, y - 1], [x + 3, y], [x + 1, y - 4]], 0xf4f4f0);
    g.dots([[x + 3, y], [x + 3, y - 1], [x + 1, y - 4]], 0xc4cad6);
  } else if (kind === 'cup') {
    g.flat(x - 1, x + 2, y - 2, y - 2, 0xd9efe6);
    g.flat(x - 1, x + 2, y - 1, y - 1, 0xf4f4f0);
    g.flat(x, x + 1, y, y, 0xc4cad6);
    g.dots([[x, y - 4], [x + 1, y - 5]], 0xe6eef5);
  } else if (kind === 'cloth') {
    g.flat(x - 1, x + 3, y - 2, y + 2, c.b);
    g.flat(x - 1, x + 3, y - 2, y - 2, c.l);
    g.flat(x - 1, x + 3, y, y, h('ffd25e'));
    g.flat(x + 3, x + 3, y - 1, y + 2, c.d);
  } else if (kind === 'herb') {
    g.dots([[x, y + 1], [x, y], [x, y - 1], [x, y - 2]], h('4f8a4a'));
    g.dots([[x - 1, y - 2], [x + 1, y - 2], [x - 2, y - 3], [x + 2, y - 3], [x, y - 3]], h('7cc07a'));
    g.dots([[x, y - 4], [x + 1, y - 4]], c.l);
  } else if (kind === 'twig') {
    pole(12, y + 1);
    g.dots([[x + 1, 14], [x - 1, 12], [x + 1, 11]], wood.b);
    g.dots([[x - 1, 11], [x + 2, 10], [x, 11]], h('f0a5c4'));
  } else if (kind === 'bell') {
    pole(y - 3, y + 1);
    g.flat(x - 1, x + 1, y - 7, y - 5, gold.b);
    g.flat(x - 2, x + 2, y - 4, y - 4, gold.d);
    g.put(x - 1, y - 7, gold.l);
    g.put(x - 1, y - 6, gold.l);
  } else if (kind === 'candy') {
    for (let j = y - 7; j <= y + 1; j++) g.put(x, j, h('d9b45a'));
    for (const j of [y - 8, y - 6, y - 4]) { g.flat(x - 1, x + 1, j, j + 1, h('d8432f')); g.put(x - 1, j, h('ff8a6a')); }
  } else if (kind === 'pole') {
    for (let i = 1; i < 27; i++) g.put(i, 17, i % 6 ? wood.b : wood.d);
    for (const bx of [2, 24]) { g.flat(bx, bx, 18, 18, 0xd9cba8); g.flat(bx - 1, bx + 2, 19, 19, 0x7fc0e8); g.flat(bx - 1, bx + 2, 20, 23, wood.b); g.flat(bx + 2, bx + 2, 20, 23, wood.d); g.flat(bx - 1, bx + 2, 21, 21, h('d9b45a')); }
  }
}

/** Ô xoè tựa vai, thấy mặt trong phía sau đầu. */
function parasol(g: Grid, tone: string) {
  const c = ramp(tone), cx = 17, cy = 9;
  for (let y = 0; y <= 18; y++) for (let x = 7; x < W; x++) {
    const d = Math.hypot(x - cx, y - cy); if (d > 9.4) continue;
    const rib = Math.abs(Math.sin(Math.atan2(y - cy, x - cx) * 4)) < 0.16;
    g.put(x, y, d > 8.3 ? c.l : d > 6 && d < 7.2 ? mix(c.b, 0xffffff, 0.45) : rib ? c.d : c.b);
  }
}

function backItem(g: Grid, kind: Back, tone?: string) {
  const gold = h('e0b04c'), c = ramp(tone ?? '9c4a35');
  if (kind === 'sword' || kind === 'twin') {
    // Chuôi kiếm nhô trên vai, vỏ ló dưới hông.
    g.dots([[5, 13], [6, 14]], c.b);
    g.dots([[4, 12]], gold);
    g.dots([[6, 15], [7, 14], [7, 15], [5, 15]], gold);
    g.dots([[19, 21], [20, 22], [20, 21], [21, 23], [21, 22]], c.d);
    if (kind === 'twin') { g.dots([[21, 13], [20, 14]], c.b); g.put(22, 12, gold); g.dots([[20, 15], [19, 14], [19, 15], [21, 15]], gold); g.dots([[7, 21], [6, 22], [6, 21], [5, 23], [5, 22]], c.d); }
  } else if (kind === 'greatsword') {
    g.dots([[1, 7], [2, 7], [1, 8], [2, 8]], gold);
    g.dots([[3, 9], [4, 10], [5, 11]], c.l);
    g.dots([[3, 10], [4, 11], [4, 9], [5, 10], [6, 11]], c.d);
    g.dots([[9, 9], [8, 10], [8, 9], [7, 11], [7, 12], [6, 12], [6, 13], [5, 14], [4, 14]], gold);
    g.dots([[20, 22], [21, 23], [22, 24]], 0xeaf1f7);
    g.dots([[20, 23], [21, 24], [21, 22], [22, 23]], 0x9fb0c2);
  } else if (kind === 'pack') {
    const r = ramp(tone ?? 'a8743c');
    for (let j = 13; j <= 20; j++) g.span(j < 14 ? 6 : 5, j < 14 ? 20 : 21, j, r);
    g.flat(5, 21, 16, 16, r.x);
    g.span(6, 20, 11, ramp('d9c9a0'));
    g.span(5, 21, 12, ramp('d9c9a0'));
  } else if (kind === 'gourd') {
    const r = ramp(tone ?? 'c98a3a');
    for (let j = 8; j <= 11; j++) g.span(3, 7, j, r);
    g.span(4, 6, 12, r);
    for (let j = 13; j <= 19; j++) g.span(1, 8, j, r);
    g.span(2, 7, 20, r);
    g.flat(4, 6, 7, 7, h('5c3e2a'));
    g.flat(3, 7, 12, 12, h('d8432f'));
  } else if (kind === 'basket') {
    const r = ramp('b98a4a');
    for (let j = 13; j <= 20; j++) { g.span(6, 20, j, r); for (let i = 6 + (j & 1); i <= 20; i += 2) g.put(i, j, r.d); }
    g.dots([[6, 11], [7, 12], [19, 12], [20, 11], [18, 11], [8, 11]], h('7cc07a'));
    g.dots([[7, 11], [19, 11]], h('f0a5c4'));
  }
}

function figure(s: Spec, pose: Pose): Grid {
  const back = new Grid(), g = new Grid(), front = new Grid();
  const skin = ramp(s.skin ?? 'f6cfa8'), hair = ramp(s.hc ?? '2e2638'), c = ramp(s.c), inner = ramp(s.in ?? 'f3ecd6');
  const trim = ramp(s.trim ?? s.in ?? 'f3ecd6'), sash = ramp(s.sash ?? 'e0b04c'), orn = ramp(s.orn ?? '74d3b0'), boot = ramp('3a3040');
  const sit = pose === 'sit';
  const low = sit ? 4 : s.child ? 3 : 0; // đầu hạ xuống chừng này
  const Y = 17 + low; // hàng vai
  const fat = s.stout ? 1 : 0;
  const female = s.fit === 'dress';

  // ---- Chân
  if (!sit) {
    const [a, b] = pose === 'step1' ? [-1, 1] : pose === 'step2' ? [1, -1] : pose === 'guard' || pose === 'cut' || pose === 'raise' ? [-1, 1] : [0, 0];
    const leg = (x: number, up: number, wide: number) => {
      if (s.fit === 'short') for (let y = 22; y <= 24; y++) g.span(x, x + 2, y - up, ramp(s.pants ?? '6b5238'), 1, 1);
      g.span(x, x + 2 + wide, 25 - up, s.fit === 'short' ? ramp('8a6a48') : boot, 1, 1);
    };
    if (pose === 'step1') { g.flat(9, 11, 24, 24, ramp(s.pants ?? '4a4050').d); g.flat(14, 16, 23, 23, boot.d); leg(9, 0, 0); leg(14, 1, 0); }
    else if (pose === 'step2') { g.flat(15, 17, 24, 24, ramp(s.pants ?? '4a4050').d); leg(10, 1, 0); leg(15, 0, 0); }
    else { leg(9 + Math.min(0, a), 0, 0); leg(14 + Math.max(0, b), 0, 0); }
  }

  // ---- Áo
  const walking = pose === 'step1' || pose === 'step2';
  const hem = s.fit === 'short' ? 22 : walking ? 23 : 24;
  if (sit) {
    for (let y = Y; y <= 22; y++) g.span(9 - fat - (y > Y ? 1 : 0), 17 + fat + (y > Y ? 1 : 0), y, c);
    g.span(6, 20, 23, c); g.span(5, 21, 24, c); g.span(6, 20, 25, c, 1, 14);
    for (let x = 10; x <= 16; x++) g.put(x, 24, c.d);
  } else {
    for (let y = Y; y <= hem; y++) {
      const t = (y - Y) / (hem - Y);
      const flare = s.fit === 'short' ? 0 : female ? (y >= hem - 1 ? 2 : y >= hem - 3 ? 1 : 0) : y >= hem - 1 ? 1 : 0;
      const slim = female && t > 0.2 && t < 0.5 ? 1 : 0;
      const x0 = 9 - flare - fat + slim, x1 = 17 + flare + fat - slim;
      g.span(x0, x1, y, c);
    }
    // Nếp gấp và gấu áo.
    if (s.fit !== 'short') {
      for (let y = hem - 3; y < hem; y++) { g.put(11, y, c.d); g.put(15, y, c.d); }
      if (s.trim) g.span(8 - fat - (female ? 1 : 0), 18 + fat + (female ? 1 : 0), hem, trim);
    }
  }
  const waist = female ? Y + 2 : sit ? 22 : s.child ? 22 : 21;
  const bottom = sit ? 23 : hem;
  if (s.fit === 'coat' || s.fit === 'cape') {
    // Áo trong lộ ở giữa, vạt ngoài có viền.
    for (let y = Y; y <= bottom; y++) { const w = y < waist ? 1 : 2; g.span(13 - w, 13 + w, y, inner, 1, 1); g.put(12 - w, y, trim.b); g.put(14 + w, y, trim.d); }
  } else if (s.fit === 'armor') {
    const m = ramp(s.in ?? '9aa6b5');
    for (let y = Y; y < waist; y++) g.span(10, 16, y, m, 2, 2);
    g.dots([[13, Y + 1], [12, Y + 2], [13, Y + 2], [14, Y + 2], [13, Y + 3]], trim.b);
    for (let y = waist + 1; y <= bottom; y++) for (let x = 9; x <= 17; x++) if (!(x === 13)) g.put(x, y, (x + y) & 1 ? m.b : m.d);
  } else if (s.fit === 'apron') {
    for (let y = Y + 1; y <= bottom; y++) g.span(10, 16, y, inner, 1, 1);
    g.dots([[10, Y], [16, Y]], inner.d);
  } else if (s.fit === 'daoist') {
    // Áo đạo: cổ dài thẳng hai bên và hình tròn trước ngực.
    for (let y = Y; y <= bottom; y++) { g.put(11, y, trim.b); g.put(15, y, trim.d); }
    g.dots([[13, Y + 1], [12, Y + 2], [13, Y + 3]], 0xf3ecd6); g.dots([[14, Y + 2], [13, Y + 2]], INK);
  } else {
    // Cổ chéo.
    g.dots([[11, Y], [12, Y + 1], [13, Y + 2], [15, Y], [14, Y + 1]], inner.b); g.dots([[15, Y], [14, Y + 1]], inner.d);
    g.dots([[12, Y], [13, Y], [14, Y], [13, Y + 1]], skin.d);
  }
  // Đai
  if (!(s.child && sit)) {
    const [x0, x1] = female ? [10, 16] : [9 - fat - (sit ? 1 : 0), 17 + fat + (sit ? 1 : 0)];
    g.span(x0, x1, waist, sash, 1, 2);
    if (female) { g.dots([[12, waist + 1], [12, waist + 2], [12, waist + 3], [14, waist + 1], [14, waist + 2]], sash.b); g.put(14, waist + 2, sash.d); }
    else if (s.fit !== 'short') { g.put(13, waist, sash.l); if (s.fit !== 'armor') g.dots([[16, waist + 1], [16, waist + 2]], orn.b); }
  }

  // ---- Tay
  const sleeve = s.fit === 'short' ? 'short' : s.fit === 'armor' ? 'tight' : 'wide';
  const arm = (dir: -1 | 1, how: 'down' | 'up' | 'fore' | 'lap' | 'hold') => {
    const at = (i: number) => (dir < 0 ? 8 - i : 18 + i) + dir * fat;
    const shade = (i: number) => (dir < 0 ? (i > 0 ? c.l : c.b) : i > 0 ? c.d : c.b);
    if (how === 'lap') {
      for (let y = Y + 1; y <= Y + 4; y++) for (let i = 0; i <= (y > Y + 2 ? 1 : 0); i++) g.put(at(i), y, shade(i));
      g.dots(dir < 0 ? [[11, 23], [12, 23]] : [[14, 23], [15, 23]], skin.b); g.put(13, 23, skin.d);
      return;
    }
    if (how === 'up') {
      for (let k = 0; k < 4; k++) { g.put(at(k > 0 ? 1 : 0), Y + 1 - k, shade(0)); g.put(at(k > 0 ? 2 : 1), Y + 1 - k, shade(1)); }
      g.flat(Math.min(at(1), at(2)), Math.max(at(1), at(2)), Y - 4, Y - 3, skin.b);
      return;
    }
    if (how === 'fore') {
      for (let i = 0; i < 4; i++) { g.put(at(i), Y + 1, c.b); g.put(at(i), Y + 2, i ? c.d : c.b); if (sleeve === 'wide') (i > 1 || g.get(at(i), Y + 3) === N) && g.put(at(i), Y + 3, c.d); }
      g.flat(Math.min(at(4), at(5)), Math.max(at(4), at(5)), Y + 1, Y + 2, skin.b);
      return;
    }
    const len = s.child ? 2 : 4;
    for (let k = 0; k <= len; k++) {
      const wide = sleeve === 'wide' && k >= len - 1 ? 2 : 1;
      const bare = sleeve === 'short' && k >= 2;
      for (let i = 0; i <= wide; i++) if (!(k === 0 && i > 0)) g.put(at(i), Y + k, bare ? (dir < 0 ? skin.b : skin.d) : shade(i));
      if (sleeve === 'wide' && k === len && s.trim) for (let i = 0; i <= 2; i++) g.put(at(i), Y + k, dir < 0 ? trim.b : trim.d);
    }
    g.flat(Math.min(at(0), at(1)), Math.max(at(0), at(1)), Y + len + 1, Y + len + 1, skin.b);
    g.put(at(1), Y + len + 1, dir < 0 ? skin.l : skin.d);
    if (s.fit === 'armor' && how === 'down') { const m = ramp(s.in ?? '9aa6b5'); g.dots([[at(0), Y], [at(1), Y], [at(1), Y + 1], [at(0), Y + 1]], m.l); g.dots([[at(0), Y + 1]], m.d); }
  };
  if (sit) { arm(-1, 'lap'); arm(1, 'lap'); }
  else if (pose === 'raise') { arm(-1, 'down'); arm(1, 'up'); }
  else if (pose === 'cut' || pose === 'guard') { arm(-1, 'down'); arm(1, 'fore'); }
  else { arm(-1, 'down'); arm(1, 'down'); }
  if (walking) for (const [x0, up] of [[5 - fat, pose === 'step1'], [18 + fat, pose === 'step2']] as [number, boolean][]) {
    if (!up || s.item) continue;
    // Tay phía chân trước nhấc lên một pixel.
    for (let y = Y; y <= Y + 6; y++) for (let x = x0; x < x0 + 4; x++) if (x < 9 - fat || x > 17 + fat) { g.put(x, y - 1, g.get(x, y)); if (y === Y + 6) g.put(x, y, N); }
  }
  if (s.fit === 'armor') { const m = ramp(s.in ?? '9aa6b5'); for (const x of [6, 7, 8, 18, 19, 20]) { g.put(x, Y, x > 17 ? m.b : m.l); g.put(x, Y + 1, x > 17 ? m.d : m.b); } }
  if (s.fit === 'cape') {
    // Áo choàng phủ vai và rủ sau lưng, cổ lông.
    for (let y = Y; y <= 24; y++) back.span(6 - (y > 20 ? 1 : 0), 20 + (y > 20 ? 1 : 0), y, ramp(c.d));
    g.span(7, 19, Y, trim, 3, 3); g.dots([[8, Y + 1], [9, Y + 1], [17, Y + 1], [18, Y + 1]], trim.b);
  }

  // ---- Đầu. Vẽ trên lưới riêng ở vị trí gốc rồi hạ xuống.
  const f = new Grid(), rear = new Grid();
  const face = () => {
    for (let y = 9; y <= 15; y++) f.span(y < 15 ? 8 : 9, y < 15 ? 18 : 17, y, skin, 0, 1);
    f.span(10, 16, 16, skin, 0, 7);
    f.dots([[7, 13], [7, 14]], skin.b); f.dots([[19, 13], [19, 14]], skin.d);
  };
  face();
  const [e1, e2] = [11, 16];
  if (s.shut || sit) { for (const e of [e1, e2]) f.dots(s.smile ? [[e - 1, 13], [e, 12], [e + 1, 13]] : [[e - 1, 13], [e, 13], [e + (e === e1 ? -2 : 2), 12]], mix(INK, skin.d, 0.15)); }
  else for (const e of [e1, e2]) {
    f.put(e, 12, INK); f.put(e, 13, INK); f.put(e, 14, s.eye ? h(s.eye) : 0x5a4048);
    if (s.lash) { f.put(e === e1 ? e - 1 : e + 1, 12, INK); f.put(e, 13, s.eye ? h(s.eye) : 0x3a2a3c); }
  }
  const brow = s.brow ? h(s.brow) : hair.b;
  if (!s.lash) { if (s.heavy && ['pony', 'short', 'wild'].includes(s.hair)) f.dots([[e1, 11], [e1 + 1, 11], [e2 - 1, 11], [e2, 11]], mix(brow, skin.d, s.hc ? 0.35 : 0.1)); else if (s.heavy) f.dots([[e1 - 1, 10], [e1, 11], [e1 + 1, 11], [e2 - 1, 11], [e2, 11], [e2 + 1, 10], [e1, 10], [e2, 10]], brow); else f.dots([[e1 - 1, 10], [e1, 10], [e2, 10], [e2 + 1, 10]], mix(brow, skin.b, s.brow ? 0 : 0.25)); }
  if (s.blush ?? s.lash) f.dots([[9, 14], [18, 14], [9, 15], [17, 15]].slice(0, 2) as [number, number][], mix(skin.b, 0xe85a6a, 0.45));
  f.put(13, 15, mix(skin.d, 0x8a2f3a, s.lash ? 0.75 : 0.35)); if (s.lash || s.smile) f.put(14, 15, mix(skin.d, 0x8a2f3a, 0.5));
  if (s.wrinkle) f.dots([[9, 13], [18, 13], [10, 15], [17, 15]], skin.d);
  if (s.scar) f.dots([[17, 12], [17, 13], [18, 14], [17, 11]], 0xb4524a);
  if (s.mark) f.dots([[13, 10], [14, 10], [13, 11]], h(s.mark));

  const cap = (r = hair, brim = 10) => {
    f.span(10, 16, 5, r); f.span(8, 18, 6, r, 2, 3); f.span(7, 19, 7, r, 2, 3); f.span(7, 19, 8, r, 1, 3);
    for (let y = 9; y <= brim; y++) f.span(7, 19, y, r, 1, 3);
    f.dots([[10, 7], [11, 7], [12, 7], [9, 8], [10, 8]], r.l);
  };
  const sides = (to: number, r = hair) => { for (let y = 9; y <= to; y++) { f.put(7, y, r.b); if (y < to) f.put(8, y, r.b); f.put(19, y, r.d); if (y < to - 1) f.put(18, y, r.d); } };
  const parted = () => { f.dots([[9, 9], [10, 9], [11, 9], [9, 10], [15, 9], [16, 9], [17, 9], [17, 10]], hair.b); f.dots([[12, 9]], hair.d); };
  const bangs = () => { for (let x = 8; x <= 18; x++) { f.put(x, 9, x > 15 ? hair.d : hair.b); if (x % 3 !== 1) f.put(x, 10, x > 15 ? hair.d : hair.b); } };
  const fall = (to: number, x0 = 7, x1 = 19) => { for (let y = 9; y <= to; y++) rear.span(x0 + (y > to - 2 ? 1 : 0), x1 - (y > to - 2 ? 1 : 0), y, ramp(hair.d), 2, 3); };
  const ball = (x: number, y: number, r = hair) => { f.span(x + 1, x + 2, y, r, 1, 0); f.span(x, x + 3, y + 1, r); f.span(x, x + 3, y + 2, r, 1, 2); f.span(x + 1, x + 2, y + 3, r, 0, 2); };
  const knot = () => { f.span(12, 14, 1, hair, 1, 1); f.span(11, 15, 2, hair, 1, 2); f.span(11, 15, 3, hair, 1, 2); f.span(11, 15, 4, orn, 1, 2); };
  switch (s.hair) {
    case 'topknot': cap(hair, 8); sides(11); parted(); knot(); break;
    case 'pony':
      cap(hair, 8);
      sides(12);
      bangs();
      f.span(11, 14, 3, hair);
      f.span(11, 14, 4, orn, 1, 1);
      for (let y = 3; y <= 17; y++) rear.span(y < 5 ? 7 : 4 + (y > 13 ? 1 : 0), y < 6 ? 11 : 7, y, hair, 1, 1);
      break;
    case 'long': cap(hair, 8); sides(16); parted(); fall(21); break;
    case 'halfup': cap(hair, 8); sides(15); parted(); knot(); fall(20); break;
    case 'twinbuns':
      cap(hair, 8);
      sides(13);
      bangs();
      ball(4, 3);
      ball(19, 3);
      f.dots([[6, 7], [20, 7], [5, 7], [21, 7], [5, 8], [21, 8]], orn.b);
      break;
    case 'loops':
      cap(hair, 8);
      sides(14);
      parted();
      for (const x of [7, 15]) { f.dots([[x + 1, 0], [x + 2, 0], [x + 3, 0], [x, 1], [x, 2], [x, 3], [x + 4, 1], [x + 4, 2], [x + 4, 3], [x + 1, 4], [x + 2, 4], [x + 3, 4]], hair.b); f.dots([[x, 1], [x + 1, 0]], hair.l); }
      f.dots([[13, 4], [13, 5], [12, 5], [14, 5]], orn.b);
      fall(18);
      break;
    case 'short': cap(hair, 8); sides(12); bangs(); f.dots([[9, 4], [12, 4], [15, 4], [17, 5]], hair.b); break;
    case 'bald': f.span(10, 16, 6, skin, 2, 2); f.span(8, 18, 7, skin, 3, 2); f.span(8, 18, 8, skin, 3, 2); break;
    case 'coiffure':
      cap(hair, 8);
      sides(14);
      parted();
      f.span(9, 17, 4, hair, 2, 3);
      f.span(8, 18, 3, hair, 2, 3);
      f.span(8, 18, 2, hair, 2, 3);
      f.span(10, 16, 1, hair, 2, 2);
      f.dots([[7, 3], [6, 4], [6, 5], [19, 3], [20, 4], [20, 5]], orn.b);
      f.dots([[13, 4], [12, 5], [13, 5], [14, 5]], orn.b);
      f.put(13, 5, orn.l);
      fall(19);
      break;
    case 'wild':
      cap(hair, 8);
      sides(14);
      bangs();
      f.dots([[8, 5], [7, 4], [11, 4], [12, 3], [15, 4], [16, 3], [19, 5], [20, 6], [6, 7], [6, 10], [20, 10], [9, 4], [13, 4]], hair.b);
      fall(18, 5, 21);
      break;
    case 'braid':
      cap(hair, 8);
      sides(14);
      bangs();
      for (let y = 15; y <= 21; y++) { front.put(18, y - (0), y & 1 ? hair.l : hair.b); front.put(19, y, hair.d); }
      front.dots([[18, 22], [19, 22]], orn.b);
      front.put(18, 23, hair.b);
      break;
    case 'bun': cap(hair, 8); sides(12); parted(); ball(11, 1); f.dots([[10, 3], [9, 3], [15, 3], [16, 2]], orn.b); break;
    case 'sidebun':
      cap(hair, 8);
      sides(15);
      bangs();
      ball(17, 2);
      f.dots([[17, 6], [18, 6], [16, 5]], orn.b);
      f.put(17, 5, orn.l);
      fall(18);
      break;
    case 'crane':
      cap(hair, 8);
      sides(16);
      parted();
      knot();
      f.dots([[9, 3], [10, 3], [16, 3], [17, 3], [18, 2]], orn.b);
      fall(22);
      break;
  }

  const t = ramp(s.hatc ?? '8d93a3');
  if (s.beard) {
    const b = ramp(s.brow && s.hc === undefined ? s.brow : s.hc ?? '2e2638');
    if (s.beard === 'long') { f.dots([[11, 15], [12, 15], [14, 15], [15, 15], [10, 15], [16, 15]], b.b); f.span(9, 17, 16, b, 2, 2); }
    if (s.beard === 'full') { f.span(8, 18, 15, b, 2, 3); f.dots([[8, 14], [18, 14], [11, 14], [15, 14], [12, 14], [14, 14]], b.b); f.span(9, 17, 16, b, 2, 3); f.put(13, 15, 0x9a4a44); }
    if (s.beard === 'goatee') { f.dots([[12, 15], [14, 15]], b.b); f.span(12, 14, 16, b, 1, 1); }
    if (s.beard === 'mustache') { f.dots([[11, 15], [12, 15], [13, 15], [14, 15], [15, 15], [10, 16], [16, 16]], b.b); }
    if (s.beard === 'stubble') { f.dots([[9, 15], [11, 16], [13, 16], [15, 16], [17, 15], [12, 15], [14, 15]], mix(skin.b, b.b, 0.4)); }
    const drop = { long: [[10, 16], [10, 16], [11, 15], [11, 15], [12, 14], [13, 13]], full: [[10, 16], [11, 15], [12, 14]], goatee: [[12, 14], [13, 13]], mustache: [], stubble: [] }[s.beard];
    drop.forEach(([x0, x1], i) => front.span(x0, x1, 17 + i, b, 1, x1 > x0 ? 1 : 0));
  }
  switch (s.hat) {
    case 'helmet':
      for (let y = 4; y <= 9; y++) f.span(y < 5 ? 10 : y < 6 ? 8 : 7, y < 5 ? 16 : y < 6 ? 18 : 19, y, t, 3, 3);
      f.span(6, 20, 10, ramp(s.orn ?? 'e0b04c'), 2, 3);
      f.dots([[13, 3], [13, 2]], t.b);
      f.dots([[13, 1], [12, 0], [13, 0], [14, 1], [14, 2], [15, 1]], h('d8432f'));
      for (let y = 11; y <= 15; y++) { f.put(7, y, t.b); f.put(19, y, t.d); if (y < 14) { f.put(6, y, t.l); f.put(20, y, t.d); } } break;
    case 'straw':
      f.span(12, 14, 2, t);
      f.span(10, 16, 3, t);
      f.span(8, 18, 4, t, 3, 3);
      f.span(6, 20, 5, t, 3, 4);
      f.span(4, 22, 6, t, 4, 5);
      f.span(2, 24, 7, t, 4, 6);
      f.span(3, 23, 8, ramp(t.d), 0, 8);
      f.dots([[10, 5], [15, 5], [8, 6], [13, 6], [18, 6], [6, 7], [11, 7], [16, 7], [21, 7]], t.d);
      break;
    case 'official':
      f.span(9, 17, 3, t);
      for (let y = 4; y <= 6; y++) f.span(8, 18, y, t, 2, 3);
      f.span(7, 19, 7, t);
      f.span(7, 19, 8, t);
      f.span(1, 6, 7, t, 1, 0);
      f.span(20, 25, 7, t, 0, 3);
      f.dots([[2, 6], [3, 6], [23, 6], [24, 6], [2, 8], [3, 8], [23, 8], [24, 8]], t.b);
      f.dots([[13, 5], [13, 6]], h('74d3b0'));
      f.span(8, 18, 9, ramp('e0b04c'), 2, 3);
      break;
    case 'scarf':
      for (let y = 5; y <= 9; y++) f.span(y < 6 ? 10 : 7, y < 6 ? 16 : 19, y, t, 2, 3);
      f.dots([[9, 7], [10, 7], [11, 6], [15, 8], [16, 8]], t.l);
      f.dots([[5, 9], [6, 9], [6, 10], [5, 11], [4, 11], [5, 10]], t.b);
      break;
    case 'band': f.span(7, 19, 9, t, 2, 3); f.dots([[6, 9], [5, 10], [4, 11], [6, 10], [5, 12]], t.b); break;
    case 'guan':
      f.span(11, 15, 4, t, 1, 1);
      f.span(11, 15, 3, t, 1, 1);
      f.span(12, 14, 2, t, 1, 1);
      f.dots([[13, 3]], h('d8432f'));
      f.dots([[9, 3], [10, 3], [16, 3], [17, 3]], t.b);
      break;
    case 'scholar':
      f.span(9, 16, 1, t, 2, 2);
      for (let y = 2; y <= 5; y++) f.span(8, 17, y, t, 2, 3);
      f.span(8, 18, 6, ramp(t.d), 2, 3);
      f.dots([[10, 1], [10, 2], [10, 3], [10, 4]], t.l);
      f.dots([[12, 4], [13, 4], [12, 5], [13, 5]], 0xbfe8dc);
      for (let y = 7; y <= 17; y++) { rear.put(5 - (y > 12 ? 1 : 0), y, t.b); rear.put(6 - (y > 12 ? 1 : 0), y, t.d); }
      f.dots([[7, 6], [6, 6]], t.b);
      break;
    case 'hood':
      f.span(10, 16, 3, t, 2, 2);
      for (let y = 4; y <= 8; y++) f.span(y < 5 ? 8 : 6, y < 5 ? 18 : 20, y, t, 2, 4);
      f.span(8, 18, 9, ramp(t.d), 0, 11);
      for (let y = 9; y <= 16; y++) { f.put(6, y, t.l); f.put(7, y, t.b); f.put(19, y, t.d); f.put(20, y, t.d); }
      f.flat(8, 18, 10, 10, mix(skin.b, INK, 0.45));
      for (let y = 10; y <= 19; y++) rear.span(6, 20, y, t);
      break;
    case 'fur':
      for (let y = 4; y <= 8; y++) f.span(y < 5 ? 9 : 7, y < 5 ? 17 : 19, y, t, 2, 3);
      f.span(6, 20, 8, ramp('e9e0cf'), 3, 3);
      f.span(6, 20, 9, ramp('d6cab2'), 3, 3);
      for (let y = 10; y <= 14; y++) { f.span(5, 7, y, ramp('d6cab2')); f.span(19, 21, y, ramp('c4b596')); } break;
    case 'blind':
      f.span(7, 19, 12, t, 2, 3);
      f.span(7, 19, 13, t, 2, 3);
      f.dots([[6, 13], [5, 14], [5, 15], [6, 14]], t.b);
      break;
    case 'tiara':
      f.dots([[10, 7], [11, 6], [12, 6], [13, 5], [14, 6], [15, 6], [16, 7], [13, 4], [13, 6]], t.b);
      f.dots([[13, 6], [13, 7]], orn.l);
      f.dots([[8, 8], [18, 8]], t.l);
      break;
    case 'phoenix':
      f.dots([[13, 0], [12, 1], [13, 1], [14, 1], [10, 2], [11, 2], [13, 2], [15, 2], [16, 2], [8, 3], [9, 3], [17, 3], [18, 3], [6, 4], [7, 4], [19, 4], [20, 4]], t.b);
      f.dots([[13, 1], [9, 3], [17, 3]], t.l);
      f.span(9, 17, 5, t, 3, 3);
      f.dots([[13, 3], [13, 5], [10, 5], [16, 5]], orn.b);
      for (let y = 5; y <= 13; y += 2) { f.put(5, y, t.b); f.put(21, y, t.d); } break;
    case 'flowers':
      f.dots([[8, 5], [8, 7], [7, 6], [9, 6]], orn.b);
      f.put(8, 6, h('ffe27a'));
      f.dots([[11, 4], [11, 6], [10, 5], [12, 5]], orn.l);
      f.put(11, 5, h('ffe27a'));
      break;
  }

  // ---- Đồ sau lưng và cầm tay
  if (s.back && !sit) backItem(back, s.back, s.ic);
  // Kiếm đã rút ra tay thì sau lưng chỉ còn vỏ.
  if (s.back === 'sword' && ['guard', 'raise', 'cut'].includes(pose)) for (let y = 0; y < 17; y++) for (let x = 0; x < 9; x++) back.put(x, y, N);
  if (s.item === 'umbrella' && !sit) parasol(back, s.ic ?? 'c9513d');
  if (s.item === 'pole' && !sit) item(back, 'pole', 20, Y + 5);
  if (s.item && s.item !== 'pole' && !sit) {
    const y = Y + (s.child ? 3 : 5);
    if (pose === 'idle' || pose === 'step1' || pose === 'step2') {
      item(front, s.item, 20 + fat, y, s.ic);
      front.flat(19 + fat, 20 + fat, y, y, skin.b);
    }
  }
  const drawn = (g2: Grid, x0: number, y0: number, dx: number, dy: number, n: number) => {
    // Kiếm rút ra: n pixel theo hướng (dx, dy).
    for (let k = 0; k < n; k++) { const x = Math.round(x0 + dx * k), y = Math.round(y0 + dy * k); if (k < 2) g2.put(x, y, h('9c4a35')); else if (k === 2) { g2.dots([[x, y], [Math.round(x - dy * 1.5), Math.round(y + dx * 1.5)], [Math.round(x + dy * 1.5), Math.round(y - dx * 1.5)]], h('e0b04c')); } else { g2.put(x, y, 0xeaf1f7); g2.put(x + (Math.abs(dy) > 0.6 ? 1 : 0), y + (Math.abs(dy) > 0.6 ? 0 : 1), 0x9fb0c2); } }
  };
  if (pose === 'raise') drawn(front, 21, 14, 0.45, -0.9, 14);
  if (pose === 'cut') drawn(front, 22, 19, 0.85, 0.42, 12);
  if (pose === 'guard') drawn(front, 23, 20, 0, -1, 14);

  const lower = (src: Grid, by: number) => { const o = new Grid(); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const v = src.get(x, y); if (v !== N) o.put(x, y + by, v); } return o; };
  g.flat(10, 16, Y, Y, g.get(13, Y));
  const out = new Grid();
  const layer = (x: Grid) => { x.outline(); out.over(x); };
  const behind = lower(rear, low); behind.outline();
  layer(back); out.over(behind); layer(g);
  const head = lower(f, low); head.outline(); out.over(head);
  const tail = front;
  const beard = s.beard === 'long' || s.beard === 'full' || s.beard === 'goatee' || s.hair === 'braid';
  if (low && beard) { const o = new Grid(); for (let y = 0; y < H; y++) for (let x = 0; x < 18 || (s.hair === 'braid' && x < 20); x++) { const v = tail.get(x, y); if (v !== N) { tail.put(x, y, N); if (y + low < 26) o.put(x, y + low, v); } } out.over(o); out.over(tail); }
  else { if (!beard) tail.outline(); else if (s.item || pose !== 'idle') { const it = new Grid(); for (let y = 0; y < H; y++) for (let x = 18; x < W; x++) { const v = tail.get(x, y); if (v !== N && !(s.hair === 'braid' && x < 20)) { it.put(x, y, v); tail.put(x, y, N); } } it.outline(); out.over(it); } out.over(tail); }
  return out;
}

/** Vẽ mọi dáng của một người rồi đổi thành hàng ký tự như các hình khác; mỗi màu một ký tự. */
export function personSprite(spec: Spec): CharacterSprite {
  const colors: Record<string, string> = {};
  const letters = new Map<number, string>();
  const letterOf = (color: number) => {
    let letter = letters.get(color);
    if (!letter) {
      letter = String.fromCharCode(0x4e00 + letters.size);
      letters.set(color, letter);
      colors[letter] = color.toString(16).padStart(6, '0');
    }
    return letter;
  };
  const rowsOf = (pose: Pose) => {
    const { p } = figure(spec, pose);
    return Array.from({ length: H }, (_, y) => Array.from(p.subarray(y * W, (y + 1) * W), (color) => (color === N ? '.' : letterOf(color))).join(''));
  };
  const idle = rowsOf('idle');
  return { colors, footX: FOOT_X, idle, walk: [rowsOf('step1'), idle, rowsOf('step2'), idle], sit: rowsOf('sit'), guard: rowsOf('guard'), strike: [rowsOf('raise'), rowsOf('cut')] };
}
