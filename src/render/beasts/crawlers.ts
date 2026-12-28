/** Các loài không đi bốn chân: rắn, giao, nhện, cua, dơi, bọ cạp, chim ưng. */
import { Art, curve, ell, far, hex, INK, poly, POSES, ramp, rnd, tube, type Drawing, type Ramp, type Triple } from './brush.ts';
import { eye } from './rig.ts';

const teeth = hex('f7f0dc');

/** Thân dài: vẽ từ đuôi lên đầu; bụng nằm phía side (1 là bên phải hướng đi, tức phía dưới khi đi sang phải). */
function serpent(a: Art, pts: Triple[], hide: Ramp, belly: Ramp, o: { side?: number; cut?: number; mark?: (s: number, v: number) => Ramp | number | undefined; crest?: { r: Ramp; every: number; tall: number } } = {}) {
  const c = curve(pts, 8), len: number[] = [0];
  for (let i = 1; i < c.length; i++) len.push(len[i - 1] + Math.hypot(c[i][0] - c[i - 1][0], c[i][1] - c[i - 1][1]));
  const side = o.side ?? 1, find = (x: number, y: number) => {
    let bd = 9e9, s = 0, v = 0;
    for (let i = 0; i < c.length - 1; i++) {
      const [ax, ay, ar] = c[i], [bx, by, br] = c[i + 1], dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy || 1, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / l)), ox = x - ax - dx * t, oy = y - ay - dy * t, r = ar + (br - ar) * t, d = Math.hypot(ox, oy) / r;
      if (d < bd) {
        bd = d;
        s = len[i] + (len[i + 1] - len[i]) * t;
        v = ((dx * oy - dy * ox) / Math.sqrt(l) / r) * side;
      }
    }
    return { s, v };
  };
  if (o.crest) for (let i = 2; i < c.length - 2; i++) {
    const k = Math.floor(len[i] / o.crest.every);
    if (k === Math.floor(len[i - 1] / o.crest.every)) continue;
    const dx = c[i + 1][0] - c[i - 1][0], dy = c[i + 1][1] - c[i - 1][1], l = Math.hypot(dx, dy) || 1, nx = (dy / l) * side, ny = (-dx / l) * side, r = c[i][2], T = o.crest.tall * Math.min(1, r / 3);
    const at = (u: number, w: number): [number, number] => [c[i][0] + nx * u + (dx / l) * w, c[i][1] + ny * u + (dy / l) * w];
    a.part(o.crest.r, [poly([at(r * 0.6, -1.6), at(r + T, -2.2), at(r * 0.6, 1.8)])]);
  }
  a.part(hide, [tube(c)], { skin: (x, y) => {
    const { s, v } = find(x, y);
    if (v > (o.cut ?? 0.4)) return Math.floor(s) % 3 === 0 ? [belly[1], belly[2], belly[3], belly[3], belly[4]] : belly;
    return o.mark?.(s, v);
  } });
}

/** Vẽ một loài theo k, thứ tự của dáng trong POSES; ground là hàng chân. finish vẽ thêm khi đã viền xong. */
const creature = (w: number, h: number, footX: number, paint: (a: Art, k: number, ground: number) => void, finish?: (a: Art, k: number) => void): Drawing => ({
  footX,
  draw(pose, scale) {
    const a = new Art(w, h, scale);
    const k = POSES.indexOf(pose);
    paint(a, k, h - 2);
    a.outline();
    finish?.(a, k);
    return a;
  },
});

