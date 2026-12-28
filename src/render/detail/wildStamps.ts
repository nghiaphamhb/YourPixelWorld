/** Cảnh ngoài hoang dã khi xem gần: phế tích, bia cổ, mộ, hang động, cây cổ thụ. */
import type { Building } from '../../world/buildings.ts';
import { hash2 } from '../../world/noise.ts';
import { GOLD, RED, STONE, STONE_DARK, STONE_LIGHT, WOOD, WOOD_LIGHT, WOOD_PALE } from './buildingParts.ts';
import { canopy } from './plants.ts';
import { hex, NONE, Stamp, tint } from './stamp.ts';

type StoneTone = NonNullable<Building['stone']>;
/** Bốn sắc đá từ sáng tới tối, và thứ bám trên đá: rêu, hoặc cát ở sa mạc. */
interface Rock { pale: number; old: number; dim: number; seam: number; mossLight: number; moss: number; mossDark: number }
const GREY: Rock = { pale: hex('a8a39a'), old: hex('87827b'), dim: hex('625e5a'), seam: hex('4c4946'), mossLight: hex('7f9f55'), moss: hex('5d7a4a'), mossDark: hex('43603a') };
const ROCKS: Record<StoneTone, Rock> = {
  grey: GREY,
  sand: { pale: hex('d9b983'), old: hex('b8925e'), dim: hex('8c6a42'), seam: hex('6b4e31'), mossLight: hex('f0d490'), moss: hex('dcb970'), mossDark: hex('a88450') },
};
const INK = hex('3f3c3a');

/** Màu gạch cổ tại một điểm: hàng gạch so le, viên sáng viên tối, chỗ bám rêu. */
function brick(r: Rock, x: number, y: number, seed: number, shade: number): number {
  const row = Math.floor(y / 6);
  const u = x + (row & 1) * 6;
  if (hash2(x >> 2, y >> 1, seed + 3) > 0.9) return hash2(x, y, seed) > 0.5 ? r.moss : r.mossDark;
  if (y % 6 === 5 || u % 12 === 11) return r.seam;
  const c = tint(r.old, Math.floor(hash2(Math.floor(u / 12), row, seed) * 22) - 11 + shade);
  return y % 6 === 0 ? tint(c, 14) : c;
}

/** Tường đổ: cao một đầu, thấp dần, thủng một ô cửa, dây leo rủ. */
export function ruinWall(stone: StoneTone, flip: boolean): Stamp {
  const r = ROCKS[stone];
  const [w, h] = [74, 50];
  const s = new Stamp(w, h);
  const topAt = (x: number) => {
    const u = flip ? w - 1 - x : x;
    return Math.round((u < 25 ? 4 : u < 40 ? 12 : u < 55 ? 24 : 35) + hash2(Math.floor(u / 5), 1, 81) * 7);
  };
  for (let x = 2; x < w - 2; x++) {
    const top = topAt(x);
    const u = flip ? w - 1 - x : x;
    for (let y = top; y < h - 1; y++) {
      const window = u > 11 && u < 23 && y > 17 && y < 35 && (y > 23 || Math.hypot(u - 17, y - 23) < 6);
      if (window) {
        if (u === 12 || y === 34) s.put(x, y, tint(r.dim, -8));
        continue;
      }
      const side = topAt(x + 1) > y || x === w - 3;
      s.put(x, y, y < top + 2 ? tint(r.pale, y === top ? 16 : 0) : side ? r.dim : brick(r, x, y, 82, y > h - 12 ? -10 : 0));
    }
  }
  for (let k = 0; k < 7; k++) {
    const x = 3 + Math.floor(hash2(k, 3, 83) * (w - 8));
    for (let j = 0; j < 6 + hash2(k, 4, 83) * 14; j++) {
      const px = x + Math.round(Math.sin(j / 2 + k));
      if (s.get(px, topAt(x) + j) === NONE) continue;
      s.put(px, topAt(x) + j, j % 3 ? r.moss : r.mossLight);
      if (j % 3 === 0) s.put(px + 1, topAt(x) + j, r.mossLight);
    }
  }
  rubble(r, s, 7, h - 4, 84);
  return s;
}

