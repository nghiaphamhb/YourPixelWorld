import { expect, test } from 'vitest';
import { Auction, KNOCKS, NO_AUCTION, openingOf, raiseOf, RIVALS, worthOf, type AuctionEvent } from '../src/sim/auction.ts';
import { Character } from '../src/sim/character.ts';
import { STAGES, stageById } from '../src/sim/cultivation.ts';
import { Cultivator, DAYS_PER_YEAR } from '../src/sim/cultivator.ts';
import { PAYS } from '../src/sim/market.ts';
import { Navigator } from '../src/sim/navigator.ts';
import { POOR_ROOT } from '../src/sim/origins.ts';
import { SpiritSense } from '../src/sim/spiritSense.ts';
import { TREASURES } from '../src/sim/treasures.ts';
import type { ItemId } from '../src/sim/items.ts';

const flat = new Navigator(4000, 3200, () => 1);
function hero(stage = 'nguyen-anh-1', stones = 1e5) {
  const body = new Character({ x: 1000, y: 1000 }, flat, () => 1);
  const identity = { name: 'Thử', origin: 'Làng', age: 100, root: POOR_ROOT, stats: { bone: 10, wit: 10, soul: 10, agility: 10 } };
  const me = new Cultivator(identity, stageById(stage), body, new SpiritSense(stageById(stage)), () => ({ key: 'grassland', qi: 1 }));
  me.stones = stones;
  return me;
}
/** Số giả ngẫu nhiên lặp lại được. */
function dice(seed: number) {
  let v = seed * 7919 + 1;
  return () => (v = (v * 48271) % 2147483647) / 2147483647;
}
/** Đấu một món; người chơi trả tới mức limit thì thôi. */
function play(auction: Auction, me: Cultivator, item: ItemId, limit: number) {
  const all: AuctionEvent[] = [];
  auction.begin(item, me);
  let paid = 0;
  for (let t = 0; t < 600 && auction.lot; t += 1 / 30) {
    if (auction.lot.leader !== 'player' && auction.asking <= limit && auction.lot.quiet > 1) auction.bid(me);
    paid = auction.lot.price;
    all.push(...auction.update(1 / 30, me));
  }
  return { all, paid, open: auction.lot !== undefined };
}
const relicsIn = (auction: Auction, grade: number) => auction.lots.filter((id) => TREASURES.some((t) => t.id === id && t.grade === grade));

test('mỗi năm ba món khác nhau; pháp bảo chỉ bày món người chơi dùng được và còn thiếu', () => {
  for (const { id, level } of STAGES) {
    const auction = new Auction(dice(3));
    auction.prepare(hero(id));
    expect(new Set(auction.lots).size, id).toBe(3);
    expect([relicsIn(auction, 2).length, relicsIn(auction, 3).length, relicsIn(auction, 1).length], id).toEqual([level >= 20 ? 1 : 0, level >= 34 ? 1 : 0, 0]);
  }
  const me = hero();
  for (const t of TREASURES) if (t.id !== 'moon-mirror') me.take(t.id);
  const auction = new Auction(dice(1));
  auction.prepare(me);
  expect([relicsIn(auction, 2), relicsIn(auction, 3), auction.lots.length]).toEqual([[], ['moon-mirror'], 3]);
});

test('cùng năm thì vẫn phiên đó, sang năm có phiên mới với pháp bảo khác', () => {
  const me = hero('kim-dan-1');
  const auction = new Auction(dice(5));
  auction.prepare(me);
  const before = [...auction.lots];
  auction.prepare(me);
  expect(auction.lots).toEqual(before);
  me.ageDays += DAYS_PER_YEAR;
  auction.prepare(me);
  expect(relicsIn(auction, 2)).not.toEqual(before.slice(0, 1));
});

