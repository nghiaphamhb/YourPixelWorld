/** Thú bốn chân: mỗi loài một bộ lông, một cái đầu, trên khung chung của `rig.ts`. */
import { curve, ell, far, hex, INK, poly, ramp, rnd, tube, type Art } from './brush.ts';
import { eye, quadruped } from './rig.ts';

const teeth = hex('f7f0dc'), gum = hex('a83a3a');
const wolfFur = ramp('8a90a6'), wolfLight = ramp('d3d8e2');
export const wolf = quadruped({
  w: 44, h: 28, pad: 2, size: 1, hide: wolfFur, under: wolfLight, paw: wolfLight,
  rump: [12, 9.5, 4], chest: [21, 10.2, 4.8], belly: -0.4, leg: [2.3, 1.3, 1.7], head: [27, 15.5], neck: [4, 3], body: { fur: 0.35 }, shag: 9,
  behind: (a, f, { x, y }) => {
    const up = f.pose === 'strike' ? 3 : f.down ? -3 : 0;
    a.part(wolfFur, [tube(curve([[x(9.5), y(11), 1.6], [x(6), y(10 + up), 2.5], [x(3), y(12 + up * 1.4), 1]], 5))], { fur: 0.4 });
    a.part(wolfLight, [ell(x(2.6), y(12.4 + up * 1.4), 1.2)], { soft: true });
  },
  over: (a, _f, { x, y }) => {
    a.part(ramp('6a7088'), [poly([[x(13), y(14)], [x(20), y(16)], [x(24), y(16)], [x(21), y(13)], [x(16), y(12.4)]])], { soft: true, fur: 0.6 });
    a.part(wolfLight, [ell(x(24), y(9.6), 2.6, 3.6, 0.3, 7)], { soft: true, fur: 0.4 });
  },
  face: (a, x, y, f) => {
    a.part(far(wolfFur), [poly([[x + 0.5, y - 3], [x + 1.5, y - 8.5], [x + 4, y - 3.4]])]);
    if (f.jaw > 0.3) {
      a.part(wolfLight, [tube([[x + 2, y + 3, 1.6], [x + 6.5, y + 3 + f.jaw * 1.8, 1]])]);
      a.part([gum, gum, gum, gum, gum], [tube([[x + 3, y + 2.6, 1], [x + 6.5, y + 2.4 + f.jaw, 0.8]])], { soft: true });
    }
    a.part(wolfFur, [ell(x, y, 5, 4.6, 0, 11), ell(x + 1, y, 4.4, 4.2)], { fur: 0.3 });
    a.part(wolfLight, [ell(x - 0.4, y + 2.6, 3.2, 2.2, 0.3, 7), tube([[x + 3, y + 1.6, 2.1], [x + 7, y + 1.4, 1.4]])], { soft: true });
    a.part(wolfFur, [tube([[x + 2, y, 1.3], [x + 6.8, y + 0.2, 0.7]])], { soft: true });
    a.dots([[x + 8, y + 0.4], [x + 8, y + 1], [x + 7, y + 0.2]], INK);
    if (f.jaw > 0.3) a.dots([[x + 7, y + 3], [x + 5, y + 3]], teeth);
    else a.line(x + 4, y + 3, x + 7, y + 2.6, mixInk(wolfLight[3]));
    a.part(wolfFur, [poly([[x - 3.6, y - 2.6], [x - 3.2, y - 8.6], [x + 0.6, y - 3.6]])]);
    a.dots([[x - 2.4, y - 5], [x - 2.4, y - 4], [x - 1.6, y - 4]], hex('c98a94'));
    eye(a, x + 1.6, y - 1, 'ffcf4a', 2, f.down);
  },
});

function mixInk(c: number) {
  return ((c >> 1) & 0x7f7f7f) + 0x100c14;
}

