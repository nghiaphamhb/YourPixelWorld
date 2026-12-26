/**
 * Bố trí nhà cửa ở từng loại địa danh, tính bằng pixel thế giới quanh tâm địa danh.
 * Phần luật chơi dùng để biết chỗ nào bị chặn, phần vẽ dùng để biết vẽ gì ở đâu.
 * Khe giữa hai vật chắn phải rộng ít nhất 32 pixel thì người mới chắc chắn đi lọt.
 */
import type { SiteType } from './map.ts';

/** Vùng gồm các pixel x..x+w-1, y..y+h-1. */
export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export type BuildingKind =
  | 'house' | 'pagoda' | 'wall' | 'gate' | 'stall' | 'well' | 'lantern'
  | 'haystack' | 'pillar' | 'portal' | 'crate' | 'ship';

export interface Building {
  kind: BuildingKind;
  /** Giữa chân tường phía trước. */
  x: number;
  y: number;
  /** Phần chạm đất: rộng w, sâu d về phía sau. */
  w: number;
  d: number;
  roof?: 'brown' | 'red' | 'slate' | 'teal';
}

export interface GroundPatch extends Rect {
  kind: 'dirt' | 'paving' | 'field' | 'ruins' | 'pier';
}

export interface SiteLayout {
  buildings: Building[];
  /** Vẽ theo thứ tự, mảng sau đè mảng trước. */
  patches: GroundPatch[];
  /** Vùng không mọc cây. */
  clearing: Rect;
}

const around = (halfWidth: number, top: number, bottom: number): Rect => ({
  x: -halfWidth,
  y: top,
  w: halfWidth * 2,
  h: bottom - top,
});

const house = (x: number, y: number, roof: Building['roof'], w = 56): Building => ({ kind: 'house', x, y, w, d: 20, roof });
const prop = (kind: BuildingKind, x: number, y: number, w: number, d: number): Building => ({ kind, x, y, w, d });
const lantern = (x: number, y: number) => prop('lantern', x, y, 8, 6);
const pillar = (x: number, y: number) => prop('pillar', x, y, 14, 10);
const crate = (x: number, y: number) => prop('crate', x, y, 12, 8);

/** Nửa bề rộng và nửa bề cao của thành cỡ n, tính tới mặt ngoài tường. */
export const cityHalfSize = (n: number): [number, number] => [92 * n + 48, 76 * n + 62];

function city(n: number): SiteLayout {
  const [halfWidth, halfHeight] = cityHalfSize(n);
  const buildings: Building[] = [
    prop('pagoda', 0, -56, 88, 32),
    prop('stall', -112, 26, 44, 14),
    prop('stall', 112, 26, 44, 14),
    lantern(-40, 16),
    lantern(40, 16),
    prop('gate', 0, halfHeight, 88, 20),
  ];
  for (let row = 0; row < n; row++) {
    for (let column = 0; column < n; column++) {
      for (const side of [-1, 1]) {
        const x = side * (68 + 92 * column);
        // Hai ô sát tháp để trống làm sân.
        if (column > 0 || row > 1) buildings.push(house(x, -36 - 76 * row, (row + column) & 1 ? 'slate' : 'red'));
        buildings.push(house(x, 84 + 76 * row, (row + column) & 1 ? 'red' : 'slate'));
      }
    }
  }
  // Tường thành chừa bốn cửa; chia khúc để khúc nào rơi xuống nước thì bỏ riêng khúc đó.
  const pieces = (from: number, to: number) => {
    const count = Math.ceil((to - from) / 80);
    return Array.from({ length: count }, (_, i) => {
      const a = Math.round((from + ((to - from) * i) / count) / 2) * 2;
      return [a, Math.round((from + ((to - from) * (i + 1)) / count) / 2) * 2 - a];
    });
  };
  for (const [a, length] of [...pieces(-halfWidth, -44), ...pieces(44, halfWidth)]) {
    for (const y of [-halfHeight + 20, halfHeight]) buildings.push(prop('wall', a + length / 2, y, length, 20));
  }
  for (const [a, length] of [...pieces(-halfHeight + 20, -28), ...pieces(44, halfHeight - 20)]) {
    for (const x of [-halfWidth + 10, halfWidth - 10]) buildings.push(prop('wall', x, a + length, 20, length));
  }
  return {
    buildings,
    patches: [
      { kind: 'dirt', ...around(halfWidth, -halfHeight, halfHeight) },
      { kind: 'paving', ...around(halfWidth, -30, 52) },
      { kind: 'paving', ...around(30, -halfHeight, halfHeight + 16) },
    ],
    clearing: around(halfWidth + 20, -halfHeight - 12, halfHeight + 70),
  };
}

export function siteLayout(type: SiteType, size: number): SiteLayout {
  switch (type) {
    case 'village':
      return {
        buildings: [
          house(-108, -36, 'brown'),
          house(-4, -76, 'brown', 72),
          house(104, -44, 'brown'),
          house(-112, 84, 'brown'),
          house(118, 76, 'brown'),
          prop('well', 52, 8, 24, 12),
          prop('haystack', -58, 6, 24, 10),
          prop('haystack', 172, 0, 24, 10),
          crate(150, -40),
          crate(164, -36),
        ],
        patches: [
          { kind: 'dirt', ...around(94, -62, 68) },
          { kind: 'field', x: -234, y: -46, w: 72, h: 84 },
          { kind: 'field', x: -234, y: 62, w: 80, h: 84 },
        ],
        clearing: around(236, -150, 190),
      };
    case 'sect':
      return {
        buildings: [
          prop('pagoda', 0, -44, 88, 32),
          house(-134, -12, 'teal', 84),
          house(134, -12, 'teal', 84),
          house(-134, 88, 'teal'),
          house(134, 88, 'teal'),
          lantern(-48, 28),
          lantern(48, 28),
          lantern(-48, 80),
          lantern(48, 80),
          prop('gate', 0, 132, 88, 20),
        ],
        patches: [
          { kind: 'paving', ...around(192, -88, 108) },
          { kind: 'paving', ...around(30, 100, 168) },
        ],
        clearing: around(208, -190, 200),
      };
    case 'city':
      return city(size);
    case 'ruin':
      return {
        buildings: [
          prop('portal', 0, -20, 88, 22),
          pillar(-92, 24), pillar(92, 28), pillar(-80, -68), pillar(84, -60), pillar(-44, 80), pillar(48, 76),
        ],
        patches: [{ kind: 'ruins', ...around(120, -92, 100) }],
        clearing: around(128, -120, 130),
      };
    case 'port':
      return {
        buildings: [
          house(-84, -28, 'slate'),
          house(80, -36, 'brown'),
          crate(36, 0), crate(50, 4), crate(42, 12),
          prop('ship', 92, 160, 100, 20),
        ],
        patches: [{ kind: 'pier', ...around(18, -24, 176) }],
        clearing: around(132, -116, 60),
      };
  }
}

/** Những phần của công trình chặn người đi. Cổng chỉ chặn ở hai cột. */
export function solidParts({ kind, x, y, w, d }: Building): Rect[] {
  const base: Rect = { x: x - w / 2, y: y - d + 1, w, h: d };
  if (kind === 'ship') return [];
  if (kind === 'gate') return [{ ...base, w: 10 }, { ...base, x: base.x + w - 10, w: 10 }];
  return [base];
}
