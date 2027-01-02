/** Trấn Thành Thạch Khôi: tượng tướng canh thành ghép từ khối đá sa thạch, ngực có trận nhãn; và trụ trận nó dựng lên. */
import { Art, ell, far, hex, INK, poly, POSES, ramp, rnd, tube, type Drawing, type Ramp } from './brush.ts';

const stone = ramp('b39a72', 'fff6dc', '3a3458');
const slate = ramp('7d6f66', 'fff0dc', '2a2648');
const brass = ramp('c98f3a');
const moss = ramp('6d8a4a');
const rune = ['ffffff', 'c8fff4', '5ef0dc', '2ab0b0', '1a6a80'].map(hex);
const socket = [stone[4], stone[4], stone[4], stone[4], INK];
const plume = [hex('c9513d'), hex('a83a3a')];

/** Khối đá vát góc: mép trên và trái sáng, mép dưới và phải tối, mặt lấm tấm rỗ. */
function block(a: Art, colors: Ramp, x: number, y: number, w: number, tall: number, cut: number, seed: number): void {
  const right = x + w;
  const bottom = y + tall;
  const corners: [number, number][] = [[x + cut, y], [right - cut, y], [right, y + cut], [right, bottom - cut], [right - cut, bottom], [x + cut, bottom], [x, bottom - cut], [x, y + cut]];
  a.part(colors, [poly(corners)], {
    skin: (px, py) => {
      const u = (px - x) / w;
      const v = (py - y) / tall;
      const face = v < 0.16 || u < 0.09 ? 0.42 : v > 0.84 || u > 0.88 ? -0.55 : u > 0.62 ? -0.26 : 0;
      return face + (rnd(Math.floor(px / 2), Math.floor(py / 2), seed) < 0.09 ? -0.3 : rnd(px, py, seed) > 0.96 ? 0.3 : 0);
    },
  });
}

function crack(a: Art, points: [number, number][]): void {
  for (let i = 0; i < points.length - 1; i++) a.line(...points[i], ...points[i + 1], stone[4]);
}

/** Sụp thành đống đá, trận nhãn tắt. */
function heap(a: Art, g: number): void {
  block(a, far(slate), 12, g - 13, 20, 13, 3, 2);
  block(a, far(stone), 66, g - 12, 22, 12, 3, 3);
  block(a, stone, 28, g - 22, 38, 22, 4, 4);
  crack(a, [[40, g - 22], [44, g - 14], [38, g - 8], [42, g]]);
  block(a, slate, 6, g - 8, 15, 8, 2, 5);
  block(a, stone, 60, g - 17, 21, 17, 3, 6);
  a.part(brass, [ell(47, g - 11, 5.6)]);
  a.part(slate, [ell(47, g - 11, 3.8)], { soft: true });
  a.line(65, g - 9, 69, g - 9, stone[4]);
  a.line(73, g - 9, 77, g - 9, stone[4]);
  block(a, slate, 80, g - 7, 13, 7, 2, 7);
  block(a, stone, 20, g - 6, 10, 6, 2, 8);
  for (const [x, y] of [[2, 2], [95, 3], [98, 1], [34, 25], [52, 24]]) block(a, slate, x, g - y, 3, 3, 1, x);
}