const bearFur = ramp('7d5338'), bearLight = ramp('c69a6c');
export const bear = quadruped({
  w: 58, h: 35, size: 1.35, hide: bearFur, paw: ramp('5b3a28'),
  rump: [14, 12, 8.6], chest: [27, 13, 8.8], belly: -0.6, leg: [4.4, 3.2, 3.2], head: [37, 18], neck: [7, 5], body: { fur: 0.4 }, shag: 15, legLook: { fur: 0.3 },
  behind: (a, _f, { x, y }) => a.part(bearFur, [ell(x(5.5), y(16), 2)]),
  over: (a, _f, { x, y }) => {
    a.part(bearFur, [ell(x(26), y(20), 6.4, 3.6, -0.1, 11)], { soft: true, lift: 0.1, fur: 0.4 });
    a.part(bearLight, [poly([[x(31.5), y(8.5)], [x(34), y(12)], [x(36.4), y(12.4)], [x(34), y(6.6)]], [0, 0, 1])], { soft: true });
  },
  face: (a, x, y, f) => {
    a.part(far(bearFur), [ell(x + 3.6, y - 6.2, 2.4)]);
    if (f.jaw > 0.3) {
      a.part(bearLight, [tube([[x + 4, y + 4.6, 2.4], [x + 9, y + 4.8 + f.jaw * 2.2, 1.6]])]);
      a.part([gum, gum, gum, gum, gum], [tube([[x + 4, y + 4, 1.4], [x + 9, y + 3.8 + f.jaw * 1.2, 1.2]])], { soft: true });
    }
    a.part(bearFur, [ell(x, y, 7.4, 6.8, 0, 15), ell(x + 1, y, 6.8, 6.4)], { fur: 0.35 });
    a.part(bearLight, [tube([[x + 5, y + 2.2, 3.3], [x + 8.6, y + 2.2, 2.6]])], { soft: true });
    a.part(bearLight, [ell(x + 3, y - 2.7, 1.5, 0.8)], { soft: true });
    a.dots([[x + 10, y], [x + 11, y], [x + 10, y + 1], [x + 11, y + 1], [x + 9, y]], INK);
    a.put(x + 10, y, 0x6a5f7a);
    if (f.jaw > 0.3) a.dots([[x + 10, y + 4], [x + 10, y + 5], [x + 7, y + 4.6]], teeth);
    else a.line(x + 6, y + 4, x + 9, y + 4.2, bearLight[4]);
    a.part(bearFur, [ell(x - 3.6, y - 6, 2.7)]);
    a.part(bearLight, [ell(x - 3.4, y - 5.6, 1.3)], { soft: true, lift: -0.4 });
    eye(a, x + 3, y - 1, 'ffb84a', 2, f.down);
  },
});

const hog = ramp('6b4f45'), hogLight = ramp('a88470'), bristle = ramp('3f2f38'), iron = ramp('b4bfca', 'ffffff', '2a2a50');
export const boar = quadruped({
  w: 52, h: 28, pad: 2, size: 1.05, hide: hog, paw: ramp('3a2c30'), hoof: true,
  rump: [12, 9.6, 5.6], chest: [22, 10.8, 6.6], belly: -0.2, leg: [2.8, 1.5, 1.6], head: [30, 9.6], body: { fur: 0.4 },
  behind: (a, f, { x, y }) => a.part(hog, [tube(curve([[x(7), y(12), 0.8], [x(4.6), y(13.4 + (f.pose === 'strike' ? 2 : 0)), 0.6], [x(3.6), y(11), 0.7]], 4))]),
  over: (a, f, { x, y }) => {
    const n = f.pose === 'windup' || f.pose === 'strike' ? 2.4 : 1;
    for (let i = 0; i < 7; i++) {
      const u = 11 + i * 2.7, t = 14.4 + Math.sin(i / 2.3) * 3;
      a.part(bristle, [poly([[x(u), y(t)], [x(u - 1.6), y(t + 1.6 + n)], [x(u + 2.6), y(t + 0.4)]])], { soft: true });
    }
  },
  face: (a, x, y, f) => {
    a.part(far(hog), [poly([[x - 1, y - 4], [x + 0.6, y - 8], [x + 3, y - 4]])]);
    if (f.jaw > 0.3) a.part(hogLight, [tube([[x + 2, y + 4, 1.8], [x + 7, y + 4.6 + f.jaw, 1.2]])]);
    a.part(hog, [ell(x - 0.6, y, 5.8, 5.4), tube([[x, y + 0.6, 4.8], [x + 7.4, y + 2, 2.7]])], { fur: 0.35 });
    a.part(hogLight, [ell(x + 8.8, y + 2, 1.7, 2.7)]);
    a.dots([[x + 9, y + 1], [x + 9, y + 3]], hex('4a2c30'));
    a.part(iron, [tube(curve([[x + 4.6, y + 4, 1.5], [x + 8.4, y + 4.2, 1.3], [x + 10.4, y + 0.6, 0.8], [x + 10.2, y - 3, 0.5]], 5))], { lift: 0.25 });
    a.part(hog, [poly([[x - 4.6, y - 3], [x - 5.4, y - 8], [x - 0.4, y - 4]])]);
    a.dots([[x - 3.6, y - 5], [x - 3, y - 4]], hex('c98a7a'));
    eye(a, x + 1.6, y - 1.6, 'ff7a4a', 2, f.down);
  },
});

