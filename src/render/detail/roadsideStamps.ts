/** Cảnh ven đường khi xem gần: cột chỉ đường, miếu, đình nghỉ chân, xe hỏng, lửa trại, lan can cầu. */
import { hash2 } from '../../world/noise.ts';
import { FLAME, GOLD, LAMP, PLASTER, RED, ROOF, roof, STONE, STONE_DARK, STONE_LIGHT, WOOD, WOOD_LIGHT, WOOD_PALE } from './buildingParts.ts';
import { hex, Stamp, tint } from './stamp.ts';

const MOSS = hex('5d7a4a');
const INK = hex('3a2618');

/** Cột chỉ đường: hai mũi tên gỗ chỉ hai phía, chân kè đá. */
export function signpost(): Stamp {
  const s = new Stamp(35, 34);
  const cx = s.footX;
  s.rect(cx - 1, 3, 3, 30, WOOD_LIGHT);
  s.rect(cx - 1, 3, 1, 30, WOOD_PALE);
  s.rect(cx + 1, 3, 1, 30, WOOD);
  s.rect(cx - 2, 1, 5, 2, WOOD);
  s.rect(cx - 1, 0, 3, 1, WOOD_LIGHT);
  const arm = (y: number, dir: 1 | -1, long: number, tone: number) => {
    for (let k = -3; k < long; k++) {
      const tip = Math.max(0, k - long + 4);
      for (let j = tip; j < 8 - tip; j++) {
        const c = j === tip ? tint(WOOD_PALE, 22 + tone) : j === 7 - tip ? WOOD : tint(WOOD_PALE, tone - (j === 4 && k % 5 ? 8 : 0));
        s.put(cx + dir * k, y + j, c);
      }
    }
    // Ba chữ khắc sẫm
    for (const k of [3, 7, 11]) {
      if (k + 3 > long - 2) continue;
      const x = cx + dir * k + (dir < 0 ? -2 : 0);
      s.rows(x, y + 2, k === 7 ? ['###', '.#.', '###', '#.#'] : ['#.#', '###', '.#.', '###'], { '#': INK });
    }
  };
  arm(6, 1, 17, 0);
  arm(16, -1, 16, -12);
  s.rows(cx - 6, 29, ['...ll..ll...', '.lssd.lsssd.', 'lsssdlssssdd', 'dssddddsdddd', '.d..d..d.dd.'], { l: STONE_LIGHT, s: STONE, d: STONE_DARK });
  s.put(cx - 5, 30, MOSS);
  s.put(cx + 3, 31, MOSS);
  return s;
}

/** Miếu thổ địa cao hơn đầu người một chút, trong có tượng và đèn, trước cửa cắm hương. */
export function shrine(): Stamp {
  const w = 26;
  const s = new Stamp(w + 22, 47);
  const cx = s.footX;
  const left = cx - w / 2;
  // Bệ đá hai cấp
  s.rect(left - 4, 41, w + 8, 6, STONE);
  s.rect(left - 4, 41, w + 8, 1, STONE_LIGHT);
  s.rect(left - 4, 46, w + 8, 1, STONE_DARK);
  s.rect(left - 1, 37, w + 2, 4, STONE);
  s.rect(left - 1, 37, w + 2, 1, STONE_LIGHT);
  for (let x = left + 3; x < left + w + 4; x += 8) s.rect(x, 42, 1, 4, STONE_DARK);
  s.rect(left - 4, 44, 3, 2, MOSS);
  s.rect(left + w - 1, 45, 4, 1, MOSS);
  // Thân miếu
  s.rect(left, 17, w, 20, PLASTER);
  s.rect(left + w - 5, 17, 5, 20, tint(PLASTER, -22));
  s.rect(left, 17, w, 4, tint(PLASTER, -58));
  for (const x of [left, left + w - 3]) {
    s.rect(x, 17, 3, 20, RED);
    s.rect(x, 21, 1, 16, tint(RED, 28));
    s.rect(x + 2, 17, 1, 20, tint(RED, -36));
  }
  // Khám thờ: nền tối, tượng nhỏ, hai ngọn đèn
  s.rect(cx - 8, 21, 16, 16, WOOD);
  s.rect(cx - 7, 22, 14, 15, hex('5a2a22'));
  s.rows(cx - 4, 24, ['..www...', '..sss...', '.wwwww..', '.ggwgg..', 'ggggggg.', 'ggogogg.', '.ggggg..'], { w: hex('f3ecd6'), s: hex('f3c9a0'), g: hex('c9963a'), o: GOLD });
  s.rect(cx - 7, 31, 14, 2, tint(RED, -10));
  s.rect(cx - 7, 33, 14, 4, hex('8a3a2c'));
  for (const x of [cx - 6, cx + 4]) {
    s.rect(x, 28, 2, 3, LAMP);
    s.put(x, 27, FLAME);
  }
  // Hai dải giấy đỏ và biển ngang
  s.rect(cx - 8, 18, 16, 3, WOOD);
  s.rect(cx - 7, 19, 14, 1, GOLD);
  roof(s, cx, 17, w / 2 + 5, 13, ROOF.red);
  // Lư hương
  s.rect(cx - 4, 41, 8, 4, hex('8a6a3a'));
  s.rect(cx - 5, 40, 10, 1, hex('c9963a'));
  s.rect(cx + 2, 41, 2, 4, hex('5f4722'));
  for (const [x, h] of [[-3, 5], [0, 7], [2, 5]]) {
    s.rect(cx + x, 40 - h, 1, h, hex('b98352'));
    s.put(cx + x, 39 - h, hex('ff7a26'));
  }
  return s;
}

