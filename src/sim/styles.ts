/**
 * Lên lôi đài: sân đấu, và lối đánh riêng của bốn tông môn. `rover.ts` ra đòn theo các số ở đây, `match.ts` phân thắng bại.
 * Đòn nào cũng báo trước trên đất; đỡ được, nhảy qua được, hoặc bước ra được.
 */
import type { Point } from './navigator.ts';

/** pierce: kiếm khí của Thái Hư. frost: vòng băng của Hàn Nguyệt. bulwark: thế thủ của Thiên Trụ. furnace: lò đan của Vân Ẩn. */
export type StyleId = 'pierce' | 'frost' | 'bulwark' | 'furnace';

/** Mặt đài: tâm và nửa bề ngang, nửa bề dọc. */
export interface Ring extends Point {
  half: readonly [number, number];
}

/** Một người đang thượng đài; might, stamina nhân vào sức đánh và khí huyết của người đó. */
export interface Duel {
  ring: Ring;
  style?: StyleId;
  might?: number;
  stamina?: number;
}

export const inRing = ({ x, y, half }: Ring, p: Point): boolean => Math.abs(p.x - x) <= half[0] && Math.abs(p.y - y) <= half[1];

/** Chỗ gần p nhất mà còn nằm trong mặt đài, cách mép ít nhất margin. */
export const clampToRing = ({ x, y, half }: Ring, p: Point, margin = 0): Point => ({
  x: Math.max(x - half[0] + margin, Math.min(x + half[0] - margin, p.x)),
  y: Math.max(y - half[1] + margin, Math.min(y + half[1] - margin, p.y)),
});

/** Đòn riêng ra sau bao lâu kể từ lúc vào trận, rồi cứ mỗi every giây một lần; power nhân với một nhát thường. */
export const STYLES = {
  /** Kiếm khí đâm xuyên: một đường thẳng dài; còn nửa khí huyết thì đâm liền hai lần, lần sau cách lần trước again giây. */
  pierce: { first: 1.5, every: 4.6, windup: 0.85, again: 1, length: 200, width: 10, least: 24, power: 1.25 },
  /** Vòng băng nổ quanh người: dính thì chậm chân chill giây. */
  frost: { first: 2, every: 5.5, windup: 0.95, radius: 64, near: 56, power: 1.1, chill: 3 },
  /** Giơ đỡ brace giây, chỉ chịu một phần guard; chém vào thì sức đòn dồn lại rồi dội ra một vòng. Xong thì hở open giây. */
  bulwark: { first: 2.5, every: 7.5, brace: 2.4, guard: 0.12, near: 64, windup: 0.75, radius: 60, least: 0.05, base: 0.7, gain: 5, most: 2.1, open: 1.6 },
  /** Ném lò đan: nổ một vòng rồi để lại đám lửa cháy burns giây, đứng trong thì bỏng mỗi beat giây. Yếu máu thì vận công hồi lại mends phần, một lần; trúng đòn là đứt. */
  furnace: { first: 2, every: 6.5, windup: 1, radius: 30, far: 180, power: 1.1, burns: 6, beat: 0.6, burn: 0.25, mendBelow: 0.45, mends: 0.18, mendSeconds: 2.5 },
} as const;
