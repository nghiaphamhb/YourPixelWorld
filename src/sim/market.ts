/** Quầy hàng ở Phường thị Bến Đá và ba thành khác: ai bán gì, giá cả, và hàng còn lại trong năm. */
import { DAYS_PER_YEAR, type Cultivator } from './cultivator.ts';
import { ELEMENTS, SOUL_GRADES, soulId } from './beastSouls.ts';
import { isGear } from './gear.ts';
import type { ItemId } from './items.ts';
import { isTreasure } from './treasures.ts';

export const MARKET_SITE = 'phuong-thi-ben-da';

export interface Offer {
  item: ItemId;
  /** Linh thạch một món. */
  price: number;
  /** Số món mỗi chuyến hàng; mỗi năm có một chuyến. */
  stock: number;
  /** Mã địa danh của quầy, để mỗi nơi có kho riêng; bỏ trống là Bến Đá, cho hợp với bản lưu cũ. */
  at?: string;
}

/** Loại quầy: đan dược, linh thảo; hoặc yêu đan, da thú, pháp bảo. */
export type Trade = 'apothecary' | 'smith';

export interface Merchant {
  /** Mã địa danh nơi có quầy. */
  site: string;
  trade: Trade;
  name: string;
  shop: string;
  greeting: string;
  /** Lệch so với tâm địa danh, ngay trước sạp. */
  dx: number;
  dy: number;
  sells: Offer[];
  buys: ItemId[];
}

/** Thú hồn trái hệ thì Thiên linh căn không dùng được, nên quầy cũng thu. */
const SOUL_PAYS = [8, 24, 72];
const BEAST_SOULS: ItemId[] = ELEMENTS.flatMap(({ id }) => SOUL_GRADES.map((grade) => soulId(id, grade)));

const HERB_BUYS: ItemId[] = ['blood-herb', 'qi-flower', 'night-flower', 'ice-lotus', 'mend-pill', 'mana-pill', 'rage-pill', 'iron-pill', 'qi-pill', 'sense-pill', 'gate-pill', 'life-pill', 'foundation-pill', 'core-pill', 'soul-pill'];
const BEAST_BUYS: ItemId[] = ['pelt', 'core-low', 'core-high', 'core-top', 'core-prime', 'demon-horn', ...BEAST_SOULS];
/** Ba pháp bảo Trúc Cơ, quầy khí phường nào cũng có. */
const RELICS: Offer[] = [
  { item: 'flying-sword', price: 300, stock: 1 },
  { item: 'wind-fan', price: 300, stock: 1 },
  { item: 'cloud-gourd', price: 300, stock: 1 },
];

