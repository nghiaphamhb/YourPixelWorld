/** Hư Không Thú: khối bóng tối lấm tấm sao, xúc tu buông xuống, đeo mặt nạ đồng cổ một mắt, sau lưng là vết nứt của hư không. */
import { Art, curve, ell, far, hex, INK, poly, POSES, ramp, rnd, tube, type Drawing, type Ramp, type Shape, type Triple } from './brush.ts';

const flesh = ramp('33265e', 'd8a8ff', '0c0820');
const glow: Ramp = ['ffffff', 'e6b8ff', 'a04be0', '6a2ab0', '3c1a78'].map(hex);
const brass = ramp('c98f3a');
const rust = ramp('5aa08a');
const iris: Ramp = ['ffffff', 'f0d0ff', 'c070ff', '8a3ad8', '5a2496'].map(hex);
const socket: Ramp = [INK, INK, INK, INK, INK];
const tooth = hex('f7f0dc');
const bright: Ramp = ['ffffff', 'ffffff', 'ffffff', 'e6b8ff', 'a04be0'].map(hex);
const dim: Ramp = [...glow.slice(1), hex('2a1450')];

/** Sao lấm tấm trên thân. */
function stars(x: number, y: number): Ramp | undefined {
  const q = rnd(x, y, 7);
  return q > 0.975 ? bright : q > 0.95 ? dim : undefined;
}

/** Vết nứt hình vành khuyên sau lưng. */
function tear(cx: number, cy: number, size: number, turn: number): Shape {
  const [rx, ry] = [27 * size, 32 * size];
  const at = (x: number, y: number): Triple | undefined => {
    const [u, v] = [(x - cx) / rx, (y - cy) / ry];
    const d = Math.hypot(u, v) + Math.sin(Math.atan2(v, u) * 5 + turn) * 0.03;
    return d < 1 && d > 0.84 ? [0, 0, d > 0.94 ? 0.2 : d > 0.89 ? 1.4 : 0.8] : undefined;
  };
  return Object.assign(at, { box: [cx - rx * 1.05, cy - ry * 1.05, cx + rx * 1.05, cy + ry * 1.05] as Shape['box'] });
}

