/** Cảnh sinh hoạt ở làng và phường thị: ruộng vườn, hàng rào, sào phơi, sạp hàng, quán nước. */
import type { Goods, GroundPatch } from '../../world/layoutParts.ts';
import { hash2 } from '../../world/noise.ts';
import { FLAME, GOLD, LAMP, RED, ROOF, roof, STONE, STONE_DARK, STONE_LIGHT, WOOD, WOOD_LIGHT, WOOD_PALE } from './buildingParts.ts';
import { hex, Stamp, tint } from './stamp.ts';

const [BAMBOO_L, BAMBOO, BAMBOO_D] = ['dcc684', 'b89a58', '7f6636'].map(hex);
const [CREAM, INDIGO, SKY, ROSE] = ['f3ecd6', '3f4f86', '6f97c9', 'd98a8a'].map(hex);
const [LEAF_L, LEAF, LEAF_D] = ['a6d05a', '6fae45', '3f7f35'].map(hex);

/** Ruộng lúa nước: bờ đất uốn cong chia thửa, mạ xanh hoặc lúa chín. Nằm phẳng. */
function paddy(w: number, d: number, ripe: boolean, seed = 1): Stamp {
  const s = new Stamp(w, d);
  const bays = Math.max(1, Math.round(d / 34));
  const bend = (x: number, k: number) => (k === 0 ? 1 : k === bays ? d - 4 : Math.round((d * k) / bays + Math.sin(x / 17 + k * 2 + seed) * 3));
  const middle = (y: number) => Math.round(w * (0.42 + (Math.floor((y * bays) / d) & 1) * 0.18) + Math.sin(y / 9 + seed) * 2);
  for (let y = 0; y < d; y++) for (let x = 0; x < w; x++) {
    let bank = x < 3 ? x : x > w - 4 ? w - 1 - x : -1;
    for (let k = 0; k <= bays; k++) { const at = y - bend(x, k); if (at >= 0 && at < 3) bank = Math.max(bank, 2 - at); }
    const at = x - middle(y);
    if (at >= 0 && at < 3) bank = Math.max(bank, 2 - at);
    if (bank >= 0) {
      const grass = hash2(x >> 1, y >> 1, 121 + seed) > 0.55;
      s.put(x, y, bank === 2 ? (grass ? LEAF : hex('b08a58')) : bank === 1 ? hex('8f6a42') : hex('6b4e31'));
      continue;
    }
    // Khóm lúa xếp hàng, hàng lẻ lệch nửa bước
    const row = Math.floor(y / 6);
    const u = (x + (row & 1) * 3) % 6;
    const v = y % 6;
    const tall = hash2(Math.floor((x + (row & 1) * 3) / 6), row, 122 + seed);
    if (ripe) {
      // Bông lúa trĩu, mỗi khóm cao thấp lệch nhau; gió lùa thành vệt sáng
      const cell = Math.floor((x + (row & 1) * 3) / 6);
      const lift = Math.floor(tall * 3);
      const k = (y + lift + (cell & 1)) % 6;
      const gust = Math.sin(x / 16 + y / 11 + seed) > 0.7 ? 16 : 0;
      const c = u === 5 && k > 2 ? hex('9a7a2c') : k < 2 ? hex('eccb62') : k < 4 ? hex('d3a640') : hex('b98c34');
      s.put(x, y, tint(c, gust + (hash2(x, y, 123) > 0.78 ? 16 : hash2(x, y, 123) < 0.14 ? -16 : 0)));
    } else {
      const wave = y % 5 === 2 && hash2(Math.floor((x + y * 3) / 9), y, 120) > 0.8;
      let c = wave ? hex('a9d3d6') : v === 5 ? hex('5f98a2') : hex('74adb2');
      if (tall > 0.05 && ((v === 0 && (u === 1 || u === 3)) || (v === 1 && u >= 1 && u <= 3) || (v === 2 && u >= 1 && u <= 3) || (v === 3 && u === 2))) c = v === 0 ? LEAF_L : v === 3 ? LEAF_D : u === 1 ? LEAF_L : LEAF;
      s.put(x, y, c);
    }
  }
  return s;
}

/** Vườn rau: luống đất cao, bắp cải, cải xanh, cà đỏ. Nằm phẳng. */
function garden(w: number, d: number): Stamp {
  const s = new Stamp(w, d);
  const cabbage = ['.lll.', 'lwlld', 'lllld', '.ddd.'];
  const greens = ['l.l.l', '.lgl.', 'lgggd', '.ddd.'];
  const beans = ['.g.g.', 'glrgg', 'grgrd', '.gdd.'];
  for (let row = 0; row * 11 + 10 <= d; row++) {
    const y = row * 11;
    for (let j = 0; j < 9; j++) for (let x = 0; x < w; x++) {
      if ((x === 0 || x === w - 1) && (j < 2 || j > 6)) continue;
      s.put(x, y + j + 1, tint(j < 2 ? hex('a87c4e') : j < 6 ? hex('8f6a42') : hex('6b4a2e'), hash2(x, y + j, 124) > 0.88 ? 12 : 0));
    }
    const shape = [cabbage, greens, beans][row % 3];
    for (let x = 3; x + 5 < w; x += 7) if (hash2(x, row, 125) > 0.08) s.rows(x, y + 1, shape, { l: LEAF_L, w: hex('d8eda0'), g: LEAF, d: LEAF_D, r: RED });
  }
  return s;
}

