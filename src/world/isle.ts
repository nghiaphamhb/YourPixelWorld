/**
 * Đảo bí cảnh: nằm giữa biển ở góc tây nam, không có đường tới, chỉ bước qua cửa bí cảnh mới vào được.
 * Luật chơi ở src/sim/secretRealm.ts; ở đây chỉ có đảo nằm đâu và bố trí thế nào.
 * Mọi số trong ISLE tính theo ô thiết kế như data/.
 */
import type { GroundPatch, Rect } from './layoutParts.ts';

interface Point {
  x: number;
  y: number;
}

/** Đảo được vẽ đè lên biển sau khi sông và linh địa đã xong, nên không làm đổi chỗ nào khác trên bản đồ. */
export const ISLE = { x: 75, y: 1172, rx: 37, ry: 27 };
/** Ra khỏi bờ chừng này phần bán kính là hết vùng nước nông, rồi hết vùng biển thường. */
export const ISLE_SHALLOWS = 1.16;
export const ISLE_SEA = 1.42;
/** Màn sương bao quanh, tính từ tâm: từ ngoài không vào, từ trong không ra. */
const VEIL = 60;
/** Cửa vào ở phía nam, ba linh nhãn ở tây, bắc, đông. */
const ENTRY = { x: 0, y: 15 };
const EYES = [{ x: -22, y: 1 }, { x: 0, y: -15 }, { x: 22, y: 1 }];

export interface Isle {
  centre: Point;
  entry: Point;
  /** Ba linh nhãn, xếp từ dễ tới khó. */
  eyes: Point[];
  veil: number;
}

/** Đảo theo pixel thế giới; cell là số pixel của một ô thiết kế. */
export function isleOf(cell: number): Isle {
  const place = ({ x, y }: Point) => ({ x: (ISLE.x + x) * cell, y: (ISLE.y + y) * cell });
  return { centre: place({ x: 0, y: 0 }), entry: place(ENTRY), eyes: EYES.map(place), veil: VEIL * cell };
}

/** Chỗ này thuộc về bí cảnh, kể cả vùng biển quanh đảo. */
export const onIsle = ({ centre, veil }: Isle, x: number, y: number) => Math.hypot(x - centre.x, y - centre.y) < veil;

/** Nền lát quanh cửa và linh nhãn, cùng khoảng trống để đánh nhau. */
export function isleGrounds(cell: number): { patches: GroundPatch[]; clearings: Rect[] } {
  const { entry, eyes } = isleOf(cell);
  const floor = ({ x, y }: Point, half: number, top: number, bottom: number): GroundPatch => ({ kind: 'flagstones', x: x - half, y: y + top, w: half * 2, h: bottom - top });
  return {
    patches: [floor(entry, 40, -24, 26), ...eyes.map((e) => floor(e, 58, -36, 38))],
    clearings: [
      { x: entry.x - 90, y: entry.y - 70, w: 180, h: 200 },
      ...eyes.map(({ x, y }) => ({ x: x - 190, y: y - 120, w: 380, h: 330 })),
    ],
  };
}