/** Vài viên gạch vụn dưới chân. */
function rubble(r: Rock, s: Stamp, count: number, y: number, seed: number): void {
  for (let k = 0; k < count; k++) {
    const x = Math.floor(hash2(k, 1, seed) * (s.width - 7));
    const j = y + Math.floor(hash2(k, 2, seed) * 2) - 1;
    s.rows(x, j, hash2(k, 3, seed) > 0.5 ? ['.ll..', 'loodd', 'ooddd'] : ['.lo.', 'lood', '.dd.'], { l: r.pale, o: r.old, d: r.dim });
  }
}

/** Cổng đá sập một nửa: cột trái còn đỡ khúc xà gãy, cột phải cụt. */
export function ruinGate(stone: StoneTone): Stamp {
  const r = ROCKS[stone];
  const s = new Stamp(84, 72);
  const column = (x: number, top: number) => {
    for (let y = top; y < 68; y++) for (let i = 0; i < 12; i++) {
      if (y < top + 4 && hash2(x + (i >> 1), y, 85) > 0.62 - (top + 4 - y) * 0.1 && top > 10) continue;
      const c = i < 3 ? r.pale : i < 8 ? r.old : r.dim;
      s.put(x + i, y, hash2((x + i) >> 1, y >> 1, 86) > 0.9 && y > 34 ? r.moss : tint(c, y % 15 === 0 ? -28 : y % 15 === 1 ? 12 : 0));
    }
    s.rect(x - 3, 63, 18, 8, r.old);
    s.rect(x - 3, 63, 18, 1, r.pale);
    s.rect(x + 11, 64, 4, 7, r.dim);
    s.rect(x - 3, 70, 18, 1, r.seam);
  };
  column(12, 14);
  column(60, 36);
  // Xà trên, gãy chéo ở đầu phải
  for (let x = 4; x < 50; x++) for (let y = 5; y < 18; y++) {
    if (x > 44 - (y - 5) * 0.9 + hash2(0, y >> 1, 87) * 4) continue;
    s.put(x, y, y < 7 ? tint(r.pale, 14) : y > 15 ? r.dim : y === 7 ? r.seam : tint(r.old, hash2(x >> 3, y >> 2, 88) > 0.6 ? 8 : 0));
  }
  s.rect(1, 2, 38, 4, r.old);
  s.rect(1, 2, 38, 1, tint(r.pale, 16));
  s.rect(1, 5, 38, 1, r.seam);
  // Vân mây khắc trên xà, mòn dở
  for (const x of [9, 19, 28]) s.rows(x, 9, ['.kkk.', 'k...k', 'k.kk.', '.k...'], { k: r.seam });
  for (const [x, long] of [[6, 13], [10, 7], [24, 16], [27, 9], [34, 11]]) for (let j = 0; j < long; j++) s.put(x + (j % 5 === 4 ? 1 : 0), 17 + j, j % 3 ? r.moss : r.mossLight);
  // Khúc xà rơi
  for (let x = 0; x < 24; x++) {
    const y = 57 + Math.round(x * 0.35);
    for (let j = 0; j < 7; j++) if (y + j < 72) s.put(30 + x, y + j, j < 2 ? r.pale : j > 5 ? r.seam : tint(r.old, x > 18 ? -20 : 0));
  }
  s.rect(33, 58, 5, 1, r.moss);
  s.rect(35, 59, 6, 1, r.mossLight);
  return s;
}

/** Cột đá đổ nằm ngang, vỡ làm hai khúc. */
export function fallenColumn(stone: StoneTone): Stamp {
  const r = ROCKS[stone];
  const s = new Stamp(58, 17);
  const drum = (from: number, to: number, top: number) => {
    for (let x = from; x < to; x++) for (let y = 0; y < 13; y++) {
      const c = y < 3 ? r.pale : y < 8 ? r.old : r.dim;
      s.put(x, top + y, y % 4 === 3 ? tint(c, -14) : (x - from) % 13 === 12 ? tint(c, -24) : c);
    }
    for (let y = 0; y < 13; y++) for (let x = -3; x <= 3; x++) if ((x / 3.4) ** 2 + ((y - 6) / 6.6) ** 2 <= 1) s.put(to + x, top + y, Math.hypot(x, (y - 6) / 2) < 1.4 ? r.dim : tint(r.pale, x > 1 ? -18 : 6));
  };
  drum(2, 28, 2);
  drum(37, 52, 4);
  for (const [x, y] of [[5, 2], [6, 3], [7, 2], [16, 2], [17, 3], [42, 4], [43, 5], [44, 4]]) s.put(x, y, r.mossLight);
  rubble(r, s, 3, 13, 89);
  return s;
}