/** Đình nghỉ chân: bốn cột gỗ mộc, ghế dài, bàn đá, treo một ngọn đèn. */
export function restHouse(w: number, d: number): Stamp {
  const s = new Stamp(w + 30, d + 50);
  const cx = s.footX;
  const left = cx - w / 2;
  const back = s.height - d;
  // Sàn lát gỗ kê trên đá
  for (let y = back; y < s.height - 4; y++) for (let x = left - 2; x < left + w + 2; x++) s.put(x, y, tint(hex('a87a50'), y % 5 === 4 ? -34 : (x + Math.floor(y / 5) * 23) % 31 === 0 ? -34 : Math.floor(hash2((x + Math.floor(y / 5) * 23) / 31 | 0, y / 5 | 0, 71) * 14) - 7));
  s.rect(left - 2, back, w + 4, 6, tint(hex('a87a50'), -46));
  s.rect(left - 2, s.height - 4, w + 4, 4, STONE);
  s.rect(left - 2, s.height - 4, w + 4, 1, STONE_LIGHT);
  s.rect(left - 2, s.height - 1, w + 4, 1, STONE_DARK);
  for (let x = left + 7; x < left + w; x += 11) s.rect(x, s.height - 3, 1, 2, STONE_DARK);
  const post = (x: number, bottom: number) => {
    s.rect(x, 24, 4, bottom - 24, WOOD_LIGHT);
    s.rect(x, 24, 1, bottom - 24, WOOD_PALE);
    s.rect(x + 3, 24, 1, bottom - 24, WOOD);
    s.rect(x - 1, bottom - 2, 6, 2, STONE);
  };
  post(left + 5, back + 5);
  post(left + w - 9, back + 5);
  // Lan can và ghế dài phía sau
  s.rect(left + 9, back - 9, w - 18, 2, WOOD_LIGHT);
  s.rect(left + 9, back - 9, w - 18, 1, WOOD_PALE);
  for (let x = left + 13; x < left + w - 12; x += 5) s.rect(x, back - 7, 1, 7, WOOD);
  s.rect(left + 9, back, w - 18, 3, WOOD_PALE);
  s.rect(left + 9, back + 3, w - 18, 3, WOOD_LIGHT);
  for (const x of [left + 12, cx - 1, left + w - 15]) s.rect(x, back + 6, 2, 3, WOOD);
  // Bàn đá, ấm trà, hai đôn
  s.rect(cx - 3, back + 17, 6, 6, STONE_DARK);
  s.rect(cx - 10, back + 13, 20, 4, STONE);
  s.rect(cx - 9, back + 12, 18, 2, STONE_LIGHT);
  s.rect(cx - 10, back + 16, 20, 1, STONE_DARK);
  s.rows(cx - 6, back + 8, ['..o...', '.aaa.b', 'aaaaab', 'aaaab.', '.bbb..'], { o: GOLD, a: hex('4a9a92'), b: hex('2f6f6a') });
  s.rect(cx + 3, back + 11, 3, 2, hex('f3ecd6'));
  for (const x of [cx - 21, cx + 14]) {
    s.rect(x, back + 14, 8, 8, STONE);
    s.rect(x, back + 14, 8, 2, STONE_LIGHT);
    s.rect(x + 6, back + 16, 2, 6, STONE_DARK);
  }
  // Đèn lồng treo giữa
  s.rect(cx, 24, 1, 5, WOOD);
  s.rows(cx - 3, 29, ['.ggggg.', 'rllllrd', 'rlffldd', 'rlffldd', 'rlllldd', '.ggggg.', '...r...'], { g: GOLD, r: RED, d: tint(RED, -36), l: LAMP, f: FLAME });
  post(left, s.height - 2);
  post(left + w - 4, s.height - 2);
  s.rect(left, 24, w, 3, WOOD);
  s.rect(left, 24, w, 1, WOOD_LIGHT);
  for (const [x, dir] of [[left + 4, 1], [left + w - 5, -1]]) for (let k = 0; k < 5; k++) s.rect(x + dir * k, 27, 1, 5 - k, WOOD);
  roof(s, cx, 25, w / 2 + 9, 20, ROOF.brown);
  s.rect(cx - 2, 0, 5, 4, STONE);
  s.rect(cx - 1, 0, 2, 2, STONE_LIGHT);
  return s;
}

