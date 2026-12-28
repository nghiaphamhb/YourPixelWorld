/** Hình ba pháp bảo Nguyên Anh lúc ra đòn: hộp kiếm và kiếm sao, tranh thuỷ mặc với núi, hạc, rồng, triện son, gương trăng và chùm sáng. Chỉ là hình; lúc nào hiện gì thì `soulRelicScene.ts` lo. */
import { hash2 } from '../world/noise.ts';
import { clamp, lerp, LightPaint, mix, TAU } from './lightPaint.ts';
import { grain } from './pixelPaint.ts';

/** Kiếm nhỏ chỉ theo góc angle; (x, y) là giữa thân kiếm. */
export function blade(p: LightPaint, x: number, y: number, angle: number, gold: boolean, alpha = 1, long = 26): void {
  const [c, s] = [Math.cos(angle), Math.sin(angle)];
  const at = (along: number, side: number, color: number) => p.put(x + c * along - s * side, y + s * along + c * side, color, alpha);
  const edge = gold ? 0x6a3f14 : 0x1f3a52;
  for (let l = -long / 2 - 1; l <= long / 2 + 1; l += 0.5) {
    if ((l + long / 2) / long > 0.29 && l < long / 2 - 1) for (const side of [-2, 2]) at(l, side, edge);
  }
  at(long / 2 + 1, 0, edge);
  for (let l = -long / 2; l <= long / 2; l += 0.5) {
    const v = (l + long / 2) / long;
    if (v < 0.2) {
      at(l, 0, 0x4b3122);
      at(l, 1, 0x3a2418);
    } else if (v < 0.29) {
      for (let side = -2; side <= 3; side++) at(l, side, 0xffd25e);
    } else {
      at(l, 0, gold ? 0xfff3c4 : 0xffffff);
      if (v < 0.94) at(l, 1, gold ? 0xffc04a : 0x8fd8e6);
      if (v < 0.86) at(l, -1, gold ? 0xd9962e : 0xb9cbe0);
    }
  }
}

/** Vệt sáng kéo sau một thanh kiếm đang bay theo hướng (dx, dy). */
export function bladeTrail(p: LightPaint, x: number, y: number, dx: number, dy: number, long: number, gold: boolean, alpha: number): void {
  for (let i = 1; i < long; i++) {
    const k = 1 - i / long;
    for (let side = -2; side <= 2; side++) {
      if (Math.abs(side) < 2.6 * k) p.add(x - dx * i - dy * side, y - dy * i + dx * side, side ? (gold ? 0xd98a20 : 0x2f9ad8) : gold ? 0xffe7a0 : 0xd8f8ff, alpha * k);
    }
  }
}

/** Bảy sao Bắc Đẩu, trên nắp hộp và trên trời. */
export const DIPPER = [[0, 0], [3, 2], [5, 5], [7, 8], [6, 12], [10, 14], [12, 10]] as const;
const BOX = { width: 18, height: 27 };

