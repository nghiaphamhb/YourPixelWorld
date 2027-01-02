/**
 * Cảnh vật rải trên bản đồ cho bớt trống: ven đường có cột chỉ đường, miếu, đình, xe hỏng, lửa trại;
 * ngoài hoang dã có phế tích, bia cổ, mộ, hang, cây cổ thụ. Thứ to thì chặn đường đi.
 * Ven đường thì chỉ để nhìn; ngoài hoang dã thì mỗi chỗ có một cơ duyên, luật ở src/sim/fortunes.ts.
 *
 * SPOTS ghi theo ô thiết kế như data/, nên xem được bằng `npm run view-map -- x,y`. Chỗ đặt không được
 * đè lên tổ yêu thú, linh thảo, đường lớn hay chỗ nằm của boss; tests/scenery.test.ts giữ điều này.
 */
import type { Segment } from './map.ts';
import { hash2 } from './noise.ts';
import { prop, type Building, type GroundPatch, type Rect, type SiteLayout } from './layoutParts.ts';

export type SceneKind =
  | 'signpost' | 'camp' | 'ashes' | 'shrine' | 'resthouse' | 'cart'
  | 'ruin' | 'sand-ruin' | 'stele' | 'tomb' | 'cavern' | 'ancient-tree' | 'abode' | 'vein' | 'arena';

type Spot = readonly [x: number, y: number];

export const SPOTS: Record<SceneKind, Spot[]> = {
  signpost: [[394.25, 805.25], [504.5, 837], [527.75, 825.5], [569.75, 828.75], [682.5, 909.25], [283.25, 721], [240, 883.75], [788, 467], [1089.75, 472], [1175.25, 492], [1344.5, 530.25], [1490.75, 545.75], [1487.5, 562.5], [1613.25, 659.75]],
  camp: [[927, 466], [1510, 716], [358.75, 792], [1308.75, 543], [753.5, 511.75]],
  ashes: [[1440.75, 653], [885, 479.75], [1063.75, 463.5], [1537.5, 744], [814.25, 466.75], [951.25, 486.25]],
  shrine: [[842, 464], [269.5, 766], [1535.25, 772.5], [655, 899], [695.75, 562.75], [999, 483.25]],
  resthouse: [[975.25, 469.75], [268.25, 798], [1556.5, 820.5], [621, 696], [728.25, 524], [1463, 674.25]],
  cart: [[1026.25, 469.5], [258.25, 838.25], [673.25, 584.75], [1217, 505.75], [599.25, 714]],
  ruin: [[555.75, 342.75], [1701.25, 898.5], [473, 1004.5], [1377.75, 381.25], [158.75, 649]],
  'sand-ruin': [[1221.75, 442], [1047.5, 661]],
  stele: [[77.25, 608.5], [909, 334.75], [1540, 300.5], [1732, 843.75]],
  tomb: [[1774.5, 526.75], [794, 652], [227, 603.25], [1230.75, 112.75], [636.25, 104], [1298.75, 731], [94.5, 156.25], [229.5, 1033.75], [1001.5, 389]],
  cavern: [[469.5, 969.5], [806.5, 201.75], [1536.5, 694.75], [458.5, 573.5], [1072.5, 321.25], [344.75, 706], [558, 593.75]],
  'ancient-tree': [[1412.25, 709.75], [859.25, 601.5], [366.75, 1008.25], [548.75, 125.25], [1802.5, 385], [103.75, 593.75], [1193.5, 246.25]],
  // Động phủ bỏ hoang, luật ở src/sim/abode.ts
  abode: [[530, 688], [786, 500], [1458, 628]],
  // Linh mạch của bốn tông môn, xem sectGrounds.ts
  vein: [[402.5, 844.5], [1696.5, 643.5], [945, 188.5], [738.5, 747]],
  // Lôi đài của đại hội tỷ thí, luật ở src/sim/tourney.ts
  arena: [[1449.375, 598.125]],
};

/** Trong một động phủ, lệch so với chỗ đặt: chỗ đứng trước cửa, tâm trận tụ linh, đá truyền tống, và bốn luống đất. */
export const ABODE = {
  door: [0, -22],
  array: [0, 30],
  stone: [88, -42],
  beds: [[-92, 0], [-92, 42], [92, 0], [92, 42]],
  bed: { w: 46, h: 30 },
} as const;

