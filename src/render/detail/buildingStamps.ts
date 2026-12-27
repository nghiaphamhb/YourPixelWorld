/**
 * Hình nhà cửa khi xem gần. Người cao 14 pixel là thước đo: cửa cao 19, một tầng nhà chừng 25.
 * Kích thước chân (w, d) lấy từ src/world/buildings.ts.
 */
import type { Building } from '../../world/buildings.ts';
import { hash2 } from '../../world/noise.ts';
import { hex, Stamp, tint } from './stamp.ts';

const ROOF = { brown: hex('8c4a35'), red: hex('a8483a'), slate: hex('5d6a78'), teal: hex('2f6f6a') };
const PLASTER = hex('ead9b2');
const WOOD = hex('4b3122');
const WOOD_LIGHT = hex('8a5a38');
const WOOD_PALE = hex('b98352');
const STONE = hex('9a9c9a');
const STONE_LIGHT = hex('b4b6b2');
const STONE_DARK = hex('6a6d6c');
const RED = hex('c9513d');
const GOLD = hex('ffd25e');
const LAMP = hex('ffd98a');
const LAMP_TOP = hex('ffe9b0');
const FLAME = hex('fff0b8');
/** Xoáy tím và phù văn của cổng đá cũng tự phát sáng. */
const PORTAL = ['f3dcff', 'e6b8ff', 'b765ec', '8636c4', '532086', 'd79bff'].map(hex);
/** Màu tự phát sáng lúc trời tối: cửa sổ, lòng đèn, cổng đá. Đừng dùng cho thứ khác trong nhà cửa. */
export const LIGHTS = new Set([LAMP, LAMP_TOP, FLAME, ...PORTAL]);

/** Mái ngói hai đầu cong lên. eave là hàng mép dưới, half là nửa bề rộng ở mép. */
function roof(s: Stamp, cx: number, eave: number, half: number, height: number, color: number): void {
  const SLOPE = 0.55;
  for (let k = 0; k < height; k++) {
    const y = eave - k;
    // Mép mái võng: gần diềm xoè rộng hơn đường thẳng.
    const inset = Math.round(k * SLOPE + Math.sin((k / height) * Math.PI) * 2);
    for (let x = cx - half + inset; x <= cx + half - inset; x++) {
      const side = (x - cx) / half;
      let c = side < -0.4 ? tint(color, 14) : side > 0.5 ? tint(color, -14) : color;
      const groove = (x - cx + 400) % 4;
      if (groove === 0) c = tint(c, -24);
      else if (groove === 1) c = tint(c, 12);
      if (k % 5 === 4) c = tint(c, -10);
      if (k === 0) c = tint(color, -48);
      else if (k === 1) c = groove < 2 ? tint(color, 34) : tint(color, -30); // đầu ngói
      s.put(x, y, c);
    }
  }
  const ridge = half - Math.round(height * SLOPE);
  const top = eave - height;
  s.rect(cx - ridge - 1, top - 1, ridge * 2 + 3, 2, tint(color, 34));
  s.rect(cx - ridge - 1, top - 2, ridge * 2 + 3, 1, tint(color, 58));
  for (const side of [-1, 1]) {
    const end = cx + side * (ridge + 2);
    s.rect(Math.min(end, end + side), top - 4, 2, 5, tint(color, 58));
    // Đầu đao cong dần lên
    [[0, 1], [1, 1], [2, 2], [3, 3], [4, 5]].forEach(([dx, dy]) => {
      s.put(cx + side * (half + dx), eave - dy, tint(color, 28));
      s.put(cx + side * (half + dx), eave - dy + 1, tint(color, -30));
    });
  }
}

/** Cửa sổ song gỗ 11×10. */
function lattice(s: Stamp, x: number, y: number): void {
  s.rect(x, y, 11, 10, WOOD);
  s.rect(x + 1, y + 1, 9, 8, LAMP);
  s.rect(x + 1, y + 1, 9, 2, LAMP_TOP);
  for (const i of [3, 7]) s.rect(x + i, y + 1, 1, 8, hex('b98352'));
  s.rect(x + 1, y + 5, 9, 1, hex('b98352'));
  s.rect(x - 1, y + 10, 13, 1, WOOD_LIGHT);
}