/** Bia cổ đặt trên lưng rùa đá, nứt góc, chữ mòn. */
export function turtle(stone: StoneTone): Stamp {
  const r = ROCKS[stone];
  const s = new Stamp(54, 66, 28);
  // Bia
  const [left, w] = [18, 22];
  for (let y = 0; y < 48; y++) for (let x = 0; x < w; x++) {
    if (y < 7 && Math.hypot((x - 10.5) / 11, (y - 7) / 7) > 1) continue;
    if (x > 15 && y < 13 && x - 15 > y * 0.55 - 1 + hash2(x, y, 94)) continue; // góc vỡ
    const c = x < 3 ? r.pale : x > w - 5 ? r.dim : tint(r.old, hash2(x >> 2, y >> 2, 95) > 0.75 ? 8 : 0);
    s.put(left + x, y, y > 34 && hash2(x >> 1, y >> 1, 96) > 0.72 ? r.moss : c);
  }
  // Đầu bia khắc mây, dưới là hai hàng chữ mòn
  s.rows(left + 6, 5, ['..kkk....', '.k...k.k.', '.k.kk..k.', '..k..kk..'], { k: INK });
  s.rect(left + 4, 12, 13, 1, r.dim);
  const glyphs = [['kkk', '.k.', 'kkk'], ['k.k', 'kkk', '.k.'], ['.k.', 'kkk', 'k.k'], ['kk.', '.kk', 'k..']];
  for (let j = 0; j < 5; j++) for (let i = 0; i < 3; i++) if (hash2(i, j, 97) > 0.2) s.rows(left + 4 + i * 5, 15 + j * 5, glyphs[Math.floor(hash2(i, j, 98) * 4)], { k: INK });
  // Vết nứt chạy chéo
  for (const [x, y] of [[15, 13], [14, 14], [14, 15], [13, 16], [12, 17], [12, 18], [11, 19], [10, 20], [10, 21], [9, 22]]) s.put(left + x, y, r.seam);
  // Rùa: chân, mai, đầu ngẩng về bên trái
  for (const [x, long] of [[11, 8], [40, 8]]) {
    s.rect(x, 57, long, 7, r.old);
    s.rect(x, 57, 2, 7, r.pale);
    s.rect(x, 63, long, 1, r.seam);
  }
  for (let y = 0; y < 17; y++) for (let x = -21; x <= 21; x++) {
    const v = (y - 15) / 15;
    if ((x / 21.5) ** 2 + v * v > 1 || y > 15) continue;
    const plate = (x + 42 + (Math.floor(y / 6) & 1) * 5) % 10 === 0 || y % 6 === 5;
    const c = x < -9 ? r.pale : x < 9 ? r.old : r.dim;
    s.put(29 + x, 45 + y, y > 13 ? tint(r.dim, -6) : plate ? tint(c, -34) : hash2(x >> 1, y >> 1, 99) > 0.86 ? r.moss : c);
  }
  s.rows(0, 43, ['..lll.....', '.lloooo...', 'lkoooood..', 'loooooood.', 'ooodooood.', '.dllooood.', '..llooood.', '..lloooodd', '..lloooodd', '...looooddd', '...looooddd', '....oooodddd', '.....ooodddd'], { l: r.pale, o: r.old, d: r.dim, k: INK });
  s.rows(49, 56, ['oo...', 'oooo.', '.dddd'], { o: r.old, d: r.dim });
  s.rect(6, 64, 46, 2, tint(r.old, 8));
  s.rect(6, 65, 46, 1, r.seam);
  return s;
}