/** Hàng rào tre chạy ngang; rộng chia 5 dư 1 thì hai đầu đều là cọc. */
export function fence(w: number): Stamp {
  const s = new Stamp(w, 17);
  for (const y of [5, 11]) {
    s.rect(0, y, w, 2, BAMBOO);
    s.rect(0, y + 1, w, 1, BAMBOO_D);
  }
  for (let x = 1; x < w - 1; x += 5) {
    const top = Math.floor(hash2(x, 1, 126) * 3);
    s.rect(x, top, 3, 17 - top, BAMBOO);
    s.rect(x, top, 1, 17 - top, BAMBOO_L);
    s.rect(x + 2, top, 1, 17 - top, BAMBOO_D);
    s.put(x + 1, top, hex('8a6f3c'));
    for (const y of [5, 11]) s.rect(x, y, 3, 1, hex('6b4a2e'));
  }
  return s;
}

/** Hàng rào tre chạy dọc, dài d về phía sau; d chia hết cho 7 thì khúc sau nối liền khúc trước. */
export function fenceSide(d: number): Stamp {
  const s = new Stamp(5, d + 15);
  for (let y = 0; y < d; y++) {
    s.rect(1, y + 5, 2, 1, BAMBOO);
    s.put(3, y + 5, BAMBOO_D);
    s.put(1, y + 11, BAMBOO);
    s.put(2, y + 11, BAMBOO_D);
  }
  for (let y = 0; y <= d; y += 7) {
    s.rect(1, y, 3, 15, BAMBOO);
    s.rect(1, y, 1, 15, BAMBOO_L);
    s.rect(3, y, 1, 15, BAMBOO_D);
    s.put(2, y, hex('8a6f3c'));
    s.rect(1, y + 5, 3, 1, hex('6b4a2e'));
  }
  return s;
}

/** Sào phơi: hai cặp cọc bắt chéo, cây tre vắt ngang, áo quần và tấm vải. */
export function clothesline(): Stamp {
  const w = 78;
  const s = new Stamp(w, 40);
  for (const cx of [7, w - 8]) for (const dir of [-1, 1]) for (let y = 3; y < 40; y++) {
    const x = Math.round(cx + dir * ((y - 8) / 32) * 6);
    s.rect(x, y, 2, 1, dir < 0 ? BAMBOO : BAMBOO_D);
    if (dir < 0) s.put(x, y, BAMBOO_L);
  }
  s.rect(0, 8, w, 1, BAMBOO_L);
  s.rect(0, 9, w, 1, BAMBOO);
  s.rect(0, 10, w, 1, BAMBOO_D);
  for (let x = 5; x < w; x += 13) s.rect(x, 8, 1, 3, hex('8a6f3c'));
  /** Áo giao lĩnh dang hai tay trên sào. */
  const tunic = (x: number, c: number, trim: number) => {
    s.rows(x, 9, ['cccccctttccccccd', 'lccccccttcccccdd', 'lcccccctccccccdd', 'lccdcccttcccdcdd', '.dd.lccctcccd.dd', '....lcccttccd...', '....tttttttttt..', '....lcccctccd...', '....lcccctccdd..', '...lccccctcccd..', '...lccccctcccdd.', '...lcccccttccdd.', '...lccccccttcddd', '...tttttttttttt.'], { c, l: tint(c, 26), d: tint(c, -30), t: trim });
  };
  const cloth = (x: number, long: number, wide: number, c: number, stripe?: number) => {
    for (let j = 0; j < long; j++) for (let i = 0; i < wide; i++) {
      const fold = Math.sin(i * 0.9 + Math.sin(j / 6) * 1.2);
      s.put(x + i, 8 + j, stripe !== undefined && j > long - 5 && j < long - 2 ? stripe : tint(c, fold > 0.5 ? 14 : fold < -0.6 ? -20 : 0));
    }
    s.rect(x, 7 + long, wide, 1, tint(c, -40));
  };
  tunic(13, SKY, CREAM);
  cloth(31, 24, 11, CREAM, INDIGO);
  // Quần
  const p = hex('8a5a4a');
  s.rows(44, 8, ['tttttttt', 'lppppppd', 'lppppppd', 'lppdlppd', 'lppdlppd', 'lppdlppd', 'lppdlppd', 'lppdlppd', 'lpp..ppd', 'lpp..ppd', 'lpp..ppd', 'ddd..ddd'], { t: CREAM, p, l: tint(p, 24), d: tint(p, -28) });
  cloth(54, 19, 9, RED, GOLD);
  return s;
}