/** Lôi đài, lệch so với tâm đài: nửa bề rộng và nửa bề sâu mặt đài, chỗ người ghi danh đứng, hai góc đài của hai người đấu, và ghế khán đài. */
export const ARENA = {
  half: [150, 95],
  /** Mặt trước của đài cao chừng này. */
  rise: 12,
  registrar: [-92, 152],
  corners: [[-88, 6], [88, 6]],
  seats: [-112, -90, -68, 68, 90, 112].flatMap((x): [number, number][] => [[x, -116], [x, -141]]),
} as const;

const flagstones = (halfWidth: number, top: number, bottom: number, tone?: 'sand'): GroundPatch => ({ kind: 'flagstones', x: -halfWidth, y: top, w: halfWidth * 2, h: bottom - top, tone });

/** Phế tích có hai kiểu: sân có cổng phía trước, và sân có cổng phía sau. */
function ruin(turned: boolean, stone?: 'sand'): Pick<SiteLayout, 'buildings' | 'patches'> {
  const old = (kind: Building['kind'], x: number, y: number, w: number, d: number, flip = false): Building => ({ kind, x, y, w, d, flip, stone });
  const wall = (x: number, y: number, flip = false) => old('ruinwall', x, y, 68, 8, flip);
  const column = (x: number, y: number) => old('column', x, y, 52, 8);
  return {
    buildings: turned
      ? [old('ruingate', 4, -36, 66, 8), wall(-92, 50, true), wall(96, 40), column(-84, -20), column(88, -26), old('turtle', 6, 14, 46, 14)]
      : [wall(-62, -36), wall(78, -44, true), old('ruingate', 6, 58, 66, 8), column(-104, 44), column(122, 50), old('turtle', 10, -26, 46, 14)],
    patches: [flagstones(125, -46, 78, stone)],
  };
}

/** Từng cảnh tính quanh chỗ đặt; n là số trong [0, 1) riêng của chỗ đó, để các nơi cùng loại không giống hệt nhau. */
const LAYOUTS: Record<SceneKind, (n: number) => { buildings: Building[]; patches?: GroundPatch[] }> = {
  signpost: () => ({ buildings: [prop('signpost', 0, 0, 8, 4)] }),
  camp: (n) => ({ buildings: [prop('campfire', 0, 0, 18, 6), prop('log', -32, 4, 18, 6), ...(n < 0.7 ? [prop('log', 32, 4, 18, 6)] : [])] }),
  ashes: (n) => ({ buildings: [prop('ashes', 0, 0, 18, 6), ...(n < 0.6 ? [prop('log', n < 0.3 ? 32 : -32, 3, 18, 6)] : [])] }),
  shrine: () => ({ buildings: [prop('shrine', 0, 0, 34, 14)] }),
  resthouse: () => ({ buildings: [prop('resthouse', 0, 0, 72, 34)] }),
  cart: () => ({ buildings: [prop('cart', 0, 0, 60, 12)] }),
  ruin: (n) => ruin(n < 0.5),
  'sand-ruin': (n) => ruin(n < 0.5, 'sand'),
  stele: () => ({ buildings: [prop('turtle', 0, 0, 46, 14)], patches: [flagstones(45, -26, 26)] }),
  tomb: (n) => ({
    buildings: [prop('tomb', 0, 0, 48, 16), prop('grave', 76, 12, 26, 8), ...(n < 0.7 ? [prop('grave', 112, 34, 26, 8)] : []), ...(n < 0.35 ? [prop('grave', 60, 52, 26, 8)] : [])],
  }),
  cavern: () => ({ buildings: [prop('cavern', 0, 0, 108, 34)] }),
  'ancient-tree': () => ({ buildings: [prop('ancient-tree', 0, 0, 44, 14)] }),
  abode: () => ({
    buildings: [prop('abode', 0, -38, 96, 26), prop('waystone', ABODE.stone[0], ABODE.stone[1], 18, 8), prop('lantern', -60, -34, 8, 6), prop('lantern', 60, -34, 8, 6)],
    patches: [
      { kind: 'array', x: ABODE.array[0] - 58, y: ABODE.array[1] - 50, w: 116, h: 100 },
      { kind: 'waypad', x: ABODE.stone[0] - 31, y: ABODE.stone[1] - 23, w: 62, h: 42 },
      ...ABODE.beds.map(([x, y]): GroundPatch => ({ kind: 'soil', x: x - ABODE.bed.w / 2, y: y - ABODE.bed.h / 2, ...ABODE.bed })),
    ],
  }),
  // Tâm để trống: đó là chỗ dựng trụ khi phải giữ linh mạch.
  vein: () => ({
    buildings: [prop('crystal', -58, -22, 20, 10), prop('crystal', 62, -16, 16, 8), prop('crystal', -46, 30, 12, 6), prop('banner', 44, 34, 8, 8)],
    patches: [{ kind: 'array', x: -40, y: -34, w: 80, h: 68 }],
  }),
  // Khán đài ở phía bắc, bậc lên ở phía nam, hướng ra đường lớn.
  arena: () => ({
    buildings: [
      ...[-118, -143].flatMap((y) => [-90, 90].map((x) => prop('bench', x, y, 74, 8))),
      prop('drum', 0, -122, 34, 10),
      ...[-166, 166].flatMap((x) => [prop('banner', x, -84, 8, 6, 'red'), prop('banner', x, 50, 8, 6, 'gold')]),
      prop('lion', -48, 128, 16, 10), prop('lion', 48, 128, 16, 10),
      prop('rack', -142, 150, 30, 8),
    ],
    patches: [
      { kind: 'arena', x: -ARENA.half[0], y: -ARENA.half[1], w: ARENA.half[0] * 2, h: ARENA.half[1] * 2 + ARENA.rise },
      { kind: 'stairs', x: -30, y: 95, w: 60, h: 24, tone: 'royal' },
    ],
  }),
};

