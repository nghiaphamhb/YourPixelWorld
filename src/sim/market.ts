/** Phường thị Bến Đá: hai quầy hàng, giá cả, và hàng còn lại trong năm. */
import { DAYS_PER_YEAR, type Cultivator } from './cultivator.ts';
import type { ItemId } from './items.ts';
import { CORE_LEVEL, SOUL_LEVEL } from './skills.ts';
import { isTreasure } from './treasures.ts';

export const MARKET_SITE = 'phuong-thi-ben-da';

export interface Offer {
  item: ItemId;
  /** Linh thạch một món. */
  price: number;
  /** Số món mỗi chuyến hàng; mỗi năm có một chuyến. */
  stock: number;
  /** Chưa tới mức này thì chủ quầy không bán. */
  level?: number;
}

export type MerchantId = 'apothecary' | 'smith';

export interface Merchant {
  id: MerchantId;
  name: string;
  shop: string;
  greeting: string;
  /** Lệch so với tâm phường thị, ngay trước sạp. */
  dx: number;
  dy: number;
  sells: Offer[];
  buys: ItemId[];
}

export const MERCHANTS: Merchant[] = [
  {
    id: 'apothecary', name: 'Bà Lục', shop: 'Dược phường', dx: -112, dy: 40,
    greeting: 'Linh thảo hái sớm nay, đan dược có dấu niêm. Tiền trao cháo múc nhé.',
    sells: [
      { item: 'mend-pill', price: 12, stock: 5 },
      { item: 'gate-pill', price: 90, stock: 1 },
      { item: 'blood-herb', price: 6, stock: 6 },
      { item: 'qi-flower', price: 15, stock: 4 },
      { item: 'night-flower', price: 20, stock: 3 },
      { item: 'ice-lotus', price: 160, stock: 1 },
    ],
    buys: ['blood-herb', 'qi-flower', 'night-flower', 'ice-lotus', 'mend-pill', 'mana-pill', 'rage-pill', 'iron-pill', 'qi-pill', 'sense-pill', 'gate-pill', 'life-pill', 'foundation-pill', 'core-pill', 'soul-pill'],
  },
  {
    id: 'smith', name: 'Thạch Tam', shop: 'Khí phường', dx: 112, dy: 40,
    greeting: 'Da thú, yêu đan, có bao nhiêu ta mua bấy nhiêu. Ba món pháp bảo rẻ thì Trúc Cơ là ngự nổi, mua trước để dành cũng được; ba món đắt thì kết đan rồi ta mới bán. Còn ba món cất dưới đáy rương, đợi ngươi có nguyên anh hẵng hỏi.',
    sells: [
      { item: 'core-low', price: 30, stock: 3 },
      { item: 'core-high', price: 130, stock: 1 },
      { item: 'flying-sword', price: 300, stock: 1 },
      { item: 'wind-fan', price: 300, stock: 1 },
      { item: 'cloud-gourd', price: 300, stock: 1 },
      { item: 'mountain-seal', price: 900, stock: 1, level: CORE_LEVEL },
      { item: 'thunder-flags', price: 900, stock: 1, level: CORE_LEVEL },
      { item: 'bronze-bell', price: 900, stock: 1, level: CORE_LEVEL },
      { item: 'sword-casket', price: 2700, stock: 1, level: SOUL_LEVEL },
      { item: 'river-scroll', price: 2700, stock: 1, level: SOUL_LEVEL },
      { item: 'moon-mirror', price: 2700, stock: 1, level: SOUL_LEVEL },
    ],
    buys: ['pelt', 'core-low', 'core-high', 'core-top', 'core-prime', 'demon-horn'],
  },
];

/**
 * Giá phường thị trả cho một món. Mua nguyên liệu ở chợ rồi luyện đủ ba viên đem bán
 * cũng không được lời; muốn có lời thì phải tự đi hái, đi săn.
 */
export const PAYS: Partial<Record<ItemId, number>> = {
  pelt: 6, 'core-low': 10, 'core-high': 45, 'core-top': 120, 'core-prime': 300, 'demon-horn': 40,
  'blood-herb': 2, 'qi-flower': 5, 'night-flower': 7, 'ice-lotus': 50,
  'mend-pill': 4, 'mana-pill': 7, 'rage-pill': 13, 'iron-pill': 8, 'qi-pill': 18, 'sense-pill': 13, 'gate-pill': 20, 'life-pill': 100, 'foundation-pill': 130, 'core-pill': 150, 'soul-pill': 250,
};

/** Hàng đã mua trong một năm tuổi của người chơi. */
export interface Trade {
  year: number;
  bought: Partial<Record<ItemId, number>>;
}

export type BuyFailure = 'stones' | 'sold-out' | 'owned' | 'level';

const yearOf = (day: number) => Math.floor(day / DAYS_PER_YEAR);

export class Market {
  private trade: Trade;

  constructor(trade: Trade = { year: 0, bought: {} }) {
    this.trade = { year: trade.year, bought: { ...trade.bought } };
  }

  left({ item, stock }: Offer, day: number): number {
    return Math.max(0, stock - (this.trade.year === yearOf(day) ? (this.trade.bought[item] ?? 0) : 0));
  }

  /** Còn bao nhiêu ngày nữa có chuyến hàng mới. */
  daysToRestock(day: number): number {
    return (yearOf(day) + 1) * DAYS_PER_YEAR - day;
  }

  /** Vì sao chưa mua được món này; undefined nếu được. */
  buyBlock(me: Cultivator, offer: Offer): BuyFailure | undefined {
    if (isTreasure(offer.item) && me.bag[offer.item]) return 'owned';
    if (me.stage.level < (offer.level ?? 0)) return 'level';
    if (!this.left(offer, me.ageDays)) return 'sold-out';
    return me.stones < offer.price ? 'stones' : undefined;
  }

  buy(me: Cultivator, offer: Offer): boolean {
    if (me.dead || this.buyBlock(me, offer)) return false;
    const year = yearOf(me.ageDays);
    if (this.trade.year !== year) this.trade = { year, bought: {} };
    this.trade.bought[offer.item] = (this.trade.bought[offer.item] ?? 0) + 1;
    me.stones -= offer.price;
    me.take(offer.item);
    return true;
  }

  /** Bán count món, tối đa bằng số đang có. Trả về số linh thạch thu được. */
  sell(me: Cultivator, item: ItemId, count: number): number {
    const held = me.bag[item] ?? 0;
    const sold = Math.min(held, count);
    const earned = sold * (PAYS[item] ?? 0);
    if (me.dead || !earned) return 0;
    me.bag[item] = held - sold;
    me.stones += earned;
    return earned;
  }

  /** Để lưu. */
  remembered(): Trade {
    return this.trade;
  }
}