/** Bù nhìn giữa ruộng. */
export function scarecrow(): Stamp {
  const s = new Stamp(27, 35);
  s.rect(12, 12, 2, 23, WOOD_LIGHT);
  s.rect(13, 12, 1, 23, WOOD);
  s.rect(1, 14, 25, 2, WOOD_LIGHT);
  s.rect(1, 15, 25, 1, WOOD);
  const c = hex('9a6a5a');
  for (let y = 13; y < 26; y++) for (let x = 5; x < 22; x++) {
    const arm = y < 19;
    if (!arm && (x < 8 || x > 18)) continue;
    if (y > 23 && hash2(x, 1, 127) > 0.5) continue;
    if (arm && y > 16 && (x < 6 || x > 20)) continue;
    s.put(x, y, x === 13 ? CREAM : x < 10 ? tint(c, 18) : x > 16 ? tint(c, -24) : c);
  }
  s.rect(8, 20, 11, 1, BAMBOO);
  s.rows(9, 21, ['bbb', 'bbd', 'ddd'], { b: SKY, d: tint(SKY, -30) });
  for (const [x, dy] of [[0, 13], [1, 16], [25, 13], [26, 17], [24, 17]]) s.rect(x, dy, 1, 3, hex('e6c352'));
  s.rows(9, 5, ['.sssss.', 'sssssss', 'sksssks', 'sssssss', 'sskkksd', '.ssssd.', '..ssd..'], { s: hex('ead9b2'), d: hex('b89a68'), k: hex('4b3122') });
  s.rows(4, 0, ['.......lll.........', '.....llyyydd.......', '...llyyyyyyydd.....', '.llyyyyyyyyyyyydd..', 'lyyyyyyyyyyyyyyyydd', '.dddd.........ddd..'], { l: hex('c08a52'), y: hex('94602f'), d: hex('5a3a22') });
  return s;
}

/** Ba cái nong phơi thóc, ớt và nấm. Nằm phẳng. */
function trays(): Stamp {
  const s = new Stamp(60, 27);
  const tray = (cx: number, cy: number, r: number, c: number, dot: number) => {
    for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) {
      const far = Math.hypot(x / r, y / (r * 0.62));
      if (far > 1) continue;
      const rim = far > 0.84;
      s.put(cx + x, cy + y, rim ? (y < 0 ? BAMBOO_L : y > r * 0.35 ? BAMBOO_D : BAMBOO) : hash2(x + cx, y + cy, 128) > 0.62 ? dot : tint(c, y < -r * 0.3 ? -14 : 0));
    }
  };
  tray(14, 9, 13, hex('e6c352'), hex('f8e08a'));
  tray(44, 9, 12, hex('b83a2e'), hex('e0604a'));
  tray(30, 18, 12, hex('d8c4a0'), hex('8f6f4c'));
  return s;
}

/** Giàn bầu: khung tre, lá phủ, quả lủng lẳng. */
export function trellis(): Stamp {
  const s = new Stamp(54, 42);
  for (const x of [4, 25, 47]) {
    s.rect(x, 10, 3, 32, BAMBOO);
    s.rect(x, 10, 1, 32, BAMBOO_L);
    s.rect(x + 2, 10, 1, 32, BAMBOO_D);
  }
  for (const y of [15, 19]) s.rect(2, y, 50, 1, BAMBOO_D);
  for (let y = 0; y < 21; y++) for (let x = 0; x < 54; x++) {
    const n = hash2(x >> 1, y >> 1, 129);
    const edge = Math.min(x, 53 - x, y * 1.6) / 7 + (y < 14 ? 0.4 : (21 - y) / 14);
    if (n > edge) continue;
    const tone = n + (y / 21) * 0.5 + (x / 54) * 0.2;
    s.put(x, y, tone < 0.4 ? LEAF_L : tone < 0.95 ? LEAF : LEAF_D);
  }
  for (const [x, y] of [[10, 17], [18, 20], [33, 18], [41, 21]]) s.rows(x, y, ['.v..', '.g..', 'lgg.', 'lgg.', '.g..', 'lggd', 'lggd', 'gggd', '.dd.'], { v: LEAF_D, l: hex('d8eda0'), g: hex('a9cc6a'), d: hex('6f9a44') });
  for (const [x, y] of [[14, 6], [29, 3], [38, 10], [22, 12], [46, 8]]) s.rows(x, y, ['.w.', 'wyw', '.w.'], { w: hex('ffffff'), y: GOLD });
  return s;
}