function paint(a: Art, k: number, g: number): void {
  if (k === 6) return heap(a, g);
  /** Lấy đà thì giơ hai tay qua đầu, ra đòn thì nện tay gần xuống trước mặt. */
  const raised = k === 4;
  const slam = k === 5;
  const stride = k === 1 ? 1 : k === 3 ? -1 : 0;
  const bob = k === 2 ? 1 : 0;
  const cx = 48 + (slam ? 5 : raised ? -2 : 0);
  /** Mép trên của ngực. */
  const top = g - 58 - bob + (slam ? 6 : 0);

  const arm = (away: boolean) => {
    const rock = away ? far(stone) : stone;
    const joint = away ? far(slate) : slate;
    const x = cx + (away ? 24 : -24);
    let elbow: [number, number];
    let fist: [number, number];
    if (raised) {
      elbow = [x + (away ? 4 : -5), top + 2];
      fist = [x + (away ? 0 : 1), top - 15];
    } else if (slam) {
      elbow = [x + (away ? 11 : 20), top + 20];
      fist = [x + (away ? 20 : 47), g - 9 - (away ? 3 : 0)];
    } else {
      elbow = [x + (away ? 2 : -3), top + 23];
      fist = [x + (away ? 3 : -1) + stride * (away ? -3 : 3), top + 38];
    }
    a.part(joint, [tube([[x, top + 9, 4.4], [...elbow, 4.4], [...fist, 4]])]);
    block(a, rock, elbow[0] - 6, elbow[1] - 6, 13, 13, 3, away ? 21 : 22);
    block(a, rock, fist[0] - 8, fist[1] - 7, 17, 15, 3, away ? 23 : 24);
    for (const d of [-3, 1, 5]) a.line(fist[0] + d, fist[1] + 1, fist[0] + d, fist[1] + 7, rock[4]);
    block(a, rock, x - 10, top - 1, 20, 17, 5, away ? 25 : 26);
    if (!away) a.dots([[-1, 4], [0, 4], [-3, 6], [2, 6], [-3, 7], [2, 7], [-1, 9], [0, 9]].map(([dx, dy]): [number, number] => [x + dx, top + dy]), rune[2]);
  };

  const leg = (away: boolean) => {
    const rock = away ? far(stone) : stone;
    const x = cx + (away ? 9 : -11);
    const step = stride * (away ? -4 : 4);
    const up = step > 0 ? 3 : 0;
    a.part(away ? far(slate) : slate, [tube([[x, g - 25, 6], [x + step, g - 12 - up, 5]])]);
    block(a, rock, x - 8 + step, g - 13 - up, 18, 13, 3, away ? 31 : 32);
    block(a, rock, x - 6 + step * 0.5, g - 22 - up * 0.6, 13, 8, 2, away ? 33 : 34);
  };

  arm(true);
  leg(true);
  leg(false);
  block(a, slate, cx - 14, g - 32 - bob, 28, 10, 3, 41);
  block(a, brass, cx - 15, g - 34 - bob, 30, 5, 1, 42);
  block(a, stone, cx - 21, top, 42, 27, 6, 43);
  crack(a, [[cx - 14, top], [cx - 11, top + 7], [cx - 16, top + 12], [cx - 13, top + 19]]);
  crack(a, [[cx + 14, top + 26], [cx + 11, top + 20], [cx + 15, top + 15]]);
  a.part(moss, [ell(cx - 15, top + 1.6, 6, 2, 0, 9), ell(cx + 12, top + 1, 4, 1.5, 0, 7)], { soft: true });
  // Trận nhãn giữa ngực, sáng bừng lúc ra đòn.
  a.part(brass, [ell(cx + 2, top + 14, 8.4)]);
  a.part(slate, [ell(cx + 2, top + 14, 6.6)], { soft: true, lift: -0.5 });
  a.part(rune, [ell(cx + 2, top + 14, raised || slam ? 5 : 3.8)], { soft: true, lift: 0.2 });
  for (const [dx, dy] of [[0, -7], [0, 7], [-7, 0], [7, 0]]) a.put(cx + 2 + dx, top + 14 + dy, rune[2]);

  const hx = cx + 4;
  const hy = top - 17 + (slam ? 5 : 0);
  block(a, slate, hx - 7, hy + 14, 14, 6, 1, 51);
  block(a, stone, hx - 11, hy, 23, 17, 4, 52);
  block(a, slate, hx - 12, hy - 3, 25, 8, 3, 53);
  a.part(brass, [poly([[hx - 1, hy - 1], [hx + 2, hy - 9], [hx + 5, hy - 1]])]);
  a.line(hx + 2, hy - 9, hx - 4, hy - 13, plume[0]);
  a.line(hx + 2, hy - 8, hx - 5, hy - 11, plume[1]);
  a.line(hx - 12, hy + 4, hx + 12, hy + 4, brass[2]);
  for (const [d, slant] of [[-5, 1], [6, -1]]) {
    a.part(socket, [poly([[hx + d - 1, hy + 6], [hx + d + 5, hy + 6], [hx + d + 5, hy + 10], [hx + d - 1, hy + 10]])], { soft: true });
    for (let i = 0; i < 4; i++) {
      const low = (slant > 0 ? i : 3 - i) > 1 ? 1 : 0;
      a.put(hx + d + i + 0.4, hy + 7 + low, rune[1]);
      a.put(hx + d + i + 0.4, hy + 8 + low, rune[2]);
    }
  }
  // Râu đá.
  a.part(slate, [poly([[hx - 5, hy + 12], [hx + 9, hy + 12], [hx + 7, hy + 19], [hx + 2, hy + 21], [hx - 3, hy + 19]])], { skin: (px) => (Math.round(px - hx + 20) % 3 === 0 ? -0.5 : undefined) });
  arm(false);
}