/** Mộ tu sĩ: nấm đất cỏ phủ, bia nhỏ, hương, thanh kiếm của người đã khuất. */
export function tomb(): Stamp {
  const s = new Stamp(56, 42);
  for (let y = 0; y < 24; y++) for (let x = -23; x <= 23; x++) {
    if ((x / 23.5) ** 2 + ((y - 23) / 23) ** 2 > 1) continue;
    const shade = x * 0.03 + (y - 8) * 0.045;
    const tuft = hash2(x + 30, y >> 1, 101);
    s.put(26 + x, 13 + y, y > 20 ? hex('7a5c3c') : tint(hex('6f9a4a'), Math.round(-shade * 22) + (tuft > 0.8 ? 12 : tuft < 0.15 ? -16 : 0)));
  }
  // Vòng đá kè chân mộ
  for (let k = 0; k < 9; k++) s.rows(2 + k * 5 + (k > 4 ? 1 : 0), 35 + (k === 0 || k === 8 ? -1 : 0), ['.ll..', 'loodd', '.ddd.'], { l: STONE_LIGHT, o: STONE, d: STONE_DARK });
  // Bia mộ
  s.rect(17, 14, 15, 23, GREY.old);
  s.rect(19, 12, 11, 2, GREY.pale);
  s.rect(17, 14, 2, 23, GREY.pale);
  s.rect(29, 14, 3, 23, GREY.dim);
  for (const y of [16, 22, 28]) s.rows(22, y, ['kkkk', '.kk.', 'kkkk', 'k..k'], { k: INK });
  s.rect(18, 33, 3, 3, GREY.moss);
  // Bệ hương, bát và ba nén hương
  s.rect(16, 37, 17, 4, STONE);
  s.rect(16, 37, 17, 1, STONE_LIGHT);
  s.rect(16, 41, 17, 1, STONE_DARK);
  s.rect(22, 35, 6, 3, hex('8a6a3a'));
  for (const x of [23, 25, 27]) {
    s.rect(x, 31, 1, 4, WOOD_PALE);
    s.put(x, 30, hex('ff7a26'));
  }
  // Kiếm cắm bên phải, buộc dải vải
  s.rect(44, 14, 3, 2, GOLD);
  s.rect(44, 16, 3, 5, hex('3f4f86'));
  s.rect(41, 21, 9, 2, GOLD);
  s.rect(41, 22, 9, 1, hex('8a6a24'));
  s.rect(44, 23, 1, 16, hex('e6ecf2'));
  s.rect(45, 23, 1, 16, hex('b8a890'));
  s.rect(46, 23, 1, 16, hex('7d7468'));
  s.rows(47, 17, ['rr...', '.rrr.', '..rrd', '...dd', '....d'], { r: RED, d: tint(RED, -34) });
  s.rows(41, 38, ['.lloo.', 'looodd', '.ddddd'], { l: GREY.pale, o: GREY.old, d: GREY.dim });
  return s;
}

/** Nấm mộ vô danh, chỉ có tấm ván gỗ. */
export function grave(): Stamp {
  const s = new Stamp(30, 25);
  for (let y = 0; y < 13; y++) for (let x = -14; x <= 14; x++) if ((x / 14.5) ** 2 + ((y - 13) / 13) ** 2 <= 1) s.put(15 + x, 12 + y, y > 10 ? hex('6b4f34') : tint(hex('8a6a44'), (x < -4 ? 14 : x > 6 ? -18 : 0) + (hash2(x + 20, y, 102) > 0.8 ? -14 : 0) + (y < 3 ? 10 : 0)));
  for (const [x, y] of [[6, 16], [9, 14], [21, 17], [18, 21]]) s.rows(x, y, ['a.a', 'bab'], { a: GREY.mossLight, b: GREY.moss });
  s.rect(12, 2, 6, 17, WOOD_LIGHT);
  s.rect(13, 1, 4, 1, WOOD_PALE);
  s.rect(12, 2, 1, 17, WOOD_PALE);
  s.rect(17, 2, 1, 17, WOOD);
  for (const y of [4, 8, 12]) s.rows(13, y, ['.kk.', 'k.k.', '.kk.'], { k: WOOD });
  return s;
}