const SHOPS: Merchant[] = [
  {
    site: MARKET_SITE, trade: 'apothecary', name: 'Bà Lục', shop: 'Dược phường', dx: -112, dy: 40,
    greeting: 'Linh thảo hái sớm nay, đan dược có dấu niêm. Tiền trao cháo múc nhé.',
    sells: [
      { item: 'mend-pill', price: 12, stock: 5 },
      { item: 'mana-pill', price: 20, stock: 3 },
      { item: 'gate-pill', price: 90, stock: 1 },
      { item: 'dew-jade', price: 220, stock: 1 },
      { item: 'blood-herb', price: 6, stock: 6 },
      { item: 'qi-flower', price: 15, stock: 4 },
      { item: 'night-flower', price: 20, stock: 3 },
      { item: 'ice-lotus', price: 160, stock: 1 },
    ],
    buys: HERB_BUYS,
  },
  {
    site: MARKET_SITE, trade: 'smith', name: 'Thạch Tam', shop: 'Khí phường', dx: 112, dy: 40,
    greeting: 'Da thú, yêu đan, có bao nhiêu ta mua bấy nhiêu. Pháp bảo của ta Trúc Cơ là ngự nổi, mua trước để dành cũng được. Món quý hơn thì phải tới Thiên Đô, vào Lạc Chuỳ Lâu mà đấu giá.',
    sells: [
      { item: 'core-low', price: 30, stock: 3 },
      { item: 'core-high', price: 130, stock: 1 },
      ...RELICS,
    ],
    buys: BEAST_BUYS,
  },
  {
    site: 'vuong-truong-thuong-lang', trade: 'apothecary', name: 'A Nhã', shop: 'Dược trướng', dx: -112, dy: 40,
    greeting: 'Người thảo nguyên đánh nhau xong mới uống thuốc. Khách thì nên mua sẵn từ trước.',
    sells: [
      { item: 'mend-pill', price: 12, stock: 6 },
      { item: 'mana-pill', price: 20, stock: 4 },
      { item: 'rage-pill', price: 38, stock: 2 },
      { item: 'iron-pill', price: 24, stock: 3 },
      { item: 'blood-herb', price: 6, stock: 6 },
    ],
    buys: HERB_BUYS,
  },
  {
    site: 'vuong-truong-thuong-lang', trade: 'smith', name: 'Hô Nhật', shop: 'Khí trướng', dx: 112, dy: 40,
    greeting: 'Da thú mang tới đây là đúng chỗ rồi. Pháp bảo thì ta đổi của thương đội, giá như ở Bến Đá, không thêm một viên.',
    sells: [{ item: 'core-low', price: 30, stock: 4 }, { item: 'vine-armour', price: 220, stock: 1 }, { item: 'copper-ring', price: 240, stock: 1 }, ...RELICS],
    buys: BEAST_BUYS,
  },
  {
    site: 'thanh-toai-tinh', trade: 'apothecary', name: 'Hải Đường bà', shop: 'Hải Dược phường', dx: -112, dy: 40,
    greeting: 'Thuyền vào bến ngày nào thì có hàng ngày ấy. Huyền Băng Liên này đi đường biển từ miền bắc xuống đấy.',
    sells: [
      { item: 'mend-pill', price: 12, stock: 5 },
      { item: 'mana-pill', price: 20, stock: 5 },
      { item: 'sense-pill', price: 38, stock: 2 },
      { item: 'moon-jade', price: 900, stock: 1 },
      { item: 'qi-flower', price: 15, stock: 4 },
      { item: 'ice-lotus', price: 160, stock: 1 },
    ],
    buys: HERB_BUYS,
  },
  {
    site: 'thanh-toai-tinh', trade: 'smith', name: 'Lạc Cửu', shop: 'Trầm Thiết phường', dx: 112, dy: 40,
    greeting: 'Ở đảo này kẻ mạnh đặt luật, nhưng trong tiệm của ta thì linh thạch đặt luật. Xem hàng đi.',
    sells: [{ item: 'core-high', price: 130, stock: 2 }, { item: 'turtle-armour', price: 900, stock: 1 }, ...RELICS],
    buys: BEAST_BUYS,
  },
  {
    site: 'thien-do', trade: 'apothecary', name: 'Tần dược sư', shop: 'Bách Thảo đường', dx: -120, dy: 102,
    greeting: 'Bách Thảo đường mới mở được ít lâu, đan nào cũng đủ niêm ấn. Khách quan cứ thong thả.',
    sells: [
      { item: 'mend-pill', price: 12, stock: 8 },
      { item: 'mana-pill', price: 20, stock: 6 },
      { item: 'rage-pill', price: 38, stock: 2 },
      { item: 'iron-pill', price: 24, stock: 2 },
      { item: 'sense-pill', price: 38, stock: 2 },
      { item: 'gate-pill', price: 90, stock: 2 },
      { item: 'night-flower', price: 20, stock: 3 },
    ],
    buys: HERB_BUYS,
  },
  {
    site: 'thien-do', trade: 'smith', name: 'Nhạc Thiết', shop: 'Binh Khí các', dx: 120, dy: 102,
    greeting: 'Pháp bảo Trúc Cơ thì ở đây. Từ Kim Đan trở lên mời sang Lạc Chuỳ Lâu, ngay phía trên quảng trường kia.',
    sells: [{ item: 'core-low', price: 30, stock: 3 }, { item: 'core-high', price: 130, stock: 2 }, { item: 'vine-armour', price: 220, stock: 1 }, { item: 'copper-ring', price: 240, stock: 1 }, { item: 'sun-ring', price: 950, stock: 1 }, ...RELICS],
    buys: BEAST_BUYS,
  },
];

