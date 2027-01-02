/**
 * Những thứ bấm vào được đặt thêm trong khuôn viên địa danh: trạm truyền tống và bảng treo thưởng.
 * Toạ độ lệch so với tâm địa danh, bằng pixel thế giới. Luật ở `src/sim/waystations.ts` và `src/sim/bounties.ts`.
 */
import { prop, type SiteLayout } from './layoutParts.ts';

type Spot = readonly [dx: number, dy: number];

/** Đá truyền tống, và vòng trận dưới chân nó. */
export const WAYSTONES: Record<string, Spot> = {
  'phuong-thi-ben-da': [-84, 262],
  'vuong-truong-thuong-lang': [-76, -74],
  'thanh-toai-tinh': [-76, -74],
  'thien-do': [-340, 92],
  'cang-vong-hai': [0, -66],
  'cang-dong-lam': [0, -66],
  'thai-hu-kiem-phai': [-118, 436],
  'han-nguyet-cung': [-118, 416],
};
export const WAYSTONE = { width: 30, height: 46 };
const PAD = { w: 62, h: 42 };

export const BOARD = { width: 46, height: 46 };
export const BOARDS: Record<string, Spot> = {
  'phuong-thi-ben-da': [68, 14],
  'vuong-truong-thuong-lang': [68, 14],
  'thanh-toai-tinh': [68, 14],
  'thien-do': [340, 92],
};

/** Đặt thêm trạm và bảng vào bố cục của một địa danh. */
export function furnish(id: string, layout: SiteLayout): SiteLayout {
  const [stone, board] = [WAYSTONES[id], BOARDS[id]];
  if (!stone && !board) return layout;
  return {
    buildings: [
      ...layout.buildings,
      ...(stone ? [prop('waystone', stone[0], stone[1], 18, 8)] : []),
      ...(board ? [prop('noticeboard', board[0], board[1], 40, 6)] : []),
    ],
    patches: [...layout.patches, ...(stone ? [{ kind: 'waypad' as const, x: stone[0] - PAD.w / 2, y: stone[1] - PAD.h / 2 - 2, ...PAD }] : [])],
    clearings: [...layout.clearings, ...(stone ? [{ x: stone[0] - 50, y: stone[1] - 40, w: 100, h: 130 }] : [])],
  };
}
