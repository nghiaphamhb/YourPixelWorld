/** Vật phẩm trong túi đồ. Nguyên liệu chưa dùng tới thì mô tả phải nói rõ. */
import { BEAST_SOULS, type BeastSoulId } from './beastSouls.ts';

export type HerbId = 'blood-herb' | 'qi-flower' | 'night-flower' | 'ice-lotus';
/** Đan uống lúc nào cũng được, và đan chỉ dùng khi đột phá. */
export type TonicId = 'mend-pill' | 'mana-pill' | 'rage-pill' | 'iron-pill' | 'qi-pill' | 'sense-pill' | 'life-pill';
export type BreakPillId = 'gate-pill' | 'foundation-pill' | 'core-pill' | 'soul-pill';
export type PillId = TonicId | BreakPillId;
/** Pháp bảo để phi hành; số liệu nằm ở treasures.ts. */
export type TreasureId = 'flying-sword' | 'wind-fan' | 'cloud-gourd' | 'mountain-seal' | 'thunder-flags' | 'bronze-bell' | 'sword-casket' | 'river-scroll' | 'moon-mirror';
/** Trang bị mặc trên người; số liệu nằm ở gear.ts. */
export type GearId = 'vine-armour' | 'dew-jade' | 'copper-ring' | 'turtle-armour' | 'moon-jade' | 'sun-ring' | 'blood-fang' | 'toad-jade' | 'ape-armour' | 'stone-armour' | 'void-ring' | 'emperor-jade';
export type ItemId = 'core-low' | 'core-high' | 'core-top' | 'core-prime' | 'pelt' | 'demon-horn' | HerbId | PillId | TreasureId | GearId | BeastSoulId;

export interface Item {
  id: ItemId;
  name: string;
  description: string;
  /** Tu vi nhận được khi luyện hoá; không có thì không luyện hoá được. */
  cultivation?: number;
}

export type Bag = Partial<Record<ItemId, number>>;

/** Đan có tác dụng kéo dài: Tụ Khí Đan tính theo ngày ngồi thiền, còn lại tính theo giây. */
export type BoostId = 'qi-pill' | 'sense-pill' | 'rage-pill' | 'iron-pill';
export const BOOSTS: Record<BoostId, { lasts: number }> = {
  'qi-pill': { lasts: 365 },
  'sense-pill': { lasts: 180 },
  'rage-pill': { lasts: 60 },
  'iron-pill': { lasts: 60 },
};

/**
 * Nhờn thuốc: uống liền mấy viên cùng loại thì viên sau yếu hơn viên trước. Yêu đan cũng tính là một loại.
 * Lúc viên trước còn tác dụng thì chưa bớt nhờn.
 */
export interface Tolerance {
  /** Sức của viên thứ nhất, thứ hai...; viên sau nữa thì bằng viên cuối. */
  powers: number[];
  /** Cứ chừng này giây thì bớt một nấc; hoặc hết hẳn khi lên cảnh giới mới, lên tầng mới. */
  clears: number | 'realm' | 'stage';
  /** Uống quá số viên này thì không còn tác dụng. */
  most?: number;
}

const CORE_TOLERANCE: Tolerance = { powers: [1, 0.75, 0.5, 0.25], clears: 'stage' };

export const TOLERANCES = {
  /** Phần khí huyết tối đa hồi được. */
  'mend-pill': { powers: [0.5, 0.4, 0.3, 0.2, 0.1], clears: 60 },
  /** Phần tốc độ tu luyện cộng thêm. */
  'qi-pill': { powers: [0.5, 0.4, 0.3, 0.2, 0.1], clears: 'realm', most: 5 },
  /** Phần tầm thần thức cộng thêm. */
  'sense-pill': { powers: [0.25, 0.2, 0.15, 0.1], clears: 180 },
  /** Phần linh lực tối đa hồi được. */
  'mana-pill': { powers: [0.4, 0.3, 0.2, 0.1], clears: 60 },
  /** Phần sức đánh cộng thêm. */
  'rage-pill': { powers: [0.25, 0.2, 0.15, 0.1], clears: 120 },
  /** Phần sát thương bớt đi. */
  'iron-pill': { powers: [0.2, 0.15, 0.1, 0.05], clears: 120 },
  /** Phần tu vi nhận được. */
  'core-low': CORE_TOLERANCE,
  'core-high': CORE_TOLERANCE,
  'core-top': CORE_TOLERANCE,
  'core-prime': CORE_TOLERANCE,
} satisfies Partial<Record<ItemId, Tolerance>>;
export type DulledId = keyof typeof TOLERANCES;
export const toleranceOf = (id: ItemId): Tolerance | undefined => (TOLERANCES as Partial<Record<ItemId, Tolerance>>)[id];

