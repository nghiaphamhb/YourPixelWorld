/** Bách Độc Thiềm Vương: cóc khổng lồ, lưng đầy mụn độc, ba sừng trên đầu như vương miện. */
import { Art, curve, ell, far, hex, INK, poly, POSES, ramp, rnd, tube, type Drawing, type Ramp } from './brush.ts';

const hide = ramp('6d8a3c', 'f4ffb0', '1f2f3a');
const belly = ramp('d8cf8a', 'ffffe0', '4a4a2a');
const wart = ramp('b05ad0', 'ffd8ff', '3a1a60');
const ooze = ramp('a6e83a', 'ffffd0', '2a6a2a');
const tongue = ramp('e0607a');
const horn = ramp('e0b04c');
const throat = ['8a2a5a', '7a2050', '5a1840', '401030', '300a28'].map(hex);
const iris = ['fff0b0', 'ffd25e', 'f0a83a', 'c87828', '8a4a20'].map(hex);

/** Mụn độc trên lưng: lệch so với tâm thân, và bán kính. */
const WARTS = [[-22, -7, 3.4], [-14, -13, 4], [-5, -16, 3], [-13, -4, 2.8], [-4, -7, 3.6], [-24, 2, 2.6], [3, -13, 2.2], [-9, 3, 2]];
const HORNS = [[-5, 6], [4, 9], [12, 6]];

/** Da lốm đốm. */
const speckled = (share: number, salt: number) => (x: number, y: number) =>
  rnd(Math.floor(x / 4), Math.floor(y / 4), salt) < share && (x & 3) < 2 && (y & 3) < 2 ? -0.4 : undefined;

function foot(a: Art, x: number, y: number, r: Ramp): void {
  for (const d of [-1, 0, 1]) {
    a.part(r, [tube([[x - 2, y - 2, 2], [x + 4 + d, y - 1 + (d ? 0 : 0.4) - Math.abs(d), 1.4]]), ell(x + 6 - Math.abs(d) * 2, y - 0.9 - (d === -1 ? 2 : 0), 1.7, 1.4)]);
  }
}

function paint(a: Art, k: number, g: number): void {
  const down = k === 6;
  const wind = k === 4;
  const hit = k === 5;
  const hop = k === 2 ? 5 : k === 1 ? 2 : k === 3 ? -1 : 0;
  const cx = 42 + (hit ? 4 : wind ? -2 : 0);
  const cy = g - (down ? 14 : wind ? 17 : 20) - hop;
  /** Thân bẹp xuống khi nằm hay lấy đà. */
  const flat = down ? 0.78 : wind ? 0.94 : hop > 3 ? 1.06 : 1;
  const away = far(hide);

  // Chân sau gập, chân trước chống.
  a.part(away, [tube([[cx + 16, cy + 6, 6], [cx + 25, g - 6, 3.6]])]);
  foot(a, cx + 26, g - 1, away);
  if (hop > 3) a.part(hide, [tube(curve([[cx - 16, cy + 4, 8.6], [cx - 27, cy + 8, 5], [cx - 22, g - 3, 3]], 5))]);
  a.part(hide, [ell(cx - 5, cy, 27, 18 * flat, -0.16), ell(cx + 13, cy - 7 * flat, 18, 14 * flat, 0.06)], { skin: speckled(0.16, 3) });
  a.part(belly, [ell(cx + 14, cy + 8 * flat, 17 + (wind ? 3 : 0), (wind ? 13 : 9) * flat, 0.1)], { soft: true, skin: (_x, y) => (Math.floor(y - cy) % 4 === 0 ? -0.35 : undefined) });
  for (const [dx, dy, r] of WARTS) {
    a.part(wart, [ell(cx + dx, cy + dy * flat, r, r * 0.9)]);
    if (r > 2.7) a.part(ooze, [ell(cx + dx - 0.4, cy + dy * flat - r * 0.5, r * 0.42)], { soft: true });
  }
  if (hop <= 3) {
    a.part(hide, [ell(cx - 17, g - 9, 12.4, 9, -0.35)], { skin: speckled(0.2, 8) });
    a.part(hide, [tube([[cx - 24, g - 3, 3], [cx - 12, g - 2.6, 2.6]])]);
    foot(a, cx - 10, g, hide);
  } else foot(a, cx - 20, g, hide);
  const reach = hit ? 4 : 0;
  a.part(hide, [tube(curve([[cx + 8, cy + 9, 5.6], [cx + 5 + reach, g - 9, 4.4], [cx + 9 + reach, g - 3, 3]], 5))]);
  foot(a, cx + 10 + reach, g - (hop > 3 ? 2 : 0), hide);

  // Miệng rộng, mắt lồi, sừng.
  const mx = cx + 14;
  const my = cy - 2 * flat;
  if (hit) {
    a.part(throat, [ell(mx + 4, my + 3, 14, 6.4, -0.06)]);
    a.part(tongue, [tube(curve([[mx + 8, my + 4, 3], [mx + 22, my - 1, 2.6], [mx + 34, my + 4, 2.4]], 6)), ell(mx + 37, my + 5, 4, 3.4)]);
  } else {
    for (let i = -14; i <= 17; i++) {
      const y = my + 2 - Math.round((i * i) / 90) + (i > 14 ? -1 : 0);
      a.put(mx + i, y, hide[4]);
      a.put(mx + i, y + 1, belly[1]);
    }
  }
  a.dots([[mx + 14, my - 4], [mx + 11, my - 4]], hide[4]);
  for (const [dx, r] of [[13, far(hide, 0.18)], [-2, hide]] as [number, Ramp][]) {
    const ex = mx + dx - 2;
    const ey = cy - 19 * flat;
    a.part(r, [ell(ex, ey, 6, 5.8)]);
    a.part(iris, [ell(ex + 1, ey - 0.4, 4.2, 3.9)]);
    if (down) {
      a.part(r, [ell(ex + 1, ey - 0.6, 4.6, 4.2)], { soft: true });
      a.line(ex - 3, ey + 2, ex + 5, ey + 2, INK);
    } else {
      a.line(ex - 1, ey, ex + 4, ey, INK);
      a.line(ex - 1, ey + 1, ex + 4, ey + 1, INK);
      a.put(ex, ey - 2, 0xffffff);
    }
  }
  for (const [dx, tall] of HORNS) a.part(horn, [poly([[mx + dx - 2, cy - 21 * flat], [mx + dx - 1, cy - (21 + tall) * flat], [mx + dx + 2.4, cy - 20.4 * flat]])]);
}

/** Khí độc bốc quanh lưng. */
function fumes(a: Art, k: number): void {
  if (k === 6) return;
  for (let i = 0; i < 22; i++) {
    const x = Math.round(10 + rnd(i, 21, k) * 62);
    const y = Math.round(4 + rnd(i, 22, k) * 34);
    if (a.isEmpty(x, y)) a.dots(i % 3 ? [[x, y]] : [[x, y], [x + 1, y], [x, y - 1], [x + 1, y - 1]], ooze[i % 3]);
  }
}

export const toadKing: Drawing = {
  footX: 42,
  draw(pose, scale) {
    const a = new Art(100, 66, scale);
    const k = POSES.indexOf(pose);
    paint(a, k, 64);
    a.outline();
    fumes(a, k);
    return a;
  },
};
