/** Các bậc tu vi, linh căn và chỉ số gốc. */
import type { GateKind } from './breakthrough.ts';

export interface Stage {
  id: string;
  name: string;
  /** Tầng nhỏ; phàm nhân là 0. Sau Luyện Khí thì chỉ là thước đo sức mạnh, có quãng nhảy. */
  level: number;
  /** Bán kính thần thức, tính bằng pixel thế giới (8 pixel là 1 mét); 0 là chưa có thần thức. */
  sense: number;
  /** Tu vi cần tích để lên bậc sau; undefined là không tích thêm được nữa. */
  need: number | undefined;
  /** Tích đủ rồi còn phải đột phá mới lên được bậc sau. */
  gate?: GateKind;
  /** Thọ nguyên, tính bằng năm. */
  lifespan: number;
}

const QI_LEVELS = 10;
/** Tu vi để lên tầng 2; tới tầng 6 thì mỗi tầng cần gấp rưỡi tầng trước. */
const FIRST_NEED = 300;
const NEED_GROWTH = 1.5;
/** Hậu kỳ chỉ tăng nhẹ, để không phải ngồi chờ quá lâu. */
const LATE_LEVEL = 7;
const LATE_GROWTH = 1.15;

function needOf(level: number): number {
  const late = Math.max(0, level - LATE_LEVEL + 1);
  return Math.round((FIRST_NEED * NEED_GROWTH ** (level - 1 - late) * LATE_GROWTH ** late) / 10) * 10;
}

/** Luyện Khí chia bốn kỳ: ba tầng một kỳ, tầng 10 là đại viên mãn. */
const periodOf = (level: number) => ['sơ kỳ', 'trung kỳ', 'hậu kỳ', 'đại viên mãn'][Math.floor((level - 1) / 3)];

/** Từ thấp tới cao. */
export const STAGES: Stage[] = [
  { id: 'pham-nhan', name: 'Phàm nhân', level: 0, sense: 0, need: 200, lifespan: 80 },
  ...Array.from({ length: QI_LEVELS }, (_, i) => ({
    id: `luyen-khi-${i + 1}`,
    name: `Luyện Khí tầng ${i + 1} (${periodOf(i + 1)})`,
    level: i + 1,
    // Tầng 10 phải còn thấp hơn Trúc Cơ, để đột phá xong thì nhìn xa hơn.
    sense: 180 + 15 * i,
    need: i + 1 < QI_LEVELS ? needOf(i + 1) : undefined,
    gate: i + 1 === QI_LEVELS ? ('major' as const) : (i + 1) % 3 === 0 ? ('minor' as const) : undefined,
    lifespan: 100,
  })),
  // Sau Luyện Khí, level cách quãng rộng hơn: khí huyết, linh lực, sức đánh tính theo nó nên mỗi kỳ là một bước lớn.
  { id: 'truc-co', name: 'Trúc Cơ sơ kỳ', level: 11, sense: 375, need: 3600, gate: 'minor', lifespan: 200 },
  { id: 'truc-co-2', name: 'Trúc Cơ trung kỳ', level: 13, sense: 410, need: 4000, gate: 'minor', lifespan: 200 },
  { id: 'truc-co-3', name: 'Trúc Cơ hậu kỳ', level: 15, sense: 445, need: 4400, gate: 'core', lifespan: 200 },
  { id: 'kim-dan', name: 'Kim Đan sơ kỳ', level: 20, sense: 560, need: 4800, gate: 'minor', lifespan: 400 },
  { id: 'kim-dan-2', name: 'Kim Đan trung kỳ', level: 23, sense: 600, need: 5200, gate: 'minor', lifespan: 400 },
  { id: 'kim-dan-3', name: 'Kim Đan hậu kỳ', level: 26, sense: 640, need: 5600, gate: 'soul', lifespan: 400 },
  { id: 'nguyen-anh', name: 'Nguyên Anh', level: 34, sense: 800, need: undefined, lifespan: 800 },
];

export function stageById(id: string): Stage {
  const stage = STAGES.find((s) => s.id === id);
  if (!stage) throw new Error(`Không có bậc tu vi "${id}"`);
  return stage;
}

/** Tư chất trời sinh; speed nhân vào tốc độ tu luyện. */
export interface SpiritRoot {
  name: string;
  speed: number;
}

export const POOR_ROOT: SpiritRoot = { name: 'Tạp linh căn ngũ hành (kém)', speed: 0.5 };

/** Chỉ số gốc; người thường là 10. */
export interface Stats {
  /** Căn cốt: khí huyết. */
  bone: number;
  /** Ngộ tính: tốc độ tu luyện. */
  wit: number;
  /** Thần hồn: phạm vi thần thức. */
  soul: number;
  /** Thân pháp: tốc độ đi. */
  agility: number;
}