export const MERCHANTS: Merchant[] = SHOPS.map((m) => (m.site === MARKET_SITE ? m : { ...m, sells: m.sells.map((o) => ({ ...o, at: m.site })) }));

/** Tên ngăn hàng trong sổ; Bến Đá thì chỉ ghi mã vật phẩm. */
const shelfOf = ({ item, at }: Offer) => (at ? `${at}:${item}` : item);

/**
 * Giá phường thị trả cho một món. Mua nguyên liệu ở chợ rồi luyện đủ ba viên đem bán
 * cũng không được lời; muốn có lời thì phải tự đi hái, đi săn.
 */
export const PAYS: Partial<Record<ItemId, number>> = {
  pelt: 6, 'core-low': 10, 'core-high': 45, 'core-top': 120, 'core-prime': 300, 'demon-horn': 40,
  'blood-herb': 2, 'qi-flower': 5, 'night-flower': 7, 'ice-lotus': 50,
  'mend-pill': 4, 'mana-pill': 7, 'rage-pill': 13, 'iron-pill': 8, 'qi-pill': 18, 'sense-pill': 13, 'gate-pill': 20, 'life-pill': 100, 'foundation-pill': 130, 'core-pill': 150, 'soul-pill': 250,
  ...Object.fromEntries(BEAST_SOULS.map((id, i) => [id, SOUL_PAYS[i % SOUL_PAYS.length]])),
};

/** Hàng đã mua trong một năm tuổi của người chơi, theo từng ngăn hàng của từng quầy. */
export interface Sales {
  year: number;
  bought: Partial<Record<string, number>>;
}

export type BuyFailure = 'stones' | 'sold-out' | 'owned';

/** Năm tuổi thứ mấy của người chơi; chợ và Lạc Chuỳ Lâu đổi hàng theo năm này. */
export const yearOf = (day: number) => Math.floor(day / DAYS_PER_YEAR);

export class Market {
  private trade: Sales;

  constructor(trade: Sales = { year: 0, bought: {} }) {
    this.trade = { year: trade.year, bought: { ...trade.bought } };
  }

  left(offer: Offer, day: number): number {
    return Math.max(0, offer.stock - (this.trade.year === yearOf(day) ? (this.trade.bought[shelfOf(offer)] ?? 0) : 0));
  }

  /** Còn bao nhiêu ngày nữa có chuyến hàng mới. */
  daysToRestock(day: number): number {
    return (yearOf(day) + 1) * DAYS_PER_YEAR - day;
  }

  /** Vì sao chưa mua được món này; undefined nếu được. */
  buyBlock(me: Cultivator, offer: Offer): BuyFailure | undefined {
    if ((isTreasure(offer.item) || isGear(offer.item)) && me.bag[offer.item]) return 'owned';
    if (!this.left(offer, me.ageDays)) return 'sold-out';
    return me.stones < offer.price ? 'stones' : undefined;
  }

  buy(me: Cultivator, offer: Offer): boolean {
    if (me.dead || this.buyBlock(me, offer)) return false;
    const year = yearOf(me.ageDays);
    if (this.trade.year !== year) this.trade = { year, bought: {} };
    const shelf = shelfOf(offer);
    this.trade.bought[shelf] = (this.trade.bought[shelf] ?? 0) + 1;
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
  remembered(): Sales {
    return this.trade;
  }
}