const vip = ramp('6fa03f'), vipB = ramp('e3d98a'), vipM = ramp('3f5f2a');
export const snake = creature(42, 25, 19, (a, k, g) => {
  const mark = (s: number, v: number) => (v < 0.1 && Math.floor(s / 3) % 2 === 0 ? vipM : undefined);
  if (k === 6) {
    serpent(a, [[3, g - 1, 0.7], [9, g - 3, 1.7], [15, g - 1.6, 2.3], [22, g - 3.4, 2.4], [28, g - 1.8, 2]], vip, vipB, { mark, cut: 0.55 });
    a.part(vip, [ell(32, g - 1.8, 3.6, 2.2)]);
    a.line(32, g - 2, 34, g - 2, INK);
    a.dots([[36, g], [37, g]], hex('d8432f'));
    return;
  }
  const w = [0, 1.4, 0, -1.4, 0, 0][k], s = k === 5 ? 1 : 0, u = k === 4 ? 1 : 0;
  // Đuôi và khúc nằm đất, rồi khúc đè lên, rồi cổ ngóc.
  serpent(a, [[2, g - 1 - (k % 2) * 2, 0.6], [6, g - 3 + w * 0.6, 1.4], [11, g - 1.8 - w * 0.6, 2], [17, g - 2.4 + w * 0.3, 2.6], [23, g - 2.2, 2.7]], vip, vipB, { mark, cut: 0.6 });
  const hx = 25 + w * 0.5 + s * 7 - u * 5, hy = g - 14 + s * 4 - u * 1.4;
  serpent(a, [[20, g - 2.2, 2.7], [23.6 - u * 2, g - 4.4, 2.7], [18 + s * 3 - u * 3 + w * 0.3, g - 8, 2.6], [hx - 4, hy + 2.4, 2.4], [hx, hy, 2.2]], vip, vipB, { mark, cut: 0.3 });
  a.part(vip, [ell(hx - 3.4, hy + 3, 3.4, 3.8, 0.4)], { soft: true, skin: (x, y) => (Math.abs(x - hx + 2) < 1.2 && y > hy + 2 ? vipB : undefined) });
  if (s) {
    a.part(vipB, [tube([[hx + 1, hy + 3, 1.6], [hx + 5, hy + 5.4, 1]])]);
    a.part(ramp('a83a3a'), [tube([[hx + 1, hy + 2, 1.2], [hx + 5, hy + 3, 1]])], { soft: true });
  }
  a.part(vip, [ell(hx + 1.4, hy, 4.4, 3), tube([[hx + 3, hy + 0.6, 2.4], [hx + 6, hy + 0.9, 1.5]])]);
  a.part(vipB, [ell(hx + 4, hy + 2.3, 2.8, 0.8)], { soft: true });
  a.dots([[hx - 1, hy - 2], [hx, hy - 1]], vipM[2]);
  if (s) a.dots([[hx + 6, hy + 2], [hx + 6, hy + 3], [hx + 3, hy + 3]], teeth);
  else {
    const t = hex('d8432f');
    if (k % 2 === 0 || u) {
      a.dots([[hx + 9, hy + 2], [hx + 10, hy + 2], [hx + 11, hy + 1], [hx + 11, hy + 3]], t);
    }
  }
  eye(a, hx + 2, hy - 1, 'ffcf4a', 2);
});

const ice = ramp('6c93e6', 'f0fbff', '1f2a6a'), iceB = ramp('dcecf6', 'ffffff', '4a5aa0'), frost = ramp('a6e8f6', 'ffffff', '3a6ab0'), gold = ramp('e0b04c');

/** Đầu rồng. */
export function dragonHead(a: Art, x: number, y: number, s: number, hide: Ramp, under: Ramp, mane: Ramp, horn: Ramp, iris: string, jaw: number, shut = false) {
  const P = (dx: number, dy: number): [number, number] => [x + dx * s, y + dy * s];
  const antler = (d: number, r: Ramp) => {
    a.part(r, [tube(curve([[...P(-1 + d, -3), 1.1 * s], [...P(-4 + d, -7), 0.9 * s], [...P(-7 + d, -10), 0.5 * s]] as Triple[], 4)), tube([[...P(-3.6 + d, -6.4), 0.7 * s], [...P(-3 + d, -10), 0.45 * s]] as Triple[])]);
  };
  antler(2.6, far(horn));
  for (const [dx, dy, ex, ey] of [[-3, -1, -9, -4], [-3.4, 1, -10.4, 0], [-3, 3, -9.4, 4.4]]) a.part(mane, [poly([P(dx + 2, dy - 1.4), P(ex, ey), P(dx + 2, dy + 1.8)])]);
  if (jaw > 0.2) {
    a.part(under, [tube([[...P(1, 3), 1.7 * s], [...P(8, 3.4 + jaw * 2.8), 1.1 * s]] as Triple[])]);
    a.part(ramp('a83a5a'), [tube([[...P(2, 2.4), 1.3 * s], [...P(8, 2.2 + jaw * 1.6), 0.9 * s]] as Triple[])], { soft: true });
  }
  a.part(hide, [ell(x, y, 4.6 * s, 4 * s), tube([[...P(2, 0.6), 3 * s], [...P(8.6, 0.9), 2.1 * s]] as Triple[]), ell(...P(9.6, -0.2), 1.9 * s, 1.6 * s)]);
  a.part(under, [tube([[...P(3, 2.9), 0.9 * s], [...P(9, 2.6), 0.9 * s]] as Triple[])], { soft: true });
  a.dots([P(10.4, -0.4)], INK);
  if (s > 1.2) a.dots([P(10.9, -0.4)], INK);
  for (const dx of jaw > 0.2 ? [9, 6.4, 4] : [9]) a.dots([P(dx, 3.6), P(dx, 4.3)], teeth);
  a.part(mane, [poly([P(1, -2), P(-3, -5.4), P(4.4, -2.4)])], { soft: true });
  antler(0, horn);
  a.line(...P(10, 1.6), ...P(13, 4.4), mane[1]);
  a.line(...P(13, 4.4), ...P(12, 7), mane[1]);
  eye(a, ...P(3, -1.4), iris, s > 1.5 ? 3 : 2, shut);
}