const AWNING: Record<Goods, [string, string]> = { cloth: ['3f4f86', 'dfe6f0'], pots: ['b8863a', 'f3ecd6'], buns: ['a8483a', 'e8a04a'], greens: ['4a8a4f', 'e8efc8'], lanterns: ['7a4a8a', 'f0dcc0'] };

/** Sạp hàng mái vải; mỗi loại một màu mái và một kiểu bày hàng. */
export function stand(goods: Goods, w: number): Stamp {
  const h = 47;
  const s = new Stamp(w + 10, h);
  const cx = s.footX;
  const left = cx - w / 2;
  const [a, b] = AWNING[goods].map(hex);
  for (const x of [left + 1, left + w - 4]) {
    s.rect(x, 12, 3, h - 12, WOOD_LIGHT);
    s.rect(x, 12, 1, h - 12, WOOD_PALE);
    s.rect(x + 2, 12, 1, h - 12, WOOD);
  }
  s.rect(left + 4, 15, w - 8, 18, hex('5a4030'));
  // Mặt quầy
  s.rect(left - 1, 33, w + 2, 3, WOOD_PALE);
  s.rect(left - 1, 33, w + 2, 1, tint(WOOD_PALE, 22));
  s.rect(left, 36, w, 10, WOOD_LIGHT);
  for (let x = left + 6; x < left + w; x += 7) s.rect(x, 36, 1, 10, tint(WOOD_LIGHT, -30));
  s.rect(left, 36, w, 1, WOOD);
  s.rect(left, h - 1, w, 1, WOOD);
  if (goods === 'cloth') {
    [INDIGO, RED, hex('6fae8a'), GOLD, ROSE].forEach((c, i) => {
      const x = left + 6 + i * 8;
      s.rect(x, 17, 7, 14 - (i & 1) * 3, c);
      s.rect(x, 17, 1, 14 - (i & 1) * 3, tint(c, 28));
      s.rect(x + 5, 17, 2, 14 - (i & 1) * 3, tint(c, -28));
    });
    [SKY, CREAM, RED, hex('8a6fb0'), LEAF, GOLD].forEach((c, i) => s.rows(left + 2 + i * 8, 28, ['.ccccc.', 'lcccccd', 'lcwwccd', 'lcwwccd', '.ddddd.'], { c, l: tint(c, 28), d: tint(c, -32), w: tint(c, 44) }));
    s.rect(left + 32, 36, 12, 8, RED);
    s.rect(left + 32, 42, 12, 1, GOLD);
    s.rect(left + 42, 36, 2, 8, tint(RED, -28));
  } else if (goods === 'pots') {
    const jar = (x: number, y: number, c: number, big: boolean) => s.rows(x, y, big ? ['..ddddd..', '...ccc...', '.lccccd..', 'lcccccccd', 'lwccccccd', 'lwccccccd', 'lcccccccd', '.lcccccd.', '..ddddd..'] : ['.ddd.', '.lcd.', 'lcccd', 'lwccd', 'lcccd', '.ddd.'], { c, l: tint(c, 26), d: tint(c, -34), w: tint(c, 60) });
    s.rect(left + 4, 24, w - 8, 1, WOOD_PALE);
    [hex('6f97c9'), hex('d9e2ea'), hex('5f8f7a'), hex('b8704a'), hex('d9e2ea'), hex('6f97c9')].forEach((c, i) => jar(left + 6 + i * 7, 18, c, false));
    [hex('8a5a3a'), hex('4f7f8f'), hex('d9e2ea'), hex('8a5a3a')].forEach((c, i) => jar(left + 4 + i * 12, 25, c, true));
    jar(left - 4, h - 9, hex('7a4f34'), true);
  } else if (goods === 'buns') {
    for (const [x, layers] of [[left + 5, 3], [left + 20, 2], [left + 35, 3]] as const) {
      for (let k = 0; k < layers; k++) {
        const y = 29 - k * 4;
        s.rect(x, y, 13, 4, BAMBOO);
        s.rect(x, y, 13, 1, BAMBOO_L);
        s.rect(x, y + 3, 13, 1, BAMBOO_D);
      }
      const y = 29 - layers * 4;
      for (const i of [1, 5, 9]) s.rows(x + i, y + 1, ['www', 'wwp'], { w: hex('fffaf0'), p: hex('e0cdb0') });
      // Hơi nóng
      for (const [i, j] of [[3, -2], [4, -3], [3, -5], [8, -1], [9, -3], [8, -4]]) s.put(x + i, y + j, hex('d8cec4'));
    }
  } else if (goods === 'greens') {
    const bin = (x: number, c: number, kind: number) => {
      for (let j = 0; j < 4; j++) for (let i = 0; i < 11; i++) if (j > 0 || (i > 1 && i < 9)) s.put(x + i, 26 + j, hash2(x + (i >> 1), j >> kind, 130) > 0.5 ? tint(c, 22) : hash2(x + i, j, 131) > 0.7 ? tint(c, -28) : c);
      s.rect(x, 30, 11, 3, BAMBOO);
      s.rect(x, 30, 11, 1, BAMBOO_L);
      s.rect(x, 32, 11, 1, BAMBOO_D);
    };
    [LEAF, hex('d2604a'), hex('e8a04a'), hex('8a5fa0')].forEach((c, i) => bin(left + 3 + i * 12, c, i ? 0 : 1));
    for (const [x, c] of [[left + 10, 'e8efc8'], [left + 24, 'c06a50'], [left + 38, 'e8efc8']] as const) for (let k = 0; k < 3; k++) s.rows(x + (k & 1), 15 + k * 3, ['cc', 'cd'], { c: hex(c), d: tint(hex(c), -40) });
    // Hai sọt trước quầy
    for (const [x, c] of [[left + 3, 'e8a04a'], [left + 36, '6fae45']] as const) {
      for (let i = 1; i < 11; i++) s.rect(x + i, 37 + (i & 1), 1, 2, tint(hex(c), i % 3 ? 0 : 24));
      s.rect(x, 39, 12, 8, BAMBOO);
      s.rect(x, 39, 12, 1, BAMBOO_L);
      s.rect(x, 43, 12, 1, BAMBOO_D);
      s.rect(x + 10, 40, 2, 7, BAMBOO_D);
    }
  } else {
    const lamp = (x: number, y: number, c: number) => s.rows(x, y, ['..g..', '.ccc.', 'clfcd', 'clfcd', 'clfcd', '.ccc.', '..g..', '..g..'], { c, d: tint(c, -34), g: GOLD, l: LAMP, f: FLAME });
    [RED, hex('e8a04a'), RED, hex('6f97c9'), RED].forEach((c, i) => lamp(left + 5 + i * 9, 16 + (i & 1) * 2, c));
    [hex('e8a04a'), RED, hex('6fae8a')].forEach((c, i) => lamp(left + 8 + i * 15, 27, c));
  }
  // Mái vải dốc ra trước, diềm răng cưa
  for (let y = 0; y < 15; y++) {
    const half = w / 2 + Math.round(y * 0.3);
    for (let x = cx - half; x < cx + half; x++) {
      const u = x - cx + 120;
      if (y > 12 && (u % 8 === 0 || u % 8 === 7 || (y === 14 && (u % 8 === 1 || u % 8 === 6)))) continue;
      const c = Math.floor(u / 8) & 1 ? a : b;
      s.put(x, y, tint(c, y === 0 ? 28 : y < 4 ? 10 : y === 10 ? -34 : y > 10 ? -14 : u % 8 === 7 ? -10 : 0));
    }
  }
  return s;
}