/** Hộp gỗ đen dựng đứng, (x, y) là đáy; open là nắp mở tới đâu, left là còn mấy chuôi kiếm ló lên. */
export function swordBox(p: LightPaint, x: number, y: number, open: number, left: number, alpha: number): void {
  const { width, height } = BOX;
  const l = Math.round(x - width / 2);
  const t = Math.round(y) - height;
  p.shadow(x + 2, y, 12, 3, 0.3 * alpha);
  const lid = Math.round(open * 9);
  for (let i = 0; i < width; i++) for (let j = 0; j < lid; j++) p.put(l + i + 1, t - lid + j, i === 0 || i === width - 1 || j === 0 ? 0xc98a2e : 0x3a1f2a, alpha);
  if (lid) {
    for (let k = 0; k < left; k++) {
      p.rect(l + 2 + k * 2.2, t - 5 * open, 1, 5, 0x8a5a38, alpha);
      p.put(l + 2 + k * 2.2, t - 5 * open - 1, 0xffd25e, alpha);
    }
  }
  for (let j = 0; j < height; j++) {
    for (let i = 0; i < width; i++) {
      let color = i < 2 ? 0x57506e : i > width - 5 ? 0x1d1828 : 0x322b44;
      if (hash2(i >> 2, j, 2) < 0.12) color = mix(color, 0, 0.2);
      if (i === 0 || i === width - 1 || j === 0 || j === height - 1) color = 0x120e1c;
      if ((j === 2 || j === height - 3) && i > 0 && i < width - 1) color = i > width - 5 ? 0x9a6a22 : 0xe0b04c;
      if ((i < 4 || i > width - 5) && (j < 5 || j > height - 6) && (i === 3 || i === width - 4 || j === 4 || j === height - 5)) color = 0xc98a2e;
      p.put(l + i, t + j, color, alpha);
    }
  }
  DIPPER.forEach(([a, b], k) => {
    if (k) p.line(l + 3 + DIPPER[k - 1][0], t + 6 + DIPPER[k - 1][1], l + 3 + a, t + 6 + b, 0x4fa6b8, 0.55 * alpha);
  });
  for (const [a, b] of DIPPER) {
    p.put(l + 3 + a, t + 6 + b, 0xffffff, alpha);
    p.put(l + 4 + a, t + 6 + b, 0x8cf2e0, alpha);
    p.put(l + 3 + a, t + 7 + b, 0x8cf2e0, alpha);
  }
}

/** Kiếm sao khổng lồ, mũi chúc xuống (x, y). */
export function greatSword(p: LightPaint, x: number, y: number, long: number, wide: number, gold: boolean, alpha: number): void {
  if (alpha <= 0) return;
  const edge = gold ? 0xffb030 : 0x4fc8e8;
  const body = gold ? 0xffe08a : 0xbdf2ff;
  p.glow(x, y - long * 0.3, long * 0.42, gold ? 0xd98a20 : 0x2f9ac0, alpha * 0.7, 1.2);
  for (let j = 0; j < long; j++) {
    const half = j < wide * 2.2 ? (j / (wide * 2.2)) * wide : wide;
    for (let i = -Math.ceil(half) - 2; i <= half + 2; i++) {
      const e = Math.abs(i) / Math.max(1, half);
      if (e > 1) {
        if (grain(Math.round(x + i), Math.round(y - j)) < 0.6) p.add(x + i, y - j, edge, alpha * 0.6);
        continue;
      }
      p.put(x + i, y - j, Math.abs(i) < 1 ? 0xffffff : e > 0.8 ? edge : i < 0 || (j + i) % 17 < 2 ? 0xffffff : body, alpha * (Math.abs(i) < 1 || e > 0.8 ? 1 : 0.86));
    }
  }
  const top = y - long;
  const guard = Math.round(wide * 2.4);
  for (let i = -guard; i <= guard; i++) for (let j = 0; j < 7; j++) p.put(x + i, top - j + Math.abs(i) * 0.18, j < 2 ? 0x9a6a22 : i < 0 ? 0xffe7a0 : 0xe0b04c, alpha);
  p.rect(x - 3, top - 34, 7, 28, 0x5a3a24, alpha);
  for (let j = 0; j < 28; j += 4) p.rect(x - 3, top - 34 + j, 7, 1, 0xffd25e, alpha);
}

/** Nước trong tranh trôi hết một vòng sau chừng này khung, mỗi khung dài chừng này giây. */
const INK_FRAMES = 12;
const INK_FRAME_SECONDS = TAU / 3 / INK_FRAMES;