/** Chừa cây quanh cảnh vật; phía trước chừa xa hơn vì tán cây che lên trên. */
const clearing = ({ x, y, w, h }: Rect): Rect => ({ x: x - 34, y: y - 12, w: w + 68, h: h + 100 });

/** Một cảnh đặt tại (x, y), tính bằng pixel thế giới. */
export function sceneAt(kind: SceneKind, x: number, y: number): SiteLayout {
  const { buildings, patches = [] } = LAYOUTS[kind](hash2(x, y, 91));
  const move = <T extends { x: number; y: number }>(p: T): T => ({ ...p, x: p.x + x, y: p.y + y });
  const [placed, floors] = [buildings.map(move), patches.map(move)];
  const feet = placed.map((b) => ({ x: b.x - b.w / 2, y: b.y - b.d, w: b.w, h: b.d }));
  return { buildings: placed, patches: floors, clearings: [...feet, ...floors].map(clearing) };
}

/** Mọi cảnh trên bản đồ; cell là số pixel thế giới của một ô thiết kế. */
export function scenery(cell: number): SiteLayout {
  const all = Object.entries(SPOTS).flatMap(([kind, spots]) => spots.map(([x, y]) => sceneAt(kind as SceneKind, x * cell, y * cell)));
  return { buildings: all.flatMap((s) => s.buildings), patches: all.flatMap((s) => s.patches), clearings: all.flatMap((s) => s.clearings) };
}

/** Lan can cách tim đường chừng này, mỗi nhịp dài chừng SPAN pixel. */
const RAIL_OFFSET = 11;
const SPAN = 15;

/** Lan can hai bên mọi cây cầu, tức là mọi chỗ đường lớn chạy qua sông. */
export function railings(roads: Segment[], isRiver: (x: number, y: number) => boolean): Building[] {
  const rails: Building[] = [];
  for (const { ax, ay, bx, by } of roads) {
    const long = Math.hypot(bx - ax, by - ay);
    const [ux, uy] = [(bx - ax) / long, (by - ay) / long];
    let from = -1;
    for (let at = 0; at < long + 4; at += 4) {
      const wet = at <= long && isRiver(Math.round(ax + ux * at), Math.round(ay + uy * at));
      if (wet && from < 0) from = at;
      if (wet || from < 0) continue;
      const [start, end] = [from - 7, at + 5];
      from = -1;
      const spans = Math.max(1, Math.round((end - start) / SPAN));
      for (const side of [-RAIL_OFFSET, RAIL_OFFSET]) {
        const posts = Array.from({ length: spans + 1 }, (_, k) => {
          const t = start + ((end - start) * k) / spans;
          return { x: Math.round(ax + ux * t - uy * side), y: Math.round(ay + uy * t + ux * side) };
        });
        for (let k = 0; k < spans; k++) {
          const [far, near] = posts[k].y < posts[k + 1].y ? [posts[k], posts[k + 1]] : [posts[k + 1], posts[k]];
          rails.push({ kind: 'railing', x: near.x, y: near.y, w: Math.abs(far.x - near.x), d: near.y - far.y, flip: far.x < near.x });
        }
      }
    }
  }
  return rails;
}
