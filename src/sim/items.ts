/** Vật phẩm trong túi đồ. Nguyên liệu chưa dùng tới thì mô tả phải nói rõ. */
export type ItemId = 'core-low' | 'core-high' | 'pelt';

export interface Item {
  id: ItemId;
  name: string;
  description: string;
  /** Tu vi nhận được khi luyện hoá; không có thì không luyện hoá được. */
  cultivation?: number;
}

export type Bag = Partial<Record<ItemId, number>>;

export const ITEMS: Item[] = [
  { id: 'core-low', name: 'Yêu đan hạ phẩm', description: 'Luyện hoá được 150 tu vi.', cultivation: 150 },
  { id: 'core-high', name: 'Yêu đan trung phẩm', description: 'Luyện hoá được 700 tu vi.', cultivation: 700 },
  { id: 'pelt', name: 'Da thú', description: 'Giữ lại, sau này bán được ở phường thị.' },
];

export function itemById(id: string): Item {
  const item = ITEMS.find((i) => i.id === id);
  if (!item) throw new Error(`Không có vật phẩm "${id}"`);
  return item;
}
