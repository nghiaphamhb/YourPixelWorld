/**
 * Hình nhà cửa khi xem gần. Người cao 14 pixel là thước đo: cửa cao 19, một tầng nhà chừng 25.
 * Kích thước chân (w, d) lấy từ src/world/buildings.ts.
 */
import type { Building } from '../../world/buildings.ts';
import { hash2 } from '../../world/noise.ts';
import { FLAME, GOLD, LAMP, LAMP_TOP, PLASTER, RED, ROOF, roof, STONE, STONE_DARK, STONE_LIGHT, WOOD, WOOD_LIGHT, WOOD_PALE } from './buildingParts.ts';
import { ancientTree, cavern, fallenColumn, grave, ruinGate, ruinWall, tomb, turtle } from './wildStamps.ts';
import { ashes, campfire, cart, logSeat, railing, restHouse, shrine, signpost } from './roadsideStamps.ts';
import { heroSprite } from '../people.ts';
import { hex, Stamp, tint } from './stamp.ts';
import { bench, clothesline, drum, fence, fenceSide, abode, noticeBoard, scarecrow, stand, teaTable, waystone, trellis } from './townStamps.ts';

export type RoofColor = keyof typeof ROOF;
/** Màu cột và tường đi với màu mái; không có ở đây thì cột đỏ, tường vàng nhạt. */
interface Skin { post: number; wall: number }
const PLAIN: Skin = { post: RED, wall: PLASTER };
const SKINS: Partial<Record<RoofColor, Skin>> = {
  ice: { post: hex('5f8fbe'), wall: hex('e6f0f7') },
  indigo: { post: hex('56627a'), wall: hex('dfe2e6') },
  violet: { post: hex('2c1a3e'), wall: hex('8a7a90') },
};
/** Xoáy tím và phù văn của cổng đá cũng tự phát sáng. */
const PORTAL = ['f3dcff', 'e6b8ff', 'b765ec', '8636c4', '532086', 'd79bff'].map(hex);
/** Màu tự phát sáng lúc trời tối: cửa sổ, lòng đèn, cổng đá. Đừng dùng cho thứ khác trong nhà cửa. */
export const LIGHTS = new Set([LAMP, LAMP_TOP, FLAME, ...PORTAL]);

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

