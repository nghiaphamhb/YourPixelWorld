/** Ma Uyên Cự Viên: vượn khổng lồ sừng trâu, da nứt dung nham, lưng bốc ma hoả; tay dài chống đất. */
import { Art, curve, ell, far, hex, INK, POSES, ramp, rnd, tube, type Drawing, type Triple } from './brush.ts';
import { fire } from './furred.ts';

const fur = ramp('4e3f52', 'e8c8d8');
const skin = ramp('9a7a7c', 'ffe0c8');
const horn = ramp('ead9b2');
const lava = ['fff3c4', 'ffc04a', 'f0702a', 'c0401a', '7a2430'].map(hex);
const throat = ['8a2a3a', '7a2030', '5a1828', '401020', '300a18'].map(hex);
const teeth = hex('f7f0dc');
const glare = hex('ffd25e');

function paint(a: Art, k: number, g: number): void {
  const down = k === 6;
  /** Lấy đà thì giơ hai tay qua đầu, ra đòn thì nện cả hai xuống đất. */
  const raised = k === 4;
  const slam = k === 5;
  const stride = k === 1 ? 1 : k === 3 ? -1 : 0;
  const bob = k === 2 ? 1 : 0;
  const cx = 44 + (slam ? 5 : 0);
  const hip = g - (down ? 9 : 19) - bob;
  const sx = cx + (down ? 14 : raised ? 4 : slam ? 14 : 9);
  const sy = g - (down ? 13 : raised ? 44 : slam ? 30 : 37) - bob;

  /** Vết nứt dung nham chạy ngoằn ngoèo trên da. */
  const cracked = (x: number, y: number) => {
    const u = Math.sin((x - cx) * 0.3 + Math.sin((y - g) * 0.33) * 1.9) + 0.75 * Math.sin((y - g) * 0.27 + (x - cx) * 0.16);
    return Math.abs(u) < 0.12 && rnd(Math.floor(x / 5), Math.floor(y / 5), 2) < 0.72 ? lava : undefined;
  };

  const arm = (away: boolean) => {
    const back = away ? 2 : 0;
    const X = sx + (away ? 9 : -4);
    const Y = sy + 2;
    let elbow: [number, number];
    let fist: [number, number];
    if (down) {
      elbow = [X + 12, g - 8 - back];
      fist = [X + 25, g - 4 - back];
    } else if (raised) {
      elbow = [X + (away ? 13 : -11), Y - 12];
      fist = [X + (away ? 9 : 1), Y - 29];
    } else if (slam) {
      elbow = [X + 13, Y + 5];
      fist = [X + 23, g - 5 - back];
    } else {
      elbow = [X + 3 + (away ? 4 : -5), Y + 15];
      fist = [X + 6 + stride * (away ? -5 : 5), g - 5 - back - (stride * (away ? 1 : -1) > 0 ? 3 : 0)];
    }
    a.part(away ? far(fur) : fur, [tube([[X, Y, 8.6], [...elbow, 6.4]]), tube([[...elbow, 6.6], [...fist, 6.2]])], { fur: 0.5, skin: away ? undefined : cracked });
    a.part(away ? far(skin) : skin, [ell(fist[0] + 1, fist[1] + (raised ? -1 : 0.6), 6.4, 5.2)]);
    for (const d of [-2, 1, 4]) a.line(fist[0] + d, fist[1] + (raised ? -4 : 1), fist[0] + d, fist[1] + (raised ? -1 : 4), skin[4]);
  };

  const leg = (away: boolean) => {
    const hide = away ? far(fur) : fur;
    const sole = away ? far(skin) : skin;
    const x = cx - 10 + (away ? 11 : 0);
    const step = stride * (away ? -4 : 4);
    if (down) {
      a.part(hide, [tube([[x, hip, 7], [x - 10, g - 4, 4.6]])], { fur: 0.4 });
      a.part(sole, [ell(x - 14, g - 2.6, 4.4, 2.6)]);
      return;
    }
    a.part(hide, [tube(curve([[x, hip, 8.4], [x + 4 + step * 0.6, (hip + g) / 2 - 1, 6.4], [x + step, g - 4, 4.6]], 4))], { fur: 0.45, skin: away ? undefined : cracked });
    a.part(sole, [ell(x + 2.6 + step, g - 1.8 - (away ? 1 : 0), 6, 2.7)]);
  };

  const hx = sx + (down ? 16 : raised ? 6 : 13);
  const hy = down ? g - 10 : sy - (raised ? 12 : 9);
  /** Sừng cong ngược lên; dx, dy là gốc sừng so với tâm đầu. */
  const horned = (points: Triple[], colors = horn) => a.part(colors, [tube(curve(points, 5))], { skin: (_x, y) => (Math.round(y) % 3 === 0 ? -0.35 : undefined) });

  arm(true);
  leg(true);
  if (!down) for (let i = 0; i < 6; i++) fire(a, cx - 12 + i * 4.4, hip - 11 - i * 3.4 + (slam ? i * 1.5 : raised ? -i : 0), 3.4, 11 + (i % 2) * 4);
  a.part(fur, [tube(curve([[cx - 8, hip, 11.4], [cx + 1, (hip + sy) / 2, 13.4], [sx, sy, 14]], 5)), ell(sx - 2, sy - 1, 14.6, 13.6, 0, 23)], { fur: 0.6, skin: cracked });
  if (!down) a.part(skin, [ell(sx + 7, sy + 5, 7.6, 8.4, 0.2)], { soft: true, skin: (x) => (Math.abs(x - sx - 8) < 0.7 ? -0.6 : undefined) });
  leg(false);

  horned([[hx + 5, hy - 8, 2.4], [hx + 3, hy - 15, 2], [hx + 9, hy - 21, 0.7]], far(horn));
  a.part(fur, [ell(hx, hy, 11, 10.6, 0, 21), ell(hx + 1, hy - 3, 9.6, 8.4)], { fur: 0.5 });
  a.part(skin, [ell(hx + 4, hy + 1, 8, 7), ell(hx + 5, hy + 5, 7.4, 5)]);
  a.part(fur, [tube([[hx - 2, hy - 3.4, 2.7], [hx + 11, hy - 2.6, 2]])], { soft: true, lift: 0.1 });
  for (const d of [1, 7]) {
    if (down) {
      a.line(hx + d, hy + 0.6, hx + d + 3, hy + 0.6, INK);
      continue;
    }
    a.dots([[hx + d, hy], [hx + d + 1, hy], [hx + d + 2, hy], [hx + d + 1, hy + 1], [hx + d + 2, hy + 1]], glare);
    a.put(hx + d + 2, hy, 0xffffff);
  }
  a.dots([[hx + 6, hy + 3], [hx + 9, hy + 3]], INK);
  if (raised || slam) {
    a.part(throat, [ell(hx + 6, hy + 7, 5.4, 3.4)]);
    a.dots([[hx + 2, hy + 5], [hx + 2, hy + 6], [hx + 10, hy + 5], [hx + 10, hy + 6], [hx + 4, hy + 10], [hx + 8, hy + 10], [hx + 4, hy + 9], [hx + 8, hy + 9]], teeth);
  } else {
    a.line(hx + 1, hy + 6.6, hx + 10, hy + 6.6, INK);
    a.dots([[hx + 2, hy + 6], [hx + 2, hy + 5], [hx + 9, hy + 6], [hx + 9, hy + 5]], teeth);
  }
  horned([[hx - 5, hy - 7, 2.7], [hx - 9, hy - 14, 2.2], [hx - 4, hy - 21, 0.7]]);
  arm(false);
}

/** Lửa toé lên từ chỗ nắm đấm nện xuống. */
function sparks(a: Art, g: number): void {
  for (const side of [-1, 1]) for (let i = 0; i < 5; i++) fire(a, 82 + side * (2 + i * 4.6), g, 2.6, 10 - i * 1.4, side * 0.6);
  for (let i = 0; i < 16; i++) a.put(66 + rnd(i, 31) * 38, g - 6 - rnd(i, 32) * 18, lava[i % 3]);
}

export const apeKing: Drawing = {
  footX: 48,
  draw(pose, scale) {
    // Giơ tay thì cao hơn lúc đứng nhiều, nên chừa chỗ phía trên.
    const a = new Art(108, 84, scale);
    const k = POSES.indexOf(pose);
    paint(a, k, 82);
    a.outline();
    if (pose === 'strike') sparks(a, 82);
    return a;
  },
};
