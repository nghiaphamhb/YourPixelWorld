/** Pháp bảo: từ Trúc Cơ mới ngự được. Món nào cũng bay được, khác nhau ở tốc độ, linh lực và đòn đánh riêng. */
import type { TreasureId } from './items.ts';

export type StrikeId = 'sword-flight' | 'gale' | 'devour';

/** Đòn đánh riêng của pháp bảo; sức mạnh và tầm nằm ở combat.ts. */
export interface Strike {
  id: StrikeId;
  name: string;
  description: string;
  mana: number;
  /** Số giây phải chờ giữa hai lần dùng. */
  cooldown: number;
}

export interface Treasure {
  id: TreasureId;
  /** Pixel thế giới mỗi giây; đi bộ là 60. */
  speed: number;
  /** Linh lực mỗi giây khi ở trên không. */
  drain: number;
  /** Ngồi hay đứng trên pháp bảo. */
  seated: boolean;
  strike: Strike;
}

export const TREASURES: Treasure[] = [
  {
    id: 'flying-sword', speed: 240, drain: 3, seated: false,
    strike: { id: 'sword-flight', name: 'Ngự Kiếm', description: 'Phóng kiếm bay thẳng, xuyên qua mọi thứ trên đường rồi quay về tay, lượt về cũng gây sát thương.', mana: 25, cooldown: 8 },
  },
  {
    id: 'wind-fan', speed: 190, drain: 1.8, seated: false,
    strike: { id: 'gale', name: 'Cuồng Phong', description: 'Quạt một luồng gió ra trước mặt, hất văng yêu thú và làm hỏng đòn chúng sắp ra.', mana: 20, cooldown: 10 },
  },
  {
    id: 'cloud-gourd', speed: 150, drain: 1, seated: true,
    strike: { id: 'devour', name: 'Thu Yêu', description: 'Đặt hồ lô xuống trước mặt, hút yêu thú quanh đó lại trong 3 giây. Đang bị hút thì chúng mất máu dần và không đánh được.', mana: 35, cooldown: 18 },
  },
];

/** Phải còn chừng này linh lực mới cất cánh được. */
export const TAKEOFF_MANA = 10;

export function treasureById(id: string): Treasure {
  const treasure = TREASURES.find((t) => t.id === id);
  if (!treasure) throw new Error(`Không có pháp bảo "${id}"`);
  return treasure;
}

export const isTreasure = (id: string): id is TreasureId => TREASURES.some((t) => t.id === id);