export const wyrm = creature(84, 56, 42, (a, k, g) => {
  const w = [0, 1.8, 0, -1.8, 0, 0][k] ?? 0, s = k === 5 ? 1 : 0, u = k === 4 ? 1 : 0;
  const crest = { r: frost, every: 5, tall: 4.2 }, mark = (q: number, v: number) => (v < 0 && (Math.floor(q) + Math.floor(v * 3)) % 4 === 0 ? 0.4 : (Math.floor(q) + Math.floor(v * 4)) % 5 === 0 ? -0.35 : undefined);
  const claw = (x: number, y: number, r: Ramp, dx: number) => {
    a.part(r, [tube([[x, y, 2.6], [x + 3 + dx * 0.4, y + 3.4, 1.9], [x + 1 + dx, g - 1, 1.5]]), ell(x + 2.4 + dx, g - 0.6, 2.8, 1.5)]);
    for (const i of [0, 2, 4]) a.put(x + 1.4 + dx + i, g, 0xffffff);
  };
  if (k === 6) {
    claw(26, g - 6, far(ice), 6);
    serpent(a, [[3, g - 3, 0.8], [12, g - 7, 2.4], [22, g - 4.6, 4.2], [34, g - 8, 5.4], [46, g - 5.4, 5.2], [58, g - 5.6, 4.4], [64, g - 5, 3.8]], ice, iceB, { crest, mark, cut: 0.5 });
    claw(42, g - 5, ice, 5);
    dragonHead(a, 68, g - 5, 1.1, ice, iceB, frost, gold, 'ffd25e', 0, true);
    return;
  }
  const hx = 62 + w * 0.5 + s * 6 - u * 6, hy = g - 36 + s * 8 + u * 3;
  claw(27 + w * 0.3, g - 9, far(ice), -w);
  claw(52, g - 10, far(ice), w + s * 5);
  // Đuôi cuộn lên, thân võng xuống rồi ngóc cổ.
  serpent(a, [[4 - w * 0.6, g - 22, 0.7], [7, g - 13 + w * 0.5, 2], [14, g - 6, 3.4], [23, g - 9, 4.6], [30, g - 18 - w * 0.4, 5.4], [39, g - 19 - w * 0.4, 6], [47, g - 11, 6], [55 - u * 2, g - 12, 5.6], [58 - u * 5, g - 21 + s * 3, 4.8], [54 - u * 6 + s * 4, g - 30 + s * 6, 4.1], [hx - 2, hy + 1, 3.6]], ice, iceB, { crest, mark, cut: 0.42 });
  a.part(frost, [poly([[4 - w * 0.6, g - 20], [0.6 - w * 0.6, g - 28], [5 - w * 0.6, g - 24], [8 - w * 0.6, g - 27], [6, g - 19]])]);
  claw(19 + w * 0.3, g - 8, ice, w);
  claw(44, g - 8, ice, -w + s * 6);
  dragonHead(a, hx, hy, 1.35, ice, iceB, frost, gold, 'ffd25e', s ? 1 : u ? 0.4 : 0);
}, (a, k) => {
  if (k !== 5) return;
  for (let i = 0; i < 26; i++) {
    const t = rnd(i, 1), x = 80 - rnd(i, 3) * 5, y = 32 + (rnd(i, 2) - 0.5) * (4 + 10 * t);
    if (a.isEmpty(x, y)) a.put(x, y, [0xffffff, 0xd8f6ff, 0x8cf2e0][i % 3]);
  }
});

const web = ramp('57407a'), webD = ramp('33284e'), venom = ramp('9be04a', 'ffffd0', '2a5a2a');

