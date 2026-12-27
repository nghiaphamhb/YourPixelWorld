/** Khung chung của thú bốn chân, quay sang phải. Loài nào trông thế nào khai báo ở `furred.ts`. */
import { Art, curve, ell, far, hex, INK, tube, type Drawing, type Look, type Pose, type Ramp, type Triple } from './brush.ts';

interface Frame {
  pose: Pose;
  /** Cả thân dời đi, rồi riêng đầu dời thêm. */
  dx: number;
  dy: number;
  headX: number;
  headY: number;
  /** Mồm há từ 0 tới 1. */
  jaw: number;
  /** Chân trước gần, trước xa, sau gần, sau xa: lệch ngang và nhấc lên. */
  feet: [number, number][];
  down: boolean;
}

/** Đổi toạ độ tính từ mặt đất, theo thân đang dời, sang toạ độ bản vẽ. */
interface Place {
  x(n: number): number;
  y(n: number): number;
}

type Extra = (a: Art, f: Frame, at: Place) => void;

interface Quadruped {
  w: number;
  h: number;
  size: number;
  hide: Ramp;
  under?: Ramp;
  paw?: Ramp;
  claw?: string;
  /** Chừa thêm bên trái cho đuôi. */
  pad?: number;
  /** Mông và ngực: x, độ cao so với đất, bán kính. */
  rump: Triple;
  chest: Triple;
  belly?: number;
  /** Bề dày chân trên, chân dưới, nửa bàn chân. */
  leg: Triple;
  hoof?: boolean;
  head: [number, number];
  /** Bán kính cổ ở ngực và ở đầu. */
  neck?: [number, number];
  body?: Look;
  legLook?: Look;
  /** Số chỏm lông quanh ngực. */
  shag?: number;
  /** Vẽ sau thân, vẽ đè lên thân, vẽ đầu, và vẽ thêm khi đã viền xong. */
  behind?: Extra;
  over?: Extra;
  face(a: Art, x: number, y: number, f: Frame): void;
  finish?(a: Art, f: Frame): void;
}

function frameOf(pose: Pose, size: number): Frame {
  const r = (v: number) => Math.round(v * size);
  const still: Frame = { pose, dx: 0, dy: 0, headX: 0, headY: 0, jaw: 0, feet: [[0, 0], [0, 0], [0, 0], [0, 0]], down: pose === 'down' };
  switch (pose) {
    case 'stand':
      return still;
    case 'stepA':
      return { ...still, headY: r(0.6), feet: [[r(3), 0], [r(-2.6), r(1)], [r(-2.6), 0], [r(2.6), r(1)]] };
    case 'pass':
      return { ...still, dy: -1, feet: [[0, 0], [r(0.6), r(1.6)], [r(0.6), r(1.4)], [0, 0]] };
    case 'stepB':
      return { ...still, headY: r(0.6), feet: [[r(-2.6), r(1)], [r(3), 0], [r(2.6), r(1)], [r(-2.6), 0]] };
    case 'windup':
      return { ...still, dx: r(-2), dy: r(1.4), headX: r(-1), headY: r(2), jaw: 0.35, feet: [[r(3), 0], [r(3.4), 0], [r(0.4), 0], [r(1), 0]] };
    case 'strike':
      return { ...still, dx: r(3), dy: r(-1), headX: r(2), headY: r(-0.5), jaw: 1, feet: [[r(4.4), r(3)], [r(5.4), r(4.4)], [r(-5), 0], [r(-4), 0]] };
    case 'down':
      return { ...still, jaw: 0.2 };
  }
}

