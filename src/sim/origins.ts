/** Những gì chọn được khi tạo nhân vật: linh căn, chỉ số, xuất thân. */
import type { Stats } from './cultivation.ts';
import type { Cultivator } from './cultivator.ts';
import type { ItemId } from './items.ts';

/** Tư chất trời sinh, không đổi được sau khi tạo. Các hệ số nhân vào chỉ số của tu sĩ, 1 là không đổi. */
export interface SpiritRoot {
  id: string;
  name: string;
  /** Tên ngắn trên nút chọn. */
  element: string;
  /** Chỉ một nguyên tố: Thiên linh căn. */
  heavenly: boolean;
  /** Hệ số tốc độ tu luyện. */
  speed: number;
  /** Vùng đất hợp hệ: linh khí ở đó nhân thêm. */
  favours: { biomes: string[]; qi: number };
  health: number;
  healing: number;
  mana: number;
  attack: number;
  /** Sức đòn của pháp bảo, kể cả bản mệnh. */
  treasure: number;
  /** Phần trăm cộng vào cơ hội đột phá. */
  odds: number;
  /** Lời kể khi chọn, viết tay: sửa số thì sửa cả chữ. */
  gains: string[];
}

const PLAIN = { heavenly: true, speed: 0.75, favours: { biomes: [], qi: 1 }, health: 1, healing: 1, mana: 1, attack: 1, treasure: 1, odds: 0 };
const FAVOURED_QI = 1.25;

export const POOR_ROOT: SpiritRoot = { ...PLAIN, id: 'tap', name: 'Tạp linh căn ngũ hành (kém)', element: 'Ngũ hành', heavenly: false, speed: 0.5, odds: 5, gains: ['Mọi lần đột phá +5% cơ hội', 'Khảm được thú hồn nhiều hệ, về sau đuổi kịp Thiên linh căn'] };

export const ROOTS: SpiritRoot[] = [
  POOR_ROOT,
  { ...PLAIN, id: 'kim', name: 'Thiên linh căn hệ Kim', element: 'Kim', treasure: 1.25, gains: ['Đòn pháp bảo mạnh hơn 25% (từ Trúc Cơ)', 'Đòn đánh hệ Kim, khắc Mộc'] },
  { ...PLAIN, id: 'moc', name: 'Thiên linh căn hệ Mộc', element: 'Mộc', favours: { biomes: ['forest', 'jungle'], qi: FAVOURED_QI }, healing: 1.5, gains: ['Linh khí trong rừng +25%', 'Khí huyết hồi nhanh hơn 50%', 'Đòn đánh hệ Mộc, khắc Thổ'] },
  { ...PLAIN, id: 'thuy', name: 'Thiên linh căn hệ Thuỷ', element: 'Thuỷ', favours: { biomes: ['swamp', 'ice', 'sea-ice', 'snow-peak'], qi: FAVOURED_QI }, mana: 1.25, gains: ['Linh khí ở đầm lầy, băng tuyết +25%', 'Linh lực tối đa +25%', 'Đòn đánh hệ Thuỷ, khắc Hoả'] },
  { ...PLAIN, id: 'hoa', name: 'Thiên linh căn hệ Hoả', element: 'Hoả', favours: { biomes: ['desert', 'volcanic-rock'], qi: FAVOURED_QI }, attack: 1.1, gains: ['Linh khí ở sa mạc, đá núi lửa +25%', 'Sức đánh +10%', 'Đòn đánh hệ Hoả, khắc Kim'] },
  { ...PLAIN, id: 'tho', name: 'Thiên linh căn hệ Thổ', element: 'Thổ', favours: { biomes: ['hill', 'mountain', 'high-mountain'], qi: FAVOURED_QI }, health: 1.15, gains: ['Linh khí ở đồi núi +25%', 'Khí huyết tối đa +15%', 'Đòn đánh hệ Thổ, khắc Thuỷ'] },
];

export function rootById(id: string): SpiritRoot {
  const root = ROOTS.find((r) => r.id === id);
  if (!root) throw new Error(`Không có linh căn "${id}"`);
  return root;
}

/** Chia điểm chỉ số: tổng cố định, mỗi chỉ số trong khoảng này. */
export const STAT_MIN = 6;
export const STAT_MAX = 14;
export const START_STATS: Stats = { bone: 8, wit: 11, soul: 12, agility: 10 };
export const sumOf = (s: Stats) => s.bone + s.wit + s.soul + s.agility;
export const STAT_TOTAL = sumOf(START_STATS);

export interface Background {
  id: string;
  name: string;
  /** Ghi vào mục Xuất thân. */
  origin: string;
  gain: string;
  bone?: number;
  stones?: number;
  goods?: Partial<Record<ItemId, number>>;
}

export const BACKGROUNDS: Background[] = [
  { id: 'farmer', name: 'Con nhà nông', origin: 'Con nhà nông ở Làng Thanh Thạch', gain: 'Căn cốt +1', bone: 1 },
  { id: 'healer', name: 'Con thầy thuốc', origin: 'Con thầy thuốc ở Làng Thanh Thạch', gain: '3 Hồi Huyết Đan', goods: { 'mend-pill': 3 } },
  { id: 'hunter', name: 'Con thợ săn', origin: 'Con thợ săn ở Làng Thanh Thạch', gain: '6 tấm da thú để bán', goods: { pelt: 6 } },
  { id: 'trader', name: 'Con lái buôn', origin: 'Con lái buôn ở Làng Thanh Thạch', gain: '30 linh thạch', stones: 30 },
];

/** Chỉ số sau khi tính xuất thân. */
export const statsFrom = (stats: Stats, { bone = 0 }: Background): Stats => ({ ...stats, bone: stats.bone + bone });

/** Trao của hồi môn; chỉ gọi một lần, lúc vừa tạo nhân vật. */
export function endow(me: Cultivator, { stones = 0, goods = {} }: Background): void {
  me.stones += stones;
  for (const [id, count] of Object.entries(goods)) for (let i = 0; i < count; i++) me.take(id as ItemId);
}