/** Màu của bức tranh tại (u, v) trong 0..1: núi xa, núi gần, sông, mặt trời đỏ, vẽ mực trên giấy ngà. */
function inkAt(u: number, v: number, flow: number, i: number, j: number): number {
  let color = hash2(i >> 1, j >> 1, 11) < 0.1 ? 0xe6d9b6 : 0xefe4c6;
  const ridge = (base: number, tall: number, often: number, shift: number) => base - tall * Math.abs(Math.sin(u * often + shift)) ** 1.5 - tall * 0.35 * Math.abs(Math.sin(u * often * 2.7 + shift * 2));
  const [far, middle, near] = [ridge(0.36, 0.22, 7, 0.6), ridge(0.5, 0.24, 5, 2.2), ridge(0.98, 0.17, 4, 4.4)];
  if ((u - 0.8) ** 2 * 2.6 + (v - 0.15) ** 2 < 0.0042) color = 0xd8432f;
  if (v > far && v < 0.5) color = mix(0x9fb0ae, 0xefe4c6, clamp((v - far) * 5));
  if (v > middle && v < 0.62) color = mix(0x4f6468, 0xe2dcc4, clamp(clamp((v - middle) * 4.2) + (hash2(i, j, 3) - 0.5) * 0.18));
  const river = 0.66 + Math.sin(u * 6 + 0.6) * 0.05;
  if (Math.abs(v - river) < 0.075) color = mix(0xbcd6d2, 0x7fb0b4, Math.sin(u * 40 - flow + v * 60) > 0.55 ? 0.9 : 0.15);
  if (v > near) color = mix(0x2f3a42, 0xb4b8a4, clamp(clamp((v - near) * 5.5) + (hash2(i, j, 5) - 0.5) * 0.2));
  if (Math.abs(v - 0.44 - Math.sin(u * 9 + flow) * 0.012) < 0.018 && Math.sin(u * 11) > 0.1) color = 0xfaf4e2;
  return color;
}

/** Tranh tính từng pixel khá tốn, nên mỗi cỡ chỉ tính mỗi khung một lần. */
const sheets = new Map<string, Uint32Array>();
function sheetOf(width: number, height: number, frame: number): Uint32Array {
  const key = `${width} ${height} ${frame}`;
  let sheet = sheets.get(key);
  if (sheet) return sheet;
  sheet = new Uint32Array((width + 1) * height);
  for (let j = 0; j < height; j++) {
    for (let i = 0; i <= width; i++) {
      const silk = j < 4 || j >= height - 4;
      sheet[j * (width + 1) + i] = silk ? (j === 3 || j === height - 4 ? 0xe0b04c : (i + j) % 6 === 0 ? 0x7fb8ae : 0x5a9a94) : inkAt(i / width, (j - 4) / (height - 8), (frame / INK_FRAMES) * TAU, i, j);
    }
  }
  sheets.set(key, sheet);
  return sheet;
}

function roller(p: LightPaint, x: number, top: number, height: number): void {
  for (let j = -4; j < height + 4; j++) {
    for (let i = 0; i < 6; i++) {
      const knob = j < 0 || j >= height;
      if (knob && (i === 0 || i === 5)) continue;
      let color = knob ? (i < 3 ? 0xffd25e : 0xb07a2a) : i < 1 ? 0x8a4a2c : i < 3 ? 0xb86a3e : i < 5 ? 0x7a3c24 : 0x4b2418;
      if (!knob && (j < 3 || j > height - 4)) color = i < 3 ? 0x4f8f8a : 0x2f6a66;
      p.put(x - 3 + i, top + j, color);
    }
  }
}

/** Bức tranh trải giữa (x, y), mở từ giữa ra hai bên theo open. */
export function scroll(p: LightPaint, x: number, y: number, width: number, height: number, open: number, t: number): void {
  const half = Math.round((width / 2) * open);
  const top = Math.round(y - height / 2);
  const sheet = sheetOf(width, height, Math.floor(t / INK_FRAME_SECONDS) % INK_FRAMES);
  for (let j = 0; j < height; j++) for (let i = -half; i <= half; i++) p.put(x + i, top + j, sheet[j * (width + 1) + Math.min(width, i + (width >> 1))]);
  for (let i = -half; i <= half; i++) for (let j = 0; j < 3; j++) p.put(x + i + 2, top + height + j, 0x10142a, 0.22);
  roller(p, x - half - 2, top, height);
  roller(p, x + half + 2, top, height);
}

