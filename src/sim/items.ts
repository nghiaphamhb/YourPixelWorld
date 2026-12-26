/** Vật phẩm trong túi đồ. Nguyên liệu chưa dùng tới thì mô tả phải nói rõ. */
export type HerbId = 'blood-herb' | 'qi-flower' | 'night-flower' | 'ice-lotus';
export type PillId = 'mend-pill' | 'qi-pill' | 'sense-pill' | 'life-pill';
export type ItemId = 'core-low' | 'core-high' | 'pelt' | HerbId | PillId;

export interface Item {
  id: ItemId;
  name: string;
  description: string;
  /** Tu vi nhận được khi luyện hoá; không có thì không luyện hoá được. */
  cultivation?: number;
}

export type Bag = Partial<Record<ItemId, number>>;

/** Hồi Huyết Đan hồi chừng này phần khí huyết tối đa. */
export const MEND_SHARE = 0.5;
/** Tụ Khí Đan: tu luyện nhanh hơn, tính theo số ngày ngồi thiền. */
export const QI_BOOST = 1.5;
export const QI_BOOST_DAYS = 365;
/** Dưỡng Thần Đan: thần thức xa hơn trong chừng này giây. */
export const SENSE_BOOST = 1.25;
export const SENSE_BOOST_SECONDS = 180;
/** Diên Thọ Đan: số năm mỗi viên, và số viên còn tác dụng. */
export const LIFE_YEARS = 5;
export const LIFE_PILLS = 3;

export const ITEMS: Item[] = [
  { id: 'mend-pill', name: 'Hồi Huyết Đan', description: 'Uống vào hồi ngay 50% khí huyết và giải độc. Phím R uống nhanh.' },
  { id: 'qi-pill', name: 'Tụ Khí Đan', description: 'Tu luyện nhanh hơn 50% trong 1 năm ngồi thiền.' },
  { id: 'sense-pill', name: 'Dưỡng Thần Đan', description: 'Thần thức xa hơn 25% trong 3 phút.' },
  { id: 'life-pill', name: 'Diên Thọ Đan', description: 'Thọ nguyên +5 năm. Cả đời chỉ 3 viên đầu có tác dụng.' },
  { id: 'core-low', name: 'Yêu đan hạ phẩm', description: 'Luyện hoá được 150 tu vi, hoặc dùng luyện Tụ Khí Đan.', cultivation: 150 },
  { id: 'core-high', name: 'Yêu đan trung phẩm', description: 'Luyện hoá được 700 tu vi, hoặc dùng luyện Diên Thọ Đan.', cultivation: 700 },
  { id: 'blood-herb', name: 'Chỉ Huyết Thảo', description: 'Nguyên liệu Hồi Huyết Đan.' },
  { id: 'qi-flower', name: 'Tụ Linh Hoa', description: 'Nguyên liệu Tụ Khí Đan.' },
  { id: 'night-flower', name: 'Dạ Minh Hoa', description: 'Nguyên liệu Dưỡng Thần Đan.' },
  { id: 'ice-lotus', name: 'Huyền Băng Liên', description: 'Nguyên liệu Diên Thọ Đan, rất hiếm.' },
  { id: 'pelt', name: 'Da thú', description: 'Giữ lại, sau này bán được ở phường thị.' },
];

const PILLS: ItemId[] = ['mend-pill', 'qi-pill', 'sense-pill', 'life-pill'] satisfies PillId[];
export const isPill = (id: ItemId): id is PillId => PILLS.includes(id);

export function itemById(id: string): Item {
  const item = ITEMS.find((i) => i.id === id);
  if (!item) throw new Error(`Không có vật phẩm "${id}"`);
  return item;
}