/** Hai loại đan này khắc nhau, viên kia còn tác dụng thì chưa uống được viên này. */
export const RIVALS: Partial<Record<BoostId, BoostId>> = { 'rage-pill': 'iron-pill', 'iron-pill': 'rage-pill' };

/** Diên Thọ Đan: số năm mỗi viên, và số viên còn tác dụng. */
export const LIFE_YEARS = 5;
export const LIFE_PILLS = 3;

export const ITEMS: Item[] = [
  { id: 'mend-pill', name: 'Hồi Huyết Đan', description: 'Hồi ngay 50% khí huyết và giải độc, uống liền nhiều viên thì yếu dần. Phím R uống nhanh.' },
  { id: 'mana-pill', name: 'Hồi Linh Đan', description: 'Hồi ngay 40% linh lực, uống liền nhiều viên thì yếu dần. Phím T uống nhanh.' },
  { id: 'rage-pill', name: 'Cuồng Huyết Đan', description: 'Sức đánh +25% trong 1 phút, uống liền nhiều viên thì yếu dần. Không uống cùng Kim Cương Đan được.' },
  { id: 'iron-pill', name: 'Kim Cương Đan', description: 'Mọi đòn đánh trúng nhẹ đi 20% trong 1 phút, uống liền nhiều viên thì yếu dần. Không uống cùng Cuồng Huyết Đan được.' },
  { id: 'qi-pill', name: 'Tụ Khí Đan', description: 'Tu luyện nhanh hơn 50% trong 1 năm ngồi thiền, viên sau yếu hơn viên trước. Mỗi cảnh giới chỉ 5 viên đầu có tác dụng.' },
  { id: 'sense-pill', name: 'Dưỡng Thần Đan', description: 'Thần thức xa hơn 25% trong 3 phút, uống liền nhiều viên thì yếu dần.' },
  { id: 'life-pill', name: 'Diên Thọ Đan', description: 'Thọ nguyên +5 năm. Cả đời chỉ 3 viên đầu có tác dụng.' },
  { id: 'gate-pill', name: 'Phá Chướng Đan', description: 'Dùng khi phá bình cảnh ở tầng 3, 6, 9: cơ hội +25% ở Luyện Khí, lên Trúc Cơ còn 18%, Kim Đan 12%, Nguyên Anh 8%.' },
  { id: 'foundation-pill', name: 'Trúc Cơ Đan', description: 'Dùng khi đột phá Trúc Cơ: cơ hội +40%.' },
  { id: 'core-pill', name: 'Ngưng Đan Hoàn', description: 'Dùng khi kết Kim Đan: cơ hội +35%.' },
  { id: 'soul-pill', name: 'Kết Anh Đan', description: 'Dùng khi kết Nguyên Anh: cơ hội +30%.' },
  { id: 'core-low', name: 'Yêu đan hạ phẩm', description: 'Luyện hoá được 150 tu vi, hoặc để luyện đan.', cultivation: 150 },
  { id: 'core-high', name: 'Yêu đan trung phẩm', description: 'Luyện hoá được 700 tu vi, hoặc để luyện đan.', cultivation: 700 },
  { id: 'core-top', name: 'Yêu đan thượng phẩm', description: 'Luyện hoá được 2000 tu vi, hoặc để luyện Ngưng Đan Hoàn và pháp bảo bản mệnh.', cultivation: 2000 },
  { id: 'core-prime', name: 'Yêu đan cực phẩm', description: 'Luyện hoá được 3000 tu vi, hoặc để luyện Kết Anh Đan.', cultivation: 3000 },
  { id: 'blood-herb', name: 'Chỉ Huyết Thảo', description: 'Nguyên liệu Hồi Huyết Đan, Hồi Linh Đan, Cuồng Huyết Đan, Kim Cương Đan.' },
  { id: 'qi-flower', name: 'Tụ Linh Hoa', description: 'Nguyên liệu Hồi Linh Đan, Tụ Khí Đan, Phá Chướng Đan, Trúc Cơ Đan, Ngưng Đan Hoàn, Kết Anh Đan.' },
  { id: 'night-flower', name: 'Dạ Minh Hoa', description: 'Nguyên liệu Dưỡng Thần Đan, Phá Chướng Đan, Trúc Cơ Đan, Ngưng Đan Hoàn, Kết Anh Đan.' },
  { id: 'ice-lotus', name: 'Huyền Băng Liên', description: 'Rất hiếm. Nguyên liệu Diên Thọ Đan, Trúc Cơ Đan, Ngưng Đan Hoàn, Kết Anh Đan.' },
  { id: 'demon-horn', name: 'Ma giác', description: 'Sừng của Ma Viêm Thú. Nguyên liệu luyện pháp bảo bản mệnh.' },
  { id: 'pelt', name: 'Da thú', description: 'Nguyên liệu Kim Cương Đan, hoặc bán ở Phường thị Bến Đá.' },
  ...BEAST_SOULS,
  { id: 'flying-sword', name: 'Phi Kiếm', description: 'Pháp bảo phi hành nhanh nhất, nhưng rất tốn linh lực. Đòn riêng: Ngự Kiếm. Cần Trúc Cơ.' },
  { id: 'wind-fan', name: 'Phong Phiến', description: 'Pháp bảo phi hành cân bằng giữa tốc độ và linh lực. Đòn riêng: Cuồng Phong. Cần Trúc Cơ.' },
  { id: 'cloud-gourd', name: 'Vân Hồ Lô', description: 'Pháp bảo phi hành chậm nhất, nhưng ít tốn linh lực nên bay được xa nhất. Đòn riêng: Thu Yêu. Cần Trúc Cơ.' },
  { id: 'mountain-seal', name: 'Trấn Sơn Ấn', description: 'Ấn đá núm hình núi, rơi xuống đè kẻ địch. Cầm nó thì ngự không chậm hơn 10%, nhưng ra đòn từ trên cao không tốn thêm linh lực. Đòn riêng: Trấn Áp. Cần Kim Đan.' },
  { id: 'thunder-flags', name: 'Lôi Trận Kỳ', description: 'Bộ cờ tím thêu tia sét, cắm xuống thành trận. Cầm nó thì ngự không nhanh hơn 15%, nhưng tốn linh lực hơn một phần ba. Đòn riêng: Lôi Trận. Cần Kim Đan.' },
  { id: 'bronze-bell', name: 'Thanh Đồng Chung', description: 'Chuông đồng xanh, úp quanh người mà đỡ đòn. Cầm nó thì ngự không tốn ít linh lực hơn một phần ba. Đòn riêng: Hộ Thân. Cần Kim Đan.' },
  { id: 'sword-casket', name: 'Thất Tinh Kiếm Hạp', description: 'Hộp gỗ đen nạm bảy sao, chứa bảy thanh kiếm. Cầm nó thì ngự không nhanh hơn 40%, nhưng tốn linh lực hơn một phần ba. Đòn riêng: Thất Tinh. Cần Nguyên Anh.' },
  { id: 'river-scroll', name: 'Giang Sơn Đồ', description: 'Cuộn tranh thuỷ mặc, trong có núi có sông. Cầm nó thì ngự không nhanh hơn 10%, linh lực chỉ tốn một nửa. Đòn riêng: Khai Đồ. Cần Nguyên Anh.' },
  { id: 'moon-mirror', name: 'Minh Nguyệt Kính', description: 'Gương bạc nạm vàng, quanh gương là tám tuần trăng. Cầm nó thì ngự không nhanh hơn 20%, và ra đòn từ trên cao không tốn thêm linh lực. Đòn riêng: Chiếu Nguyệt. Cần Nguyên Anh.' },
  { id: 'vine-armour', name: 'Thanh Đằng Giáp', description: 'Giáp đan bằng dây leo trăm năm, nhẹ như áo vải. Khí huyết tối đa thêm 8%. Cần Trúc Cơ.' },
  { id: 'dew-jade', name: 'Ngưng Lộ Bội', description: 'Ngọc bội lúc nào cũng đọng một giọt sương. Linh lực hồi nhanh hơn 15%. Cần Trúc Cơ.' },
  { id: 'copper-ring', name: 'Xích Đồng Giới', description: 'Nhẫn đồng đỏ đúc liền một khối, đeo vào thì nắm tay nặng hẳn. Sức đánh thêm 4%. Cần Trúc Cơ.' },
  { id: 'turtle-armour', name: 'Huyền Quy Giáp', description: 'Giáp ghép từ mai rùa đen ngàn năm. Khí huyết tối đa thêm 10%, sát thương phải chịu bớt 4%. Cần Kim Đan.' },
  { id: 'moon-jade', name: 'Tụ Nguyệt Bội', description: 'Ngọc trắng hứng trăng suốt trăm đêm rằm. Linh lực tối đa thêm 10%, hồi nhanh hơn 20%. Cần Kim Đan.' },
  { id: 'sun-ring', name: 'Liệt Dương Giới', description: 'Nhẫn vàng giữ một đốm lửa mặt trời. Sức đánh thêm 7%. Cần Kim Đan.' },
  { id: 'blood-fang', name: 'Nha Nguyệt Giới', description: 'Thần khí của Huyết Nguyệt Lang Vương: chiếc nanh uốn thành nhẫn. Sức đánh thêm 4%; kẻ còn dưới 30% khí huyết thì trúng đòn nặng thêm 20%. Cần Trúc Cơ.' },
  { id: 'toad-jade', name: 'Bích Thiềm Bội', description: 'Thần khí của Bách Độc Thiềm Vương. Linh lực hồi nhanh hơn 15%; hạ được kẻ nào thì hồi ngay 8% khí huyết và linh lực. Cần Trúc Cơ.' },
  { id: 'ape-armour', name: 'Ma Viên Giáp', description: 'Thần khí của Ma Uyên Cự Viên. Khí huyết tối đa thêm 10%; giơ đỡ một đòn thì dội lại 60% phần sát thương đã chặn. Cần Kim Đan.' },
  { id: 'stone-armour', name: 'Thạch Khôi Giáp', description: 'Thần khí của Trấn Thành Thạch Khôi. Khí huyết tối đa thêm 10%, sát thương phải chịu bớt 4%; còn dưới 35% khí huyết thì bớt thêm 20% nữa. Cần Kim Đan.' },
  { id: 'void-ring', name: 'Hư Không Giới', description: 'Thần khí của Hư Không Thú. Sức đánh thêm 7%; nhảy né được một đòn thì mọi kỹ năng hồi nhanh thêm 1,5 giây. Cần Kim Đan.' },
  { id: 'emperor-jade', name: 'Yêu Hoàng Ngọc', description: 'Thần khí của Vạn Thú Yêu Hoàng. Sức đánh thêm 5%, khí huyết thêm 6%, linh lực thêm 10% và hồi nhanh hơn 20%. Cần Nguyên Anh.' },
];

const TONICS: ItemId[] = ['mend-pill', 'mana-pill', 'rage-pill', 'iron-pill', 'qi-pill', 'sense-pill', 'life-pill'] satisfies TonicId[];
export const isTonic = (id: ItemId): id is TonicId => TONICS.includes(id);

export function itemById(id: string): Item {
  const item = ITEMS.find((i) => i.id === id);
  if (!item) throw new Error(`Không có vật phẩm "${id}"`);
  return item;
}
