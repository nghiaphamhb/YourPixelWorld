/**
 * Lạc Chuỳ Lâu ở Thiên Đô: mỗi năm một phiên đấu giá, ba món. Pháp bảo Kim Đan và Nguyên Anh chỉ mua được ở đây.
 * Người chơi và mấy vị khách trả giá theo thời gian thật; gõ búa ba lần mà không ai trả thêm là chốt.
 */
import type { Cultivator } from './cultivator.ts';
import type { ItemId, TreasureId } from './items.ts';
import { yearOf } from './market.ts';
import { CORE_LEVEL, FOUNDATION_LEVEL, SOUL_LEVEL } from './skills.ts';
import { isTreasure, TREASURES, type Grade } from './treasures.ts';

export const AUCTION_SITE = 'thien-do';
/** Người gõ búa, đứng trước cửa lầu; dx, dy lệch so với tâm Thiên Đô. */
export const AUCTIONEER = {
  name: 'Phùng Nhất Chuỳ', shop: 'Lạc Chuỳ Lâu', dx: 262, dy: -72,
  greeting: 'Mỗi năm một phiên, ba món. Trả cao hơn thì được, ba tiếng búa là xong, không ai nói lại được.',
};

/** Giá trị của từng bậc pháp bảo. Khách khứa lấy đó làm mốc mà trả. */
const RELIC_WORTH: Partial<Record<Grade, number>> = { 2: 900, 3: 2700 };
/** Đan và nguyên liệu hiếm, bày theo cảnh giới người chơi. */
const RARE_WORTH: Partial<Record<ItemId, number>> = { 'foundation-pill': 320, 'core-pill': 400, 'life-pill': 280, 'core-top': 320, 'ice-lotus': 240 };
const raresFor = (level: number): ItemId[] =>
  level < FOUNDATION_LEVEL ? ['foundation-pill', 'life-pill', 'ice-lotus'] : level < CORE_LEVEL ? ['core-pill', 'life-pill', 'core-top'] : ['life-pill', 'core-top', 'ice-lotus'];

export function worthOf(item: ItemId): number {
  const treasure = TREASURES.find((t) => t.id === item);
  const worth = treasure ? RELIC_WORTH[treasure.grade] : RARE_WORTH[item];
  if (!worth) throw new Error(`Lạc Chuỳ Lâu không đấu giá "${item}"`);
  return worth;
}

const LOTS = 3;
/** Giá khởi điểm so với giá trị, và mỗi lần trả thêm chừng một phần mấy. */
const OPENING = 0.6;
const RAISES = 18;
const round10 = (v: number) => Math.max(10, Math.round(v / 10) * 10);
export const openingOf = (item: ItemId) => round10(worthOf(item) * OPENING);
export const raiseOf = (item: ItemId) => round10(worthOf(item) / RAISES);

/** Không ai trả thêm sau chừng này giây thì gõ búa lần một, lần hai, rồi chốt. */
export const KNOCKS = [3, 5, 7];

export interface RivalDesign {
  name: string;
  /** Một câu về cách trả giá, để người chơi đoán ý. */
  manner: string;
  /** Dáng trong `ROVERS` và số màu áo; không có thì là người có tên trong `PEOPLE`. */
  look?: string;
  robe?: number;
  /** Mức cao nhất chịu trả, so với giá trị món hàng. */
  ceiling: [number, number];
  /** Bao nhiêu giây thì trả. */
  pace: [number, number];
  /** Đợi gõ búa chừng này lần mới lên tiếng. */
  patience: number;
  /** Tỉ lệ trả vọt lên hai bậc. */
  leap: number;
  bids: string[];
  /** Sắp chạm mức cao nhất. */
  wavers: string[];
  quits: string[];
}