/** Quán nước: dù giấy dầu lớn, bàn vuông, ấm chén, hai ghế dài. */
export function teaTable(): Stamp {
  const s = new Stamp(66, 58);
  const cx = s.footX;
  s.rect(cx - 1, 6, 3, 40, WOOD_LIGHT);
  s.rect(cx + 1, 6, 1, 40, WOOD);
  for (const x of [2, 51]) {
    s.rect(x, 46, 13, 3, WOOD_PALE);
    s.rect(x, 48, 13, 1, WOOD);
    s.rect(x + 2, 49, 2, 7, WOOD_LIGHT);
    s.rect(x + 9, 49, 2, 7, WOOD);
  }
  s.rect(cx - 14, 39, 29, 5, WOOD_PALE);
  s.rect(cx - 14, 39, 29, 1, tint(WOOD_PALE, 24));
  s.rect(cx - 14, 44, 29, 2, WOOD);
  for (const x of [cx - 13, cx + 11]) s.rect(x, 46, 3, 11, WOOD_LIGHT);
  s.rows(cx - 11, 33, ['...o...', '..aaa..', '.aaaaab', 'laaaaab', '.aaaab.', '..bbb..'], { o: GOLD, l: hex('8ac0ba'), a: hex('4a9a92'), b: hex('2f6f6a') });
  for (const x of [cx + 3, cx + 9]) s.rows(x, 38, ['wwww', '.wd.'], { w: hex('f3ecd6'), d: hex('c0b090') });
  // Dù: các nan toả từ đỉnh
  for (let y = 0; y < 17; y++) {
    const half = 2 + Math.sqrt(y / 16) * 30;
    for (let x = Math.ceil(-half); x <= half; x++) {
      const k = Math.floor(((x / half) * 0.5 + 0.5) * 8);
      if (y > 14 && Math.abs(((x / half) * 0.5 + 0.5) * 8 - k - 0.5) > (y === 15 ? 0.42 : 0.28)) continue;
      const c = y > 9 && y < 12 ? hex('a8483a') : k & 1 ? hex('d3a866') : hex('dcb678');
      const rib = Math.abs(((x / half) * 0.5 + 0.5) * 8 - Math.round(((x / half) * 0.5 + 0.5) * 8)) < 0.06;
      s.put(cx + x, y + 2, tint(c, (rib ? -46 : 0) + (x < -half * 0.3 ? 14 : x > half * 0.4 ? -20 : 0) + (y > 12 ? -12 : 0)));
    }
  }
  s.rect(cx - 1, 0, 3, 3, GOLD);
  return s;
}