function drawQuadruped(q: Quadruped, pose: Pose, scale: number): Art {
  const { rump, chest, size, hide } = q;
  const a = new Art(q.w, q.h, scale);
  const f = frameOf(pose, size);
  const ground = q.h - 2;
  /** Gục thì cả thân hạ xuống tới đất. */
  const sunk = f.down ? Math.min(rump[1] - rump[2], chest[1] - chest[2]) - 0.4 : 0;
  const at: Place = { x: (n) => n + f.dx + (q.pad ?? 0), y: (n) => ground - n + f.dy + sunk };
  const paw = q.paw ?? hide;
  const claw = hex(q.claw ?? 'e9e2cf');

  const leg = (front: boolean, away: boolean, [dx, up]: [number, number]) => {
    const [thigh, shin, foot] = q.leg;
    const base = front ? chest : rump;
    const topX = at.x(base[0] + (front ? 0.5 : -0.5) + (away ? (front ? 3.4 : 3) * size : 0));
    const topY = at.y(base[1] - base[2] * 0.25);
    let footX = topX + (front ? 0.6 : -0.6) * size - f.dx + dx;
    let footY = ground - up - 0.6;
    let joints: Triple[];
    if (f.down) {
      footX = topX + (front ? 7 : -3.5) * size + (away ? 1 : 0);
      footY = ground - (away ? 2.2 : 0.9);
      joints = [[topX, topY + 0.5, thigh], [(topX + footX) / 2, footY - 0.4, shin], [footX, footY, shin]];
    } else if (front) {
      joints = [[topX, topY, thigh], [(topX + footX) / 2 + 0.7 * size, (topY + footY) / 2, (thigh + shin) / 2], [footX, footY, shin]];
    } else {
      const long = footY - topY;
      joints = [[topX, topY, thigh * 1.25], [(topX + footX) / 2 + 1.3 * size, topY + long * 0.45, thigh * 0.9], [(topX + footX) / 2 - 0.9 * size + dx * 0.15, topY + long * 0.72, shin], [footX, footY, shin]];
    }
    a.part(away ? far(hide) : hide, [tube(curve(joints, 4))], q.legLook);
    a.part(away ? far(paw) : paw, [ell(footX + foot * 0.45, footY + 0.1, foot, Math.max(1.1, foot * 0.62))], { soft: true });
    if (q.hoof || foot <= 1.7) return;
    for (let i = 0; i < 3; i++) a.put(footX + foot * 1.35 - i * Math.max(1, Math.floor(foot * 0.55)), Math.min(ground, footY + foot * 0.55), away ? far([claw])[0] : claw);
  };

  leg(false, true, f.feet[3]);
  leg(true, true, f.feet[1]);
  q.behind?.(a, f, at);
  const middle: Triple = [at.x((rump[0] + chest[0]) / 2), at.y((rump[1] + chest[1]) / 2 - (q.belly ?? 0)), ((rump[2] + chest[2]) / 2) * 0.94];
  const trunk = [tube(curve([[at.x(rump[0]), at.y(rump[1]), rump[2]], middle, [at.x(chest[0]), at.y(chest[1]), chest[2]]], 6))];
  if (q.shag) trunk.push(ell(at.x(chest[0]), at.y(chest[1]), chest[2] * 1.08, chest[2] * 1.08, 0, q.shag));
  a.part(hide, trunk, { ...q.body, skin: (x, y, n) => q.body?.skin?.(x, y, n) ?? (n[1] > 0.55 ? q.under : undefined) });
  const headX = at.x(q.head[0]) + f.headX + (f.down ? 1.5 * size : 0);
  const headY = f.down ? ground - size * 4.2 : at.y(q.head[1]) + f.headY;
  if (q.neck) a.part(hide, [tube([[at.x(chest[0] + 1), at.y(chest[1] + 1), q.neck[0]], [headX - 1, headY + 1, q.neck[1]]])], { ...q.body, soft: true });
  leg(false, false, f.feet[2]);
  leg(true, false, f.feet[0]);
  q.over?.(a, f, at);
  q.face(a, headX, headY, f);
  a.outline();
  q.finish?.(a, f);
  return a;
}

export function quadruped(q: Quadruped): Drawing {
  return { footX: Math.round((q.rump[0] + q.chest[0]) / 2 + (q.pad ?? 0)), draw: (pose, scale) => drawQuadruped(q, pose, scale) };
}

/** Mắt thú: tròng sáng, con ngươi, chân mày dữ. */
export function eye(a: Art, x: number, y: number, iris: string, big = 2, shut = false, dark = INK, brow = true): void {
  x = Math.round(x);
  y = Math.round(y);
  if (shut) {
    for (let i = 0; i <= big; i++) a.put(x + i - 1, y + 1, dark);
    return;
  }
  for (let j = 0; j < big; j++) for (let i = 0; i < big; i++) a.put(x + i, y + j, hex(iris));
  a.put(x + big - 1, y + (big > 2 ? 1 : 0), dark);
  a.put(x + big - 1, y + big - 1, dark);
  if (brow) for (let i = -1; i <= big; i++) a.put(x + i, y - 1 + (big > 2 && i > big - 2 ? 1 : 0), dark);
}
