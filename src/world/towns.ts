/**
 * Làng Thanh Thạch và Phường thị Bến Đá: ruộng vườn, hàng rào, sào phơi, sạp hàng, quán nước.
 * Sạp ở đây chỉ để nhìn; mua bán thật ở hai quầy của `MERCHANTS` (src/sim/market.ts).
 */
import { around, crate, house, prop, type Building, type Goods, type SiteLayout } from './layoutParts.ts';

/** Rào chạy ngang từ x, chân ở y. */
const fence = (x: number, y: number, w: number) => prop('fence', x + w / 2, y, w, 4);
/** Rào chạy dọc từ y về phía sau; chia khúc để người đứng cạnh che đúng khúc nào ở sau lưng mình. */
const fenceSide = (x: number, y: number, long: number): Building[] =>
  Array.from({ length: long / 14 }, (_, i) => prop('fence', x, y - i * 14, 4, 14));
const stand = (goods: Goods, x: number, y: number): Building => ({ ...prop('stall', x, y, 52, 14), goods });

export function village(): SiteLayout {
  return {
    buildings: [
      house(-108, -36, 'brown'),
      house(-4, -76, 'brown', 72),
      house(104, -44, 'brown'),
      house(-112, 84, 'brown'),
      house(118, 76, 'brown'),
      prop('well', 52, 8, 24, 12),
      prop('haystack', -58, 6, 24, 10),
      crate(150, -40),
      crate(164, -36),
      // Rào bao ba phía hai thửa ruộng, phía làng để trống
      fence(-284, -58, 136), fence(-284, 166, 136), ...fenceSide(-286, 166, 224),
      prop('scarecrow', -196, 122, 10, 6),
      // Vườn rau, cửa ở phía nam
      fence(166, -10, 86), fence(166, 74, 26), fence(226, 74, 26), ...fenceSide(164, 74, 84), ...fenceSide(253, 74, 84),
      prop('trellis', -46, 126, 48, 8),
      prop('clothesline', 234, 134, 70, 6),
    ],
    patches: [
      { kind: 'dirt', ...around(94, -62, 68) },
      { kind: 'paddy', x: -283, y: -48, w: 130, h: 90 },
      { kind: 'rice', x: -283, y: 50, w: 130, h: 94 },
      { kind: 'garden', x: 171, y: -5, w: 76, h: 55 },
      { kind: 'trays', x: -66, y: 24, w: 60, h: 27 },
    ],
    clearings: [around(236, -150, 190), { x: -308, y: -84, w: 180, h: 340 }, { x: 130, y: -44, w: 150, h: 280 }, { x: -96, y: 90, w: 96, h: 136 }],
  };
}

/** Bảng treo thưởng, lệch so với tâm phường thị; luật ở `src/sim/bounties.ts`. */
export const BOARD = { dx: 68, dy: 14, width: 46, height: 46 };

/** Phường thị: thành thường, thêm sạp hàng, quán nước, chiếu của thầy bói và bảng treo thưởng. */
export function bazaar(city: SiteLayout): SiteLayout {
  return {
    ...city,
    buildings: [
      ...city.buildings,
      stand('cloth', -92, -118), stand('pots', 92, -124), stand('lanterns', -102, -48), stand('greens', -180, 26), stand('buns', 180, 26),
      prop('teatable', 104, -44, 52, 14),
      prop('noticeboard', BOARD.dx, BOARD.dy, 40, 6),
    ],
    patches: [...city.patches, { kind: 'mat', x: 126, y: -34, w: 46, h: 24 }],
  };
}