/** Một bánh xe gỗ; squash dưới 1 là nằm nghiêng. */
function wheel(s: Stamp, cx: number, cy: number, r: number, squash: number, broken: boolean): void {
  for (let y = -r; y <= r; y++) {
    for (let x = -r; x <= r; x++) {
      const v = y / squash;
      const far = Math.hypot(x, v);
      if (far > r + 0.3) continue;
      const angle = Math.atan2(v, x);
      if (broken && angle > -1.2 && angle < -0.15) continue;
      const rim = far > r - 2;
      const spoke = Math.abs(Math.sin(angle * 4)) < 1.5 / Math.max(2.4, far);
      if (rim) s.put(cx + x, cy + y, x + y < -r * 0.4 ? WOOD_PALE : x + y > r * 0.6 ? WOOD : WOOD_LIGHT);
      else if (far < 1.8) s.put(cx + x, cy + y, GOLD);
      else if (spoke) s.put(cx + x, cy + y, WOOD_LIGHT);
    }
  }
}

/** Xe hàng gãy bánh, nghiêng về bên phải, hàng đổ ra đất. */
export function cart(): Stamp {
  const s = new Stamp(88, 42, 40);
  // Hai càng xe gác xuống đất phía trái
  for (let k = 0; k < 24; k++) {
    const y = 34 - Math.round(k * 0.42);
    s.rect(2 + k, y, 1, 2, k & 1 ? WOOD_LIGHT : WOOD_PALE);
    s.put(2 + k, y + 2, WOOD);
  }
  wheel(s, 32, 28, 10, 1, false);
  // Thùng xe chúc xuống bên phải
  for (let x = 20; x < 58; x++) {
    const drop = Math.round((x - 20) * 0.27);
    for (let j = 0; j < 12; j++) {
      const plank = j % 4 === 3;
      s.put(x, 13 + drop + j, j === 0 ? tint(WOOD_PALE, 16) : j === 11 ? WOOD : plank ? tint(WOOD_LIGHT, -30) : x > 48 ? tint(WOOD_LIGHT, -14) : WOOD_LIGHT);
    }
    if ((x - 22) % 11 < 2) for (let j = -3; j < 12; j++) s.put(x, 13 + drop + j, (x - 22) % 11 ? WOOD : WOOD_PALE);
  }
  // Bao hàng còn trên xe
  const sack = (x: number, y: number, c: number) =>
    s.rows(x, y, ['...tt....', '...kk....', '..lmmm...', '.llmmmd..', 'llmmmmmd.', 'lmmmmmdd.', 'lmmmmmdd.', '.mmmddd..'], { t: tint(c, 20), k: RED, l: tint(c, 26), m: c, d: tint(c, -34) });
  sack(24, 6, hex('c9b27a'));
  sack(33, 9, hex('b89a68'));
  // Thùng gỗ rơi, vải và quả lăn ra
  s.rect(72, 24, 13, 13, WOOD_LIGHT);
  s.rect(72, 24, 13, 3, WOOD_PALE);
  s.rect(72, 27, 13, 1, WOOD);
  s.rect(72, 36, 13, 1, WOOD);
  s.rect(84, 26, 1, 11, WOOD);
  for (let k = 0; k < 8; k++) { s.put(74 + k, 28 + k, WOOD); s.put(81 - k, 28 + k, WOOD); }
  wheel(s, 57, 36, 10, 0.5, true);
  for (const [x, y] of [[69, 35], [74, 39], [80, 38], [43, 39]]) {
    s.rect(x, y, 2, 2, hex('d2604a'));
    s.put(x, y, hex('f08a6a'));
  }
  return s;
}

/** Lửa trại đang cháy. */
export const campfire = () => hearth(true);
/** Đống tro nguội người ta bỏ lại. */
export const ashes = () => hearth(false);