/** Cửa hai cánh rộng 16, cao 20, chân ở hàng bottom - 1. */
function door(s: Stamp, cx: number, bottom: number): void {
  s.rect(cx - 9, bottom - 21, 18, 21, WOOD);
  for (const [x, tone] of [[cx - 8, 0], [cx, -14]]) {
    s.rect(x, bottom - 20, 7 + (tone ? 1 : 0), 20, tint(WOOD_LIGHT, tone));
    s.rect(x + 1, bottom - 18, 5, 7, tint(WOOD_PALE, tone));
    s.rect(x + 3, bottom - 18, 1, 7, tint(WOOD_LIGHT, tone - 16));
    s.rect(x + 1, bottom - 8, 5, 6, tint(WOOD_LIGHT, tone - 16));
  }
  s.rect(cx - 1, bottom - 20, 1, 20, WOOD);
  s.rect(cx - 3, bottom - 10, 1, 2, GOLD);
  s.rect(cx + 1, bottom - 10, 1, 2, GOLD);
}

function plinth(s: Stamp, left: number, w: number, height: number): void {
  s.rect(left, s.height - height, w, height, STONE);
  s.rect(left, s.height - height, w, 1, STONE_LIGHT);
  s.rect(left, s.height - 1, w, 1, STONE_DARK);
  for (let x = left + 7; x < left + w; x += 9) s.rect(x, s.height - height + 1, 1, height - 1, STONE_DARK);
}

function house(w: number, color: number): Stamp {
  const s = new Stamp(w + 26, 62);
  const cx = s.footX;
  const left = cx - w / 2;
  const bottom = s.height - 4;
  const top = bottom - 26;
  s.rect(left, top, w, 26, PLASTER);
  s.rect(left + w - 9, top, 9, 26, tint(PLASTER, -20));
  s.rect(left, top, w, 6, tint(PLASTER, -62)); // bóng mái hiên
  s.rect(left, top + 6, w, 1, tint(PLASTER, -34));
  plinth(s, left - 2, w + 4, 4);
  s.rect(left, bottom - 2, w, 2, WOOD_LIGHT);
  for (const x of [left, left + w - 3, cx - 12, cx + 9]) {
    s.rect(x, top, 3, 26, WOOD);
    s.rect(x, top + 6, 1, 20, WOOD_LIGHT);
  }
  door(s, cx, bottom);
  s.rect(cx - 10, s.height - 3, 20, 3, STONE_LIGHT);
  s.rect(cx - 10, s.height - 1, 20, 1, STONE_DARK);
  const room = w / 2 - 15;
  const count = Math.max(1, Math.floor(room / 14));
  for (let i = 0; i < count; i++) {
    const offset = Math.round(((i + 0.5) * room) / count) - 5;
    lattice(s, left + 3 + offset, top + 10);
    lattice(s, cx + 12 + offset, top + 10);
  }
  roof(s, cx, top + 3, w / 2 + 8, 25, color);
  return s;
}

