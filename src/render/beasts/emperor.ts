/** Vạn Thú Yêu Hoàng: đầu rồng, thân phủ vảy vàng, bờm và bốn đuôi đỏ, sừng ngọc, móng giẫm lửa ngọc; và viên yêu đan nó nhả ra. */
import { Art, curve, ell, far, hex, poly, ramp, rnd, tube, type Drawing, type Ramp } from './brush.ts';
import { dragonHead } from './crawlers.ts';
import { fire } from './furred.ts';
import { quadruped } from './rig.ts';

const royal = ramp('d99a3a', 'fff6c8', '5a1a3a');
const royalLight = ramp('f3e3b8');
const crimson = ramp('b8283e', 'ffb888', '3a1040');
const jade = ramp('4fd0b0', 'ffffff', '1a3a6a');
const jadeFire = ['ffffff', 'b8ffe8', '4fe0c0', '2a90b8', '2a4a90'].map(hex);

export const beastEmperor = quadruped({
  w: 132, h: 90, pad: 8, size: 2.5, hide: royal, under: royalLight, paw: ramp('4a3040'), hoof: true,
  rump: [36, 27, 9.4], chest: [57, 30, 11.8], belly: 0.6, leg: [6.6, 4.2, 4.8], head: [74, 52], neck: [11, 7.4],
  body: {
    // Vảy xếp so le từng hàng.
    skin: (x, y, n) => {
      if (n[1] > 0.5) return undefined;
      const row = Math.floor(y / 3);
      const u = (((x + (row & 1) * 2) % 4) + 4) % 4;
      const v = ((y % 3) + 3) % 3;
      return v === 2 && u !== 1 ? -0.45 : u === 1 && v === 1 ? 0.25 : undefined;
    },
  },
  behind: (a, f, { x, y }) => {
    const up = f.pose === 'strike' ? 5 : f.down ? -14 : f.pose === 'windup' ? 4 : 0;
    const tails: [number, number, Ramp][] = [[20, 62, far(crimson, 0.25)], [9, 53, crimson], [3, 40, far(crimson, 0.15)], [5, 27, crimson]];
    for (const [ex, ey, r] of tails) {
      const tip = f.down ? ey * 0.38 : ey + up;
      a.part(r, [tube(curve([[x(29), y(32), 3], [x((ex + 26) / 2 - 2), y((tip + 30) / 2 - 2), 5], [x(ex + 1), y(tip - 5), 4.6], [x(ex), y(tip + 3), 0.8]], 7))], {
        fur: 0.4,
        skin: (px, py) => (Math.hypot(px - x(ex), py - y(tip)) < 6 + rnd(px, py) * 2 ? royal : undefined),
      });
    }
    if (!f.down) for (let i = 0; i < 6; i++) a.part(crimson, [poly([[x(34 + i * 4.4), y(35 + i * 1.4)], [x(30 + i * 4.4), y(42 + i * 1.9)], [x(39 + i * 4.4), y(37 + i * 1.4)]])]);
  },
  over: (a, f, { x, y }) => {
    if (f.down) {
      a.part(crimson, [ell(x(60), y(30), 15, 10, 0, 23)], { fur: 0.7 });
      return;
    }
    a.part(crimson, [ell(x(61), y(41), 14, 15, 0.35, 25)], { fur: 0.7 });
    a.part(royalLight, [ell(x(66), y(30), 5, 8, 0.2, 13)], { fur: 0.4 });
    f.feet.forEach(([dx, lifted], i) => {
      const foot = (i < 2 ? 58 : 34) + (i % 2 ? 9 : 0) + dx;
      if (!lifted) fire(a, x(foot) - 5, y(0) - f.dy - 1, 2, 5, -1, jadeFire);
    });
  },
  face: (a, x, y, f) => {
    if (f.pose === 'windup') {
      x += 2;
      y -= 5;
    }
    for (const [dx, dy, ex, ey] of [[-4, -8, -20, -18], [-6, -2, -23, -6], [-6, 4, -20, 6]]) a.part(crimson, [poly([[x + dx, y + dy - 4], [x + ex, y + ey], [x + dx + 2, y + dy + 5]])], { fur: 0.5 });
    dragonHead(a, x, y, 2.05, royal, royalLight, crimson, jade, '6affe0', f.jaw, f.down);
    a.part(jade, [ell(x + 5, y - 7.6, 2)]);
    a.part(crimson, [poly([[x + 4, y + 8], [x + 6, y + 18], [x + 12, y + 8]])], { fur: 0.5 });
  },
  finish: (a, f) => {
    if (f.down) return;
    const count = f.pose === 'strike' || f.pose === 'windup' ? 40 : 18;
    for (let i = 0; i < count; i++) {
      const x = Math.round(6 + rnd(i, 61, f.dx) * 110);
      const y = Math.round(3 + rnd(i, 62, f.dy) * 58);
      if (!a.isEmpty(x, y)) continue;
      const color = i % 2 ? jadeFire[1 + (i % 3)] : royal[i % 3];
      a.put(x, y, color);
      if (i % 4 === 0) a.put(x, y - 1, color);
    }
  },
});

/** Yêu đan lơ lửng trên mặt đất. Dáng ra đòn là lúc loé lên sắp bị nuốt lại, dáng nằm là đã vỡ. */
export const pearl: Drawing = {
  footX: 14,
  draw(pose, scale) {
    const a = new Art(29, 38, scale);
    const g = 36;
    if (pose === 'down') {
      for (const [x, y, r] of [[8, 2, 3], [14, 3, 4], [20, 2, 3], [24, 1, 1.6], [4, 1, 1.4]]) a.part(jade, [ell(x, g - y, r, r * 0.8)]);
      a.outline();
      return a;
    }
    const hot = pose === 'strike';
    for (const [dx, tall] of [[-7, 9], [7, 9], [-3, 15], [4, 14]]) fire(a, 14 + dx, g - 16, 2.4, tall + (hot ? 5 : 0), dx < 0 ? 0.4 : -0.4, jadeFire);
    a.part(hot ? ramp('b8ffe8', 'ffffff', '2a90b8') : jade, [ell(14, g - 17, 8.4)], {
      // Vân mây xoáy trong viên đan.
      skin: (x, y) => (Math.sin(Math.atan2(y - g + 17, x - 14) * 2 + Math.hypot(x - 14, y - g + 17) * 0.9) > 0.6 ? 0.45 : undefined),
    });
    a.part(royalLight, [ell(11, g - 20.6, 2, 1.5)], { soft: true });
    a.outline();
    for (let i = 0; i < 12; i++) {
      const [x, y] = [Math.round(4 + rnd(i, 71) * 20), Math.round(g - 6 + rnd(i, 72) * 5)];
      if (a.isEmpty(x, y)) a.put(x, y, jadeFire[1 + (i % 3)]);
    }
    return a;
  },
};