export const RIVALS: RivalDesign[] = [
  {
    name: 'Bạch công tử', manner: 'trả vọt cho oai', ceiling: [0.8, 1.3], pace: [0.8, 2.2], patience: 0, leap: 0.35,
    bids: ['Bản công tử lấy!', 'Lẻ tẻ làm gì, thêm nữa!', 'Tiền thì có thiếu gì.'],
    wavers: ['Cha ta mà biết thì…', 'Còn dám theo à?'],
    quits: ['Hừ, món này cũng xoàng.'],
  },
  {
    name: 'Phú thương Đổng', manner: 'tính từng viên', look: 'trader', robe: 0, ceiling: [0.7, 0.95], pace: [1.4, 3.4], patience: 0, leap: 0,
    bids: ['Thêm một chút.', 'Giá này vẫn còn lời.', 'Ta theo.'],
    wavers: ['Để ta gảy lại bàn tính…', 'Mỏng lời quá.'],
    quits: ['Quá giá rồi, lỗ mất.'],
  },
  {
    name: 'Nữ tu áo lam', manner: 'mua cho sư môn', look: 'swordswoman', robe: 2, ceiling: [0.75, 1.1], pace: [1.2, 3], patience: 0, leap: 0.1,
    bids: ['Sư môn đang cần món này.', 'Ta trả thêm.', 'Vẫn theo.'],
    wavers: ['Ngân quỹ sư môn sắp cạn.', 'Chỉ thêm được chút nữa thôi.'],
    quits: ['Đành về tay không vậy.'],
  },
  {
    name: 'Khách che mặt', manner: 'đợi búa gõ mới trả', look: 'veiled', robe: 4, ceiling: [0.75, 1.2], pace: [0.6, 1.5], patience: 1, leap: 0,
    bids: ['Khoan.', 'Chưa xong đâu.', 'Thêm.'],
    wavers: ['…', 'Ngươi muốn nó tới vậy sao?'],
    quits: ['Của ngươi.'],
  },
];
/** Trả tới chừng này phần của mức cao nhất thì bắt đầu ngập ngừng. */
const WAVER = 0.88;

export interface Bidder {
  design: RivalDesign;
  ceiling: number;
  /** Còn bao lâu nữa thì lên tiếng. */
  wait: number;
  /** Đã bỏ cuộc. */
  out: boolean;
  /** Câu vừa nói. */
  says: string;
}

export interface Lot {
  item: ItemId;
  /** Giá đang trả; chưa ai trả thì là 0. */
  price: number;
  leader: 'player' | Bidder | undefined;
  bidders: Bidder[];
  /** Số giây từ lần trả cuối. */
  quiet: number;
  knocks: number;
  /** Người chơi đã trả lần nào chưa. */
  tried: boolean;
}

export type BidFailure = 'leading' | 'stones';
export type AuctionEvent = 'bid' | 'knock' | 'won' | 'lost';

/** Để lưu: phiên năm nay có gì, món nào đã đấu, món nào từng trả giá mà hụt. */
export interface AuctionRecord {
  year: number;
  lots: ItemId[];
  held: ItemId[];
  wanted: ItemId[];
}
export const NO_AUCTION: AuctionRecord = { year: -1, lots: [], held: [], wanted: [] };

export class Auction {
  /** Món đang đấu. */
  lot: Lot | undefined;

  private readonly record: AuctionRecord;
  private readonly random: () => number;

  constructor(random: () => number, { year, lots, held, wanted }: AuctionRecord = NO_AUCTION) {
    this.random = random;
    this.record = { year, lots: [...lots], held: [...held], wanted: [...wanted] };
  }

  get lots(): readonly ItemId[] {
    return this.record.lots;
  }

  /** Vì sao không đấu được món này; undefined nếu được. */
  lotBlock(item: ItemId, me: Cultivator): 'held' | 'owned' | undefined {
    if (this.record.held.includes(item)) return 'held';
    // Boss vừa rơi đúng món đang bày.
    return isTreasure(item) && me.bag[item] ? 'owned' : undefined;
  }

  /** Sang năm thì bày phiên mới. Pháp bảo chỉ bày món người chơi dùng được và còn thiếu. */
  prepare(me: Cultivator): void {
    const { record } = this;
    if (this.lot || record.year === yearOf(me.ageDays)) return;
    const { level } = me.stage;
    const relics = [level >= CORE_LEVEL && this.relicFor(me, 2), level >= SOUL_LEVEL && this.relicFor(me, 3)].filter((id) => id !== false && id !== undefined) as TreasureId[];
    const rares = raresFor(level).map((id) => ({ id, order: this.random() })).sort((a, b) => a.order - b.order).map((r) => r.id);
    record.lots = [...relics, ...rares].slice(0, LOTS);
    record.held = [];
    record.year = yearOf(me.ageDays);
  }

