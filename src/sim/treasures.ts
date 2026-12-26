/** Pháp bảo phi hành: từ Trúc Cơ mới ngự được. Món nào cũng bay được, khác nhau ở tốc độ và linh lực tiêu hao. */
import type { TreasureId } from './items.ts';

export interface Treasure {
  id: TreasureId;
  /** Pixel thế giới mỗi giây; đi bộ là 60. */
  speed: number;
  /** Linh lực mỗi giây khi ở trên không. */
  drain: number;
  /** Ngồi hay đứng trên pháp bảo. */
  seated: boolean;
}

export const TREASURES: Treasure[] = [
  { id: 'flying-sword', speed: 240, drain: 3, seated: false },
  { id: 'wind-fan', speed: 190, drain: 1.8, seated: false },
  { id: 'cloud-gourd', speed: 150, drain: 1, seated: true },
];

/** Phải còn chừng này linh lực mới cất cánh được. */
export const TAKEOFF_MANA = 10;

export function treasureById(id: string): Treasure {
  const treasure = TREASURES.find((t) => t.id === id);
  if (!treasure) throw new Error(`Không có pháp bảo "${id}"`);
  return treasure;
}

export const isTreasure = (id: string): id is TreasureId => TREASURES.some((t) => t.id === id);