const demon = ramp('8f2f45', 'ffb090'), ash = ramp('4a2038'), bone = ramp('ead9b2');
const flame = ['fff3c4', 'ffc04a', 'f0702a', 'a83ad0', '5a2496'].map(hex);

/** Lưỡi lửa: phần gốc sáng, ngọn tím. */
export function fire(a: Art, x: number, y: number, w: number, tall: number, lean = -1, tone = flame) {
  for (let j = 0; j <= tall; j++) {
    const t = j / tall, half = w * 1.3 * (1 - t * t) ** 0.9 * (0.85 + 0.25 * Math.sin(j * 1.3 + x));
    const cx = x + lean * t * t * tall * 0.55 + Math.sin(j * 0.9 + x) * 0.5;
    for (let i = -Math.ceil(half); i <= half; i++) {
      const e = Math.abs(i) / Math.max(half, 0.6);
      const k = t * 3 + e * 1.5;
      a.put(cx + i, y - j, tone[Math.min(4, Math.floor(k))]);
    }
  }
}

export const fiend = quadruped({
  w: 76, h: 48, pad: 4, size: 1.6, hide: demon, paw: ash, claw: 'f3ecd6',
  rump: [17, 15.5, 7.4], chest: [32, 17.5, 9.2], belly: -0.2, leg: [4.4, 3, 3.2], head: [42.5, 23.5], neck: [7, 5],
  body: { skin: (x, y, n) => ((x * 3 + y * 7) % 17 === 0 && n[1] < 0.3 ? -0.4 : undefined) },
  behind: (a, f, { x, y }) => {
    const up = f.pose === 'strike' ? 5 : f.down ? -7 : 0;
    a.part(demon, [tube(curve([[x(11), y(18), 2.2], [x(6), y(17 + up), 1.7], [x(4), y(23 + up), 1.3]], 5))]);
    fire(a, x(4), y(23 + up), 2.6, 8);
    for (let i = 0; i < (f.down ? 0 : 5); i++) fire(a, x(13 + i * 4.4), y(21 + i * 0.9), 2.6, 6 + (i % 2) * 3 + (f.pose === 'windup' ? 3 : 0));
  },
  over: (a, f, { x, y }) => {
    a.part(ash, [f.down ? ell(x(34), y(17), 8, 6, 0, 13) : ell(x(33), y(21), 8, 7, 0, 13)], { fur: 0.4 });
    if (!f.down) for (let i = 0; i < 4; i++) fire(a, x(28 + i * 3.4), y(25 + i * 1.2), 2.4, 8 + (i % 2) * 3);
  },
  face: (a, x, y, f) => {
    const horn = (dx: number, r: typeof bone) => a.part(r, [tube(curve([[x - 2 + dx, y - 5, 2], [x - 5 + dx, y - 9, 1.7], [x - 2 + dx, y - 13.4, 1.2], [x + 3 + dx, y - 14.6, 0.6]], 5))], { skin: (px, py) => ((px + py) % 4 === 0 ? -0.35 : undefined) });
    horn(4, far(bone));
    if (f.jaw > 0.3) {
      a.part(ash, [tube([[x + 2, y + 5.4, 2.4], [x + 9, y + 5.4 + f.jaw * 2.4, 1.7]])]);
      fire(a, x + 8, y + 5, 1.6, 3, 1);
      a.dots([[x + 9, y + 4 + f.jaw * 2], [x + 6, y + 4 + f.jaw]], teeth);
    }
    a.part(demon, [ell(x, y, 7, 6.4), tube([[x + 2, y + 1.6, 4.8], [x + 9, y + 2.6, 3.2]])]);
    a.part(ash, [tube([[x + 1, y - 3, 1.8], [x + 8.6, y - 0.4, 1.2]])], { soft: true });
    a.dots([[x + 11, y + 1.4], [x + 12, y + 1.6], [x + 11, y + 2.4]], INK);
    a.line(x + 4, y + 4.8, x + 11, y + 5, ash[4]);
    a.dots([[x + 10, y + 5], [x + 10, y + 6], [x + 7, y + 5], [x + 7, y + 6]], teeth);
    horn(0, bone);
    eye(a, x + 3, y - 1.4, 'ffe25e', 2, f.down);
  },
});

