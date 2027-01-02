import { expect, test } from 'vitest';
import { RECIPES } from '../src/sim/alchemy.ts';
import { Character } from '../src/sim/character.ts';
import { stageById } from '../src/sim/cultivation.ts';
import { POOR_ROOT } from '../src/sim/origins.ts';
import { Cultivator } from '../src/sim/cultivator.ts';
import { STROKES } from '../src/sim/gauge.ts';
import { Market, MERCHANTS, PAYS } from '../src/sim/market.ts';
import { Navigator } from '../src/sim/navigator.ts';
import { SpiritSense } from '../src/sim/spiritSense.ts';

function hero() {
  const body = new Character({ x: 1000, y: 1000 }, new Navigator(4000, 3200, () => 1), () => 1);
  const identity = { name: 'Thử', origin: 'Làng', age: 16, root: POOR_ROOT, stats: { bone: 10, wit: 10, soul: 10, agility: 10 } };
  return new Cultivator(identity, stageById('luyen-khi-5'), body, new SpiritSense(stageById('luyen-khi-5')), () => ({ key: 'grassland', qi: 1 }));
}
const offers = MERCHANTS.flatMap((m) => m.sells);
const offerOf = (item: string) => offers.find((o) => o.item === item)!;

test('bán được linh thạch, không bán quá số đang có', () => {
  const me = hero();
  const market = new Market();
  me.take('pelt');
  me.take('pelt');
  me.take('pelt');
  expect(market.sell(me, 'pelt', 1)).toBe(6);
  expect(market.sell(me, 'pelt', Infinity)).toBe(12);
  expect(market.sell(me, 'pelt', 1)).toBe(0);
  expect([me.stones, me.bag.pelt]).toEqual([18, 0]);
});

test('mua thì trừ tiền và hàng, sang năm có chuyến mới; nhớ được sau khi lưu', () => {
  const me = hero();
  const market = new Market();
  const lotus = offerOf('ice-lotus');
  expect(market.buyBlock(me, lotus)).toBe('stones');
  expect(market.buy(me, lotus)).toBe(false);
  me.stones = 500;
  expect(market.buy(me, lotus)).toBe(true);
  expect([me.stones, me.bag['ice-lotus'], market.buyBlock(me, lotus)]).toEqual([340, 1, 'sold-out']);
  expect(new Market(market.remembered()).buyBlock(me, lotus)).toBe('sold-out');
  me.ageDays += market.daysToRestock(me.ageDays);
  expect(market.buyBlock(me, lotus)).toBeUndefined();
});

test('mỗi nơi một kho riêng: mua hết ở Bến Đá thì Thiên Đô vẫn còn; sổ cũ chỉ tính cho Bến Đá', () => {
  const me = hero();
  me.stones = 9000;
  const at = (site: string, item: string) => MERCHANTS.filter((m) => m.site === site).flatMap((m) => m.sells).find((o) => o.item === item)!;
  const market = new Market({ year: 16, bought: { 'mend-pill': 5 } });
  me.ageDays = 16.5 * 365;
  expect([market.left(at('phuong-thi-ben-da', 'mend-pill'), me.ageDays), market.left(at('thien-do', 'mend-pill'), me.ageDays)]).toEqual([0, 8]);
  expect(market.buy(me, at('thien-do', 'gate-pill'))).toBe(true);
  expect([market.left(at('thien-do', 'gate-pill'), me.ageDays), market.left(at('phuong-thi-ben-da', 'gate-pill'), me.ageDays)]).toEqual([1, 1]);
  // Đã có phi kiếm thì nơi nào cũng không bán thêm.
  market.buy(me, at('thanh-toai-tinh', 'flying-sword'));
  expect(market.buyBlock(me, at('phuong-thi-ben-da', 'flying-sword'))).toBe('owned');
});

test('nơi nào có chợ cũng đủ hai quầy, bán Hồi Huyết Đan, Hồi Linh Đan và ba pháp bảo Trúc Cơ; một món một giá', () => {
  const sites = [...new Set(MERCHANTS.map((m) => m.site))];
  expect(sites.length).toBe(4);
  for (const site of sites) {
    const shops = MERCHANTS.filter((m) => m.site === site);
    expect(shops.map((m) => m.trade).sort()).toEqual(['apothecary', 'smith']);
    const sold = shops.flatMap((m) => m.sells).map((o) => o.item);
    expect(sold).toEqual(expect.arrayContaining(['mend-pill', 'mana-pill', 'flying-sword', 'wind-fan', 'cloud-gourd']));
  }
  for (const o of offers) expect(o.price, o.item).toBe(offerOf(o.item).price);
});

test('pháp bảo chỉ mua một lần', () => {
  const me = hero();
  me.stones = 1000;
  const market = new Market();
  expect(market.buy(me, offerOf('flying-sword'))).toBe(true);
  me.ageDays += 400;
  expect(market.buyBlock(me, offerOf('flying-sword'))).toBe('owned');
});

test('không buôn qua bán lại kiếm lời được: bán rẻ hơn mua, kể cả sau khi luyện thành đan', () => {
  for (const o of offers) expect(PAYS[o.item] ?? 0, o.item).toBeLessThan(o.price);
  for (const r of RECIPES) {
    // Thứ chợ không bán thì tính bằng giá đem bán thẳng.
    const cost = r.needs.reduce((sum, n) => sum + (offerOf(n.item)?.price ?? PAYS[n.item]!) * n.count, 0);
    expect((PAYS[r.pill] ?? 0) * STROKES, r.pill).toBeLessThanOrEqual(cost);
  }
  for (const m of MERCHANTS) for (const id of m.buys) expect(PAYS[id], id).toBeGreaterThan(0);
});