/** Hang tự nhiên trong gò đá: miệng tối, thạch nhũ, dây leo rủ. */
export function cavern(): Stamp {
  const [w, h] = [118, 78];
  const s = new Stamp(w, h);
  const cx = w >> 1;
  const roofAt = (x: number) => {
    const u = (x - cx) / (w / 2 - 1);
    return Math.abs(u) >= 1 ? h : Math.round(h - 1 - (h - 3) * (1 - Math.abs(u) ** 2.6) ** 0.62 + Math.sin(x / 5) * 2.4 + Math.sin(x / 2.3) * 1.2 + hash2(x >> 3, 1, 103) * 6);
  };
  const mouth = (x: number, y: number) => {
    const u = (x - cx - 4) / (25 + Math.sin(y / 4) * 2 + hash2(y >> 2, 2, 104) * 3);
    return y > 34 + Math.abs(u) ** 2.4 * 26 + hash2(x >> 2, 3, 104) * 5 && Math.abs(u) < 1;
  };
  for (let x = 0; x < w; x++) for (let y = Math.max(0, roofAt(x)); y < h; y++) {
    if (mouth(x, y)) {
      const deep = Math.min(x - (cx - 24), cx + 32 - x, (y - 32) * 1.2);
      // Nền hang phía trước còn hắt sáng
      s.put(x, y, y > h - 5 ? tint(hex('4a4038'), (y - h + 5) * 7 - 10) : deep < 5 ? hex('3a3432') : deep < 10 ? hex('28232a') : hex('17141c'));
      continue;
    }
    const side = (x - cx) / (w / 2);
    // Mặt đá vát: mỗi mảng một sắc
    const facet = hash2((x + (y >> 1)) >> 3, (y + (x >> 2)) >> 3, 105);
    let c = side < -0.45 ? hex('a3a5a2') : side < 0.25 ? hex('898b8a') : side < 0.65 ? hex('6f7274') : hex('595c60');
    c = tint(c, facet > 0.72 ? 14 : facet < 0.24 ? -16 : 0);
    if ((x + (y >> 1)) % 8 === 0 && facet > 0.4) c = tint(c, -18);
    if (mouth(x, y + 3)) c = tint(c, -34);
    if (y > h - 5) c = tint(c, -24);
    const depth = y - roofAt(x);
    if (depth < 5 + hash2(x >> 2, 4, 106) * 7) c = tint(hex('6f9a50'), (depth < 2 ? 22 : 0) - (side > 0.3 ? 20 : 0) - (hash2(x, y >> 1, 107) > 0.75 ? 14 : 0));
    s.put(x, y, c);
  }
  // Thạch nhũ và dây leo ở miệng hang
  for (const [x, long] of [[-14, 7], [-6, 10], [3, 6], [12, 11], [19, 6]]) {
    let y = 30;
    while (y < h && !mouth(cx + x, y)) y++;
    for (let j = 0; j < long; j++) {
      const half = Math.max(0, Math.round((1 - j / long) * 2));
      s.rect(cx + x - half, y + j, half * 2 + 1, 1, tint(hex('6f7274'), -j * 3));
      s.put(cx + x - half, y + j, hex('898b8a'));
    }
  }
  for (const [x, long] of [[-21, 20], [-10, 13], [8, 15], [16, 9], [24, 22]]) for (let j = 0; j < long; j++) {
    const px = cx + x + Math.round(Math.sin(j / 3 + x));
    s.put(px, 31 + j, j % 4 < 2 ? GREY.moss : GREY.mossDark);
    if (j % 4 === 1) s.put(px + (j % 8 < 4 ? 1 : -1), 31 + j, GREY.mossLight);
  }
  // Đá tảng hai bên cửa
  const boulder = (x: number, r: number, tall: number) => {
    for (let j = 0; j < tall; j++) for (let i = -r; i <= r; i++) if ((i / (r + 0.4)) ** 2 + ((j - tall) / tall) ** 2 <= 1) s.put(x + i, h - tall + j, tint(i < -r * 0.3 ? hex('a3a5a2') : i < r * 0.4 ? hex('898b8a') : hex('64676a'), j < 2 ? 14 : j > tall - 3 ? -22 : 0));
  };
  boulder(28, 9, 13);
  boulder(97, 11, 16);
  boulder(86, 6, 8);
  return s;
}

