/** Các bậc tu vi. Hiện chỉ quyết định thần thức; chưa có cách tăng tu vi trong game. */
export interface Stage {
  id: string;
  name: string;
  /** Bán kính thần thức, tính bằng pixel thế giới (8 pixel là 1 mét); 0 là chưa có thần thức. */
  sense: number;
}

/** Thần thức ở tầng 1, 7 và 13 của Luyện Khí; các tầng giữa chia đều. */
const [QI_FIRST, QI_MIDDLE, QI_LAST] = [240, 400, 600];

const qiSense = (level: number) =>
  Math.round(level <= 7 ? QI_FIRST + ((QI_MIDDLE - QI_FIRST) * (level - 1)) / 6 : QI_MIDDLE + ((QI_LAST - QI_MIDDLE) * (level - 7)) / 6);

/** Từ thấp tới cao. */
export const STAGES: Stage[] = [
  { id: 'pham-nhan', name: 'Phàm nhân', sense: 0 },
  ...Array.from({ length: 13 }, (_, i) => ({ id: `luyen-khi-${i + 1}`, name: `Luyện Khí tầng ${i + 1}`, sense: qiSense(i + 1) })),
  { id: 'truc-co', name: 'Trúc Cơ', sense: 1000 },
];

export function stageById(id: string): Stage {
  const stage = STAGES.find((s) => s.id === id);
  if (!stage) throw new Error(`Không có bậc tu vi "${id}"`);
  return stage;
}