function house(w: number, color: number, skin: Skin): Stamp {
  const s = new Stamp(w + 26, 62);
  const cx = s.footX;
  const left = cx - w / 2;
  const bottom = s.height - 4;
  const top = bottom - 26;
  s.rect(left, top, w, 26, skin.wall);
  s.rect(left + w - 9, top, 9, 26, tint(skin.wall, -20));
  s.rect(left, top, w, 6, tint(skin.wall, -62)); // bóng mái hiên
  s.rect(left, top + 6, w, 1, tint(skin.wall, -34));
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

function pagoda(w: number, color: number, skin: Skin): Stamp {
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
    s.rect(left, top, width, wall, skin.post);
    s.rect(left + width - 9, top, 9, wall, tint(skin.post, -24));
    s.rect(left, top, width, 7, tint(skin.post, -62));
    // Đấu củng dưới mái
    for (let x = left + 2; x < left + width - 3; x += 7) s.rect(x, top + 4, 4, 3, hex('c9963a'));
    const posts = tier === 0 ? 5 : 4;
    for (let i = 0; i <= posts; i++) {
      const x = Math.round(left + ((width - 3) * i) / posts);
      s.rect(x, top + 7, 3, wall - 7, tint(skin.post, -50));
      s.rect(x, top + 7, 1, wall - 7, tint(skin.post, 18));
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
    roof(s, cx, bottom, width / 2 + 10, 19, color);
    bottom -= 18;
  }
  s.rect(cx - 5, bottom - 4, 11, 4, hex('c9963a'));
  s.rect(cx - 1, bottom - 21, 3, 18, GOLD);
  s.rect(cx + 1, bottom - 21, 1, 18, hex('c9963a'));
  for (const [y, r] of [[-7, 4], [-11, 3], [-15, 2]]) s.rect(cx - r, bottom + y, r * 2 + 1, 2, GOLD);
  s.rect(cx, bottom - 24, 1, 3, GOLD);
  return s;
}

/** Lạc Chuỳ Lâu: bốn tầng, sảnh dưới mở rộng cửa, cờ đỏ rủ dọc mặt tiền, biển búa vàng treo trước tầng hai. */
function auction(w: number, color: number, skin: Skin): Stamp {
  const s = new Stamp(w + 34, 222);
  const cx = s.footX;
  const amber = hex('c9963a');
  plinth(s, cx - w / 2 - 6, w + 12, 9);
  for (let i = 0; i < 3; i++) {
    s.rect(cx - 22 + i * 2, s.height - 3 - i * 3, 44 - i * 4, 3, STONE_LIGHT);
    s.rect(cx - 22 + i * 2, s.height - 1 - i * 3, 44 - i * 4, 1, STONE_DARK);
  }
  let bottom = s.height - 9;
  for (let tier = 0; tier < 4; tier++) {
    const width = w - 4 - tier * 18;
    const left = cx - width / 2;
    const height = tier === 0 ? 38 : 29 - tier * 2;
    const top = bottom - height;
    s.rect(left, top, width, height, skin.wall);
    s.rect(left + width - 10, top, 10, height, tint(skin.wall, -22));
    s.rect(left, top, width, 8, tint(skin.post, -62));
    for (let x = left + 2; x < left + width - 3; x += 7) s.rect(x, top + 5, 4, 3, amber);
    const bays = tier === 0 ? 6 : 5 - tier;
    for (let i = 0; i <= bays; i++) {
      const x = Math.round(left + ((width - 4) * i) / bays);
      s.rect(x, top + 8, 4, height - 8, skin.post);
      s.rect(x, top + 8, 1, height - 8, tint(skin.post, 24));
      s.rect(x + 3, top + 8, 1, height - 8, tint(skin.post, -40));
    }
    if (tier === 0) {
      // Sảnh mở: trong sáng đèn, hai cánh cửa dạt sang bên
      s.rect(cx - 17, bottom - 27, 34, 27, WOOD);
      s.rect(cx - 15, bottom - 25, 30, 25, LAMP);
      s.rect(cx - 15, bottom - 25, 30, 6, LAMP_TOP);
      s.rect(cx - 9, bottom - 9, 18, 3, WOOD_LIGHT);
      s.rect(cx - 7, bottom - 6, 14, 6, hex('9c4a35'));
      for (const x of [cx - 15, cx + 10]) {
        s.rect(x, bottom - 25, 5, 25, WOOD_LIGHT);
        s.rect(x + 1, bottom - 22, 3, 9, WOOD_PALE);
      }
      for (const x of [left + 9, left + width - 20]) lattice(s, x, bottom - 21);
    } else {
      for (let i = 0; i < bays; i++) lattice(s, Math.round(left + ((width - 4) * (i + 0.5)) / bays) - 3, top + 10);
      s.rect(left - 6, bottom - 7, width + 12, 1, GOLD);
      s.rect(left - 6, bottom - 1, width + 12, 1, amber);
      for (let x = left - 6; x < left + width + 6; x += 4) s.rect(x, bottom - 7, 1, 7, amber);
    }
    bottom = top + 3;
    roof(s, cx, bottom, width / 2 + 12, 20, color);
    bottom -= 18;
  }
  // Cờ rủ hai bên tầng trệt, viền vàng
  for (const x of [cx - 34, cx + 26]) {
    const top = s.height - 48;
    s.rect(x, top, 8, 33, RED);
    s.rect(x + 7, top, 1, 33, tint(RED, -40));
    s.rect(x, top, 8, 1, GOLD);
    s.rect(x, top + 32, 8, 1, GOLD);
    for (const y of [6, 14, 22]) s.rect(x + 2, top + y, 4, 4, GOLD);
  }
  // Biển búa vàng, đè lên mái tầng trệt
  const sign = s.height - 72;
  s.rect(cx - 18, sign, 37, 21, WOOD);
  s.rect(cx - 17, sign + 1, 35, 19, GOLD);
  s.rect(cx - 16, sign + 2, 33, 17, hex('3a1f2a'));
  s.rect(cx - 9, sign + 4, 18, 7, GOLD);
  s.rect(cx - 9, sign + 9, 18, 2, amber);
  s.rect(cx - 11, sign + 5, 2, 5, amber);
  s.rect(cx + 9, sign + 5, 2, 5, amber);
  s.rect(cx - 1, sign + 11, 3, 7, WOOD_PALE);
  // Chóp vàng
  s.rect(cx - 6, bottom - 4, 13, 4, amber);
  s.rect(cx - 3, bottom - 9, 7, 5, GOLD);
  s.rect(cx - 1, bottom - 16, 3, 7, GOLD);
  s.rect(cx + 1, bottom - 16, 1, 7, amber);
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

function gate(w: number, color: number, skin: Skin): Stamp {
  const s = new Stamp(w + 34, 84);
  const cx = s.footX;
  for (const x of [cx - w / 2, cx + w / 2 - 10]) {
    s.rect(x, 26, 10, s.height - 26, skin.post);
    s.rect(x, 26, 2, s.height - 26, tint(skin.post, 28));
    s.rect(x + 7, 26, 3, s.height - 26, tint(skin.post, -36));
    s.rect(x - 2, s.height - 9, 14, 9, STONE);
    s.rect(x - 2, s.height - 9, 14, 1, STONE_LIGHT);
    s.rect(x - 2, s.height - 2, 14, 2, STONE_DARK);
  }
  s.rect(cx - w / 2, 38, w, 5, tint(skin.post, -24));
  s.rect(cx - w / 2, 38, w, 1, tint(skin.post, 14));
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
  roof(s, cx, 27, w / 2 + 11, 20, color);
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

/** Điện chính hai tầng mái trên bệ đá, năm gian, cao chừng 9 lần người. */
function hall(w: number, color: number, skin: Skin): Stamp {
  const s = new Stamp(w + 52, 132);
  const cx = s.footX;
  plinth(s, cx - w / 2 - 6, w + 12, 10);
  for (let k = 0; k < 3; k++) {
    s.rect(cx - 24 - k * 2, s.height - 9 + k * 3, 48 + k * 4, 3, k & 1 ? STONE : STONE_LIGHT);
    s.rect(cx - 24 - k * 2, s.height - 7 + k * 3, 48 + k * 4, 1, STONE_DARK);
  }
  const storey = (width: number, bottom: number, tall: number, bays: number, ground: boolean) => {
    const left = cx - width / 2;
    const top = bottom - tall;
    s.rect(left, top, width, tall, skin.wall);
    s.rect(left, top, width, 8, tint(skin.post, -62));
    for (let x = left + 2; x < left + width - 4; x += 8) {
      s.rect(x, top + 5, 5, 2, hex('c9963a'));
      s.rect(x + 1, top + 7, 3, 2, tint(skin.post, -50));
    }
    const bay = width / bays;
    for (let i = 0; i < bays; i++) {
      const middle = Math.round(left + bay * (i + 0.5));
      if (ground && i === (bays - 1) / 2) {
        door(s, middle - 9, bottom);
        door(s, middle + 9, bottom);
      } else {
        s.rect(middle - 14, bottom - 7, 28, 7, WOOD_LIGHT);
        s.rect(middle - 14, bottom - 7, 28, 1, WOOD_PALE);
        lattice(s, middle - 13, bottom - 19);
        lattice(s, middle + 2, bottom - 19);
      }
    }
    for (let i = 0; i <= bays; i++) {
      const x = Math.round(left + ((width - 5) * i) / bays);
      s.rect(x, top + 8, 5, tall - 8, skin.post);
      s.rect(x, top + 8, 1, tall - 8, tint(skin.post, 28));
      s.rect(x + 3, top + 8, 2, tall - 8, tint(skin.post, -36));
      if (ground) s.rect(x - 1, bottom - 2, 7, 2, STONE);
    }
    return top;
  };
  const eave = storey(w, s.height - 10, 36, Math.floor(w / 72) * 2 + 1, true) + 3;
  roof(s, cx, eave, w / 2 + 16, 24, color);
  const upper = storey(w - 52, eave - 23, 22, Math.floor(w / 100) * 2 + 1, false) + 3;
  // Biển tên điện
  s.rect(cx - 15, eave - 41, 31, 13, WOOD);
  s.rect(cx - 14, eave - 40, 29, 11, GOLD);
  s.rect(cx - 13, eave - 39, 27, 9, hex('2b4a63'));
  for (const x of [-9, 3]) {
    s.rect(cx + x, eave - 37, 7, 1, GOLD);
    s.rect(cx + x + 3, eave - 38, 1, 7, GOLD);
    s.rect(cx + x + 1, eave - 34, 5, 1, GOLD);
  }
  roof(s, cx, upper, (w - 52) / 2 + 16, 28, color);
  const ridge = upper - 30;
  s.rect(cx - 3, ridge - 5, 7, 5, hex('c9963a'));
  s.rect(cx - 2, ridge - 8, 5, 4, GOLD);
  s.rect(cx, ridge - 11, 1, 3, GOLD);
  return s;
}

/** Đình bốn cột, bên trong treo chuông đồng. */
function pavilion(w: number, d: number, color: number, skin: Skin): Stamp {
  const s = new Stamp(w + 28, d + 62);
  const cx = s.footX;
  const left = cx - w / 2;
  const back = s.height - d + 4;
  s.rect(left - 2, back, w + 4, s.height - back, hex('c9c2b0'));
  for (let y = back; y < s.height; y += 8) s.rect(left - 2, y, w + 4, 1, hex('a79f8c'));
  s.rect(left - 2, s.height - 3, w + 4, 3, STONE);
  s.rect(left - 2, s.height - 1, w + 4, 1, STONE_DARK);
  s.rect(left, back, w, 4, tint(hex('c9c2b0'), -40));
  const post = (x: number, bottom: number) => {
    s.rect(x, 26, 6, bottom - 26, skin.post);
    s.rect(x, 26, 1, bottom - 26, tint(skin.post, 28));
    s.rect(x + 4, 26, 2, bottom - 26, tint(skin.post, -36));
    s.rect(x - 1, bottom - 3, 8, 3, STONE);
  };
  post(left + 4, back + 6);
  post(left + w - 10, back + 6);
  // Chuông
  s.rect(cx, 26, 1, 10, WOOD);
  for (let k = 0; k < 17; k++) {
    const half = k < 3 ? 3 + k : k > 14 ? 8 : 6 + (k > 9 ? 1 : 0);
    s.rect(cx - half, 35 + k, half * 2 + 1, 1, hex('a8782e'));
    s.rect(cx - half + 1, 35 + k, 2, 1, hex('dcb05a'));
    s.rect(cx + half - 2, 35 + k, 3, 1, hex('75501f'));
  }
  s.rect(cx - 6, 43, 13, 1, hex('75501f'));
  post(left, s.height - 1);
  post(left + w - 6, s.height - 1);
  s.rect(left, 27, w, 4, tint(skin.post, -24));
  s.rect(left, 27, w, 1, hex('c9963a'));
  roof(s, cx, 28, w / 2 + 9, 20, color);
  s.rect(cx - 2, 1, 5, 6, GOLD);
  s.rect(cx, 0, 1, 2, GOLD);
  return s;
}

/** Đỉnh luyện đan bằng đồng, lửa trong bụng. */
function cauldron(w: number): Stamp {
  const s = new Stamp(w + 8, 40);
  const cx = s.footX;
  const bronze = hex('8a6a3a');
  for (const x of [-11, -1, 9]) {
    s.rect(cx + x, 28, 4, 12, tint(bronze, x > 0 ? -34 : -14));
    s.rect(cx + x - 1, 38, 6, 2, tint(bronze, -40));
  }
  for (let y = 10; y < 32; y++) {
    const half = Math.round((w / 2) * Math.sqrt(1 - ((y - 19) / 14) ** 2));
    for (let x = -half; x <= half; x++) {
      const side = x / half;
      s.put(cx + x, y, tint(bronze, side < -0.45 ? 34 : side < 0.2 ? 10 : side < 0.65 ? -10 : -34));
    }
  }
  s.rect(cx - w / 2 - 1, 9, w + 3, 3, tint(bronze, 34));
  s.rect(cx - w / 2 - 1, 11, w + 3, 1, tint(bronze, -34));
  s.rect(cx - 13, 16, 27, 1, hex('4a9a92'));
  s.rect(cx - 13, 25, 27, 1, tint(bronze, -34));
  s.rect(cx - 6, 18, 13, 8, WOOD);
  s.rect(cx - 5, 19, 11, 6, hex('d2604a'));
  s.rect(cx - 3, 21, 7, 4, LAMP);
  s.rect(cx - 1, 22, 3, 3, FLAME);
  // Hai quai và nắp
  for (const x of [-w / 2, w / 2 - 3]) {
    s.rect(cx + x, 3, 4, 7, tint(bronze, 10));
    s.rect(cx + x + 1, 5, 2, 4, tint(bronze, -50));
  }
  s.rect(cx - 9, 6, 19, 3, tint(bronze, 10));
  s.rect(cx - 5, 4, 11, 2, tint(bronze, 34));
  s.rect(cx - 1, 1, 3, 3, GOLD);
  return s;
}

/** Mép thềm: lan can đá ở trên, vách đá phía dưới. */
function ledge(w: number, d: number, icy: boolean): Stamp {
  const [edge, rail, block, seam] = (icy ? ['f2f8fc', 'c4d6e4', '9fb6c8', '71899c'] : ['dcd6c6', 'bdb7a8', 'a39e90', '75736a']).map(hex);
  const RAIL = 11;
  const s = new Stamp(w, d + RAIL);
  for (let y = 0; y < d; y++) {
    for (let x = 0; x < w; x++) {
      const row = Math.floor(y / 5);
      const shift = (row & 1) * 7;
      const joint = y % 5 === 4 || (x + shift) % 14 === 13;
      s.put(x, RAIL + y, joint ? seam : tint(block, Math.floor(hash2(Math.floor((x + shift) / 14), row, 51) * 16) - 8 - y));
    }
  }
  s.rect(0, RAIL, w, 1, edge);
  s.rect(0, 3, w, 2, edge);
  s.rect(0, 5, w, 1, block);
  for (let x = 2; x < w; x += 4) s.rect(x, 6, 2, 5, rail);
  const posts = Math.max(1, Math.round(w / 26));
  for (let i = 0; i <= posts; i++) {
    const x = Math.round(((w - 4) * i) / posts);
    s.rect(x, 1, 4, RAIL, edge);
    s.rect(x + 3, 1, 1, RAIL, block);
    s.rect(x + 1, 0, 2, 1, tint(edge, 16));
  }
  return s;
}

/** Tường bao trắng, lợp ngói. */
function screen(w: number, d: number, color: number, skin: Skin): Stamp {
  const s = new Stamp(w, d + 20);
  s.rect(0, 6, w, s.height - 6, skin.wall);
  s.rect(0, 9, w, 3, tint(skin.wall, -50));
  s.rect(0, s.height - 5, w, 5, STONE);
  s.rect(0, s.height - 5, w, 1, STONE_LIGHT);
  s.rect(0, s.height - 1, w, 1, STONE_DARK);
  for (let x = 9; x < w; x += 12) s.rect(x, s.height - 4, 1, 3, STONE_DARK);
  for (let y = 0; y < 9; y++) {
    for (let x = 0; x < w; x++) {
      const groove = x % 4;
      s.put(x, y, tint(color, y < 2 ? 50 : y === 8 ? -44 : (groove === 0 ? -24 : groove === 1 ? 12 : 0) - y));
    }
  }
  const bays = Math.max(1, Math.round(w / 46));
  for (let i = 0; i < bays; i++) {
    const x = Math.round((w * (i + 0.5)) / bays);
    s.rect(x - 5, 15, 11, 5, tint(skin.wall, -40));
    for (const k of [-4, -1, 2]) s.rect(x + k, 15, 2, 5, tint(color, 27));
  }
  return s;
}

/** Sư tử đá ngồi trên bệ. */
function lion(): Stamp {
  const s = new Stamp(18, 30);
  s.rows(1, 0, [
    '...llmmm........',
    '..lllmmmmd......',
    '.llmlmmmmdd.....',
    '.lkmmkmmmdd.....',
    '.lmmmmmdmdd.....',
    '.lddddmmmdd.....',
    '..lmmmmmdddd....',
    '...llmmmmddd....',
    '..lllmmmmmdd..d.',
    '..llmmmmmmddddd.',
    '..llmmmmmmmdddd.',
    '..llmmdmmmmmddd.',
    '..llmddmmmmmmdd.',
    '..llm.dmmmmmmdd.',
    '..llm.dmmmmmddd.',
    '..llmddmmmmddd..',
    '.lllmmlmmmmddd..',
    '.lllmmllmmmdddd.',
  ], { l: hex('c9ccc6'), m: STONE, d: STONE_DARK, k: hex('3f4142') });
  s.rect(0, 18, 17, 12, STONE);
  s.rect(0, 18, 17, 2, STONE_LIGHT);
  s.rect(14, 20, 3, 10, STONE_DARK);
  s.rect(3, 22, 9, 5, tint(STONE, -16));
  s.rect(0, 29, 17, 1, STONE_DARK);
  return s;
}

/** Bia đá khắc chữ. */
function stele(w: number): Stamp {
  const s = new Stamp(w + 6, 46);
  const cx = s.footX;
  const left = cx - w / 2 + 2;
  const width = w - 4;
  s.rect(left, 6, width, 34, hex('7d8581'));
  s.rect(left + 2, 3, width - 4, 3, hex('949c97'));
  s.rect(left, 6, 2, 34, hex('a5ada8'));
  s.rect(left + width - 3, 6, 3, 34, hex('5c6360'));
  for (const y of [10, 19, 28]) {
    s.rect(cx - 4, y, 8, 1, GOLD);
    s.rect(cx - 1, y - 1, 1, 7, GOLD);
    s.rect(cx - 3, y + 3, 6, 1, GOLD);
    s.put(cx - 4, y + 5, GOLD);
    s.put(cx + 3, y + 5, GOLD);
  }
  s.rect(cx - w / 2 - 1, 39, w + 2, 7, STONE);
  s.rect(cx - w / 2 - 1, 39, w + 2, 1, STONE_LIGHT);
  s.rect(cx - w / 2 - 1, 45, w + 2, 1, STONE_DARK);
  for (const x of [1, 4, 7]) s.put(left + x, 38 - (x % 3), hex('5d7a4a'));
  return s;
}

/** Giá cắm binh khí: kiếm, thương, đao. */
function rack(w: number): Stamp {
  const s = new Stamp(w + 2, 24);
  const steel = hex('c8d0d8');
  for (let i = 0; i * 6 + 5 < w; i++) {
    const x = 4 + i * 6;
    const spear = i % 2 === 1;
    s.rect(x, spear ? 0 : 5, 2, spear ? 5 : 12, steel);
    s.rect(x + 1, spear ? 0 : 5, 1, spear ? 5 : 12, tint(steel, -44));
    if (spear) {
      s.rect(x, 5, 1, 17, WOOD_PALE);
      s.rect(x - 1, 5, 3, 2, RED);
    } else {
      s.rect(x - 1, 16, 4, 1, GOLD);
      s.rect(x, 17, 2, 4, WOOD);
    }
  }
  for (const y of [10, 20]) {
    s.rect(0, y, w, 2, WOOD_LIGHT);
    s.rect(0, y + 1, w, 1, WOOD);
  }
  for (const x of [0, w - 2]) s.rect(x, 7, 2, 17, WOOD);
  return s;
}

/** Bia tập bắn đan bằng rơm. */
function target(): Stamp {
  const s = new Stamp(17, 24);
  s.rect(3, 13, 2, 11, WOOD);
  s.rect(12, 13, 2, 11, WOOD);
  for (let y = 0; y < 17; y++) {
    for (let x = 0; x < 17; x++) {
      const r = Math.hypot(x - 8, y - 8);
      if (r > 8.4) continue;
      const c = r < 2 ? hex('d2604a') : r < 4.2 ? hex('f3ecd6') : r < 6.3 ? hex('d2604a') : hex('dfb850');
      s.put(x, y, tint(c, x + y > 19 ? -24 : x + y < 11 ? 10 : 0));
    }
  }
  return s;
}

/** Ao sen bờ đá, nằm phẳng trên đất. */
function pond(w: number, d: number): Stamp {
  const s = new Stamp(w, d);
  for (let y = 0; y < d; y++) {
    for (let x = 0; x < w; x++) {
      const far = Math.hypot((x + 0.5 - w / 2) / (w / 2), (y + 0.5 - d / 2) / (d / 2));
      if (far > 1) continue;
      const lap = hash2(x >> 2, y, 52);
      s.put(x, y, far > 0.86 ? tint(STONE, y < d / 2 ? 18 : -16 - (hash2(x >> 2, y >> 2, 53) > 0.6 ? 14 : 0)) : far > 0.78 ? hex('2f6fa0') : tint(hex('4a93cf'), lap > 0.88 ? 26 : 0));
    }
  }
  for (const [u, v, flower] of [[0.3, 0.4, 1], [0.42, 0.62, 0], [0.62, 0.34, 0], [0.68, 0.6, 1], [0.52, 0.48, 0]]) {
    const x = Math.round(w * u);
    const y = Math.round(d * v);
    s.rows(x - 3, y - 1, ['.aaaa.', 'aaaaab', '.abbb.'], { a: hex('5bb04c'), b: hex('2b6e30') });
    if (flower) s.rows(x - 1, y - 3, ['.p.', 'pwp', '.p.'], { p: hex('eda3c2'), w: hex('fff0f6') });
  }
  return s;
}

/** Cờ phướn xanh thêu mây trên cột gỗ. */
function banner(color: number): Stamp {
  const s = new Stamp(26, 62, 6);
  s.rect(5, 2, 2, 57, WOOD_LIGHT);
  s.rect(6, 2, 1, 57, WOOD);
  s.rect(5, 0, 2, 2, GOLD);
  s.rect(4, 5, 18, 2, WOOD);
  const cloth = color === ROOF.teal ? hex('4a9a92') : tint(color, 24);
  for (let y = 0; y < 34; y++) {
    const sway = Math.round(Math.sin(y / 6) * 1.2 * (y / 34));
    const tail = y > 28 ? y - 28 : 0;
    for (let x = tail; x < 13 - tail; x++) {
      const c = x === tail || x === 12 - tail ? hex('ffe27a') : tint(cloth, (x + y) % 11 < 2 ? 14 : x > 8 ? -16 : 0);
      s.put(8 + x + sway, 7 + y, c);
    }
  }
  const cloud = ['..ww..', '.w..w.', 'w.ww.w', '.w...w', '..www.'];
  s.rows(11, 12, cloud, { w: hex('f3ecd6') });
  s.rows(11, 23, cloud, { w: hex('f3ecd6') });
  s.rect(1, 57, 10, 5, STONE);
  s.rect(1, 57, 10, 1, STONE_LIGHT);
  s.rect(1, 61, 10, 1, STONE_DARK);
  return s;
}

/** Chậu đá trồng tùng lùn. */
function planter(w: number): Stamp {
  const s = new Stamp(w + 4, 34);
  const cx = s.footX;
  s.rect(cx - w / 2, 23, w, 11, STONE);
  s.rect(cx - w / 2 - 1, 22, w + 2, 3, STONE_LIGHT);
  s.rect(cx - w / 2 + 2, 22, w - 4, 1, hex('5c3e2a'));
  s.rect(cx + w / 2 - 4, 25, 4, 9, STONE_DARK);
  s.rect(cx - w / 2, 33, w, 1, STONE_DARK);
  for (const [x, y] of [[0, 21], [0, 20], [-1, 19], [-1, 18], [0, 17], [1, 16], [1, 15], [2, 14], [1, 13], [0, 12]]) s.rect(cx + x, y, 2, 1, hex('5c3e2a'));
  for (const [x, y, half] of [[-5, 16, 5], [6, 12, 5], [0, 6, 7]]) {
    for (let j = -4; j <= 2; j++) {
      const reach = Math.round(half * Math.sqrt(1 - (j / 5) ** 2));
      for (let i = -reach; i <= reach; i++) {
        s.put(cx + x + i, y + j, tint(hex('3f8a5c'), (j < -1 ? 26 : j > 0 ? -26 : 0) + (hash2(x + i, y + j, 54) > 0.75 ? 14 : 0) - (i > reach * 0.4 ? 12 : 0)));
      }
    }
  }
  return s;
}

/** Cổng thành: bệ gạch có vòm rộng 64 ở giữa, trên là lầu canh. */
function gatehouse(w: number, color: number, skin: Skin): Stamp {
  const s = new Stamp(w + 12, 128);
  const cx = s.footX;
  const left = cx - w / 2;
  const base = s.height - 54;
  for (let y = 0; y < 54; y++) {
    for (let x = 0; x < w; x++) {
      const u = Math.abs(x + 0.5 - w / 2);
      const inArch = (r: number, top: number) => u < r && (y > top + r || Math.hypot(u, (top + r - y) * 1.6) < r);
      if (inArch(32, 6)) continue;
      const row = Math.floor(y / 5);
      const shift = (row & 1) * 5;
      let c = tint(hex('978a73'), Math.floor(hash2(Math.floor((x + shift) / 10), row, 61) * 16) - 8 - Math.floor(y / 9) * 2);
      if (y % 5 === 4 || (x + shift) % 10 === 9) c = hex('75694f');
      if (inArch(36, 2)) c = tint(hex('b3a68c'), Math.floor(Math.atan2(26 - y, x - w / 2) * 8) & 1 ? -14 : 8);
      if (y < 4) c = x % 10 < 6 ? hex('e2d8c2') : hex('b3a68c');
      s.put(left + x, base + y, c);
    }
  }
  const width = w - 48;
  s.rect(cx - width / 2, base - 26, width, 26, skin.wall);
  s.rect(cx - width / 2, base - 26, width, 7, tint(skin.post, -62));
  const bays = Math.max(3, Math.round(width / 30));
  for (let i = 0; i < bays; i++) lattice(s, Math.round(cx - width / 2 + (width * (i + 0.5)) / bays) - 5, base - 16);
  for (let i = 0; i <= bays; i++) {
    const x = Math.round(cx - width / 2 + ((width - 4) * i) / bays);
    s.rect(x, base - 20, 4, 20, skin.post);
    s.rect(x + 3, base - 20, 1, 20, tint(skin.post, -36));
  }
  s.rect(cx - width / 2 - 4, base - 2, width + 8, 2, hex('e2d8c2'));
  roof(s, cx, base - 23, width / 2 + 13, 26, color);
  // Biển tên thành, đè lên diềm mái
  s.rect(cx - 17, base - 32, 35, 13, WOOD);
  s.rect(cx - 16, base - 31, 33, 11, GOLD);
  s.rect(cx - 15, base - 30, 31, 9, hex('2b4a63'));
  for (const x of [-11, 4]) {
    s.rect(cx + x, base - 28, 7, 1, GOLD);
    s.rect(cx + x + 3, base - 29, 1, 7, GOLD);
    s.rect(cx + x + 1, base - 25, 5, 1, GOLD);
  }
  return s;
}

/** Kiếm đá khổng lồ cắm xuống bệ, cao hơn mười lần người. */
function sword(w: number): Stamp {
  const s = new Stamp(w + 22, 158);
  const cx = s.footX;
  const steel = hex('9aa6b4');
  // Bệ đá
  for (let k = 0; k < 3; k++) {
    const half = w / 2 - 2 + k * 5;
    s.rect(cx - half, s.height - 15 + k * 5, half * 2 + 1, 5, tint(STONE, -k * 6));
    s.rect(cx - half, s.height - 15 + k * 5, half * 2 + 1, 1, STONE_LIGHT);
  }
  // Lưỡi kiếm, mũi cắm xuống
  for (let y = 40; y < s.height - 13; y++) {
    const half = 9 - (y > 122 ? Math.floor((y - 122) / 6) : 0);
    for (let x = -half; x <= half; x++) {
      const edge = Math.abs(x) >= half - 1;
      let c = x < -1 ? tint(steel, 26) : x > 1 ? tint(steel, -28) : tint(steel, -8);
      if (edge) c = tint(c, x < 0 ? 30 : -20);
      if (hash2(x + 40, y >> 2, 62) > 0.94) c = tint(c, -18);
      s.put(cx + x, y, c);
    }
  }
  // Phù văn dọc sống kiếm
  for (let y = 54; y < 118; y += 14) {
    s.rect(cx - 3, y, 7, 1, hex('8cf2e0'));
    s.rect(cx, y - 2, 1, 8, hex('8cf2e0'));
    s.rect(cx - 2, y + 4, 5, 1, hex('8cf2e0'));
  }
  // Chắn tay, chuôi, tua
  s.rect(cx - 19, 34, 39, 7, hex('c9963a'));
  s.rect(cx - 19, 34, 39, 2, GOLD);
  s.rect(cx - 22, 31, 5, 10, hex('c9963a'));
  s.rect(cx + 18, 31, 5, 10, hex('8a6a24'));
  s.rect(cx - 4, 8, 9, 27, hex('3f4f86'));
  for (let y = 10; y < 34; y += 4) s.rect(cx - 4, y, 9, 1, hex('263160'));
  s.rect(cx - 4, 8, 2, 27, hex('6a7ab8'));
  s.rect(cx - 6, 1, 13, 8, hex('c9963a'));
  s.rect(cx - 6, 1, 13, 2, GOLD);
  s.rect(cx - 1, 3, 3, 4, hex('74d3b0'));
  return s;
}

/** Thanh kiếm thường cắm trên đất. */
function blade(): Stamp {
  const s = new Stamp(11, 30);
  s.rect(4, 0, 3, 2, GOLD);
  s.rect(4, 2, 3, 6, hex('3f4f86'));
  s.rect(1, 8, 9, 2, GOLD);
  s.rect(1, 9, 9, 1, hex('8a6a24'));
  s.rect(4, 10, 1, 18, hex('e6ecf2'));
  s.rect(5, 10, 1, 18, hex('c8d0d8'));
  s.rect(6, 10, 1, 18, hex('8d93a3'));
  s.rect(2, 27, 7, 3, hex('8a8378'));
  s.rect(2, 27, 7, 1, hex('a9a294'));
  return s;
}

/** Trụ đá chọc trời, sườn có thông bám, đỉnh phủ mây. */
function spire(w: number): Stamp {
  const s = new Stamp(w + 40, 246);
  const cx = s.footX;
  for (let y = 14; y < s.height; y++) {
    const t = (y - 14) / (s.height - 14);
    const half = (w / 2) * (0.52 + 0.4 * t ** 1.6) + Math.sin(y / 11) * 2.4 + Math.sin(y / 4.3) * 1.2;
    const lean = Math.sin(y / 46) * 4;
    for (let x = Math.ceil(-half); x <= half; x++) {
      const side = x / half;
      const crack = hash2((x + 60) >> 2, y >> 4, 63);
      let c = side < -0.45 ? hex('a9aeb0') : side < 0.1 ? hex('8c9295') : side < 0.6 ? hex('72787c') : hex('585d62');
      if (crack > 0.8) c = tint(c, -20);
      else if (crack < 0.16) c = tint(c, 14);
      if ((y + Math.floor(side * 5)) % 23 === 0) c = tint(c, -26);
      if (t < 0.05) c = tint(hex('6fa86a'), side > 0.2 ? -26 : 8);
      s.put(Math.round(cx + lean + x), y, c);
    }
  }
  // Thông bám trên vách
  for (const [x, y, r] of [[-0.62, 62, 11], [0.6, 96, 12], [-0.66, 140, 13], [0.62, 178, 11], [0, 14, 15]]) {
    const px = Math.round(cx + x * w * 0.5);
    for (let j = -6; j <= 3; j++) {
      const reach = Math.round(r * Math.sqrt(Math.max(0, 1 - (j / 7) ** 2)));
      for (let i = -reach; i <= reach; i++) if (hash2(px + i, y + j, 64) > 0.08) s.put(px + i, y + j, tint(hex('3f8a5c'), j < -2 ? 24 : j > 0 ? -26 : i > reach * 0.4 ? -12 : 0));
    }
  }
  // Dải mây vắt ngang
  for (const [y, from, to] of [[82, -0.75, 0.35], [122, -0.2, 0.8], [204, -0.8, 0.2]]) {
    for (let x = Math.round(from * w); x < to * w; x++) {
      const end = Math.min(x - from * w, to * w - x);
      const thick = Math.min(4, Math.floor(end / 4)) + (hash2(x >> 3, y, 65) > 0.5 ? 1 : 0);
      for (let j = -thick; j <= Math.min(2, thick); j++) s.put(cx + x, y + j, j > 0 ? hex('cfdbe4') : hex('f4f8fb'));
    }
  }
  return s;
}

/** Động phủ khoét trong đá, cửa có đèn. */
function cave(w: number): Stamp {
  const s = new Stamp(w + 22, 66);
  const cx = s.footX;
  for (let y = 0; y < s.height; y++) {
    const half = (w / 2 + 8) * Math.sqrt(1 - (1 - (y + 2) / (s.height + 2)) ** 2.2) + Math.sin(y / 3) * 1.5;
    for (let x = Math.ceil(-half); x <= half; x++) {
      const side = x / half;
      const facet = hash2((x + 80 + (y >> 2)) >> 3, y >> 3, 66);
      let c = side < -0.35 ? hex('9da1a4') : side < 0.4 ? hex('858a8d') : hex('676b6f');
      c = tint(c, facet > 0.7 ? 12 : facet < 0.25 ? -14 : 0);
      if (y < 9 || (facet > 0.84 && y < 34)) c = tint(hex('6f9a58'), side > 0.2 ? -18 : 6);
      s.put(cx + x, y, c);
    }
  }
  for (let y = 30; y < s.height; y++) {
    for (let x = -17; x <= 17; x++) {
      const arch = (r: number, top: number) => Math.abs(x) <= r && (y > top + r || Math.hypot(x, top + r - y) <= r);
      if (arch(17, 30)) s.put(cx + x, y, tint(hex('b4b6b2'), x > 8 ? -34 : (y + Math.abs(x)) % 7 === 0 ? -26 : 0));
      if (arch(12, 35)) s.put(cx + x, y, tint(WOOD_LIGHT, x === 0 ? -50 : Math.abs(x) % 6 === 5 ? -20 : x > 0 ? -10 : 0));
    }
  }
  for (const x of [-4, 3]) s.rect(cx + x, 50, 2, 3, GOLD);
  for (const x of [-23, 21]) {
    s.rect(cx + x, 42, 1, 4, WOOD);
    s.rect(cx + x - 2, 46, 5, 6, RED);
    s.rect(cx + x - 1, 47, 3, 4, LAMP);
  }
  s.rect(cx - 15, s.height - 3, 31, 3, STONE_LIGHT);
  s.rect(cx - 15, s.height - 1, 31, 1, STONE_DARK);
  return s;
}

/** Cụm tinh thể băng, hoặc linh thạch lớn. */
function crystal(w: number): Stamp {
  const tall = Math.round(w * 2.7);
  const s = new Stamp(w + 8, tall);
  const cx = s.footX;
  const shard = (x: number, half: number, height: number, lean: number) => {
    for (let k = 0; k < height; k++) {
      const reach = k > height - half * 2 ? (height - k) / 2 : half;
      const middle = cx + x + lean * k;
      for (let i = Math.ceil(-reach); i <= reach; i++) {
        const c = i < -reach * 0.3 ? hex('e8fbff') : i < reach * 0.35 ? hex('a5e2f2') : hex('5fb0d2');
        s.put(Math.round(middle + i), tall - 1 - k, tint(c, (k + i * 2) % 17 === 0 ? 16 : k < 4 ? -30 : 0));
      }
    }
  };
  shard(-w * 0.28, w * 0.13, tall * 0.55, -0.12);
  shard(w * 0.28, w * 0.14, tall * 0.66, 0.1);
  shard(0, w * 0.2, tall * 0.98, 0);
  shard(-w * 0.13, w * 0.11, tall * 0.34, -0.05);
  shard(w * 0.14, w * 0.1, tall * 0.28, 0.06);
  return s;
}

/** Chậu đồng ba chân, lửa tím cháy bên trong. */
function brazier(): Stamp {
  const s = new Stamp(18, 30);
  s.rect(4, 15, 11, 2, hex('6a5a72'));
  for (let k = 0; k < 5; k++) s.rect(5 + (k >> 1), 17 + k, 9 - (k >> 1) * 2, 1, tint(hex('4a3a56'), k ? -6 * k : 14));
  for (const x of [5, 9, 13]) s.rect(x, 21, 1, 9, hex('3a2a46'));
  s.rect(4, 29, 11, 1, hex('2a1c36'));
  const flame = ['....e....', '...ee.e..', '..edde...', '..eddde..', '.edcdde..', '.edccdde.', 'edccbcde.', 'edcbbcdde', 'edcbabcde', 'edcbabcde', '.dcbabcd.', '.dccbccd.', '..dcccd..', '..ddddd..', '...ddd...'];
  s.rows(5, 1, flame, { a: PORTAL[0], b: PORTAL[1], c: PORTAL[2], d: PORTAL[3], e: PORTAL[4] });
  return s;
}

/** Tượng đá người lập ra tông môn: dáng đứng của người đó, tạc bằng đá xám. Chưa có ai thì chỉ còn bệ. */
function statue(figure?: string): Stamp {
  const s = new Stamp(40, 46);
  const top = s.height - 15;
  s.rect(6, top + 2, 28, 13, STONE);
  s.rect(6, top + 2, 2, 13, STONE_LIGHT);
  s.rect(31, top + 2, 3, 13, STONE_DARK);
  s.rect(4, top, 32, 3, STONE_LIGHT);
  s.rect(4, top + 2, 32, 1, STONE_DARK);
  s.rect(4, s.height - 2, 32, 2, STONE_DARK);
  s.rect(13, top + 5, 14, 6, hex('55585a'));
  s.rect(14, top + 6, 12, 4, tint(STONE_DARK, 14));
  for (const x of [16, 19, 22]) s.rect(x, top + 7, 1, 2, GOLD);
  if (!figure) return s;
  const [look, robe] = figure.split('|');
  const sprite = heroSprite(look, robe);
  const left = s.footX - sprite.footX;
  sprite.idle.forEach((row, j) => [...row].forEach((ch, i) => {
    if (ch === '.') return;
    const c = hex(sprite.colors[ch]);
    const light = (((c >> 16) & 255) * 3 + ((c >> 8) & 255) * 6 + (c & 255)) / 10;
    // Giữ sáng tối của người, bỏ hết màu.
    s.put(left + i, top - sprite.idle.length + j, tint(hex('7c8082'), Math.round((light - 120) * 0.42)));
  }));
  return s;
}

/** Biến một hình lành thành đổ nát: mất phần trên, phần còn lại sạm đi, rêu bám mép, đèn tắt. */
function wreck(s: Stamp, seed: number): Stamp {
  const ruin = new Stamp(s.width, s.height, s.footX);
  const tall = s.height;
  for (let x = 0; x < s.width; x++) {
    const wave = Math.sin(x / (7 + (seed % 5)) + seed) * 0.13 + Math.sin(x / 3.1 + seed * 2) * 0.05;
    const edge = Math.round(tall * (tall > 50 ? 0.52 : 0.34) + (wave + (hash2(x >> 2, seed, 61) - 0.5) * 0.16) * tall);
    for (let y = Math.max(0, edge); y < tall; y++) {
      const c = s.get(x, y);
      if (c < 0) continue;
      const hole = y < tall - 8 && hash2(x >> 2, y >> 2, seed + 62) > 0.93;
      if (hole) continue;
      const lit = LIGHTS.has(c);
      const grey = (((c >> 16) & 255) * 3 + ((c >> 8) & 255) * 6 + (c & 255)) / 10;
      const fade = (shift: number, toward: number) => Math.round((((c >> shift) & 255) * 0.45 + grey * 0.35 + toward * 0.2) * 0.86) << shift;
      const worn = lit ? hex('2a2622') : fade(16, 96) | fade(8, 104) | fade(0, 88);
      const mossy = y - edge < 2 + hash2(x >> 1, seed, 63) * 4 ? 0.55 : y > tall - 12 ? 0.34 : 0.08;
      ruin.put(x, y, hash2(x >> 1, y >> 1, seed + 64) < mossy ? tint(hex('5d7a4a'), (x + y) % 3 ? 0 : -16) : worn);
    }
  }
  return ruin;
}

const cache = new Map<string, Stamp>();

export function buildingStamp(building: Building): Stamp {
  if (!building.worn) return soundStamp(building);
  const { kind, x, y, w } = building;
  const key = `${kind}|${w}|${x}|${y}|đổ`;
  let s = cache.get(key);
  if (!s) cache.set(key, (s = wreck(soundStamp({ ...building, figure: undefined }), Math.floor(hash2(Math.floor(x), Math.floor(y), 60) * 97))));
  return s;
}

function soundStamp({ kind, w, d, flip = false, stone = 'grey', goods, figure, roof: roofColor = kind === 'house' ? 'brown' : 'teal' }: Building): Stamp {
  const color = ROOF[roofColor];
  const skin = SKINS[roofColor] ?? PLAIN;
  const key = `${kind}|${w}|${d}|${roofColor}|${flip}|${stone}|${goods}|${figure}`;
  let s = cache.get(key);
  if (!s) {
    s =
      kind === 'house' ? house(w, color, skin)
      : kind === 'pagoda' ? pagoda(w, color, skin)
      : kind === 'auction' ? auction(w, color, skin)
      : kind === 'wall' ? wall(w, d)
      : kind === 'gate' ? gate(w, color, skin)
      : kind === 'stall' ? (goods ? stand(goods, w) : stall(w))
      : kind === 'well' ? well(w)
      : kind === 'lantern' ? lantern()
      : kind === 'haystack' ? haystack(w)
      : kind === 'pillar' ? pillar(w)
      : kind === 'crate' ? crate(w)
      : kind === 'portal' ? portal(w)
      : kind === 'hall' ? hall(w, color, skin)
      : kind === 'pavilion' ? pavilion(w, d, color, skin)
      : kind === 'cauldron' ? cauldron(w)
      : kind === 'ledge' ? ledge(w, d, roofColor === 'ice')
      : kind === 'screen' ? screen(w, d, color, skin)
      : kind === 'gatehouse' ? gatehouse(w, color, skin)
      : kind === 'sword' ? sword(w)
      : kind === 'blade' ? blade()
      : kind === 'spire' ? spire(w)
      : kind === 'cave' ? cave(w)
      : kind === 'crystal' ? crystal(w)
      : kind === 'lion' ? lion()
      : kind === 'stele' ? stele(w)
      : kind === 'rack' ? rack(w)
      : kind === 'target' ? target()
      : kind === 'pond' ? pond(w, d)
      : kind === 'banner' ? banner(color)
      : kind === 'planter' ? planter(w)
      : kind === 'fence' ? (d > w ? fenceSide(d) : fence(w))
      : kind === 'scarecrow' ? scarecrow()
      : kind === 'clothesline' ? clothesline()
      : kind === 'trellis' ? trellis()
      : kind === 'teatable' ? teaTable()
      : kind === 'noticeboard' ? noticeBoard()
      : kind === 'waystone' ? waystone()
      : kind === 'abode' ? abode()
      : kind === 'statue' ? statue(figure)
      : kind === 'brazier' ? brazier()
      : kind === 'railing' ? railing(flip ? -w : w, -d)
      : kind === 'signpost' ? signpost()
      : kind === 'shrine' ? shrine()
      : kind === 'resthouse' ? restHouse(w, d)
      : kind === 'cart' ? cart()
      : kind === 'campfire' ? campfire()
      : kind === 'ashes' ? ashes()
      : kind === 'log' ? logSeat()
      : kind === 'bench' ? bench(w)
      : kind === 'drum' ? drum()
      : kind === 'ruinwall' ? ruinWall(stone, flip)
      : kind === 'ruingate' ? ruinGate(stone)
      : kind === 'column' ? fallenColumn(stone)
      : kind === 'turtle' ? turtle(stone)
      : kind === 'tomb' ? tomb()
      : kind === 'grave' ? grave()
      : kind === 'cavern' ? cavern()
      : kind === 'ancient-tree' ? ancientTree()
      : ship(w);
    cache.set(key, s);
  }
  return s;
}