function pagoda(w: number): Stamp {
  const s = new Stamp(w + 30, 168);
  const cx = s.footX;
  plinth(s, cx - w / 2 - 4, w + 8, 7);
  s.rect(cx - 13, s.height - 5, 26, 5, STONE_LIGHT);
  s.rect(cx - 13, s.height - 3, 26, 1, STONE_DARK);
  s.rect(cx - 13, s.height - 1, 26, 1, STONE_DARK);
  let bottom = s.height - 7;
  for (let tier = 0; tier < 3; tier++) {
    const width = w - 6 - tier * 20;
    const left = cx - width / 2;
    const wall = 28 - tier * 2;
    const top = bottom - wall;
    s.rect(left, top, width, wall, RED);
    s.rect(left + width - 9, top, 9, wall, tint(RED, -24));
    s.rect(left, top, width, 7, tint(RED, -62));
    // Đấu củng dưới mái
    for (let x = left + 2; x < left + width - 3; x += 7) s.rect(x, top + 4, 4, 3, hex('c9963a'));
    const posts = tier === 0 ? 5 : 4;
    for (let i = 0; i <= posts; i++) {
      const x = Math.round(left + ((width - 3) * i) / posts);
      s.rect(x, top + 7, 3, wall - 7, hex('8f3528'));
      s.rect(x, top + 7, 1, wall - 7, tint(RED, 18));
    }
    if (tier === 0) {
      door(s, cx, bottom);
      for (const x of [left + 6, left + width - 17]) lattice(s, x, bottom - 16);
    } else {
      const count = tier === 1 ? 3 : 2;
      for (let i = 0; i < count; i++) lattice(s, Math.round(cx + (i - (count - 1) / 2) * 15) - 5, top + 9);
      // Lan can
      s.rect(left - 4, bottom - 6, width + 8, 1, GOLD);
      s.rect(left - 4, bottom - 1, width + 8, 1, hex('c9963a'));
      for (let x = left - 4; x < left + width + 4; x += 4) s.rect(x, bottom - 6, 1, 6, hex('c9963a'));
    }
    bottom = top + 3;
    roof(s, cx, bottom, width / 2 + 10, 19, ROOF.teal);
    bottom -= 18;
  }
  s.rect(cx - 5, bottom - 4, 11, 4, hex('c9963a'));
  s.rect(cx - 1, bottom - 21, 3, 18, GOLD);
  s.rect(cx + 1, bottom - 21, 1, 18, hex('c9963a'));
  for (const [y, r] of [[-7, 4], [-11, 3], [-15, 2]]) s.rect(cx - r, bottom + y, r * 2 + 1, 2, GOLD);
  s.rect(cx, bottom - 24, 1, 3, GOLD);
  return s;
}

function wall(w: number, d: number): Stamp {
  const height = 34;
  const s = new Stamp(w, d + height);
  for (let y = 0; y < s.height; y++) {
    for (let x = 0; x < w; x++) {
      const front = y - d;
      let c: number;
      if (front < 0) {
        const joint = x % 10 === 9 || y % 7 === 6;
        c = joint ? hex('b3a68c') : hex('c3b69c');
        // Lỗ châu mai dọc hai mép mặt trên
        const crenel = w > d ? y < 4 && x % 10 < 6 : (x < 4 || x > w - 5) && y % 10 < 6;
        if (crenel) c = (w > d ? y === 3 : x === 3 || x === w - 1) ? hex('9b8f78') : hex('e2d8c2');
      } else {
        const row = Math.floor(front / 5);
        const shift = (row & 1) * 5;
        c = tint(hex('978a73'), Math.floor(hash2(Math.floor((x + shift) / 10), row, 3) * 16) - 8 - Math.floor(front / 9) * 3);
        if (front % 5 === 4 || (x + shift) % 10 === 9) c = hex('75694f');
        if (front < 5) c = x % 10 < 6 ? hex('e2d8c2') : hex('c3b69c');
        if (front === 5) c = hex('6a5f47');
      }
      s.put(x, y, c);
    }
  }
  return s;
}

function gate(w: number): Stamp {
  const s = new Stamp(w + 34, 84);
  const cx = s.footX;
  for (const x of [cx - w / 2, cx + w / 2 - 10]) {
    s.rect(x, 26, 10, s.height - 26, RED);
    s.rect(x, 26, 2, s.height - 26, tint(RED, 28));
    s.rect(x + 7, 26, 3, s.height - 26, tint(RED, -36));
    s.rect(x - 2, s.height - 9, 14, 9, STONE);
    s.rect(x - 2, s.height - 9, 14, 1, STONE_LIGHT);
    s.rect(x - 2, s.height - 2, 14, 2, STONE_DARK);
  }
  s.rect(cx - w / 2, 38, w, 5, tint(RED, -24));
  s.rect(cx - w / 2, 38, w, 1, tint(RED, 14));
  for (let x = cx - w / 2 + 12; x < cx + w / 2 - 12; x += 8) s.rect(x, 27, 5, 4, hex('c9963a'));
  // Biển hiệu, ba nét chữ vàng
  s.rect(cx - 19, 28, 39, 14, WOOD);
  s.rect(cx - 18, 29, 37, 12, GOLD);
  s.rect(cx - 17, 30, 35, 10, hex('2b4a63'));
  for (const x of [-13, -3, 7]) {
    s.rect(cx + x, 32, 7, 1, GOLD);
    s.rect(cx + x + 3, 31, 1, 8, GOLD);
    s.rect(cx + x + 1, 35, 5, 1, GOLD);
    s.put(cx + x, 38, GOLD);
    s.put(cx + x + 6, 38, GOLD);
  }
  roof(s, cx, 27, w / 2 + 11, 20, ROOF.teal);
  return s;
}