/** Chân nhiều đốt: khớp gối cao rồi cắm xuống đất. */
const jointed = (a: Art, r: Ramp, x: number, y: number, kx: number, ky: number, fx: number, fy: number, t: number) => a.part(r, [tube([[x, y, t], [kx, ky, t * 0.9], [fx, fy, t * 0.45]])]);
export const spider = creature(58, 33, 29, (a, k, g) => {
  const down = k === 6, by = down ? 5 : k === 4 ? 8 : 10.5 + (k === 2 ? 1 : 0), dx = k === 5 ? 4 : k === 4 ? -3 : 0, cx = 31 + dx, cy = g - by;
  const swing = (i: number) => (k === 1 ? 1 : k === 3 ? -1 : 0) * (i % 2 ? 1 : -1);
  const legs = (away: boolean) => ([[-10, -21], [-6, -12], [5, 9], [11, 19]] as const).forEach(([knee, foot], i) => {
    const r = away ? far(web, 0.5) : web, s = swing(i + (away ? 1 : 0)), up = s > 0 ? 2 : 0, o = away ? 3 : 0, x = cx - 2 + i * 1.4;
    const raise = i === 3 && (k === 4 || k === 5) ? (k === 4 ? 13 : 10) : 0;
    if (down) return jointed(a, r, x, cy, cx + knee * 0.9 + o, cy - 6, cx + knee * 0.5 + o, cy - 1.5, 1.2);
    jointed(a, r, x, cy + 0.5, cx + knee * 1.18 + o * 0.6 + s, cy - (i === 1 || i === 2 ? 7.4 : 6) - raise * 0.45 + (away ? -1 : 0), cx + foot + s * 2 + o * 1.5, g - (away ? 2.4 : 0) - up - raise, 1.1);
  });
  legs(true);
  a.part(web, [ell(cx - 11, cy - 3.4, 8.2, 7, -0.25)], { fur: 0.3, skin: (x, y) => {
    const u = x - cx + 11, v = y - cy + 5;
    return Math.abs(u) + Math.abs(v * 0.8) < 2.6 || (Math.abs(Math.abs(u) - 4.6) < 1.2 && Math.abs(v - 1.6) < 1.7) ? venom : undefined;
  }
  });
  legs(false);
  a.part(web, [ell(cx, cy, 5.4, 4.4)], { fur: 0.25 });
  a.part(webD, [ell(cx + 4, cy + 0.4, 4.6, 4)]);
  for (const o of [3, 6.4]) {
    a.part(webD, [tube([[cx + o, cy + 3, 1.3], [cx + o + 0.6, cy + 5.4 + (k === 5 ? 1 : 0), 0.7]])], { lift: 0.3 });
    a.put(cx + o + 0.6, cy + 6 + (k === 5 ? 1 : 0), venom[1]);
  }
  const e = down ? webD[1] : hex('ff4a4a');
  for (const [x, y] of [[2, -1], [6, -1]]) {
    a.dots([[cx + x, cy + y], [cx + x + 1, cy + y], [cx + x, cy + y + 1], [cx + x + 1, cy + y + 1]], e);
    if (!down) a.put(cx + x, cy + y, 0xffd0c0);
  }
  a.dots([[cx + 1, cy + 1], [cx + 4, cy - 2], [cx + 5, cy - 2]], e);
}, (a, k) => {
  if (k !== 5) return;
  for (const y of [13, 17, 21]) {
    a.line(47, 17, 56, y, 0xe6e6ee);
  }
  for (const x of [50, 53, 56]) a.line(x, 17 - (x - 46) * 0.4, x, 17 + (x - 46) * 0.4, 0xffffff);
});

