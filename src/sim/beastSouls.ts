/**
 * Thú hồn: yêu thú mang hệ nào thì rơi hồn hệ đó, để khảm vào pháp bảo.
 * Tạp linh căn khảm được nhiều hệ nên về sau đuổi kịp Thiên linh căn, vốn chỉ khảm được một viên đúng hệ mình.
 * File này không import giá trị từ items.ts, vì items.ts lấy danh sách thú hồn từ đây.
 */
import { realmOf, type Stage } from './cultivation.ts';
import type { SpiritRoot } from './origins.ts';

export type ElementId = 'kim' | 'moc' | 'thuy' | 'hoa' | 'tho';
export type SoulGrade = 1 | 2 | 3;
export type BeastSoulId = `beast-soul-${ElementId}-${SoulGrade}`;
/** Thứ mà thú hồn làm mạnh lên. */
export type SoulEffect = 'treasure' | 'healing' | 'mana' | 'attack' | 'health';

export interface Element {
  id: ElementId;
  name: string;
  /** Hệ bị nó khắc. */
  beats: ElementId;
  effect: SoulEffect;
  /** Tên của effect trong câu. */
  boon: string;
  /** Phần cộng thêm của viên cấp 1, 2, 3. */
  powers: readonly [number, number, number];
}

/** Xếp theo vòng tương sinh, để hiện ra bảng cũng theo thứ tự đó. */
export const ELEMENTS: readonly Element[] = [
  { id: 'kim', name: 'Kim', beats: 'moc', effect: 'treasure', boon: 'sức đòn pháp bảo', powers: [0.03, 0.05, 0.08] },
  { id: 'thuy', name: 'Thuỷ', beats: 'hoa', effect: 'mana', boon: 'linh lực tối đa', powers: [0.04, 0.07, 0.1] },
  { id: 'moc', name: 'Mộc', beats: 'tho', effect: 'healing', boon: 'tốc độ hồi khí huyết', powers: [0.08, 0.14, 0.2] },
  { id: 'hoa', name: 'Hoả', beats: 'kim', effect: 'attack', boon: 'sức đánh', powers: [0.03, 0.05, 0.08] },
  { id: 'tho', name: 'Thổ', beats: 'thuy', effect: 'health', boon: 'khí huyết tối đa', powers: [0.03, 0.05, 0.08] },
];
export const SOUL_GRADES: readonly SoulGrade[] = [1, 2, 3];
export const TOP_SOUL: SoulGrade = 3;

/** Đòn đánh trúng kẻ thuộc hệ mình khắc thì mạnh thêm chừng này; bị khắc thì không phải chịu gì. */
export const OVERCOME = 0.15;
/** Mấy viên cùng hệ cùng cấp ghép thành một viên cấp cao hơn. */
export const MERGE_COUNT = 3;
/** Thiên linh căn khảm viên đúng hệ mình thì sức viên đó nhân lên. */
export const HEAVENLY_SOUL = 2;
/** Ngũ Hành Luân Chuyển, khi món đang cầm có đủ năm hệ: sức đánh thêm, và phần sát thương bớt đi. */
export const CYCLE = { attack: 0.1, armor: 0.05 };
/** Tạp linh căn khảm được mấy viên vào một món, theo cảnh giới từ Luyện Khí tới Nguyên Anh. */
const SLOTS = [0, 2, 3, 5];

export const elementById = (id: ElementId): Element => ELEMENTS.find((e) => e.id === id)!;
export const beatenBy = (id: ElementId): Element => ELEMENTS.find((e) => e.beats === id)!;
export const overcomes = (mine: ElementId | undefined, theirs: ElementId | undefined): boolean =>
  mine !== undefined && theirs !== undefined && elementById(mine).beats === theirs;

export const soulId = (element: ElementId, grade: SoulGrade): BeastSoulId => `beast-soul-${element}-${grade}`;

/** Hệ và cấp của một viên thú hồn; vật phẩm khác thì undefined. */
export function readSoul(id: string): { element: ElementId; grade: SoulGrade } | undefined {
  const [, element, grade] = /^beast-soul-(kim|moc|thuy|hoa|tho)-([123])$/.exec(id) ?? [];
  return element ? { element: element as ElementId, grade: Number(grade) as SoulGrade } : undefined;
}

/** Hệ của Thiên linh căn; Tạp linh căn thì undefined. */
export const nativeElement = (root: SpiritRoot): ElementId | undefined => (root.heavenly ? (root.id as ElementId) : undefined);

/** Khảm được mấy viên vào một pháp bảo. Chưa Trúc Cơ thì chưa khảm được. */
export function soulSlots(root: SpiritRoot, stage: Stage): number {
  const slots = SLOTS[realmOf(stage)] ?? 0;
  return root.heavenly ? Math.min(1, slots) : slots;
}

/** Thú hồn khảm trong một pháp bảo: mỗi hệ nhiều nhất một viên, và viên quyết định đòn đánh mang hệ gì. */
export interface Setting {
  souls: Partial<Record<ElementId, SoulGrade>>;
  lead?: ElementId;
}

/** Những hệ đang có tác dụng, viên làm chủ đứng đầu. Lùi cảnh giới thì viên thừa vẫn nằm đó nhưng không có tác dụng. */
export function activeElements({ souls, lead }: Setting, slots: number): ElementId[] {
  return ELEMENTS.map((e) => e.id).filter((id) => souls[id]).sort((a, b) => Number(b === lead) - Number(a === lead)).slice(0, slots);
}

const percent = (v: number): string => `${Math.round(v * 100)}%`;
/** Tác dụng của một viên, viết thành chữ. */
export const describeSoul = (id: ElementId, grade: SoulGrade, times = 1): string => {
  const { boon, powers } = elementById(id);
  return `${boon} +${percent(powers[grade - 1] * times)}`;
};

export const BEAST_SOULS = ELEMENTS.flatMap(({ id, name, beats }) =>
  SOUL_GRADES.map((grade) => ({
    id: soulId(id, grade),
    name: `Thú hồn ${name} cấp ${grade}`,
    description: `Khảm vào pháp bảo từ Trúc Cơ: ${describeSoul(id, grade)}. Đòn đánh hệ ${name} khắc hệ ${elementById(beats).name}.${grade < TOP_SOUL ? ` Trong bảng Luyện đan, ghép ${MERGE_COUNT} viên thành một viên cấp ${grade + 1}.` : ''}`,
  })),
);