function stall(w: number): Stamp {
  const s = new Stamp(w + 8, 34);
  const cx = s.footX;
  const left = cx - w / 2;
  for (const x of [left, left + w - 2]) s.rect(x, 8, 2, s.height - 8, WOOD);
  s.rect(left + 2, 13, w - 4, 8, hex('6b4a34'));
  // Hàng bày: rau, thuốc, bình
  const goods = ['6fae45', 'ffd25e', 'c06a96', 'd2604a', '9fe0b4', '5f7fd6'];
  for (let i = 0; i * 6 < w - 8; i++) {
    const c = hex(goods[i % goods.length]);
    s.rect(left + 4 + i * 6, 18, 5, 4, c);
    s.rect(left + 5 + i * 6, 17, 3, 1, tint(c, 24));
    s.rect(left + 4 + i * 6, 21, 5, 1, tint(c, -36));
  }
  s.rect(left - 1, 22, w + 2, 2, WOOD_PALE);
  s.rect(left, 24, w, 8, WOOD_LIGHT);
  for (let x = left + 5; x < left + w; x += 6) s.rect(x, 24, 1, 8, WOOD);
  s.rect(left, 31, w, 1, WOOD);
  for (let y = 0; y < 12; y++) {
    const half = w / 2 + Math.min(4, y >> 1);
    for (let x = cx - half; x < cx + half; x++) {
      const stripe = Math.floor((x - cx + 60) / 6) & 1;
      if (y > 9 && (x - cx + 60) % 6 === (y === 10 ? 5 : 0)) continue;
      const c = stripe ? hex('d2604a') : hex('f3ecd6');
      s.put(x, y, tint(c, y < 2 ? 12 : y > 8 ? -34 : 0));
    }
  }
  return s;
}

function well(w: number): Stamp {
  const s = new Stamp(w + 14, 38);
  const cx = s.footX;
  const left = cx - w / 2;
  s.rect(left, s.height - 14, w, 14, STONE);
  for (let y = 0; y < 14; y++) {
    for (let x = 0; x < w; x++) {
      const row = Math.floor(y / 4);
      if (y % 4 === 3 || (x + (row & 1) * 4) % 8 === 7) s.put(left + x, s.height - 14 + y, STONE_DARK);
    }
  }
  s.rect(left + 1, s.height - 16, w - 2, 5, STONE_LIGHT);
  s.rect(left + 3, s.height - 15, w - 6, 3, hex('2b4a63'));
  for (const x of [left + 1, left + w - 3]) {
    s.rect(x, 12, 2, s.height - 25, WOOD);
    s.rect(x, 12, 1, s.height - 25, WOOD_LIGHT);
  }
  s.rect(left + 1, 14, w - 2, 2, WOOD_LIGHT);
  s.rect(cx, 15, 1, 4, WOOD_PALE);
  s.rect(cx - 2, 18, 5, 4, WOOD_LIGHT);
  roof(s, cx, 12, w / 2 + 2, 8, ROOF.brown);
  return s;
}

function lantern(): Stamp {
  const s = new Stamp(13, 24);
  s.rect(3, 21, 7, 3, STONE);
  s.rect(3, 23, 7, 1, STONE_DARK);
  s.rect(5, 14, 3, 7, STONE);
  s.rect(7, 14, 1, 7, STONE_DARK);
  s.rect(3, 12, 7, 2, STONE_LIGHT);
  s.rect(3, 7, 7, 5, STONE);
  s.rect(4, 7, 5, 5, GOLD);
  s.rect(5, 8, 3, 3, FLAME);
  s.rect(1, 5, 11, 2, STONE_LIGHT);
  s.rect(3, 3, 7, 2, STONE);
  s.rect(5, 0, 3, 3, STONE_LIGHT);
  s.rect(10, 5, 2, 2, STONE_DARK);
  return s;
}