/** Chiếu bày đồ cũ: gương, tượng, ngọc, sách. Nằm phẳng. */
function mat(): Stamp {
  const s = new Stamp(46, 24);
  for (let y = 0; y < 24; y++) for (let x = 0; x < 46; x++) s.put(x, y, x < 2 || x > 43 || y < 2 || y > 21 ? hex('8a3a34') : tint(hex('c9b27a'), (x >> 1) + (y >> 1) & 1 ? -12 : 0));
  s.rows(5, 4, ['.ggg.', 'gwwbg', 'gwbbg', 'gbbbg', '.ggg.', '..g..', '..g..'], { g: GOLD, w: hex('ffffff'), b: hex('9cc4dc') });
  s.rows(15, 4, ['bbbbbbb', 'bccccwb', 'bccccwb', 'bbbbbwb', 'bbbbbbb'], { b: INDIGO, c: tint(INDIGO, 30), w: CREAM });
  s.rows(27, 3, ['..j..', '.jjj.', '.jjk.', 'jjjkk', 'jjjkk', '.kkk.'], { j: hex('8fd0a8'), k: hex('4f9c74') });
  s.rows(36, 5, ['rrr', 'r.r', 'rrd', '.d.', '.d.'], { r: RED, d: tint(RED, -36) });
  s.rows(6, 15, ['.lll.', 'loodd', '.ddd.'], { l: STONE_LIGHT, o: STONE, d: STONE_DARK });
  s.rows(15, 13, ['.w.w.w.w.', 'w.w.w.w.w', '.........', '...ggg...', '..g.g.g..'], { w: hex('fffaf0'), g: GOLD });
  s.rows(28, 13, ['.....wwww', '....wbbw.', 'ooooobw..', 'ooooo....'], { w: hex('d0dae6'), b: hex('9ab0c8'), o: WOOD_LIGHT });
  return s;
}

const SHEETS: Partial<Record<GroundPatch['kind'], (w: number, h: number) => Stamp>> = {
  paddy: (w, h) => paddy(w, h, false),
  rice: (w, h) => paddy(w, h, true, 3),
  garden, trays, mat,
};
const sheets = new Map<string, Stamp>();

/** Hình nằm phẳng trên đất, vẽ sẵn cả mảng; không phải loại này thì là undefined. */
export function sheetOf({ kind, w, h }: GroundPatch): Stamp | undefined {
  const draw = SHEETS[kind];
  if (!draw) return undefined;
  const key = `${kind}|${w}|${h}`;
  let s = sheets.get(key);
  if (!s) sheets.set(key, (s = draw(w, h)));
  return s;
}

/** Bảng treo thưởng: hai cột đỏ, mái ngói nhỏ, mặt ván dán kín giấy, có tờ đóng triện son. */
export function noticeBoard(): Stamp {
  const s = new Stamp(54, 48);
  const cx = s.footX;
  const [post, postLit, postDark] = [hex('8f3a2c'), hex('b4503c'), hex('5f241c')];
  for (const x of [cx - 20, cx + 17]) {
    s.rect(x, 10, 4, 36, post);
    s.rect(x, 10, 1, 36, postLit);
    s.rect(x + 3, 10, 1, 36, postDark);
    s.rect(x - 1, 44, 6, 3, STONE);
    s.rect(x - 1, 44, 6, 1, STONE_LIGHT);
    s.rect(x - 1, 47, 6, 1, STONE_DARK);
  }
  s.rect(cx - 16, 13, 33, 24, WOOD_LIGHT);
  for (const y of [13, 21, 29]) s.rect(cx - 16, y, 33, 1, WOOD_PALE);
  for (const y of [20, 28, 36]) s.rect(cx - 16, y, 33, 1, WOOD);
  s.rect(cx - 16, 38, 33, 2, post);
  s.rect(cx - 16, 40, 33, 1, postDark);
  const [ink, paper, old, edge, seal] = ['6b5138', 'f6ecd0', 'e2cf9e', 'bfa877', 'd0402c'].map(hex);
  const sheet = (x: number, y: number, w: number, h: number, color: number, stamped: boolean) => {
    s.rect(x, y, w, h, color);
    s.rect(x + w - 1, y + 1, 1, h - 1, edge);
    s.rect(x, y + h - 1, w, 1, edge);
    for (let j = y + 2; j < y + h - 3; j += 2) s.rect(x + 2, j, w - 4 - ((j + x) % 3), 1, ink);
    if (stamped) s.rect(x + w - 4, y + h - 4, 2, 2, seal);
    s.put(x + (w >> 1), y, STONE_DARK);
  };
  sheet(cx - 14, 16, 9, 12, paper, true);
  sheet(cx - 3, 15, 10, 15, paper, true);
  sheet(cx + 9, 17, 7, 9, old, false);
  sheet(cx - 12, 29, 7, 7, old, false);
  sheet(cx + 7, 27, 8, 9, paper, true);
  roof(s, cx, 11, 22, 7, ROOF.slate);
  return s;
}

