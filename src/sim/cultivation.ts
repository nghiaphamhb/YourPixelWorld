/** Các bậc tu vi và chỉ số gốc. Linh căn ở origins.ts. */
import type { GateKind } from './breakthrough.ts';

export interface Stage {
  id: string;
  name: string;
  /** Tầng trong cảnh giới, 1 tới 10; phàm nhân là 0. */
  tier: number;
  /** Thước đo sức mạnh; ở Luyện Khí thì bằng tầng, sau đó có số lẻ và quãng nhảy. */
  level: number;
  /** Bán kính thần thức, tính bằng pixel thế giới (8 pixel là 1 mét); 0 là chưa có thần thức. */
  sense: number;
  /** Tu vi cần tích cho đầy tầng này. */
  need: number;
  /** Tích đủ rồi còn phải đột phá mới lên được bậc sau. */
  gate?: GateKind;
  /** Thọ nguyên, tính bằng năm. */
  lifespan: number;
}

/** Cảnh giới nào cũng mười tầng. */
export const TIERS = 10;
/** Tu vi để lên Luyện Khí tầng 2; tới tầng 6 thì mỗi tầng cần gấp rưỡi tầng trước. */
const FIRST_NEED = 270;
const NEED_GROWTH = 1.5;
/** Từ tầng này trở đi cần bằng nhau, để không phải ngồi chờ quá lâu. */
const LEVEL_NEED = 6;

const needOf = (tier: number) => Math.round((FIRST_NEED * NEED_GROWTH ** (Math.min(tier, LEVEL_NEED) - 1)) / 10) * 10;

/** Ba tầng một kỳ, tầng 10 là đại viên mãn. */
const periodOf = (tier: number) => ['sơ kỳ', 'trung kỳ', 'hậu kỳ', 'đại viên mãn'][Math.floor((tier - 1) / 3)];

interface Realm {
  id: string;
  name: string;
  /** level, thần thức, tu vi cần ở tầng 1 và mỗi tầng sau tăng thêm bao nhiêu. */
  level: [number, number];
  sense: [number, number];
  need: (tier: number) => number;
  /** Cửa ải khi đầy tầng 10; không có là đỉnh của bản này. */
  gate?: GateKind;
  lifespan: number;
}

/** Mười tầng của một cảnh giới; cuối mỗi kỳ, tức tầng 3, 6, 9, là bình cảnh. */
const tiersOf = ({ id, name, level, sense, need, gate, lifespan }: Realm): Stage[] =>
  Array.from({ length: TIERS }, (_, i) => ({
    id: `${id}-${i + 1}`,
    name: `${name} tầng ${i + 1} (${periodOf(i + 1)})`,
    tier: i + 1,
    level: Math.round((level[0] + level[1] * i) * 10) / 10,
    sense: sense[0] + sense[1] * i,
    need: need(i + 1),
    gate: i + 1 === TIERS ? gate : (i + 1) % 3 === 0 ? ('minor' as const) : undefined,
    lifespan,
  }));

/** Tâm đắc của đời trước: phần tốc độ tu luyện cộng thêm, và phần trăm cơ hội phá bình cảnh nhỏ. */
export const LORE = { speed: 0.2, odds: 10 };

/** Từ thấp tới cao. */
export const STAGES: Stage[] = [
  { id: 'pham-nhan', name: 'Phàm nhân', tier: 0, level: 0, sense: 0, need: 200, lifespan: 80 },
  // Tầng 10 phải nhìn gần hơn Trúc Cơ, để đột phá xong thì nhìn xa hơn.
  ...tiersOf({ id: 'luyen-khi', name: 'Luyện Khí', level: [1, 1], sense: [180, 15], need: needOf, gate: 'major', lifespan: 100 }),
  // Tu vi cần không được tụt khi lên cảnh giới mới, kẻo Trúc Cơ lại nhanh hơn Luyện Khí.
  // Sau Luyện Khí, mỗi tầng tăng ít hơn; bước lớn nằm ở lúc lên cảnh giới mới. Khí huyết, linh lực, sức đánh tính theo level.
  ...tiersOf({ id: 'truc-co', name: 'Trúc Cơ', level: [11, 0.5], sense: [375, 8], need: (t) => 2100 + 40 * t, gate: 'core', lifespan: 200 }),
  ...tiersOf({ id: 'kim-dan', name: 'Kim Đan', level: [20, 0.7], sense: [560, 9], need: (t) => 2600 + 70 * t, gate: 'soul', lifespan: 400 }),
  ...tiersOf({ id: 'nguyen-anh', name: 'Nguyên Anh', level: [34, 1], sense: [800, 10], need: (t) => 3230 + 80 * t, lifespan: 800 }),
];

/** Bậc ngay sau; undefined nếu đã là bậc cuối. */
export const nextStage = (stage: Stage): Stage | undefined => STAGES[STAGES.indexOf(stage) + 1];

/** Thứ tự cảnh giới: 0 là Luyện Khí, 3 là Nguyên Anh; phàm nhân là -1. */
export const realmOf = (stage: Stage): number => Math.floor((STAGES.indexOf(stage) - 1) / TIERS);

export function stageById(id: string): Stage {
  const stage = STAGES.find((s) => s.id === id);
  if (!stage) throw new Error(`Không có bậc tu vi "${id}"`);
  return stage;
}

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