function paint(a: Art, k: number, g: number): void {
  const raised = k === 4;
  const hit = k === 5;
  const down = k === 6;
  const t = k < 4 ? k * (Math.PI / 2) : k;
  const cx = 46 + (hit ? 6 : raised ? -3 : 0);
  const cy = down ? g - 13 : g - 44 + Math.round(Math.sin(t) * 1.6);
  if (!down) a.part(glow, [tear(cx - 6, cy - 5, raised || hit ? 1.12 : 1, t)], { soft: true });

  /** Xúc tu thứ i; hai cái ngoài cùng vung lên lúc lấy đà, quật ra lúc đánh. */
  const tentacle = (i: number, away: boolean) => {
    const base = [-15, -8, -1, 7, 13][i];
    const sway = Math.sin(t + i * 1.7 + (away ? 2 : 0)) * 4;
    const arm = i > 2;
    let end: Triple = [cx + base * 1.6 + sway, g - 3 - (away ? 4 : 0) - (i % 2) * 3, 0.8];
    let mid: Triple = [cx + base * 1.3 - sway * 0.8 + (hit && arm ? 12 : 0), cy + 24 - (hit && arm ? 12 : raised && arm ? 8 : 0), 3.8];
    if (down) {
      end = [cx + base * 2.1, g - 1.6 - (i % 2) * 2, 1];
      mid = [cx + base * 1.6, cy + 4, 3.6];
    } else if (hit && arm) end = [cx + 38 + (i - 3) * 6, cy + 8 + (i - 3) * 11, 1];
    else if (raised && arm) end = [cx + 24 + (i - 3) * 8, cy - 18 + (i - 3) * 8, 1];
    a.part(away ? far(flesh, 0.4) : flesh, [tube(curve([[cx + base * 0.8, cy + 8, 6], mid, end], 8))], { skin: (x, y) => stars(x, y) ?? (Math.hypot(x - end[0], y - end[1]) < 5 ? glow : undefined) });
  };

  for (const i of [0, 2, 4]) tentacle(i, true);
  a.part(flesh, [ell(cx, cy, 19, down ? 11 : 18, 0, 25), ell(cx + 2, cy + (down ? 2 : 8), 16, down ? 9 : 13)], { skin: stars, fur: 0.15 });
  // Gai trên lưng, đầu gai sáng.
  const flat = down ? 0.6 : 1;
  for (const [dx, dy, ex, ey] of [[-10, -12, -20, -24], [-3, -15, -8, -31], [6, -15, 9, -31], [13, -11, 23, -22]]) {
    const tip = cy + ey * flat;
    a.part(flesh, [tube(curve([[cx + dx, cy + dy * flat, 3.6], [cx + (dx + ex) / 2 - 2, cy + ((dy + ey) / 2) * flat, 2.6], [cx + ex, tip, 0.7]], 5))], { skin: (x, y) => (y < tip + 6 ? glow : stars(x, y)) });
  }
  for (const i of [0, 1, 2, 3, 4]) tentacle(i, false);

  // Mặt nạ đồng cổ: sừng cuộn hai bên, một con mắt lớn ở giữa.
  const mx = cx + 6;
  const my = cy;
  const squash = down ? 0.75 : 1;
  const on = (x: number, y: number): [number, number] => [mx + x, my + y * squash];
  for (const d of [-1, 1]) {
    const horn: Triple[] = [[...on(d * 7, -8), 2.4], [...on(d * 14, -13), 2.2], [...on(d * 18, -8), 1.8], [...on(d * 15, -4), 1]];
    a.part(d > 0 ? far(brass, 0.2) : brass, [tube(curve(horn, 5))]);
  }
  a.part(brass, [poly([on(-10, -9), on(-4, -13), on(5, -13), on(11, -9), on(11, 1), on(7, 7), on(6, 12), on(-5, 12), on(-6, 7), on(-10, 1)])], {
    skin: (x, y) => {
      const u = (x - mx) / 11;
      return u > 0.6 ? -0.5 : u < -0.65 || y < my - 11 * squash ? 0.35 : rnd(x, y, 9) > 0.93 ? rust : undefined;
    },
  });
  for (const d of [-1, 1]) {
    const x = mx + 0.5;
    a.line(x + d * 9, my + 2 * squash, x + d * 4, my + 4 * squash, brass[4]);
    a.line(x + d * 8, my - 9 * squash, x + d * 3, my - 10 * squash, brass[4]);
    a.dots([[x + d * 3, my + 6 * squash], [x + d * 3, my + 5 * squash]], brass[4]);
  }
  if (down) {
    // Mắt nhắm, mặt nạ nứt.
    a.line(mx - 5, my - 2, mx + 6, my - 2, INK);
    a.line(mx + 2, my - 9, mx - 2, my + 2, INK);
    a.line(mx - 2, my + 2, mx + 3, my + 8, INK);
  } else {
    const wide = raised || hit;
    a.part(socket, [ell(mx + 0.5, my - 3, 7.4, 4.6)], { soft: true });
    a.part(iris, [ell(mx + 0.5, my - 3, wide ? 6.4 : 5.6, wide ? 3.9 : 3.1)], { soft: true, lift: 0.2 });
    a.line(mx + 1 + (hit ? 2 : 0), my - 5, mx + 1 + (hit ? 2 : 0), my - 1, INK);
    a.put(mx - 1, my - 5, tooth);
  }
  for (let q = -4; q <= 5; q++) {
    a.put(mx + q, my + 8 * squash, brass[4]);
    for (const row of [9, 10]) a.put(mx + q, my + row * squash, q % 2 ? INK : tooth);
  }
}

export const voidBeast: Drawing = {
  footX: 46,
  draw(pose, scale) {
    const a = new Art(104, 92, scale);
    const k = POSES.indexOf(pose);
    const g = 90;
    paint(a, k, g);
    a.outline();
    // Mảnh sáng trôi quanh mình.
    for (let i = 0; i < (pose === 'down' ? 8 : 26); i++) {
      const x = Math.round(6 + rnd(i, 51, k) * 88);
      const y = Math.round(3 + rnd(i, 52, k) * (g - 8));
      if (!a.isEmpty(x, y)) continue;
      a.put(x, y, glow[1 + (i % 3)]);
      if (i % 5 === 0) for (const [p, q] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) if (a.isEmpty(p, q)) a.put(p, q, glow[2]);
    }
    return a;
  },
};