/** Ghế dài trên khán đài: mặt ván phủ vải đỏ, chân gỗ. */
export function bench(w: number): Stamp {
  const s = new Stamp(w, 11);
  for (const x of [3, (w >> 1) - 2, w - 7]) {
    s.rect(x, 5, 4, 6, WOOD);
    s.rect(x, 5, 1, 6, WOOD_LIGHT);
  }
  s.rect(0, 0, w, 4, WOOD_PALE);
  s.rect(0, 4, w, 2, WOOD_LIGHT);
  s.rect(0, 6, w, 1, WOOD);
  const cloth = hex('a8483a');
  for (let x = 6; x < w - 6; x++) for (let y = 0; y < 4; y++) s.put(x, y, tint(cloth, y === 0 ? 26 : (x >> 2) & 1 ? -8 : 0));
  for (const x of [6, w - 7]) s.rect(x, 0, 1, 4, GOLD);
  return s;
}

/** Trống trận: mặt da quay ra ngoài, tang đỏ đinh vàng, gác trên giá gỗ. */
export function drum(): Stamp {
  const s = new Stamp(46, 46);
  const cx = s.footX;
  for (const side of [-1, 1]) {
    for (let y = 4; y < 46; y++) s.rect(cx + side * 19 - 2, y, 4, 1, y < 7 ? GOLD : WOOD_LIGHT);
    s.rect(cx + side * 19 + 1, 7, 1, 39, WOOD);
    s.rect(cx + side * 19 - 4, 43, 8, 3, WOOD);
  }
  s.rect(cx - 21, 8, 42, 3, WOOD_LIGHT);
  s.rect(cx - 21, 10, 42, 1, WOOD);
  s.rect(cx - 19, 36, 38, 3, WOOD_LIGHT);
  s.rect(cx - 19, 38, 38, 1, WOOD);
  for (let y = -14; y <= 14; y++) {
    for (let x = -16; x <= 16; x++) {
      const d = Math.hypot(x, y * 1.12);
      if (d > 16) continue;
      const stud = d > 12.4 && Math.abs(Math.sin(Math.atan2(y, x) * 7)) > 0.93;
      const c = d > 15 ? hex('5f241c') : d > 12 ? (stud ? GOLD : hex('a8483a')) : tint(hex('efe0b8'), Math.round(-(x + y) * 0.9) - (d > 10.6 ? 16 : 0));
      s.put(cx + x, 23 + y, c);
    }
  }
  s.rows(cx - 4, 19, ['...rr...', '.rr..rr.', 'r..rr..r', 'r..rr..r', '.rr..rr.', '...rr...'], { r: hex('b4503c') });
  return s;
}

/** Đá truyền tống: bệ đá ba bậc, trên là tinh thể ngọc lơ lửng, bốn mảnh vỡ bay quanh. */
export function waystone(): Stamp {
  const s = new Stamp(32, 50);
  const cx = s.footX;
  const jade = ['f2fffb', '8cf2e0', '4fb8ac', '2f6f6a'].map(hex);
  for (const [y, half, tall] of [[45, 12, 5], [41, 9, 4], [37, 6, 4]]) {
    s.rect(cx - half, y, half * 2 + 1, tall, STONE);
    s.rect(cx - half, y, half * 2 + 1, 1, STONE_LIGHT);
    s.rect(cx - half, y, 2, tall, STONE_LIGHT);
    s.rect(cx + half - 2, y + 1, 3, tall - 1, STONE_DARK);
    s.rect(cx - half, y + tall - 1, half * 2 + 1, 1, STONE_DARK);
  }
  // Phù văn khắc trên bệ
  for (const x of [-7, -2, 3, 7]) s.rect(cx + x, 47, 2, 2, jade[1]);
  s.rect(cx - 2, 36, 5, 1, jade[2]);
  // Tinh thể: hai hình chóp úp vào nhau
  for (let j = 0; j < 26; j++) {
    const half = Math.round(j < 10 ? j * 0.65 : (26 - j) * 0.42);
    for (let i = -half; i <= half; i++) s.put(cx + i, 7 + j, i < -half * 0.45 ? jade[0] : i < half * 0.2 ? jade[1] : i < half * 0.75 ? jade[2] : jade[3]);
  }
  s.rect(cx - 1, 11, 1, 14, jade[0]);
  for (const [x, y] of [[-11, 14], [10, 10], [-9, 27], [11, 24]]) s.rows(cx + x, y, ['.a.', 'abc', '.c.'], { a: jade[0], b: jade[1], c: jade[2] });
  return s;
}