/** Núi mực dựng lên khỏi mặt tranh, chân tan vào sương. */
export function inkPeak(p: LightPaint, x: number, y: number, wide: number, high: number, seed: number): void {
  if (high < 1) return;
  for (let i = -wide; i <= wide; i++) {
    const u = i / wide;
    const tall = high * Math.max(0, 1 - Math.abs(u) ** 1.25) * (0.86 + 0.14 * Math.sin(u * 13 + seed)) + (hash2(i >> 1, seed, 0) - 0.5) * 3;
    for (let j = 0; j < tall; j++) {
      const v = j / high;
      let color = mix(i < Math.sin(j * 0.3 + seed) * 3 ? 0x5c7074 : 0x2a363e, 0xe2dcc4, clamp(1 - v * 1.7) * 0.9);
      if (j > tall - 2) color = 0x161e26;
      else if (hash2((i + j) >> 1, j >> 2, seed) < 0.12) color = mix(color, 0x161e26, 0.5);
      if (v < 0.3 && grain(Math.round(x + i), Math.round(y - j)) > v * 3.4) continue;
      p.put(x + i, y - j, color);
    }
  }
}

/** Rồng: thân là một dải uốn theo đường bay at(giây); tô nền viền trước, rồi lưng, bụng, vảy, bờm. */
export function dragon(p: LightPaint, at: (t: number) => [number, number], t: number, gold: boolean, alpha: number): void {
  const n = 92;
  const line = gold ? 0x5a2c08 : 0x0c1118;
  const back = gold ? 0xd8902a : 0x2c3a46;
  const flank = gold ? 0xf0bc48 : 0x4e626e;
  const belly = gold ? 0xfff2c0 : 0xd6dccf;
  const mane = gold ? 0xd8432f : 0x0c1118;
  const spine = Array.from({ length: n }, (_, i) => at(t - i * 0.0155));
  const heading = spine.map((_, i) => {
    const [ax, ay] = spine[Math.max(0, i - 1)];
    const [bx, by] = spine[Math.min(n - 1, i + 1)];
    return Math.atan2(ay - by, ax - bx);
  });
  const thick = (i: number) => (i < 8 ? 5 + i * 0.25 : 7 * (1 - ((i - 8) / (n - 8)) ** 1.7) + 0.8);
  // Mặt nào hướng lên trời là lưng.
  const face = heading.map((h) => (Math.cos(h) >= 0 ? 1 : -1));
  const disc = (x: number, y: number, r: number, paint: (x: number, y: number, i: number, j: number) => void) => {
    const reach = Math.ceil(r);
    for (let j = -reach; j <= reach; j++) for (let i = -reach; i <= reach; i++) if (j * j + i * i <= r * r) paint(Math.round(x) + i, Math.round(y) + j, i, j);
  };
  for (let i = 0; i < n; i += 5) p.shadow(spine[i][0] + 4, spine[i][1] + 24, 6, 2, 0.13 * alpha);
  // Bờm và vây lưng nằm dưới thân.
  for (let i = 6; i < n - 6; i += 4) {
    const [x, y] = spine[i];
    const h = heading[i];
    const up = h - (Math.PI / 2) * face[i];
    const reach = thick(i) + 4;
    const sweep = 3 + 2.5 * Math.sin(t * 8 + i * 0.4);
    for (let w = -1; w <= 1; w++) p.line(x + Math.cos(h) * w, y + Math.sin(h) * w, x + Math.cos(up) * reach - Math.cos(h) * sweep, y + Math.sin(up) * reach - Math.sin(h) * sweep, mane, alpha);
  }
  for (const i of [20, 27, 52, 59]) {
    const [x, y] = spine[i];
    const down = heading[i] + face[i] * (1.9 + Math.sin(t * 5 + i) * 0.4);
    const [ex, ey] = [x + Math.cos(down) * 13, y + Math.sin(down) * 13];
    p.line(x, y, ex, ey, line, alpha, 4);
    p.line(x + 1, y + 1, ex + 1, ey + 1, flank, alpha, 2);
    for (const spread of [-0.7, 0, 0.7]) p.line(ex, ey, ex + Math.cos(down + spread) * 6, ey + Math.sin(down + spread) * 6, belly, alpha);
  }
  for (let i = n - 1; i >= 0; i--) disc(...spine[i], thick(i) + 1.3, (x, y) => p.put(x, y, line, alpha));
  for (let i = n - 1; i >= 0; i--) {
    const [c, s, r] = [Math.cos(heading[i]), Math.sin(heading[i]), thick(i)];
    disc(...spine[i], r, (x, y, a, b) => {
      const side = ((-s * a + c * b) * face[i]) / r;
      p.put(x, y, side > 0.34 ? belly : side > -0.3 ? flank : back, alpha);
    });
  }
  // Vảy: từng hàng chấm so le trên lưng, khía ngang dưới bụng.
  for (let i = n - 4; i > 4; i -= 2) {
    const r = thick(i);
    if (r < 2.4) continue;
    const [x, y] = spine[i];
    const down = heading[i] + (Math.PI / 2) * face[i];
    const [c, s] = [Math.cos(down), Math.sin(down)];
    const scale = (i % 4 ? -0.62 : -0.18) * r;
    p.put(x + c * scale, y + s * scale, line, alpha);
    if (i % 4 === 0) p.line(x + c * r * 0.45, y + s * r * 0.45, x + c * r * 0.9, y + s * r * 0.9, gold ? 0xd8a040 : 0x8fa0a0, alpha);
  }
  const [tx, ty] = spine[n - 1];
  for (const spread of [-0.6, -0.2, 0.2, 0.6]) p.line(tx, ty, tx - Math.cos(heading[n - 1] + spread) * 11, ty - Math.sin(heading[n - 1] + spread) * 11, mane, alpha, 2);
  dragonHead(p, spine[0], heading[0], face[0], t, { line, back, flank, belly, mane }, gold, alpha);
}