test('trả tới cùng thì được món, trừ đúng giá cuối; không ai trả hai lần liền', () => {
  for (let seed = 0; seed < 40; seed++) {
    const me = hero();
    const auction = new Auction(dice(seed));
    auction.prepare(me);
    const item = auction.lots[1];
    const { all, paid, open } = play(auction, me, item, Infinity);
    expect([open, all.at(-1), me.bag[item], me.stones]).toEqual([false, 'won', 1, 1e5 - paid]);
    expect(paid).toBeGreaterThanOrEqual(openingOf(item));
    expect(paid).toBeLessThanOrEqual(worthOf(item) * 1.3 + raiseOf(item));
  }
});

test('không trả thì khách khác lấy; đấu rồi thì không đấu lại, tải lại trang cũng vậy', () => {
  const me = hero();
  const auction = new Auction(dice(2));
  auction.prepare(me);
  const [item, other] = auction.lots;
  expect(play(auction, me, item, 0).all.at(-1)).toBe('lost');
  expect([me.stones, me.bag[item], auction.lotBlock(item, me), auction.begin(item, me)]).toEqual([1e5, undefined, 'held', false]);
  // Đang đấu dở mà mở lại trang.
  expect(auction.begin(other, me)).toBe(true);
  const again = new Auction(dice(9), JSON.parse(JSON.stringify(auction.remembered())));
  again.prepare(me);
  expect([again.lots, again.lot, again.begin(other, me)]).toEqual([auction.lots, undefined, false]);
});

test('từng trả giá mà hụt thì năm sau món đó quay lại; bỏ giữa chừng cũng tính là hụt và không mất tiền', () => {
  for (let seed = 0; seed < 10; seed++) {
    const me = hero('kim-dan-5');
    const auction = new Auction(dice(seed));
    auction.prepare(me);
    const [item] = auction.lots;
    auction.begin(item, me);
    expect(auction.bid(me)).toBe(true);
    auction.leave();
    expect([auction.lot, me.stones]).toEqual([undefined, 1e5]);
    me.ageDays += DAYS_PER_YEAR;
    auction.prepare(me);
    expect(auction.lots[0]).toBe(item);
  }
});

test('không đủ linh thạch thì không trả được, đang dẫn thì không trả đè lên mình', () => {
  const me = hero('kim-dan-1', 0);
  const auction = new Auction(dice(4));
  auction.prepare(me);
  auction.begin(auction.lots[0], me);
  expect([auction.bidBlock(me), auction.bid(me)]).toEqual(['stones', false]);
  me.stones = 5000;
  expect(auction.bid(me)).toBe(true);
  expect(auction.bidBlock(me)).toBe('leading');
});

test('còn người theo nổi thì búa không chốt; gõ hai tiếng rồi mới tới tiếng cuối', () => {
  for (const r of RIVALS) expect(r.pace[1] + (r.patience ? KNOCKS[r.patience - 1] : 0), r.name).toBeLessThan(KNOCKS[2]);
  const me = hero();
  const auction = new Auction(dice(6));
  auction.prepare(me);
  const { all } = play(auction, me, auction.lots[0], 0);
  expect(all.slice(-3)).toEqual(['knock', 'knock', 'lost']);
});

test('boss vừa rơi đúng món đang bày thì thôi không đấu nữa', () => {
  const me = hero();
  const auction = new Auction(dice(7));
  auction.prepare(me);
  const [item] = auction.lots;
  me.take(item);
  expect([auction.lotBlock(item, me), auction.begin(item, me)]).toEqual(['owned', false]);
});

test('đấu được với giá khởi điểm cũng không bán lại có lời; thắng thì thường quanh giá trị món hàng', () => {
  for (const id of new Set(STAGES.flatMap(({ id }) => {
    const auction = new Auction(dice(8), NO_AUCTION);
    auction.prepare(hero(id));
    return auction.lots;
  }))) expect(PAYS[id] ?? 0, id).toBeLessThan(openingOf(id));
  const prices = Array.from({ length: 300 }, (_, seed) => {
    const me = hero('kim-dan-1');
    const auction = new Auction(dice(seed + 100));
    auction.prepare(me);
    return play(auction, me, auction.lots[0], Infinity).paid / 900;
  }).sort((a, b) => a - b);
  expect(prices[150]).toBeGreaterThan(0.95);
  expect(prices[150]).toBeLessThan(1.15);
});