const shell = ramp('5f86a0', 'f4fbff', '1f2a4e'), shellB = ramp('d9b98a'), rust = ramp('d0693f');
export const crab = creature(62, 30, 24, (a, k, g) => {
  const down = k === 6, by = down ? 5 : k === 4 ? 7 : 9 + (k === 2 ? 1 : 0), cx = 24 + (k === 5 ? 3 : k === 4 ? -2 : 0), cy = g - by, st = k === 1 ? 1.6 : k === 3 ? -1.6 : 0;
  const claw = (x: number, y: number, s: number, open: number, r: Ramp, dir = 1) => {
    a.part(r, [ell(x, y, 4.2 * s, 3.4 * s)]);
    a.part(r, [poly([[x + dir * 1 * s, y - 2.6 * s], [x + dir * 7.4 * s, y - (2.6 + open * 2) * s], [x + dir * 4 * s, y + 0.2 * s]])], { soft: true, lift: 0.2 });
    a.part(r, [poly([[x + dir * 1.6 * s, y + 2.6 * s], [x + dir * 7 * s, y + (1 + open * 1.6) * s], [x + dir * 3.4 * s, y + 0.4 * s]])], { soft: true, lift: -0.1 });
    a.line(x + dir * 3 * s, y + 0.3 * s, x + dir * 6 * s, y - 0.3 * s, r[4]);
  };
  for (const [i, o] of [[-1, 0], [0, 1], [1, 2]]) for (const sd of [-1, 1]) {
    const x = cx + sd * (8 + o), fx = cx + sd * (13 + o * 2.2) + (o % 2 ? st : -st), ky = down ? cy + 2 : cy - 1 + o;
    jointed(a, o === 0 ? far(rust) : rust, x, cy + 2, x + sd * (4 + o), ky, fx, g - (o === 0 ? 1.6 : 0), 1.4);
    void i;
  }
  const raise = k === 4 ? 8 : k === 5 ? -1 : down ? -4 : 0, push = k === 5 ? 6 : 0;
  a.part(rust, [tube([[cx - 9, cy + 1, 1.8], [cx - 14, cy - 1 - raise * 0.3, 1.6]])]);
  claw(cx - 15.4, cy - 4 - raise * 0.4, 0.9, k === 4 ? 1 : 0.4, rust, -0.7);
  a.part(shellB, [ell(cx, cy + 2, 10.4, 4.4)]);
  a.part(shell, [ell(cx, cy - 1.6, 12.4, 6.6)], { skin: (x, y, n) => {
    const q = Math.hypot((x - cx) / 1.7, y - cy + 6);
    return Math.abs(q - 4) < 0.5 || Math.abs(q - 7.4) < 0.5 ? -0.5 : n[1] > 0.62 ? -0.3 : undefined;
  }
  });
  for (const d of [-9, -4.6]) a.part(shell, [poly([[cx + d - 1.6, cy - 6.4 + Math.abs(d) * 0.3], [cx + d * 1.12, cy - 10.4 + Math.abs(d) * 0.42], [cx + d + 1.6, cy - 6.4 + Math.abs(d) * 0.3]])], { soft: true, lift: 0.2 });
  for (const d of [2, 8]) {
    const ey = down ? cy + 1 : cy - 9 + d * 0.3;
    a.part(rust, [tube([[cx + d, cy, 1.1], [cx + d + 0.6, ey, 1]])]);
    a.part([0xffffff, 0xffffff, 0xf6f0d8, 0xd8c8a0, 0xb09a80], [ell(cx + d + 0.8, ey, 1.9)]);
    if (down) a.line(cx + d, ey, cx + d + 2, ey, INK);
    else a.dots([[cx + d + 1, ey], [cx + d + 2, ey], [cx + d + 1, ey + 1], [cx + d + 2, ey + 1]], INK);
  }
  a.dots([[cx + 2, cy + 4], [cx + 4, cy + 5], [cx + 6, cy + 4]], shellB[4]);
  a.part(rust, [tube([[cx + 9, cy + 2, 2], [cx + 13 + push * 0.6, cy + 1 - raise * 0.4, 1.9]])]);
  claw(cx + 14.6 + push, cy - 2 - raise, 1.35, k === 4 ? 1.4 : k === 5 ? 0 : 0.5, rust);
});