function dragonHead(p: LightPaint, [x, y]: [number, number], heading: number, face: number, t: number, tone: Record<'line' | 'back' | 'flank' | 'belly' | 'mane', number>, gold: boolean, alpha: number): void {
  const [c, s] = [Math.cos(heading), Math.sin(heading)];
  /** Vẽ trong hệ trục của đầu: u về phía trước, v về phía bụng, nên sừng luôn ở phía trên. */
  const at = (u: number, v: number): [number, number] => [x + c * u - s * v * face, y + s * u + c * v * face];
  const gape = 2.2 + Math.sin(t * 6);
  const jaw = (u: number) => (u > 3 ? ((u - 3) / 14) * gape * 1.5 : 0);
  for (let i = 0; i < 11; i++) {
    const v = -7 + i * 1.3;
    p.line(...at(-2, v * 0.7), ...at(-15 + Math.abs(v) * 0.7, v * 1.25 + Math.sin(t * 9 + i) * 2), i % 3 ? tone.mane : tone.flank, alpha, 2);
  }
  for (const v of [-6, -3.5]) {
    p.line(...at(-1, v), ...at(-10, v - 6), tone.line, alpha, 3);
    p.line(...at(-1, v), ...at(-10, v - 6), tone.belly, alpha);
    p.line(...at(-7, v - 4), ...at(-9, v - 10), tone.belly, alpha);
  }
  const skull = (grow: number, color: (v: number, top: number) => number) => {
    for (let u = -5; u <= 17; u += 0.5) {
      const top = u < 5 ? 7 - Math.abs(u) * 0.12 : u < 13 ? 6.2 - (u - 5) * 0.38 : 4.2;
      const open = jaw(u);
      for (let v = -top - grow; v <= 1 - open + grow; v += 0.5) p.put(...at(u, v), color(v, top), alpha);
      if (u >= 14) continue;
      for (let v = 1 + open - grow; v <= 5.4 + open - Math.max(0, u - 6) * 0.22 + grow; v += 0.5) p.put(...at(u, v), color(v + 6, 9), alpha);
    }
  };
  skull(1.3, () => tone.line);
  for (let u = 4; u < 14; u += 0.5) for (let v = 1 - jaw(u); v < 1 + jaw(u); v += 0.5) p.put(...at(u, v), 0xc02a34, alpha);
  skull(0, (v, top) => (v < -top * 0.55 ? tone.back : v > 0 && v < 5 ? tone.belly : tone.flank));
  for (const u of [8, 11, 14]) {
    p.put(...at(u, 0), 0xffffff, alpha);
    p.put(...at(u - 1, 3 + jaw(u) / 1.5), 0xffffff, alpha);
  }
  const [ex, ey] = at(5, -4);
  p.rect(ex - 1, ey - 1, 3, 3, 0xffe27a, alpha);
  p.put(...at(5.6, -4), 0xc0182a, alpha);
  p.glow(ex, ey, 7, gold ? 0xff5030 : 0xffc040, alpha * 0.7);
  p.put(...at(15, -3), tone.line, alpha);
  for (const v of [-2, 3]) {
    let from = at(15, v);
    for (let i = 1; i < 13; i++) {
      const to = at(15 - i * 2.3, v + Math.sign(v) * (5 + i * 0.5 + Math.sin(t * 8 + i * 0.6) * 3));
      p.line(...from, ...to, gold ? tone.mane : tone.belly, alpha);
      from = to;
    }
  }
}