/** Vòng đá, củi bắt chéo, giữa là lửa hoặc tro. */
function hearth(lit: boolean): Stamp {
  const s = new Stamp(25, 27);
  const cx = s.footX;
  for (let y = 16; y < 27; y++) for (let x = -11; x <= 11; x++) if ((x / 11.4) ** 2 + ((y - 21.5) / 5.4) ** 2 <= 1) s.put(cx + x, y, hash2(x + 20, y, 72) > 0.7 ? hex('4b433f') : hex('38322f'));
  const stone = (x: number, y: number, k: number) => s.rows(cx + x - 2, y - 2, k & 1 ? ['.ll.', 'lssd', 'ssdd'] : ['lls.', 'lssd', '.sdd'], { l: STONE_LIGHT, s: STONE, d: STONE_DARK });
  [[-5, 17], [0, 16], [5, 17], [-9, 20], [9, 20]].forEach(([x, y], k) => stone(x, y, k));
  const log = (x0: number, y0: number, x1: number, y1: number) => {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
    for (let k = 0; k <= n; k++) {
      const x = Math.round(cx + x0 + ((x1 - x0) * k) / n);
      const y = Math.round(y0 + ((y1 - y0) * k) / n);
      const burnt = !lit || Math.abs(k - n / 2) < n * 0.22;
      s.rect(x, y, 2, 1, burnt ? hex('2a2220') : WOOD_PALE);
      s.rect(x, y + 1, 2, 1, burnt ? hex('1c1716') : WOOD);
    }
  };
  log(-7, 23, 6, 17);
  log(7, 23, -7, 18);
  if (lit) {
    s.rows(cx - 6, 2, [
      '.....r.......',
      '.....rr......',
      '..r..oro.....',
      '.....oor..r..',
      '...r.ooor....',
      '...roooorr...',
      '..rroyooor...',
      '..rooyyoor.r.',
      '.rrooyyoorr..',
      '.rooyyyyoor..',
      '.rooyyyyoorr.',
      'rrooyffyooor.',
      'rooyyffyyoor.',
      'rooyffffyoor.',
      '.rooyffyyor..',
      '..rooyyoor...',
    ], { r: hex('d2604a'), o: hex('ff9a3a'), y: LAMP, f: FLAME });
  } else {
    s.rows(cx - 4, 18, ['..gg.g..', '.gwgggg.', 'ggggwggg'], { g: hex('8d8783'), w: hex('b9b3ad') });
  }
  [[-7, 24], [-2, 26], [3, 26], [8, 24]].forEach(([x, y], k) => stone(x, y, k + 1));
  return s;
}

/** Khúc gỗ làm ghế ngồi bên lửa. */
export function logSeat(): Stamp {
  const s = new Stamp(24, 10);
  for (let x = 2; x < 21; x++) for (let y = 1; y < 9; y++) s.put(x, y, tint(hex('6b4a34'), y < 3 ? 34 : y > 6 ? -26 : (x * 3 + y) % 7 === 0 ? -14 : 0));
  s.rows(17, 0, ['.wwww.', 'wpppkw', 'wpkkpw', 'wpkppw', 'wpkppw', 'wpkkpw', 'wppppw', 'wpppww', '.wwww.'], { w: WOOD, p: WOOD_PALE, k: WOOD_LIGHT });
  s.rect(5, 1, 4, 1, MOSS);
  s.rect(6, 2, 2, 1, MOSS);
  return s;
}

/** Một nhịp lan can cầu, từ cọc này tới cọc kia, lệch (dx, dy). Chân nằm ở đầu thấp hơn. */
export function railing(dx: number, dy: number): Stamp {
  const TALL = 10;
  const [w, h] = [Math.abs(dx) + 5, Math.abs(dy) + TALL + 1];
  const x0 = dx < 0 ? w - 3 : 2;
  const y0 = dy < 0 ? h - 1 : h - 1 - dy;
  const s = new Stamp(w, h, x0);
  const n = Math.max(Math.abs(dx), Math.abs(dy), 1);
  for (let k = 0; k <= n; k++) {
    const x = Math.round(x0 + (dx * k) / n);
    const y = Math.round(y0 + (dy * k) / n);
    s.put(x, y - 7, tint(WOOD_PALE, 12));
    s.put(x, y - 6, WOOD_LIGHT);
    s.put(x, y - 3, WOOD_LIGHT);
  }
  for (const [x, y] of [[x0, y0], [x0 + dx, y0 + dy]]) {
    s.rect(x - 1, y - TALL + 1, 3, TALL, WOOD_LIGHT);
    s.rect(x - 1, y - TALL + 1, 1, TALL, WOOD_PALE);
    s.rect(x + 1, y - TALL + 1, 1, TALL, WOOD);
    s.rect(x - 1, y - TALL, 3, 1, RED);
  }
  return s;
}
