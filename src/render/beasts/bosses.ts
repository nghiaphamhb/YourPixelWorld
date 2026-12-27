/** Các boss: to gấp mấy lần yêu thú thường, vẽ trên cùng khung và cọ. */
import { curve, ell, far, hex, INK, poly, ramp, rnd, tube, type Shape } from './brush.ts';
import { eye, quadruped } from './rig.ts';

const teeth = hex('f7f0dc');
const gum = ramp('a83a3a');

const pelt = ramp('4a4660', 'e8d8f0');
const pale = ramp('cfc8d8');
const crimson = ramp('c0324a', 'ffc0a0');
const nose = [0x6a6080, 0x3a3048, INK, INK, INK];
const moon = [0xfff0e0, 0xff9a8a, 0xe0405a, 0xa82048, 0x701838];

/** Trăng khuyết: một hình tròn khoét đi hình tròn khác. */
const crescent = (x: number, y: number): Shape =>
  Object.assign((px: number, py: number) => (Math.hypot(px - x, py - y) < 3.3 && Math.hypot(px - x - 1.6, py - y + 1) > 2.8 ? ([0, -0.6, 0.8] as [number, number, number]) : undefined), {
    box: [x - 4, y - 4, x + 4, y + 4] as Shape['box'],
  });

/** Huyết Nguyệt Lang Vương: sói đen bờm đỏ, trăng khuyết giữa trán. */
export const wolfKing = quadruped({
  w: 118, h: 72, pad: 6, size: 2.2, hide: pelt, under: pale, paw: pale, claw: 'ff8a7a',
  rump: [30, 21, 8.6], chest: [50, 23.5, 11.4], belly: -0.6, leg: [5, 2.7, 3.6], head: [64, 37], neck: [10, 7], body: { fur: 0.5 }, shag: 17, legLook: { fur: 0.35 },
  behind: (a, f, { x, y }) => {
    const up = f.pose === 'strike' ? 8 : f.down ? -8 : f.pose === 'windup' ? 4 : 0;
    const tip = [x(3), y(36 + up * 1.4)];
    a.part(pelt, [tube(curve([[x(24), y(25), 3], [x(15), y(23 + up), 5.6], [x(8), y(28 + up * 1.4), 4.6], [x(2.6), y(37 + up * 1.4), 1]], 6)), ell(x(13), y(24 + up), 5.6, 5.6, 0.3, 11)], {
      fur: 0.6,
      skin: (px, py) => (Math.hypot(px - tip[0], py - tip[1]) < 8 + rnd(px, py) * 3 ? crimson : undefined),
    });
  },
  over: (a, f, { x, y }) => {
    if (f.down) {
      a.part(pelt, [ell(x(52), y(25), 13, 8, 0, 19)], { fur: 0.7 });
      return;
    }
    for (const [u, v, long] of [[38, 33, 9], [43, 36, 11], [48, 39, 12], [53, 42, 12]]) a.part(crimson, [poly([[x(u - 3), y(v - 2)], [x(u - long), y(v + long * 0.55)], [x(u + 4), y(v + 1)]])]);
    a.part(pelt, [ell(x(51), y(29), 12.4, 12, -0.3, 21)], { fur: 0.7 });
    a.part(pale, [ell(x(57), y(21), 5.4, 8.6, 0.25, 13)], { fur: 0.6 });
  },
  face: (a, x, y, f) => {
    // Lấy đà thì ngửa cổ lên, dáng ấy cũng là lúc tru.
    if (f.pose === 'windup') {
      x += 3;
      y -= 9;
    }
    a.part(far(pelt), [poly([[x + 2, y - 6], [x + 6, y - 18], [x + 9, y - 6]])]);
    if (f.jaw > 0.3) {
      a.part(pale, [tube([[x + 4, y + 6.6, 3.2], [x + 14, y + 7 + f.jaw * 4, 1.8]])]);
      a.part(gum, [tube([[x + 6, y + 5.6, 2.2], [x + 14, y + 5.4 + f.jaw * 2.4, 1.6]])], { soft: true });
      for (const u of [13, 10]) a.dots([[x + u, y + 5 + f.jaw * 3.4], [x + u, y + 4 + f.jaw * 3.4]], teeth);
    }
    a.part(pelt, [ell(x, y, 10.4, 9.4, 0, 19), ell(x + 2, y, 9.4, 8.6)], { fur: 0.5 });
    a.part(pale, [ell(x - 1, y + 5, 7, 5, 0.3, 13), tube([[x + 6, y + 3.2, 4.4], [x + 15, y + 3, 2.8]])], { soft: true, fur: 0.25 });
    a.part(pelt, [tube([[x + 4, y - 0.4, 2.8], [x + 14.4, y + 0.4, 1.5]])], { soft: true });
    a.part(nose, [ell(x + 17, y + 1.4, 2, 1.7)]);
    a.line(x + 9, y + 6.6, x + 16, y + 5.6, pale[4]);
    a.dots([[x + 14, y + 6], [x + 14, y + 7], [x + 14, y + 8], [x + 11, y + 7], [x + 11, y + 8]], teeth);
    a.part(pelt, [poly([[x - 8, y - 5], [x - 8, y - 18.6], [x + 1, y - 7.4]])], { fur: 0.4 });
    a.part(crimson, [poly([[x - 6, y - 7.6], [x - 6, y - 13.4], [x - 2, y - 8]])], { soft: true });
    a.part(moon, [crescent(x + 4, y - 5)], { soft: true });
    eye(a, x + 4, y - 0.6, 'ff4a4a', 3, f.down);
    if (!f.down) a.put(x + 4, y, 0xffe0c0);
    a.line(x + 1, y + 2.4, x + 3, y + 4.4, crimson[2]);
  },
});