/** Hạc trắng bay sang phải. */
export function crane(p: LightPaint, x: number, y: number, t: number, alpha: number): void {
  const flap = Math.sin(t * 7) * 5;
  for (let i = 0; i < 9; i++) {
    const wing = y - (flap * i) / 9;
    p.put(x - i * 0.6, wing - 0.5, 0xffffff, alpha);
    p.put(x - i * 0.6, wing + 0.5, i > 6 ? 0x20282e : 0xdfe6e6, alpha);
    p.put(x + i * 0.6 - 2, wing - 1.5, 0xffffff, alpha);
  }
  for (let i = 0; i < 8; i++) p.put(x + i + 1, y - i * 0.3, i > 6 ? 0xd8432f : 0xffffff, alpha);
  p.rect(x - 7, y, 5, 1, 0x20282e, alpha);
}

const WET = 0x10161e;

/** Vết mực bắn toé ra; age từ 0 tới 0,8 giây. */
export function splat(p: LightPaint, x: number, y: number, age: number, seed: number, big = 1): void {
  const t = age / 0.8;
  if (t < 0 || t >= 1) return;
  const r = 15 * big * Math.min(1, t * 5);
  for (let j = -Math.ceil(r); j <= r; j++) {
    for (let i = -Math.ceil(r * 1.5); i <= r * 1.5; i++) {
      const angle = Math.atan2(j, i);
      const e = Math.hypot(i / 1.5, j) / (r * (0.72 + 0.28 * Math.sin(angle * 5 + seed) * Math.sin(angle * 3 + seed * 2)));
      if (e < 1 && grain(Math.round(x + i), Math.round(y + j)) > t * 1.1 - 0.15) p.put(x + i, y + j * 0.6, e > 0.75 ? 0x3a4a52 : WET, 0.92);
    }
  }
  for (let i = 0; i < 20; i++) {
    const angle = hash2(i, seed, 1) * TAU;
    const far = Math.min(1, t * 3) * (18 + hash2(i, seed, 2) * 22) * big;
    p.rect(x + Math.cos(angle) * far, y + Math.sin(angle) * far * 0.6 - Math.sin(Math.min(1, t * 2) * Math.PI) * 10, 1 + (i % 3), 1 + (i % 2), WET, 1 - t);
  }
}