const blood = ramp('8c2f4a', 'ffb0a0'), membrane = ramp('c2485a', 'ffd0b0', '4a1440');
export const bat = creature(46, 36, 22, (a, k, g) => {
  const down = k === 6, flap = [0, 1, 0.3, -0.8, 1.2, -1][k] ?? 0, cx = 22 + (k === 5 ? 4 : 0), cy = down ? g - 4 : g - 17 - flap * 1.2;
  const wing = (dir: number, r: Ramp) => {
    const tip = down ? [cx + dir * 15, g - 1] : [cx + dir * 17, cy - 2 - flap * 9], el = down ? [cx + dir * 8, g - 4] : [cx + dir * 9, cy - 5 - flap * 5.4], drop = down ? 1 : 5 - flap * 1.6;
    const y2 = (t: number) => cy + drop + (tip[1] - cy) * t * 0.5;
    a.part(r, [poly([[cx + dir * 2, cy - 1], [el[0], el[1]], [tip[0], tip[1]], [cx + dir * 14, y2(0.9) + 1], [cx + dir * 12, y2(0.7) - 1.6], [cx + dir * 9, y2(0.5) + 2], [cx + dir * 7, y2(0.4) - 1], [cx + dir * 4, y2(0.2) + 2], [cx + dir * 2, cy + 3]], [-dir * 0.2, -0.2, 0.7])]);
    for (const [ex, ey] of [[cx + dir * 14, y2(0.9)], [cx + dir * 9, y2(0.5) + 1]]) a.line(el[0], el[1], ex, ey, r[3]);
    a.line(cx + dir * 2, cy - 1, el[0], el[1], blood[2]);
    a.line(el[0], el[1], tip[0], tip[1], blood[2]);
    a.put(el[0], el[1] - 1, teeth);
  };
  wing(-1, membrane);
  wing(1, far(membrane, 0.2));
  a.part(blood, [ell(cx, cy + 1.6, 3.8, 4.8, 0, 9)], { fur: 0.5 });
  a.part(ramp('e8a08a'), [ell(cx + 0.8, cy + 2.6, 1.7, 2.6)], { soft: true });
  const hy = cy - 3.4;
  a.part(blood, [poly([[cx - 3.6, hy - 2], [cx - 5, hy - 8.6], [cx - 0.4, hy - 3.4]])]);
  a.part(blood, [poly([[cx + 1.4, hy - 3.4], [cx + 5.6, hy - 8.6], [cx + 4.4, hy - 1.6]])]);
  a.dots([[cx - 4, hy - 6], [cx - 3, hy - 5], [cx + 4, hy - 6], [cx + 4, hy - 5]], membrane[1]);
  a.part(blood, [ell(cx + 0.4, hy, 4.6, 4)]);
  a.part(ramp('e8a08a'), [ell(cx + 1.8, hy + 1.6, 2.4, 1.6)], { soft: true });
  a.put(cx + 2, hy + 1, INK);
  if (down) {
    a.line(cx - 1, hy, cx, hy, INK);
    a.line(cx + 3, hy, cx + 4, hy, INK);
  } else {
    a.dots([[cx - 1, hy - 1], [cx - 1, hy], [cx + 3, hy - 1], [cx + 3, hy]], hex('ffe25e'));
    a.dots([[cx, hy], [cx + 4, hy]], INK);
    a.dots([[cx - 2, hy - 2], [cx - 1, hy - 2], [cx + 4, hy - 2], [cx + 3, hy - 2]], blood[4]);
  }
  a.dots([[cx + 1, hy + 3], [cx + 3, hy + 3]], teeth);
  if (k >= 4 && !down) a.dots([[cx + 1, hy + 4], [cx + 3, hy + 4]], teeth);
});