/** Cây cổ thụ: thân nhiều nhánh rễ nổi, hốc cây, dải lụa đỏ người ta buộc để cầu an. */
export function ancientTree(): Stamp {
  const [w, h] = [148, 150];
  const s = new Stamp(w, h);
  const cx = w >> 1;
  const [bark, light, dark] = ['6b4a34', '8a6547', '452d1f'].map(hex);
  const limb = (x0: number, y0: number, x1: number, y1: number, r0: number, r1: number) => {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
    for (let k = 0; k <= n; k++) {
      const t = k / n;
      const r = r0 + (r1 - r0) * t;
      const x = x0 + (x1 - x0) * t;
      const y = Math.round(y0 + (y1 - y0) * t);
      for (let i = Math.ceil(-r); i <= r; i++) s.put(Math.round(x + i), y, i < -r * 0.45 ? light : i > r * 0.4 ? dark : bark);
    }
  };
  // Rễ nổi
  for (const [x, y, r] of [[-38, 146, 5], [38, 145, 5], [-24, 149, 5], [23, 149, 6], [-3, 149, 6]]) limb(cx + x * 0.3, 126, cx + x, y, 7, r * 0.35);
  for (let y = 66; y < 140; y++) {
    const half = 12 + Math.max(0, (y - 116) / 24) ** 2 * 9 + Math.sin(y / 9) * 1.4;
    for (let x = Math.ceil(-half); x <= half; x++) {
      const u = x / half;
      const groove = Math.sin(x * 0.95 + Math.sin(y / 11) * 2.2);
      let c = u < -0.5 ? light : u < 0.35 ? bark : dark;
      if (groove > 0.72) c = tint(c, -20);
      else if (groove < -0.8) c = tint(c, 12);
      if (u < 0 && y > 104 && hash2((x + 40) >> 1, y >> 1, 111) > 0.66) c = GREY.moss;
      s.put(cx + x, y, c);
    }
  }
  // Hốc cây
  for (let y = -11; y <= 11; y++) for (let x = -6; x <= 6; x++) {
    const d = (x / 6) ** 2 + (y / 11) ** 2;
    if (d <= 1.25) s.put(cx + 2 + x, 118 + y, d > 0.85 ? (x < 0 ? dark : light) : hex('1f1512'));
  }
  limb(cx - 4, 84, cx - 40, 46, 8, 4);
  limb(cx + 4, 80, cx + 42, 48, 8, 4);
  canopy(s, cx, 44, 66, 44, 34, hex('4f9440'), hex('2f6a30'), 7);
  // Nhánh lá thấp hai bên
  canopy(s, cx - 45, 66, 25, 15, 9, hex('4f9440'), hex('2f6a30'), 3);
  canopy(s, cx + 45, 64, 24, 16, 9, hex('4a8c3d'), hex('2a602c'), 5);
  // Dây thừng quấn thân, giấy trắng, dải lụa đỏ
  for (let x = -13; x <= 13; x++) {
    const y = 97 + Math.round((1 - (x / 13) ** 2) * 3);
    s.put(cx + x, y, x & 1 ? hex('e2cf9a') : hex('c0a868'));
    s.put(cx + x, y + 1, hex('9a8248'));
  }
  for (const x of [-9, 0, 9]) s.rows(cx + x - 1, 101, ['ww.', '.ww', 'ww.', '.w.'], { w: hex('f3ecd6') });
  for (const [x, y, long] of [[-56, 70, 14], [-44, 74, 18], [-32, 70, 14], [-22, 75, 16], [24, 74, 15], [36, 71, 18], [48, 72, 14], [59, 66, 14]]) for (let j = 0; j < long; j++) {
    const px = cx + x + Math.round(Math.sin(j / 3 + x) * 1.2);
    s.rect(px, y + j, 2, 1, j > long - 3 ? tint(RED, -30) : RED);
    s.put(px, y + j, tint(RED, 26));
  }
  return s;
}