/** Nét bút lông quét ngang trước mặt; age từ 0 tới 0,45 giây. */
export function brush(p: LightPaint, x: number, y: number, age: number, left: boolean): void {
  const t = age / 0.45;
  if (t < 0 || t >= 1) return;
  const side = left ? -1 : 1;
  for (let i = 0; i < 60 * Math.min(1, t * 3.2); i++) {
    const angle = -1.5 + (i / 60) * 2.7;
    const half = 6 * Math.sin((i / 60) * Math.PI) ** 0.7;
    for (let w = -half; w <= half; w++) {
      if (w < 0 && hash2(Math.round(w), i >> 3, 5) < 0.2 + t * 0.6) continue;
      const r = 30 + w;
      p.put(x + side * Math.cos(angle) * r, y - 10 + Math.sin(angle) * r * 0.75, w > half - 1.6 ? 0xffffff : WET, 1 - t * t);
    }
  }
}

/** Triện son, khắc chữ núi. */
export function cinnabar(p: LightPaint, x: number, y: number, r: number, alpha: number): void {
  for (let j = -r; j <= r; j++) {
    for (let i = -r; i <= r; i++) {
      const [u, v] = [(i + r) / (2 * r), (j + r) / (2 * r)];
      const upright = (Math.abs(u - 0.5) < 0.05 && v > 0.16 && v < 0.84) || ((Math.abs(u - 0.24) < 0.05 || Math.abs(u - 0.76) < 0.05) && v > 0.4 && v < 0.84);
      const level = u > 0.2 && u < 0.8 && (Math.abs(v - 0.8) < 0.05 || Math.abs(v - 0.27) < 0.035);
      if (Math.max(Math.abs(i), Math.abs(j)) > r - 3 || upright || level) {
        if (hash2(i, j, 12) > 0.08) p.put(x + i, y + j * 0.75, 0xd0281e, alpha);
      } else if (hash2(i, j, 13) < 0.16) p.put(x + i, y + j * 0.75, 0xd0281e, alpha * 0.5);
    }
  }
}

/** Gương bạc nạm vàng, tua ngọc; lit là đang sáng tới đâu. */
export function mirror(p: LightPaint, x: number, y: number, size: number, t: number, lit: number, alpha: number): void {
  const r = 10 * size;
  const reach = Math.ceil(r) + 2;
  for (let j = -reach; j <= reach; j++) {
    for (let i = -reach; i <= reach; i++) {
      const d = Math.hypot(i, j) / r;
      if (d > 1.12) continue;
      let color: number;
      if (d > 1) color = i + j < 0 ? 0x8d93a3 : 0x3a4258;
      else if (d > 0.76) {
        const stud = Math.abs((((Math.atan2(j, i) / TAU) * 8 + 8) % 1) - 0.5) < 0.17;
        color = stud ? 0xffd25e : i + j < -2 ? 0xf2f6ff : i + j < 5 ? 0xb9c6de : 0x7787a8;
      } else if (d > 0.68) color = 0x4a5878;
      else {
        const crescent = Math.hypot(i + 1.2 * size, j) < 5 * size && Math.hypot(i - 1.4 * size, j - 0.8 * size) > 4 * size;
        const sheen = (i - j + t * 9) % (24 * size);
        color = sheen > 0 && sheen < 2.4 ? 0xffffff : crescent ? 0xfffbe0 : i + j < -4 * size ? 0xcfe2ff : 0x8fb2ea;
      }
      p.put(x + i, y + j, mix(color, 0xffffff, lit * 0.5), alpha);
    }
  }
  const sway = Math.sin(t * 3) * 1.2;
  for (let j = 0; j < 9 * size; j++) p.put(x + (sway * j) / 8, y + r + 2 + j, j < 3 * size ? 0x74d3b0 : j < 4 * size ? 0xffd25e : 0xd8432f, alpha);
}

/** Trăng nhỏ ở một tuần trăng; phase 0 là trăng mới, 0,5 là trăng tròn. */
export function moonlet(p: LightPaint, x: number, y: number, r: number, phase: number, alpha: number): void {
  for (let j = -r; j <= r; j++) {
    const half = Math.sqrt(Math.max(0, r * r - j * j));
    const edge = Math.cos(phase * TAU) * half;
    for (let i = -r; i <= r; i++) {
      if (i * i + j * j > r * r + 1) continue;
      const lit = phase < 0.5 ? i >= edge : i <= -edge;
      p.put(x + i, y + j, lit ? 0xfffbe0 : 0x33477e, alpha * (lit ? 1 : 0.75));
    }
  }
}