  /** Món từng trả giá mà hụt thì quay lại; không thì đổi món khác với năm ngoái. */
  private relicFor({ bag }: Cultivator, grade: Grade): TreasureId | undefined {
    const missing = TREASURES.filter((t) => t.grade === grade && !bag[t.id]).map((t) => t.id);
    const wanted = missing.find((id) => this.record.wanted.includes(id));
    if (wanted) return wanted;
    const fresh = missing.filter((id) => !this.record.lots.includes(id));
    const pool = fresh.length ? fresh : missing;
    return pool[Math.floor(this.random() * pool.length)];
  }

  /** Đưa một món ra đấu. Ghi là đã đấu ngay từ đầu, nên bỏ dở hay tải lại trang cũng không đấu lại được. */
  begin(item: ItemId, me: Cultivator): boolean {
    const { record, random } = this;
    if (this.lot || !record.lots.includes(item) || this.lotBlock(item, me)) return false;
    record.held.push(item);
    const worth = worthOf(item);
    // Lúc đủ mặt cả bốn, lúc vắng một người.
    const absent = random() < 0.5 ? Math.floor(random() * RIVALS.length) : -1;
    const bidders = RIVALS.filter((_, i) => i !== absent).map((design): Bidder => ({ design, ceiling: worth * this.between(design.ceiling), wait: 0, out: false, says: '' }));
    this.lot = { item, price: 0, leader: undefined, bidders, quiet: 0, knocks: 0, tried: false };
    this.settle();
    return true;
  }

  /** Giá của lần trả kế tiếp. */
  get asking(): number {
    const { lot } = this;
    if (!lot) return 0;
    return lot.leader ? lot.price + raiseOf(lot.item) : openingOf(lot.item);
  }

  /** Vì sao chưa trả được; undefined nếu được. */
  bidBlock(me: Cultivator): BidFailure | undefined {
    if (this.lot?.leader === 'player') return 'leading';
    return me.stones < this.asking ? 'stones' : undefined;
  }

  /** Người chơi trả thêm một bậc. */
  bid(me: Cultivator): boolean {
    if (!this.lot || me.dead || this.bidBlock(me)) return false;
    this.lot.tried = true;
    this.raise('player', this.asking);
    return true;
  }

  /** Bỏ dở món đang đấu: coi như nhường, kể cả khi đang dẫn. */
  leave(): void {
    if (this.lot) this.lose(this.lot);
  }

  update(seconds: number, me: Cultivator): AuctionEvent[] {
    const { lot } = this;
    if (!lot) return [];
    lot.quiet += seconds;
    const eager = lot.bidders.find((b) => {
      if (b.out || b === lot.leader || lot.knocks < b.design.patience) return false;
      b.wait -= seconds;
      return b.wait <= 0;
    });
    if (eager) {
      const { asking } = this;
      const leap = asking + raiseOf(lot.item);
      this.raise(eager, lot.leader && leap <= eager.ceiling * WAVER && this.random() < eager.design.leap ? leap : asking);
      return ['bid'];
    }
    if (lot.quiet < KNOCKS[lot.knocks]) return [];
    lot.knocks++;
    if (lot.knocks < KNOCKS.length) return ['knock'];
    if (lot.leader !== 'player' || me.stones < lot.price) {
      this.lose(lot);
      return ['lost'];
    }
    me.stones -= lot.price;
    me.take(lot.item);
    this.record.wanted = this.record.wanted.filter((id) => id !== lot.item);
    this.lot = undefined;
    return ['won'];
  }

  remembered(): AuctionRecord {
    return this.record;
  }

  private lose(lot: Lot): void {
    if (lot.tried && !this.record.wanted.includes(lot.item)) this.record.wanted.push(lot.item);
    this.lot = undefined;
  }

  private raise(who: 'player' | Bidder, price: number): void {
    const lot = this.lot!;
    lot.leader = who;
    lot.price = price;
    lot.quiet = lot.knocks = 0;
    if (who !== 'player') who.says = this.pick(price > who.ceiling * WAVER ? who.design.wavers : who.design.bids);
    this.settle();
  }

  /** Giá vừa đổi: ai không theo nổi thì thôi, còn lại nghĩ xem bao lâu nữa trả. */
  private settle(): void {
    const { asking } = this;
    for (const b of this.lot!.bidders) {
      b.wait = this.between(b.design.pace);
      if (b.out || b === this.lot!.leader || asking <= b.ceiling) continue;
      b.out = true;
      b.says = this.pick(b.design.quits);
    }
  }

  private between([low, high]: [number, number]): number {
    return low + this.random() * (high - low);
  }

  private pick(lines: string[]): string {
    return lines[Math.floor(this.random() * lines.length)];
  }
}