const sand = ramp('cf9a4f'), sandD = ramp('94602f'), sting = ramp('d8432f');
export const scorpion = creature(62, 40, 26, (a, k, g) => {
  const down = k === 6, by = down ? 4 : 8.4 + (k === 2 ? 1 : 0), dx = k === 5 ? 3 : k === 4 ? -2 : 0, cx = 26 + dx, cy = g - by;
  const swing = (i: number) => (k === 1 ? 1 : k === 3 ? -1 : 0) * (i % 2 ? 1.8 : -1.8);
  const legs = (away: boolean) => [-15, -7, 3, 10].forEach((foot, i) => {
    const s = swing(i + (away ? 1 : 0)), x = cx - 7 + i * 4.4, o = away ? 3 : 0;
    jointed(a, away ? far(sandD, 0.5) : sandD, x, cy + 1.6, (x + cx + foot) / 2 - 0.6 + o, cy + (down ? 1 : 0.4) - (away ? 1 : 0), cx + foot + s + o, g - (away ? 2 : 0) - (s > 0 ? 1.4 : 0), 1.35);
  });
  const pincer = (x: number, y: number, r: Ramp, open: number) => {
    a.part(r, [ell(x, y, 3.9, 3.5)]);
    a.part(r, [tube(curve([[x + 1, y - 2.4, 1.7], [x + 5, y - 3.6 - open, 1.4], [x + 8.6, y - 2 - open * 0.6, 0.5]], 4))], { soft: true, lift: 0.1 });
    a.part(r, [tube(curve([[x + 1.4, y + 1.8, 1.5], [x + 5, y + 2.2 + open * 0.5, 1.2], [x + 8.2, y + 0.4 + open * 0.3, 0.5]], 4))], { soft: true, lift: -0.1 });
  };
  const push = k === 5 ? 3 : 0;
  a.part(far(sandD), [tube([[cx + 8, cy - 1, 1.6], [cx + 12, cy - 5, 1.4]])]);
  pincer(cx + 14 + push, cy - 7, far(sand, 0.28), k === 4 ? 1.8 : 0.6);
  legs(true);
  const tail: [number, number, number][] = down ? [[cx - 13, g - 3, 2.8], [cx - 17.4, g - 2.4, 2.4], [cx - 21, g - 1.8, 2]] : k === 5 ? [[cx - 12, cy - 5, 3.2], [cx - 13, cy - 11, 3], [cx - 9, cy - 16.4, 2.8], [cx - 3, cy - 19, 2.6], [cx + 4, cy - 18.6, 2.4], [cx + 10, cy - 15.4, 2.3]] : k === 4 ? [[cx - 13, cy - 4, 3.2], [cx - 17, cy - 9, 3], [cx - 17, cy - 15, 2.8], [cx - 13, cy - 19.6, 2.6], [cx - 7, cy - 21.4, 2.4]] : [[cx - 13, cy - 4, 3.2], [cx - 16, cy - 9.4, 3], [cx - 15, cy - 15, 2.8], [cx - 10.6, cy - 18.6, 2.6], [cx - 5, cy - 19.2, 2.4]];
  for (const [x, y, r] of tail) a.part(sand, [ell(x, y, r * 1.1, r)]);
  const [tx, ty] = tail[tail.length - 1], q = down ? [-3, 0, -5, 0] : k === 5 ? [3, 2.6, 5, 7] : [3.6, 1.6, 5.4, 5.6];
  a.part(sting, [tube([[tx + q[0], ty + q[1], 2.4], [tx + q[2], ty + q[3], 0.5]])]);
  legs(false);
  a.part(sand, [ell(cx - 4, cy - 1, 10, 4.8), ell(cx + 5.4, cy - 0.4, 6, 4.6)], { skin: (x, _y, n) => (x < cx + 2 && Math.round(x - cx + 40) % 4 === 0 ? -0.6 : n[1] > 0.6 ? -0.35 : undefined) });
  a.dots([[cx + 6, cy - 3], [cx + 7, cy - 3], [cx + 6, cy - 2], [cx + 7, cy - 2]], down ? sandD[3] : hex('ff3a2a'));
  a.dots([[cx + 9, cy - 1], [cx + 9, cy - 2]], down ? sandD[3] : hex('ff3a2a'));
  if (!down) a.put(cx + 6, cy - 3, 0xffc0a0);
  a.line(cx + 5, cy - 4, cx + 8, cy - 3.4, sandD[4]);
  a.dots([[cx + 10, cy + 2], [cx + 10, cy + 3], [cx + 8, cy + 3]], teeth);
  a.part(sandD, [tube([[cx + 7, cy + 2, 1.8], [cx + 12, cy + 2.6, 1.6]])]);
  pincer(cx + 15 + push * 1.6, cy + (down ? 0.4 : 2), sand, k === 4 ? 2 : k === 5 ? 0.1 : 0.8);
}, (a, k) => {
  if (k === 4) for (let i = 0; i < 40; i++) {
    const x = 6 + rnd(i, 4) * 40, y = 38 - rnd(i, 5) * rnd(i, 6) * 8;
    a.put(x, y, [hex('e6bd74'), hex('cf9a4f'), hex('f3dba4')][i % 3]);
  }
});