function haystack(w: number): Stamp {
  const s = new Stamp(w + 4, 23);
  const cx = s.footX;
  for (let y = 0; y < s.height; y++) {
    const half = (w / 2 + 1) * Math.sqrt((y + 0.5) / s.height);
    for (let x = Math.ceil(cx - half); x <= cx + half; x++) {
      const side = (x - cx) / half;
      const straw = hash2(x, (y + Math.abs(x - cx)) >> 2, 12);
      const c = side < -0.25 ? hex('f2d47a') : side < 0.35 ? hex('dfb850') : hex('c0953a');
      s.put(x, y, tint(c, y > s.height - 3 ? -40 : straw > 0.75 ? -22 : straw < 0.15 ? 14 : 0));
    }
  }
  return s;
}

/** Cột đá gãy đầu, chân bám rêu. */
function pillar(w: number): Stamp {
  const s = new Stamp(w + 4, 40);
  for (let x = 2; x < w + 2; x++) {
    const side = (x - 2) / w;
    const foot = side < 0.15 || side > 0.8;
    const top = foot ? 34 : Math.floor(hash2(x >> 1, 3, 15) * 9);
    for (let y = top; y < s.height; y++) {
      const c = side < 0.35 ? hex('948e9b') : side < 0.6 ? hex('7a7482') : hex('55505b');
      const moss = y > 26 && hash2(x >> 1, y >> 1, 16) > 0.74;
      s.put(x, y, moss ? hex('5d7a4a') : tint(c, y % 11 === 0 ? -26 : (x & 1) && !foot ? -8 : 0));
    }
  }
  s.rect(1, 36, w + 2, 4, hex('6d6775'));
  s.rect(1, 36, w + 2, 1, hex('948e9b'));
  return s;
}

function crate(w: number): Stamp {
  const s = new Stamp(w + 1, 13);
  s.rect(0, 0, w, 13, WOOD_LIGHT);
  s.rect(0, 0, w, 3, WOOD_PALE);
  for (let i = 0; i < 8; i++) {
    s.put(2 + i, 4 + i, WOOD);
    s.put(w - 3 - i, 4 + i, WOOD);
  }
  s.rect(0, 3, w, 1, WOOD);
  s.rect(0, 12, w, 1, WOOD);
  s.rect(0, 3, 1, 10, WOOD_PALE);
  s.rect(w - 1, 3, 1, 10, WOOD);
  return s;
}

function portal(w: number): Stamp {
  const s = new Stamp(w + 8, 108);
  const cx = s.footX;
  const half = w / 2;
  const eye = 64;
  for (let y = 0; y < s.height; y++) {
    for (let x = cx - half; x < cx + half; x++) {
      const u = Math.abs(x + 0.5 - cx);
      const arch = (limit: number, rise: number) => u < limit && (y > rise + limit || Math.hypot(u, rise + limit - y) < limit);
      if (!arch(half, 0)) continue;
      const row = Math.floor(y / 10);
      const column = Math.floor((x + row * 5) / 13);
      let c = tint(hex('5a5560'), Math.floor(hash2(column, row, 8) * 26) - 12 + (x < cx ? 10 : -6));
      if (y % 10 === 9 || (x + row * 5) % 13 === 12) c = hex('3a3641');
      else if (y % 10 === 0) c = tint(c, 14);
      if (hash2(x >> 1, y >> 1, 17) > 0.93) c = tint(c, -14);
      if (arch(half - 18, 18)) c = hex('1c1526');
      if (arch(half - 21, 21)) {
        const r = Math.hypot(u, (y - eye) * 0.68);
        const swirl = Math.sin(r * 0.5 + Math.atan2(y - eye, x - cx) * 2);
        c = r < 3 ? hex('ffffff') : r < 6 ? hex('f3dcff') : swirl > 0.6 ? hex('e6b8ff') : swirl > 0.1 ? hex('b765ec') : swirl > -0.5 ? hex('8636c4') : hex('532086');
      }
      s.put(x, y, c);
    }
  }
  // Phù văn sáng trên vòm đá
  for (const [x, y] of [[-35, 54], [35, 54], [-35, 80], [35, 80], [-26, 24], [26, 24], [0, 8]]) {
    s.rect(cx + x - 3, y, 6, 1, hex('d79bff'));
    s.rect(cx + x - 1, y - 2, 2, 8, hex('d79bff'));
    s.rect(cx + x - 3, y + 4, 6, 1, hex('d79bff'));
  }
  return s;
}