const foxFur = ramp('e9e2ef', 'ffffff', '4a3a80'), foxTip = ramp('8f6fd8', 'f0d8ff', '2a1a60');
export const fox = quadruped({
  w: 56, h: 37, size: 1.05, hide: foxFur, paw: foxTip,
  rump: [21, 10, 3.9], chest: [30, 11, 4.3], belly: 0.3, leg: [2.1, 1.2, 1.6], head: [36, 17], neck: [3.4, 2.6],
  behind: (a, f, { x, y }) => {
    const s = f.pose === 'strike' ? 3 : f.pose === 'windup' ? 2 : 0;
    if (f.down) {
      [[2, 5], [5, 9], [1, 1.6]].forEach(([ex, ey]) => a.part(foxFur, [tube(curve([[x(18), y(9), 1.4], [x(10), y(ey + 2), 2.9], [x(ex), y(ey), 0.8]], 6))], { skin: (px) => (px < x(8) ? foxTip : undefined) }));
      return;
    }
    ([[12, 29 + s, 13], [5, 24 + s, 8.5], [2, 15 + s, 7]] as const).forEach(([ex, ey, mx], i) => a.part(i ? foxFur : far(foxFur, 0.2), [tube(curve([[x(19), y(11), 1.5], [x(mx + 1), y(11 + i * -0.5 + (2 - i) * 1.6), 2.5], [x(mx - 1), y((ey + 13) / 2 + 1), 3.3], [x(ex), y(ey), 0.7]], 7))], { skin: (px, py) => (Math.hypot(px - x(ex), py - y(ey)) < 6.4 + (px + py) % 2 ? foxTip : undefined) }));
  },
  over: (a, _f, { x, y }) => a.part(foxFur, [ell(x(32.4), y(11), 3.2, 4, 0.3, 9)], { soft: true, lift: 0.2 }),
  face: (a, x, y, f) => {
    a.part(far(foxFur), [poly([[x + 0.6, y - 3], [x + 3, y - 10], [x + 4.6, y - 3]])]);
    if (f.jaw > 0.3) a.part(foxFur, [tube([[x + 2, y + 2.6, 1.3], [x + 6.4, y + 3 + f.jaw * 1.4, 0.8]])]);
    a.part(foxFur, [ell(x, y, 5, 4.4), ell(x - 1.4, y + 1.8, 3.6, 2.8, 0.2, 7), tube([[x + 2, y + 0.8, 2.4], [x + 7.4, y + 1.6, 0.9]])]);
    a.dots([[x + 8, y + 1], [x + 8, y + 2]], INK);
    a.line(x + 4, y + 3, x + 7, y + 2.6, foxFur[4]);
    a.part(foxFur, [poly([[x - 4, y - 2.4], [x - 3.6, y - 10.4], [x + 1, y - 3.6]])]);
    a.part(foxTip, [poly([[x - 3, y - 4.4], [x - 2.8, y - 7.6], [x - 0.8, y - 4.4]])], { soft: true });
    a.dots([[x + 2, y - 3], [x + 1, y - 4]], hex('d8432f'));
    a.put(x + 3, y + 1.6, hex('d8432f'));
    eye(a, x + 1.6, y - 1, 'b040ff', 2, f.down, 0x3a1a60, false);
  },
});