const plume = ramp('8a5f3c'), plumeL = ramp('e9dcc0'), wind = ramp('5fb0a4');
export const eagle = creature(64, 48, 31, (a, k, g) => {
  const down = k === 6, dive = k === 5, flap = [0.2, 1, 0.1, -0.8, 1.2, 0.9][k] ?? 0, cx = 30 + (dive ? 4 : 0), cy = down ? g - 5 : g - 20 + (dive ? 6 : 0) - flap * 1.4, tilt = dive ? 0.6 : 0;
  const R = (dx: number, dy: number): [number, number] => [cx + dx * Math.cos(tilt) - dy * Math.sin(tilt), cy + dx * Math.sin(tilt) + dy * Math.cos(tilt)];
  const wing = (away: boolean) => {
    const r = away ? far(plume) : plume, w = away ? far(wind) : wind, bx = away ? 5 : 1;
    for (let i = 6; i >= 0; i--) {
      const t = i / 6;
      let tip: [number, number];
      if (down) tip = [cx - 6 - i * 2.6 + (away ? 22 : 0), g - 1 - (away ? 1 : 0) - i * 0.5];
      else {
        const ang = -Math.PI / 2 - (0.15 + t * 1.15) + (1 - flap) * -0.75 + (away ? 0.5 : 0);
        const L = 23 - t * 8;
        tip = R(bx + Math.cos(ang) * L, -1 + Math.sin(ang) * L * (flap < -0.4 ? 0.8 : 1));
      }
      a.part(i % 2 ? r : [r[0], r[1], r[2], r[3], r[3]], [tube([[...R(bx, -1), 3], [(R(bx, -1)[0] + tip[0]) / 2, (R(bx, -1)[1] + tip[1]) / 2, 2.7], [...tip, 1.1]] as Triple[])], { skin: (x, y) => (Math.hypot(x - tip[0], y - tip[1]) < 4.4 ? w : undefined) });
    }
    a.part(r, [ell(...R(bx, -2.4), 4.6, 3.8, 0.3)], { fur: 0.5 });
  };
  wing(true);
  for (const o of [-2, 0, 2]) a.part(o ? plume : wind, [poly([R(-7, o * 0.6 - 1), R(-17, o * 2 - 1.6), R(-17, o * 2 + 1.4), R(-7, o * 0.6 + 1.6)])]);
  if (!down) for (const o of [2.6, -0.4]) {
    const reach = dive ? 7 : 0;
    a.part(plumeL, [tube([[...R(o - 1, 3), 2], [...R(o + 1 + reach * 0.5, 6.4), 1.3]] as Triple[])]);
    a.part(ramp('f0b03a'), [tube([[...R(o + 1 + reach * 0.5, 6.6), 1], [...R(o + 1.6 + reach, 9.4), 0.9]] as Triple[])]);
    a.dots([R(o + 0.4 + reach, 10.6), R(o + 2 + reach, 11), R(o + 3.6 + reach, 10.2)], INK);
  }
  a.part(plume, [ell(...R(-0.6, 0), 8.4, 4.8, tilt - 0.12)], { fur: 0.55 });
  a.part(plumeL, [ell(...R(3, 1.8), 4.6, 2.8, tilt)], { soft: true, fur: 0.4 });
  const [hx, hy] = down ? [cx + 11, g - 4] : R(9, -4.6);
  a.part(plumeL, [ell(hx, hy, 4.2, 3.9), ell(hx - 2, hy + 2, 3.6, 3.2, 0, 9)], { fur: 0.2 });
  a.part(plumeL, [poly([[hx - 2, hy - 2], [hx - 7, hy - 5.4], [hx - 1, hy - 4]]), poly([[hx - 3, hy - 0.6], [hx - 8, hy - 1.6], [hx - 3, hy + 1.4]])], { soft: true, lift: -0.2 });
  a.part(ramp('f0b03a'), [tube(curve([[hx + 3, hy + 0.2, 1.8], [hx + 6, hy + 0.6, 1.4], [hx + 7, hy + 3, 0.5]], 4))]);
  if (dive) a.part(ramp('f0b03a'), [tube([[hx + 3, hy + 2.6, 1], [hx + 5, hy + 4, 0.6]])]);
  eye(a, hx + 1, hy - 1, 'ffcf4a', 2, down);
  wing(false);
}, (a, k) => {
  if (k !== 5) return;
  for (const [x, y, l] of [[4, 8, 9], [10, 3, 7], [2, 20, 8], [14, 40, 8]]) a.line(x, y, x + l, y + l * 0.55, 0xd8f6ee);
});

/** Đụn cát chạy trên mặt đất khi Sa Hạt chui bên dưới. */
export const mound = creature(34, 12, 17, (a, k, g) => {
  const push = k % 2 ? 1 : -1;
  a.part(sand, [ell(16, g + 1, 13, 5, 0, 9), ell(19 + push, g - 2, 7, 4.6, 0, 7)], { fur: 0.5 });
  a.part(sandD, [ell(20 + push, g - 3, 2.6, 1.6)], { soft: true });
  for (let i = 0; i < 9; i++) a.put(3 + rnd(i, k, 8) * 28, g - 3 - rnd(i, k, 9) * 7, [hex('e6bd74'), hex('cf9a4f'), hex('f3dba4')][i % 3]);
});