export const stoneKing: Drawing = {
  footX: 48,
  draw(pose, scale) {
    const a = new Art(110, 92, scale);
    const k = POSES.indexOf(pose);
    const g = 90;
    paint(a, k, g);
    a.outline();
    // Đá vụn toé lên từ chỗ nện.
    if (pose === 'strike') {
      for (let i = 0; i < 34; i++) {
        const x = Math.round(46 + rnd(i, 41) * 54);
        const y = Math.round(g - rnd(i, 42) * rnd(i, 43) * 20);
        if (a.isEmpty(x, y)) a.dots(i % 3 ? [[x, y]] : [[x, y], [x + 1, y], [x, y + 1]], stone[1 + (i % 3)]);
      }
    }
    // Trận văn sáng thành vòng quanh trận nhãn.
    if (pose === 'windup') {
      for (let i = 0; i < 20; i++) {
        const angle = (i / 20) * Math.PI * 2;
        const x = Math.round(48 + Math.cos(angle) * 23);
        const y = Math.round(g - 44 + Math.sin(angle) * 23);
        if (a.isEmpty(x, y)) a.put(x, y, rune[1 + (i % 2)]);
      }
    }
    return a;
  },
};

/** Trụ trận: bệ, thân khắc trận văn, ngọc trên đỉnh. Dáng ra đòn là lúc sáng lên để bắn, dáng nằm là đã vỡ. */
const pillarIn = (glow: typeof rune, body = stone): Drawing => ({
  footX: 13,
  draw(pose, scale) {
    const a = new Art(27, 46, scale);
    const g = 44;
    const lit = pose === 'strike';
    if (pose === 'down') {
      block(a, slate, 3, g - 6, 21, 7, 2, 61);
      block(a, body, 7, g - 13, 12, 8, 2, 62);
      block(a, body, 17, g - 5, 8, 6, 2, 63);
      block(a, slate, 1, g - 3, 5, 4, 1, 64);
      a.outline();
      return a;
    }
    block(a, slate, 3, g - 6, 21, 7, 2, 61);
    block(a, body, 7, g - 31, 13, 26, 2, 62);
    block(a, slate, 5, g - 34, 17, 5, 1, 63);
    a.part(brass, [poly([[8, g - 33], [10, g - 38], [17, g - 38], [19, g - 33]])]);
    a.part(glow, [ell(13.4, g - 39, lit ? 4.4 : 3.2)], { lift: lit ? 0.45 : 0 });
    // Trận văn dọc thân.
    const mark = lit ? glow[1] : glow[2];
    for (const y of [27, 19, 11]) a.dots([[13, g - y], [12, g - y + 1], [14, g - y + 1], [11, g - y + 2], [15, g - y + 2], [13, g - y + 3]], mark);
    a.outline();
    if (lit) for (const [x, y] of [[13, 1], [6, 4], [20, 4], [4, 9], [23, 9]]) if (a.isEmpty(x, y)) a.put(x, y, glow[1]);
    return a;
  },
});
export const pillar = pillarIn(rune);
/** Trụ của hai phe trong đại chiến: bên tông môn ánh vàng, bên Hắc Uyên Giáo ánh tím. */
export const sectPillar = pillarIn(['ffffff', 'fff2c0', 'ffd25e', 'd09a30', '8a5a20'].map(hex));
export const cultPillar = pillarIn(['ffffff', 'f2d0ff', 'd070ff', '9a35d0', '5a1a86'].map(hex), ramp('5f4f70', 'e6d0ff', '1a1028'));
