/**
 * Bố trí nhà cửa ở từng loại địa danh, tính bằng pixel thế giới quanh tâm địa danh.
 * Phần luật chơi dùng để biết chỗ nào bị chặn, phần vẽ dùng để biết vẽ gì ở đâu.
 * Khe giữa hai vật chắn phải rộng ít nhất 32 pixel thì người mới chắc chắn đi lọt.
 */
import type { SiteType } from './map.ts';
import { ESTATES } from './estates.ts';
import { furnish } from './fixtures.ts';
import { bazaar, village } from './towns.ts';
import { around, crate, house, lantern, pillar, prop, type Building, type GroundPatch, type Rect, type SiteLayout } from './layoutParts.ts';

export { extentOf } from './layoutParts.ts';
export type { Building, BuildingKind, GroundPatch, Rect, SiteLayout } from './layoutParts.ts';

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
    clearings: [around(halfWidth + 20, -halfHeight - 12, halfHeight + 70)],
  };
}

/** Bãi trống cho boss nằm, không có cây che; nhiều hình chữ nhật chồng nhau cho bớt vuông. */
const ARENAS: Record<string, Rect[]> = {
  'cam-dia-huyet-nguyet': [around(210, 110, 300), around(150, 60, 350), around(240, 160, 250)],
  'van-doc-trach': [{ x: -190, y: 440, w: 540, h: 580 }, { x: -270, y: 520, w: 700, h: 430 }],
  'ma-uyen': [{ x: -560, y: -280, w: 440, h: 280 }, { x: -500, y: -330, w: 320, h: 380 }, { x: -600, y: -230, w: 510, h: 180 }],
  'co-thanh-lau-sa': [{ x: -280, y: 230, w: 440, h: 400 }, { x: -330, y: 280, w: 540, h: 290 }, { x: -220, y: 190, w: 320, h: 480 }],
  'co-tran-truyen-tong': [{ x: -370, y: 250, w: 460, h: 390 }, { x: -420, y: 300, w: 560, h: 280 }, { x: -310, y: 200, w: 340, h: 480 }],
  'dao-van-thu': [{ x: -350, y: 130, w: 480, h: 330 }, { x: -400, y: 180, w: 580, h: 230 }, { x: -290, y: 105, w: 360, h: 400 }],
};

/** Bãi bùn khô giữa đầm lầy, đất của Bách Độc Thiềm Vương; chỗ nằm của nó ở giữa. */
const MIRES: Record<string, GroundPatch[]> = {
  'van-doc-trach': [{ kind: 'mire', x: -290, y: 410, w: 740, h: 580 }],
};

/** Trước cổng các tông môn là chiến địa (`sectGrounds.ts`), không có cây che. */
const BATTLE_GATES: Record<string, number> = { 'van-an-tong': 340, 'thai-hu-kiem-phai': 400, 'han-nguyet-cung': 380, 'di-chi-lac-ha': 204 };

export const hasOwnLayout = (id: string) => id in ESTATES;

export function siteLayout(type: SiteType, size: number, id = ''): SiteLayout {
  const layout = furnish(id, plainLayout(type, size, id));
  return BATTLE_GATES[id] === undefined ? layout : { ...layout, clearings: [...layout.clearings, around(250, BATTLE_GATES[id] + 40, BATTLE_GATES[id] + 470)] };
}

/** Bố cục chưa kể trạm truyền tống và bảng treo thưởng. */
function plainLayout(type: SiteType, size: number, id: string): SiteLayout {
  if (hasOwnLayout(id)) return ESTATES[id]();
  switch (type) {
    case 'village':
      return village();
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
        clearings: [around(208, -190, 200)],
      };
    case 'cult':
      // Chỉ có một nơi, và nơi đó có bố cục riêng.
      return ESTATES['hac-uyen-giao']();
    case 'city':
      return id === 'phuong-thi-ben-da' ? bazaar(city(size)) : city(size);
    case 'ruin':
      return {
        buildings: [
          prop('portal', 0, -20, 88, 22),
          pillar(-92, 24), pillar(92, 28), pillar(-80, -68), pillar(84, -60), pillar(-44, 80), pillar(48, 76),
        ],
        patches: [{ kind: 'ruins', ...around(120, -92, 100) }, ...(MIRES[id] ?? [])],
        clearings: [around(128, -120, 130), ...(ARENAS[id] ?? [])],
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
        clearings: [around(132, -116, 60)],
      };
  }
}

/** Những phần của công trình chặn người đi. Cổng chỉ chặn ở hai cột. */
export function solidParts({ kind, x, y, w, d }: Building): Rect[] {
  const base: Rect = { x: x - w / 2, y: y - d + 1, w, h: d };
  if (kind === 'ship' || kind === 'railing' || kind === 'ashes' || kind === 'log' || kind === 'bench') return [];
  if (kind === 'gate') return [{ ...base, w: 10 }, { ...base, x: base.x + w - 10, w: 10 }];
  // Cổng thành đi qua vòm rộng 64 ở giữa.
  if (kind === 'gatehouse') return [{ ...base, w: w / 2 - 32 }, { ...base, x: x + 32, w: w / 2 - 32 }];
  // Đình trống giữa, chỉ bốn cột chặn đường.
  if (kind === 'pavilion') {
    return [base.x, base.x + w - 6].flatMap((px) => [base.y, base.y + d - 6].map((py) => ({ x: px, y: py, w: 6, h: 6 })));
  }
  // Đình nghỉ chân: ghế và bàn choán phần trong, dưới mái phía trước chỉ có hai cột.
  if (kind === 'resthouse') return [{ ...base, h: d - 12 }, { x: base.x, y: y - 5, w: 6, h: 6 }, { x: base.x + w - 6, y: y - 5, w: 6, h: 6 }];
  return [base];
}