function ship(w: number): Stamp {
  const s = new Stamp(w + 34, 134);
  const cx = s.footX;
  const deck = s.height - 28;
  // Cột buồm và buồm cánh dơi
  for (const [x, top, sail] of [[-26, 34, 17], [10, 0, 27]]) {
    s.rect(cx + x - 1, top, 4, deck - top, WOOD);
    s.rect(cx + x - 1, top, 1, deck - top, WOOD_LIGHT);
    const height = deck - top - 14;
    for (let y = 6; y < height; y++) {
      const belly = Math.round(Math.sin((y / height) * Math.PI) * 5);
      const narrow = Math.round((1 - Math.min(1, y / 16)) * 7);
      for (let i = -sail - belly + narrow; i < sail + belly * 1.4 - narrow; i++) {
        const batten = y % 13 >= 11;
        const c = batten ? hex('a8744a') : i < -sail * 0.35 ? hex('fff8e2') : i < sail * 0.5 ? hex('f3ecd6') : hex('d6cbab');
        s.put(cx + x + i, top + y, tint(c, !batten && y % 13 === 0 ? -16 : 0));
      }
    }
    s.rect(cx + x + 3, top, 13, 5, RED);
    s.rect(cx + x + 3, top + 4, 9, 2, tint(RED, -30));
  }
  // Thân thuyền, mũi bên trái, khoang lái bên phải
  s.rect(cx + w / 2 - 22, deck - 15, 27, 16, WOOD_LIGHT);
  s.rect(cx + w / 2 - 22, deck - 15, 27, 2, WOOD_PALE);
  for (const x of [-17, -5]) lattice(s, cx + w / 2 + x, deck - 11);
  s.rect(cx - w / 2 - 9, deck - 6, 20, 8, WOOD_LIGHT);
  s.rect(cx - w / 2 - 9, deck - 6, 20, 1, WOOD_PALE);
  for (let k = 0; k < 28; k++) {
    const inset = k < 6 ? 0 : (k - 6) ** 1.35 * 0.32;
    for (let x = Math.ceil(cx - w / 2 - 10 + inset); x <= cx + w / 2 + 7 - inset * 0.7; x++) {
      const seam = k % 6 === 5 || (x + Math.floor(k / 6) * 9) % 26 === 0;
      s.put(x, deck + k, k < 2 ? WOOD_PALE : k > 22 ? hex('38251a') : seam ? WOOD : tint(hex('7a4c30'), x < cx - 20 ? 8 : x > cx + 30 ? -10 : 0));
    }
  }
  return s;
}

const cache = new Map<string, Stamp>();

export function buildingStamp({ kind, w, d, roof: roofColor = 'brown' }: Building): Stamp {
  const key = `${kind}|${w}|${d}|${roofColor}`;
  let s = cache.get(key);
  if (!s) {
    s =
      kind === 'house' ? house(w, ROOF[roofColor])
      : kind === 'pagoda' ? pagoda(w)
      : kind === 'wall' ? wall(w, d)
      : kind === 'gate' ? gate(w)
      : kind === 'stall' ? stall(w)
      : kind === 'well' ? well(w)
      : kind === 'lantern' ? lantern()
      : kind === 'haystack' ? haystack(w)
      : kind === 'pillar' ? pillar(w)
      : kind === 'crate' ? crate(w)
      : kind === 'portal' ? portal(w)
      : ship(w);
    cache.set(key, s);
  }
  return s;
}