/** Chùm nguyệt quang từ (x0, y0) tới (x1, y1), rộng dần từ w0 ra w1. */
export function moonlight(p: LightPaint, x0: number, y0: number, x1: number, y1: number, w0: number, w1: number, t: number, alpha: number, faint = false): void {
  const [dx, dy] = [x1 - x0, y1 - y0];
  const long = Math.hypot(dx, dy) || 1;
  const [ux, uy] = [dx / long, dy / long];
  const margin = w1 * 2.5;
  for (let y = Math.floor(Math.min(y0, y1) - margin); y <= Math.max(y0, y1) + margin; y++) {
    // Chỉ dò quãng ngang gần trục chùm sáng, vì khung chữ nhật quanh một chùm chéo phần lớn là trống.
    const [from, to] = Math.abs(uy) < 0.05 ? [Math.min(x0, x1), Math.max(x0, x1)] : [x0 + ((y - y0) / uy) * ux - margin / Math.abs(uy), x0 + ((y - y0) / uy) * ux + margin / Math.abs(uy)];
    for (let x = Math.floor(Math.max(from, Math.min(x0, x1) - margin)); x <= Math.min(to, Math.max(x0, x1) + margin); x++) {
      const along = (x - x0) * ux + (y - y0) * uy;
      if (along < 0 || along > long) continue;
      const off = (y - y0) * ux - (x - x0) * uy;
      const half = lerp(w0, w1, along / long) * (1 + 0.1 * Math.sin(along * 0.25 - t * 26));
      const e = Math.abs(off) / half;
      if (e > 2.2) continue;
      if (e > 1) {
        if ((2.2 - e) / 1.2 > grain(x, y) * 1.1) p.add(x, y, 0x3f66d8, alpha * 0.42 * (2.2 - e));
        continue;
      }
      const wave = Math.sin(along * 0.11 - t * 17);
      const twist = Math.sin(along * 0.075 - t * 12) * 0.85;
      const rib = Math.abs(off / half - twist) < 0.17 || Math.abs(off / half + twist) < 0.17;
      const color = e < 0.34 ? 0xffffff : rib ? 0xfff2b0 : e < 0.62 ? (wave > 0.3 ? 0xffffff : 0xdce9ff) : wave > 0.5 ? 0xbcd2ff : 0x86a8ff;
      p.put(x, y, color, alpha * (e < 0.34 ? 0.97 : e < 0.62 ? 0.86 : 0.7) * (faint ? 0.8 : 1));
    }
  }
}

/** Chỗ chùm sáng chạm đất: quầng sáng, vòng sóng, bụi trăng bắn lên. */
export function moonbeamSpot(p: LightPaint, x: number, y: number, full: boolean, t: number, alpha: number): void {
  p.glow(x, y + 6, full ? 46 : 38, 0x4a70e0, alpha * 0.8, 0.6);
  for (const shift of [0, 0.5]) {
    const r = (t * 2.2 + shift) % 1;
    p.ring(x, y, 8 + r * 24, 0xe8f0ff, alpha * (1 - r), 2, { squash: 0.55 });
  }
  for (let i = 0; i < 26; i++) {
    const beat = t * (1.4 + hash2(i, 7, 0)) + hash2(i, 8, 0);
    const f = beat % 1;
    const angle = hash2(i, Math.floor(beat), 9) * TAU;
    p.rect(x + Math.cos(angle) * f * 26, y + Math.sin(angle) * f * 12 - Math.sin(f * Math.PI) * 24, 1 + (i % 2), 1 + (i % 2), i % 4 ? 0xe8f0ff : 0xffe27a, alpha * (1 - f));
  }
  p.star(x, y, 8 + Math.round(2 * Math.sin(t * 30)), 0xdce9ff, alpha * 0.8);
}
