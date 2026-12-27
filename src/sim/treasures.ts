/**
 * Pháp bảo: từ Trúc Cơ mới ngự được. Món nào cũng bay được, khác nhau ở tốc độ, linh lực và đòn đánh riêng.
 * Kim Đan thì tự bay được, và luyện được một món thành pháp bảo bản mệnh.
 */
import { Gauge } from './gauge.ts';
import type { ItemId, TreasureId } from './items.ts';

export type StrikeId = 'sword-flight' | 'gale' | 'devour' | 'sword-rain' | 'cyclone' | 'swallow';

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
  /** Đòn thay cho strike khi đã thành bản mệnh. */
  natalStrike: Strike;
}

/** Cách bay: nhờ pháp bảo, hoặc tự mình. */
export type Wings = Pick<Treasure, 'speed' | 'drain' | 'seated'>;

export const TREASURES: Treasure[] = [
  {
    id: 'flying-sword', speed: 360, drain: 2.25, seated: false,
    strike: { id: 'sword-flight', name: 'Ngự Kiếm', description: 'Phóng kiếm bay thẳng, xuyên qua mọi thứ trên đường rồi quay về tay, lượt về cũng gây sát thương.', mana: 25, cooldown: 8 },
    natalStrike: { id: 'sword-rain', name: 'Kiếm Vũ', description: 'Kiếm tách thành nhiều bóng kiếm, mỗi bóng tự tìm tới một yêu thú quanh đây.', mana: 45, cooldown: 10 },
  },
  {
    id: 'wind-fan', speed: 285, drain: 1.35, seated: false,
    strike: { id: 'gale', name: 'Cuồng Phong', description: 'Quạt một luồng gió ra trước mặt, hất văng yêu thú và làm hỏng đòn chúng sắp ra.', mana: 20, cooldown: 10 },
    natalStrike: { id: 'cyclone', name: 'Long Quyển', description: 'Quạt ra một cơn lốc chạy thẳng tới trước, cuốn yêu thú theo và bào máu chúng.', mana: 40, cooldown: 12 },
  },
  {
    id: 'cloud-gourd', speed: 225, drain: 0.75, seated: true,
    strike: { id: 'devour', name: 'Thu Yêu', description: 'Đặt hồ lô xuống trước mặt, hút yêu thú quanh đó lại trong 3 giây. Đang bị hút thì chúng mất máu dần và không đánh được.', mana: 35, cooldown: 18 },
    natalStrike: { id: 'swallow', name: 'Thôn Yêu', description: 'Hồ lô hút rất rộng trong 4 giây. Yêu thú còn dưới 35% khí huyết mà bị kéo tới miệng là bị thu luôn.', mana: 60, cooldown: 18 },
  },
];

/** Kim Đan ngự không: không cần pháp bảo, tay rảnh nên vẫn ra đòn pháp bảo được. */
export const CORE_WINGS: Wings = { speed: 300, drain: 0.9, seated: false };
/** Ra đòn từ trên không tốn linh lực gấp chừng này. */
export const ALOFT_COST = 1.5;

/** Cái giá luyện một pháp bảo thành bản mệnh; mất ngay khi nhóm lò, hỏng thì chỉ giữ được phôi. */
export const FORGE: { needs: { item: ItemId; count: number }[]; mana: number; health: number; years: number; hits: number } = {
  needs: [{ item: 'core-top', count: 2 }, { item: 'demon-horn', count: 3 }],
  mana: 100,
  /** Phần khí huyết tối đa. */
  health: 0.4,
  years: 5,
  /** Phải trúng lửa chừng này lần mới thành. */
  hits: 2,
};

/** Một lần luyện bản mệnh đang diễn ra. */
export class Forging extends Gauge {
  readonly base: TreasureId;

  constructor(base: TreasureId, wit: number, random: () => number) {
    super(wit, random);
    this.base = base;
  }

  get success(): boolean {
    return this.done && this.hits >= FORGE.hits;
  }
}

/** Pháp bảo bản mệnh: cả đời một món. nurture là linh khí đã ôn dưỡng, bằng số ngày thiền nhân linh khí nơi ngồi. */
export interface Natal {
  id: TreasureId;
  nurture: number;
}

/** Ôn dưỡng tới mỗi mốc thì lên một cấp; bắt đầu ở cấp 1. */
export const NURTURE_MARKS = [4000, 12000];
export const NATAL_TOP = NURTURE_MARKS.length + 1;
/** Sức đòn bản mệnh ở từng cấp. */
export const NATAL_POWER = [1, 1.25, 1.5];

export const natalLevel = ({ nurture }: Natal): number => 1 + NURTURE_MARKS.filter((mark) => nurture >= mark).length;

/** Phải còn chừng này linh lực mới cất cánh được. */
export const TAKEOFF_MANA = 10;

export function treasureById(id: string): Treasure {
  const treasure = TREASURES.find((t) => t.id === id);
  if (!treasure) throw new Error(`Không có pháp bảo "${id}"`);
  return treasure;
}

export const isTreasure = (id: string): id is TreasureId => TREASURES.some((t) => t.id === id);