/** Cửa động phủ: vách đá phủ rêu, khung cửa đá chạm, hai cánh gỗ đỏ, biển vàng và mái ngói nhỏ. */
export function abode(): Stamp {
  const [w, h] = [122, 82];
  const s = new Stamp(w, h);
  const cx = w >> 1;
  const top = (x: number) => {
    const u = (x - cx) / (w / 2 - 1);
    return Math.abs(u) >= 1 ? h : Math.round(h - 1 - (h - 4) * (1 - Math.abs(u) ** 3) ** 0.6 + Math.sin(x / 7) * 3 + hash2(x >> 3, 5, 131) * 6);
  };
  for (let x = 0; x < w; x++) for (let y = Math.max(0, top(x)); y < h; y++) {
    const side = (x - cx) / (w / 2);
    const facet = hash2((x + (y >> 1)) >> 3, (y + (x >> 2)) >> 3, 132);
    let c = tint(side < -0.45 ? hex('a3a5a2') : side < 0.25 ? hex('898b8a') : side < 0.65 ? hex('6f7274') : hex('595c60'), facet > 0.72 ? 14 : facet < 0.24 ? -16 : 0);
    if (y > h - 5) c = tint(c, -24);
    const depth = y - top(x);
    if (depth < 7 + hash2(x >> 2, 6, 133) * 9) c = tint(hex('6f9a50'), (depth < 2 ? 22 : 0) - (side > 0.3 ? 20 : 0) - (hash2(x, y >> 1, 134) > 0.75 ? 14 : 0));
    s.put(x, y, c);
  }
  // Khung cửa vòm
  const inArch = (x: number, y: number, half: number, peak: number) => Math.abs(x - cx) <= half && y >= peak + half - Math.sqrt(Math.max(0, half * half - (x - cx) ** 2));
  for (let y = 24; y < h; y++) for (let x = cx - 26; x <= cx + 26; x++) {
    if (!inArch(x, y, 24, 28)) continue;
    const frame = !inArch(x, y, 18, 35);
    if (frame) {
      const joint = y % 9 === 0 || (Math.abs(x - cx) < 12 && (x - cx + 60) % 8 === 0);
      s.put(x, y, joint ? STONE_DARK : x < cx - 20 ? STONE_LIGHT : x > cx + 20 ? STONE_DARK : STONE);
    } else {
      // Hai cánh gỗ đỏ, đinh đồng
      const u = Math.abs(x - cx);
      const c = u < 1 ? hex('3a1a14') : u % 6 === 5 ? hex('7a2c22') : x < cx ? hex('b0483a') : hex('98392e');
      s.put(x, y, !inArch(x, y, 18, 37) ? hex('3a1a14') : c);
    }
  }
  for (const side of [-1, 1]) {
    for (const y of [52, 62, 72]) for (const u of [6, 13]) s.put(cx + side * u, y, GOLD);
    s.rows(cx + side * 3 - 1, 62, ['.g.', 'g.g', '.g.'], { g: GOLD });
  }
  // Biển và mái che
  roof(s, cx, 27, 30, 9, ROOF.teal);
  s.rect(cx - 15, 28, 31, 9, WOOD);
  s.rect(cx - 14, 29, 29, 7, hex('2f6f6a'));
  for (const x of [-9, -1, 7]) s.rows(cx + x - 1, 30, ['#.##', '####', '.#.#', '##.#'], { '#': GOLD });
  // Bậc cửa, dây leo
  s.rect(cx - 27, h - 4, 55, 4, STONE);
  s.rect(cx - 27, h - 4, 55, 1, STONE_LIGHT);
  s.rect(cx - 27, h - 1, 55, 1, STONE_DARK);
  for (const [x, long] of [[-42, 30], [-36, 18], [35, 24], [42, 14]]) for (let j = 0; j < long; j++) {
    const px = cx + x + Math.round(Math.sin(j / 3 + x));
    s.put(px, 22 + j, j % 4 < 2 ? LEAF : LEAF_D);
    if (j % 4 === 1) s.put(px + (j % 8 < 4 ? 1 : -1), 22 + j, LEAF_L);
  }
  return s;
}