const pard = ramp('4d5f9c', 'bfe6ff'), pardLight = ramp('b9c8e8'), bolt = hex('8ff6ff'), white = 0xffffff;
export const leopard = quadruped({
  w: 64, h: 34, size: 1.3, hide: pard, under: pardLight, paw: pard, claw: '8ff6ff',
  rump: [18, 13, 5], chest: [32, 13, 5.6], belly: 0.8, leg: [3.1, 1.7, 2.1], head: [41, 18.5], neck: [4.6, 3.6],
  body: { skin: (x, y, n) => {
    const row = Math.floor(y / 4), u = (((x + (row & 1) * 3) % 6) + 6) % 6, v = ((y % 4) + 4) % 4;
    if (n[1] > 0.45) return undefined;
    return u < 3 && v < 2 && !(u === 2 && v === 0) ? (rnd(Math.floor((x + (row & 1) * 3) / 6), row) < 0.4 ? [white, bolt, bolt, hex('4fb8e0'), hex('2f78b0')] : -1.2) : undefined;
  } },
  behind: (a, f, { x, y }) => {
    const s = f.pose === 'strike' ? 2 : f.pose === 'windup' ? 6 : f.down ? -9 : 0;
    const tip: [number, number] = [x(3), y(21 + s)];
    a.part(pard, [tube(curve([[x(14), y(15), 1.7], [x(8), y(11 + s * 0.4), 1.4], [x(4), y(15 + s * 0.8), 1.3], [tip[0], tip[1], 1.5]], 6))]);
    a.dots([[tip[0], tip[1]], [tip[0] - 1, tip[1] - 1], [tip[0] + 1, tip[1] - 1], [tip[0], tip[1] - 2]], bolt);
    a.put(tip[0], tip[1] - 1, white);
  },
  face: (a, x, y, f) => {
    a.part(far(pard), [ell(x + 3, y - 4.6, 1.9)]);
    if (f.jaw > 0.3) {
      a.part(pardLight, [tube([[x + 2, y + 3.4, 1.7], [x + 6.4, y + 3.4 + f.jaw * 2, 1.2]])]);
      a.part([gum, gum, gum, gum, gum], [tube([[x + 3, y + 3, 1], [x + 6.4, y + 2.8 + f.jaw, 0.9]])], { soft: true });
    }
    a.part(pard, [ell(x, y, 5.6, 5)]);
    a.part(pardLight, [ell(x - 0.6, y + 3, 3.4, 1.9), tube([[x + 3.4, y + 1.8, 2.2], [x + 6, y + 1.8, 1.8]])], { soft: true });
    a.dots([[x + 7, y + 0.4], [x + 8, y + 0.4], [x + 7, y + 1.4]], INK);
    if (f.jaw > 0.3) a.dots([[x + 7, y + 3], [x + 7, y + 4], [x + 5, y + 3]], teeth);
    else a.line(x + 4, y + 3.6, x + 7, y + 3.4, pardLight[4]);
    a.part(pard, [ell(x - 3, y - 4.4, 2)]);
    a.put(x - 3, y - 4, hex('c98a94'));
    a.dots([[x + 1, y - 4], [x, y - 3], [x + 1, y - 3], [x, y - 2]], bolt);
    a.dots([[x - 3, y], [x - 4, y + 1]], pard[4]);
    eye(a, x + 2, y - 1, 'fff06a', 2, f.down);
  },
  finish: (a, f) => {
    if (f.pose !== 'strike' && f.pose !== 'windup') return;
    const go = f.pose === 'strike';
    const zig = (x: number, y: number, pts: [number, number][]) => {
      let [px, py] = [x, y];
      for (const [dx, dy] of pts) {
        a.line(px + 1, py, px + dx + 1, py + dy, hex('3f9fd8'));
        a.line(px, py, px + dx, py + dy, bolt);
        px += dx;
        py += dy;
      }
      a.put(x, y, white);
    };
    zig(20, 4, [[-3, 3], [3, 1], [-3, 4]]);
    zig(34, go ? 5 : 8, [[2, 3], [-3, 1], [2, 3]]);
    if (go) {
      zig(2, 17, [[5, 1], [-2, 3], [5, 1]]);
      zig(1, 25, [[4, 0], [2, 2], [5, -1]]);
    } else zig(8, 25, [[-3, 2], [3, 1], [-2, 2]]);
  },
});
