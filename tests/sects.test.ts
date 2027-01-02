import { describe, expect, test } from 'vitest';
import { PEOPLE, roverSprite } from '../src/render/people.ts';
import { Character } from '../src/sim/character.ts';
import { STAGES, stageById } from '../src/sim/cultivation.ts';
import { Cultivator } from '../src/sim/cultivator.ts';
import { Exploration } from '../src/sim/exploration.ts';
import { FOLK } from '../src/sim/folk.ts';
import { itemById, ITEMS } from '../src/sim/items.ts';
import { MERCHANTS, PAYS } from '../src/sim/market.ts';
import { Navigator } from '../src/sim/navigator.ts';
import { POOR_ROOT } from '../src/sim/origins.ts';
import {
  admit, assign, bequeath, build, collectStores, endure, expel, FOUND_PRICE, foundSect, FUND, fund, HALLS, inheritSect, INTERREGNUM, isOwnSect, OWN_ROBES, readSectName, reserveOf, REVIVE_PRICE, reward, roomIn, shelve, SLAIN_SHARE, stewardOf, struck, TASKS, teach, WAGE,
} from '../src/sim/ownSect.ts';
import { PEER_NAMES } from '../src/sim/peers.ts';
import { OWN_ROBE } from '../src/sim/rovers.ts';
import { applySave, readSave, writeSave } from '../src/sim/saveGame.ts';
import {
  ABSENT_MERIT, DUTIES, DUTY_MERIT, ENTRY_HERBS, fateOf, FOE, GIFT_MERIT, GIFT_MOST, isSectsRecord, LEADER, newSects, OUTRAGE_HUNTERS, PARDON_STONES, RANKS, SECTS, Sects, WAR_MERIT, WAR_PATIENCE, WAR_RANK, wareItems, type News, type SectId, type SectsRecord,
} from '../src/sim/sects.ts';
import { SpiritSense } from '../src/sim/spiritSense.ts';
import { techniqueById, TECHNIQUES } from '../src/sim/techniques.ts';
import { hash2 } from '../src/world/noise.ts';

const navigator = new Navigator(1000, 1000, () => 1);
function hero(stage: string, name = 'Thử'): Cultivator {
  const me = new Cultivator({ name, origin: 'Làng', age: 20, root: POOR_ROOT, stats: { bone: 10, wit: 10, soul: 10, agility: 10 } }, stageById(stage), new Character({ x: 500, y: 500 }, navigator, () => 1), new SpiritSense(stageById(stage)), () => ({ key: 'grassland', qi: 1 }));
  me.health = me.maxHealth;
  return me;
}
const rankOf = (me: Cultivator) => STAGES.indexOf(me.stage);
const dice = (seed: number) => (salt: number) => hash2(seed, salt, 31);

/** Vào một tông môn và lên tới chức này, không cần qua bài thử. */
function member(me: Cultivator, sect: SectId, rank = 0, record?: SectsRecord): Sects {
  const sects = new Sects('thu', record);
  if (sect === 'van-an-tong') me.take('blood-herb', ENTRY_HERBS);
  expect(sects.join(me, sect, 0, rank)).toBe(true);
  return sects;
}

/** Một tông môn vừa lập, chưởng môn đang ở Kim Đan. */
function founder(stage = 'kim-dan-1'): { me: Cultivator; sects: Sects } {
  const me = hero(stage);
  me.stones = 5000;
  const sects = new Sects('thu');
  expect(sects.found(me, 'Thanh Vân Môn', 'green', 0)).toBe(true);
  return { me, sects };
}

describe('gia nhập', () => {
  test('người đứng đầu ba tông môn có mặt trong FOLK và có hình; mọi món trong kho có thật', () => {
    for (const { id, master, manual } of SECTS) {
      expect(FOLK.find((f) => f.name === master)?.site, master).toBe(id);
      expect(PEOPLE[master], master).toBeDefined();
      if (manual) expect(techniqueById(manual).name).toBeTruthy();
    }
    for (const id of wareItems()) expect(ITEMS.some((i) => i.id === id)).toBe(true);
  });

  test('chưa đủ bậc, chưa đủ linh thảo, vừa thử hỏng hay đang ở nơi khác thì không vào được', () => {
    const sects = new Sects('thu');
    expect(sects.joinBlock(hero('pham-nhan'), 'van-an-tong', 0)).toBe('low');
    const me = hero('luyen-khi-7');
    expect(sects.joinBlock(me, 'van-an-tong', 0)).toBe('herbs');
    expect(sects.joinBlock(me, 'han-nguyet-cung', 0)).toBe('low');
    expect(sects.joinBlock(me, 'thai-hu-kiem-phai', 3)).toBeUndefined();
    sects.tryEntry('thai-hu-kiem-phai', 3);
    expect(sects.joinBlock(me, 'thai-hu-kiem-phai', 3)).toBe('waiting');
    // Tải lại trang cũng vậy, sang năm thì được.
    expect(new Sects('thu', sects.remembered()).joinBlock(me, 'thai-hu-kiem-phai', 3)).toBe('waiting');
    expect(sects.joinBlock(me, 'thai-hu-kiem-phai', 4)).toBeUndefined();
    expect(sects.join(me, 'thai-hu-kiem-phai', 4)).toBe(true);
    expect(sects.joinBlock(me, 'van-an-tong', 4)).toBe('member');
  });

  test('Vân Ẩn Tông lấy đúng năm cây, thứ rẻ trước', () => {
    const me = hero('luyen-khi-2');
    me.take('blood-herb', 3);
    me.take('ice-lotus', 1);
    me.take('qi-flower', 4);
    const sects = new Sects('thu');
    expect(sects.join(me, 'van-an-tong', 0)).toBe(true);
    expect([me.bag['blood-herb'] ?? 0, me.bag['qi-flower'], me.bag['ice-lotus']]).toEqual([0, 2, 1]);
  });

  test('lên chức cần cả tu vi lẫn cống hiến; chức cao thì được phần thêm, rời đi thì mất', () => {
    const me = hero('luyen-khi-7');
    const sects = member(me, 'thai-hu-kiem-phai');
    expect(sects.promoteBlock(me)).toBe('merit');
    sects.credit(RANKS[1].earned);
    expect(sects.promote(me)).toBe(true);
    expect(me.perks.slash).toBeGreaterThan(0);
    sects.credit(1000);
    expect(sects.promoteBlock(me)).toBe('low');
    me.setStage(stageById('kim-dan-1'));
    expect([sects.promote(me), sects.promote(me), sects.promoteBlock(me)]).toEqual([true, true, 'top']);
    expect(sects.member!.rank).toBe(LEADER - 1);
    sects.leave(me);
    expect(me.perks.slash).toBe(0);
  });

  test('tiêu cống hiến không làm giảm tổng đã lập', () => {
    const me = hero('luyen-khi-7');
    const sects = member(me, 'thai-hu-kiem-phai');
    sects.credit(60);
    expect(sects.redeem(me, sects.wares().find((w) => w.kind === 'pill' && w.item === 'mend-pill')!, 0)).toBe(true);
    expect(me.bag['mend-pill']).toBe(1);
    expect(sects.member!.merit).toBeLessThan(60);
    expect(sects.member!.earned).toBe(60);
    sects.credit(-500);
    expect([sects.member!.merit, sects.member!.earned]).toEqual([0, 60]);
  });

  test('ngoại môn đi lúc nào cũng được, nội môn bỏ đi là phản môn, chân truyền thì được tiễn đi lập tông', () => {
    for (const [rank, plain, founding] of [[0, 'free', 'free'], [1, 'betrayal', 'betrayal'], [2, 'betrayal', 'blessed'], [3, 'betrayal', 'blessed']] as const) {
      const sects = member(hero('kim-dan-1'), 'thai-hu-kiem-phai', rank);
      expect([sects.parting(), sects.parting(true)]).toEqual([plain, founding]);
    }
  });

  test('phản môn thì không nơi nào nhận cho tới khi thoát đủ lượt người bắt, hoặc đền linh thạch', () => {
    const me = hero('kim-dan-1');
    const sects = member(me, 'thai-hu-kiem-phai', 1);
    sects.leave(me);
    expect(sects.joinBlock(me, 'han-nguyet-cung', 5)).toBe('outlaw');
    for (let i = 0; i < OUTRAGE_HUNTERS; i++) sects.evade();
    expect(sects.joinBlock(me, 'han-nguyet-cung', 5)).toBeUndefined();
    const again = member(hero('kim-dan-1'), 'thai-hu-kiem-phai', 1);
    again.leave(me);
    me.stones = PARDON_STONES - 1;
    expect(again.pardon(me)).toBe(false);
    me.stones = PARDON_STONES;
    expect([again.pardon(me), me.stones, again.record.outrage]).toEqual([true, 0, null]);
  });

  test('giết đồng môn thì bị trục xuất và truy bắt, kể cả ngoại môn; ở tông mình thì đệ tử sợ', () => {
    const me = hero('kim-dan-1');
    const sects = member(me, 'van-an-tong');
    sects.condemn(me);
    expect([sects.member, sects.record.outrage?.sect]).toEqual([undefined, 'van-an-tong']);
    const mine = founder();
    const before = mine.sects.own!.disciples.map((d) => d.loyalty);
    mine.sects.condemn(mine.me);
    expect(mine.sects.leads).toBe(true);
    mine.sects.own!.disciples.forEach((d, i) => expect(d.loyalty).toBeLessThan(before[i]));
  });
});

describe('cống hiến', () => {
  test('mỗi việc mỗi năm một lần, kể cả khi tải lại trang; xong thì thế lực nhích lên, Hắc Uyên Giáo yếu đi', () => {
    const me = hero('luyen-khi-7');
    const sects = member(me, 'van-an-tong');
    for (const kind of DUTIES) {
      const [ours, theirs] = [sects.power('van-an-tong'), sects.power(FOE)];
      expect(sects.takeDuty(kind, 2)).toBe(true);
      expect(new Sects('thu', sects.remembered()).takeDuty(kind, 2)).toBe(false);
      expect(sects.finishDuty(kind)).toBe(DUTY_MERIT[kind]);
      expect(sects.power('van-an-tong')).toBeGreaterThan(ours);
      expect(sects.power(FOE)).toBeLessThan(theirs);
    }
    expect(sects.takeDuty('patrol', 3)).toBe(true);
  });

  test('góp đồ có hạn mỗi năm', () => {
    const me = hero('luyen-khi-7');
    const sects = member(me, 'van-an-tong');
    me.take('core-high', 9);
    let total = 0;
    for (let i = 0; i < 9; i++) total += sects.give(me, 'core-high', 1);
    expect(total).toBe(GIFT_MOST);
    expect(me.bag['core-high']).toBe(6);
    expect(sects.give(me, 'core-high', 2)).toBeGreaterThan(0);
    expect(sects.give(me, 'foundation-pill', 2)).toBe(0);
  });

  test('mua đồ ở chợ về góp, đổi lấy đan rồi bán lại thì không có lời', () => {
    const offers = MERCHANTS.flatMap((m) => m.sells);
    const perMerit = Math.min(...Object.entries(GIFT_MERIT).flatMap(([item, merit]) => offers.filter((o) => o.item === item).map((o) => o.price / merit)));
    for (const sect of ['van-an-tong', 'han-nguyet-cung'] as const) {
      const sects = member(hero('kim-dan-1'), sect, 2);
      for (const ware of sects.wares()) if (ware.kind === 'pill') expect(ware.merit * perMerit, itemById(ware.item).name).toBeGreaterThan(PAYS[ware.item] ?? 0);
    }
  });

  test('bổng lộc mười năm một lần', () => {
    const me = hero('luyen-khi-7');
    const sects = member(me, 'thai-hu-kiem-phai', 1);
    expect(sects.stipend(me, 9)).toBeUndefined();
    const before = me.stones;
    expect(sects.stipend(me, 10)?.stones).toBe(me.stones - before);
    expect(sects.stipend(me, 19)).toBeUndefined();
    expect(sects.stipend(me, 20)).toBeDefined();
  });

  test('đổi sách và mời trưởng lão: mỗi thứ một lần, thua trận thì kho đóng cửa', () => {
    const me = hero('luyen-khi-8');
    const sects = member(me, 'thai-hu-kiem-phai', 1);
    sects.credit(1000);
    const of = (kind: 'manual' | 'ward') => sects.wares().find((w) => w.kind === kind)!;
    expect(sects.redeem(me, of('manual'), 0)).toBe(true);
    expect(me.techniques.map((t) => t.id)).toContain('thai-hu');
    expect(sects.wareBlock(me, of('manual'), 0)).toBe('owned');
    expect(sects.redeem(me, of('ward'), 0)).toBe(true);
    expect(sects.wareBlock(me, of('ward'), 0)).toBe('owned');
    sects.spendWard();
    sects.record.closed['thai-hu-kiem-phai'] = 8;
    expect([sects.wareBlock(me, of('ward'), 7), sects.wareBlock(me, of('ward'), 8)]).toEqual(['closed', undefined]);
  });
});

describe('thế lực và chiến tranh', () => {
  const wars = (news: News[]) => news.filter((n) => n.kind !== 'own');

  test('cùng nhân vật thì năm nào cũng ra đúng như vậy, chia nhỏ thời gian không đổi được gì', () => {
    const whole = new Sects('a');
    whole.pass(150, 1);
    const bits = new Sects('a');
    for (let y = 1; y <= 150; y++) bits.pass(y, 1);
    expect(bits.record).toEqual(whole.record);
    const other = new Sects('b');
    other.pass(150, 1);
    expect(other.record).not.toEqual(whole.record);
  });

  test('chừng ba mươi năm một trận; người mới tu thì không ai gọi', () => {
    for (const who of ['a', 'b', 'c', 'd']) {
      const news = wars(new Sects(who).pass(300, WAR_RANK - 1));
      expect(news.every((n) => n.kind === 'settled')).toBe(true);
      expect(news.length).toBeGreaterThanOrEqual(7);
      expect(news.length).toBeLessThanOrEqual(12);
    }
  });

  test('thế lực luôn trong khoảng 12 tới 100, không phe nào bị xoá sổ', () => {
    const sects = new Sects('a');
    for (let y = 1; y <= 400; y++) {
      sects.pass(y, 1);
      for (const id of [...SECTS.map((s) => s.id), FOE] as const) {
        expect(sects.power(id)).toBeGreaterThanOrEqual(12);
        expect(sects.power(id)).toBeLessThanOrEqual(100);
      }
    }
  });

  /** Cho tới lúc có trận gọi người. */
  function callUp(sects: Sects): number {
    let year = sects.record.year;
    while (!sects.record.war) sects.pass(++year, 20);
    return year;
  }

  test('người của tông môn thì bị gọi đúng trận của tông mình; để quá hạn là vắng mặt, trừ cống hiến', () => {
    const me = hero('truc-co-1');
    const sects = member(me, 'han-nguyet-cung', 1);
    sects.credit(100);
    const year = callUp(sects);
    expect(sects.record.war!.sect).toBe('han-nguyet-cung');
    sects.pass(year + WAR_PATIENCE - 1, 20);
    expect(sects.record.war).not.toBeNull();
    const late = sects.pass(year + WAR_PATIENCE, 20);
    expect(late.some((n) => n.kind === 'settled' && n.absent)).toBe(true);
    expect(sects.member!.merit).toBe(100 - ABSENT_MERIT);
    expect(sects.record.past[0]).toMatchObject({ sect: 'han-nguyet-cung', fought: false });
  });

  test('chưởng môn không ra trận thì không mất cống hiến', () => {
    const { sects } = founder();
    sects.credit(100);
    callUp(sects);
    expect(sects.record.war!.sect).toBe('own');
    expect(sects.miss()).toMatchObject({ kind: 'settled', absent: false });
    expect(sects.member!.merit).toBe(100);
  });

  test('thắng thì được công và phe địch suy yếu; thua thì kho đóng cửa; tải lại giữa trận là rút lui', () => {
    const play = (act: (sects: Sects) => void) => {
      const sects = member(hero('truc-co-1'), 'han-nguyet-cung', 1);
      sects.credit(100);
      callUp(sects);
      const foe = sects.power(FOE);
      sects.march();
      act(sects);
      return { sects, foe };
    };
    const won = play((s) => void s.conclude(true, false));
    expect(won.sects.member!.merit).toBe(100 + WAR_MERIT);
    expect(won.sects.power(FOE)).toBeLessThan(won.foe);
    expect(won.sects.record.closed['han-nguyet-cung']).toBeUndefined();
    const lost = play((s) => void s.conclude(false, false));
    expect(lost.sects.member!.merit).toBeGreaterThan(100);
    expect(lost.sects.record.closed['han-nguyet-cung']).toBeGreaterThan(lost.sects.record.year);
    const fled = play((s) => void s.conclude(false, true));
    expect(fled.sects.member!.merit).toBeLessThan(100);
    const marching = play(() => {});
    const reopened = new Sects('thu', marching.sects.remembered());
    expect(reopened.abandon()).toMatchObject({ won: false, fought: true });
    expect(reopened.member!.merit).toBe(fled.sects.member!.merit);
    expect(reopened.abandon()).toBeUndefined();
  });
});

describe('tông môn của mình', () => {
  test('đủ Kim Đan và linh thạch mới lập được; lập xong là chưởng môn, có hai đệ tử', () => {
    const me = hero('truc-co-10');
    me.stones = 5000;
    const sects = new Sects('thu');
    expect(sects.foundBlock(me)).toBe('low');
    me.setStage(stageById('kim-dan-1'));
    me.stones = FOUND_PRICE - 1;
    expect(sects.foundBlock(me)).toBe('poor');
    me.stones = FOUND_PRICE;
    expect(sects.found(me, 'Thanh Vân Môn', 'green', 7)).toBe(true);
    expect([me.stones, sects.leads, sects.own!.disciples.length, sects.nameOf('own')]).toEqual([0, true, 2, 'Thanh Vân Môn']);
    expect(sects.foundBlock(me)).toBe('taken');
    expect(isSectsRecord(sects.remembered())).toBe(true);
    // Hai người đầu không trùng tên nhau.
    expect(new Set(sects.own!.disciples.map((d) => d.name)).size).toBe(2);
  });

  test('nội môn bỏ đi lập tông thì vẫn là phản môn, chân truyền thì không', () => {
    for (const [rank, hunted] of [[1, true], [2, false]] as const) {
      const me = hero('kim-dan-1');
      const sects = member(me, 'thai-hu-kiem-phai', rank);
      me.stones = FOUND_PRICE;
      expect(sects.found(me, 'Kiếm Môn', 'blue', 0)).toBe(true);
      expect(sects.record.outrage !== null).toBe(hunted);
      expect(sects.leads).toBe(true);
    }
  });

  test('tên tông môn: bỏ khoảng trắng thừa, không nhận ký tự lạ', () => {
    expect(readSectName('  Thanh   Vân Môn ')).toBe('Thanh Vân Môn');
    for (const bad of ['', 'a', '<b>x</b>', 'x'.repeat(25), 'a\u202Eb']) expect(readSectName(bad), bad).toBeUndefined();
  });

  test('nhà xây thêm thì thêm chỗ và thêm phần cho chưởng môn; không đủ tiền hay đã có thì thôi', () => {
    const { me, sects } = founder();
    const own = sects.own!;
    expect(roomIn(own)).toBe(4);
    for (const { id, price } of HALLS) {
      const before = me.stones;
      expect(build(me, own, id, 1)).toBe(true);
      expect(before - me.stones).toBe(price);
      expect(build(me, own, id, 1)).toBe(false);
    }
    sects.refresh(me);
    expect(roomIn(own)).toBe(8);
    expect([me.perks.brew, me.perks.slash, me.perks.mana].every((v) => v > 0)).toBe(true);
  });

  test('một trăm năm có chưởng môn: đệ tử lên tầng, đem đồ về, không quá số chỗ, người xin vào thì chờ', () => {
    for (let seed = 0; seed < 6; seed++) {
      const own = foundSect(hero('kim-dan-1'), 'Thử Môn', OWN_ROBES[0], 0, dice(seed));
      let arrivals = 0;
      for (let year = 1; year <= 100; year++) {
        endure(own, year, true, 55, (salt) => hash2(seed, year, salt));
        if (own.applicant && admit(own, year)) arrivals++;
        own.disciples.forEach((d, i) => assign(d, TASKS[i % TASKS.length].id, year));
        expect(own.disciples.length).toBeLessThanOrEqual(roomIn(own));
        expect(new Set(own.disciples.map((d) => d.name)).size).toBe(own.disciples.length);
      }
      expect(arrivals).toBeGreaterThan(0);
      expect(isOwnSect(own)).toBe(true);
      expect(Math.max(...own.disciples.map((d) => d.rank))).toBeGreaterThanOrEqual(10);
      expect(Object.keys(own.goods).length).toBeGreaterThan(0);
    }
  });

  test('kho cạn thì lòng người không yên, rồi có kẻ phản môn', () => {
    const own = foundSect(hero('kim-dan-1'), 'Thử Môn', OWN_ROBES[0], 0, dice(3));
    own.stones = 0;
    for (let year = 1; year <= 40 && !own.traitors.length; year++) {
      endure(own, year, true, 55, (salt) => hash2(3, year, salt));
      own.stones = 0;
      own.applicant = null;
    }
    expect(own.traitors.length).toBeGreaterThan(0);
  });

  test('bỏ linh thạch vào kho; kho sắp không đủ trả lương thì báo đúng một lần', () => {
    const { me, sects } = founder();
    const own = sects.own!;
    own.stones = WAGE * 2 * 3 - 1;
    own.applyAt = 999;
    const warned = [1, 2, 3, 4, 5].map((year) => endure(own, year, true, 55, (salt) => hash2(1, year, salt)).filter((n) => n.loud && n.text.includes('Kho sắp cạn')).length);
    expect(warned).toEqual([0, 1, 0, 0, 0]);
    const { stones } = own;
    me.stones = FUND + 7;
    expect([fund(me, own), fund(me, own), fund(me, own)]).toEqual([FUND, 7, 0]);
    expect([me.stones, own.stones]).toEqual([0, stones + FUND + 7]);
  });

  test('chỉ điểm mỗi năm một lần và chỉ cho người kém mình; cho đan thì mất đan; trục xuất thì hết', () => {
    const { me, sects } = founder();
    const [one] = sects.own!.disciples;
    const { loyalty } = one;
    expect(teach(one, rankOf(me), 1)).toBe(true);
    expect(teach(one, rankOf(me), 1)).toBe(false);
    expect(one.loyalty).toBeGreaterThan(loyalty);
    expect(teach(one, one.rank, 2)).toBe(false);
    expect(reward(me, one, 'gate-pill')).toBe(false);
    me.take('gate-pill');
    expect([reward(me, one, 'gate-pill'), me.bag['gate-pill'] ?? 0, one.aided]).toEqual([true, 0, true]);
    expel(sects.own!, one.id, 2);
    expect(sects.own!.disciples).not.toContain(one);
  });

  test('lấy đồ trong kho thì chừa lại tiền lương; cất sách thì không cất hai lần', () => {
    const { me, sects } = founder();
    const own = sects.own!;
    own.stones = 500;
    own.goods = { pelt: 3 };
    const { stones, items } = collectStores(me, own);
    expect([stones + own.stones, own.stones, items]).toEqual([500, reserveOf(own), [['pelt', 3]]]);
    expect(me.bag.pelt).toBe(3);
    me.learn(TECHNIQUES[0]);
    expect(shelve(me, own)).toBe(0);
    build(me, own, 'library', 1);
    expect([shelve(me, own), shelve(me, own)]).toEqual([1, 0]);
  });

  test('đệ tử gục trong trận: phần lớn bị thương, số ít mất hẳn', () => {
    const { sects } = founder();
    const own = sects.own!;
    const [a, b] = own.disciples;
    expect(struck(own, a.id, 5, SLAIN_SHARE)).toEqual({ name: a.name, died: false });
    expect([own.disciples.length, a.hurt]).toEqual([2, 6]);
    expect(struck(own, b.id, 5, 0)).toEqual({ name: b.name, died: true });
    expect(own.disciples).toEqual([a]);
    expect(struck(own, b.id, 5, 0)).toBeUndefined();
  });

  test('mỗi màu áo có hình riêng cho đệ tử', () => {
    const colours = OWN_ROBES.map((_, i) => JSON.stringify(roverSprite('novice', OWN_ROBE + i).colors));
    expect(new Set(colours).size).toBe(OWN_ROBES.length);
  });

  test('đệ tử không trùng tên đồng đạo hay người có tên trong truyện', () => {
    const taken = new Set([...PEER_NAMES, ...FOLK.map((f) => f.name)]);
    for (let seed = 0; seed < 40; seed++) for (const d of foundSect(hero('kim-dan-1'), 'Thử', 'blue', 0, dice(seed)).disciples) expect(taken.has(d.name), d.name).toBe(false);
  });
});

describe('truyền đời', () => {
  test('hai mươi năm sau tông môn vẫn còn, năm tính lại từ 0, sách và nhà còn nguyên', () => {
    const { me, sects } = founder('kim-dan-4');
    build(me, sects.own!, 'library', 3);
    me.learn(TECHNIQUES[0]);
    shelve(me, sects.own!);
    sects.pass(60, rankOf(me));
    sects.own!.applicant = null;
    const left = bequeath(sects.own!, me, sects.leads);
    expect(left.lineage.map((l) => l.name)).toEqual([me.name]);
    expect(sects.own!.lineage).toEqual([]);
    const own = inheritSect(left, 60, 55, fateOf('doi-sau'));
    expect(inheritSect(left, 60, 55, fateOf('doi-sau'))).toEqual(own);
    expect(isOwnSect(own)).toBe(true);
    expect([own.founded, own.halls.library, own.manuals, own.name, own.founder.name]).toEqual([-60 - INTERREGNUM, 3 - 60 - INTERREGNUM, [TECHNIQUES[0].id], 'Thanh Vân Môn', me.name]);
    expect(own.log.every((l) => l.year <= 0)).toBe(true);
    expect(own.disciples.every((d) => d.since <= 0)).toBe(true);
  });

  test('đời sau vào từ ngoại môn, lên chân truyền và Trúc Cơ thì đòi lại chức chưởng môn được, mỗi năm một lần', () => {
    const { me, sects } = founder('kim-dan-4');
    const own = inheritSect(bequeath(sects.own!, me, true), 0, 55, fateOf('doi-sau'));
    if (!own.disciples.length) own.disciples.push({ ...sects.own!.disciples[0] });
    const heir = hero('luyen-khi-7', 'Đời Sau');
    const next = new Sects('doi-sau', newSects(own));
    expect(next.steward).toBe(stewardOf(own) && next.steward);
    expect(next.reclaimBlock(heir, 1)).toBe('outsider');
    expect(next.join(heir, 'own', 1)).toBe(true);
    expect(next.leads).toBe(false);
    expect(next.reclaimBlock(heir, 1)).toBe('rank');
    next.credit(500);
    expect(next.promote(heir)).toBe(true);
    expect(next.promoteBlock(heir)).toBe('low');
    heir.setStage(stageById('truc-co-1'));
    expect(next.promote(heir)).toBe(true);
    expect(next.reclaimBlock(heir, 2)).toBeUndefined();
    next.tryEntry('own', 2);
    expect([next.reclaimBlock(heir, 2), next.reclaimBlock(heir, 3)]).toEqual(['waiting', undefined]);
    expect([next.reclaim(heir), next.leads]).toEqual([true, true]);
  });

  test('sơn môn không còn ai thì bỏ tiền gọi người về, làm chưởng môn ngay', () => {
    const { me, sects } = founder();
    const own = bequeath(sects.own!, me, true);
    own.disciples = [];
    const heir = hero('truc-co-1', 'Đời Sau');
    const next = new Sects('doi-sau', newSects(own));
    expect(next.reviveBlock(heir)).toBe('poor');
    heir.stones = REVIVE_PRICE;
    expect(next.revive(heir, 4)).toBe(true);
    expect([heir.stones, next.leads, next.own!.disciples.length]).toEqual([0, true, 2]);
  });
});

describe('bản lưu', () => {
  const save = (me: Cultivator, sects?: Sects) => writeSave(me, new Exploration(1000, 1000), { slain: {}, picked: {}, trade: { year: 0, bought: {} }, sects: sects?.remembered() });

  test('tông môn lưu và đọc lại còn nguyên, kể cả phần thêm của chức vị; bản cũ thì chưa có gì', () => {
    const { me, sects } = founder();
    build(me, sects.own!, 'library', 1);
    sects.refresh(me);
    const loaded = readSave(save(me, sects));
    expect(loaded.sects).toEqual(sects.remembered());
    const again = hero('kim-dan-1');
    applySave(loaded, again, new Exploration(1000, 1000), () => true);
    expect(again.perks).toEqual(me.perks);
    expect(again.maxMana).toBe(me.maxMana);
    const old = JSON.parse(save(me));
    delete old.sects;
    old.version = 28;
    expect(readSave(JSON.stringify(old)).sects).toBeNull();
  });

  test('phần tông môn hỏng thì không đọc bừa', () => {
    const { sects } = founder();
    const good = sects.remembered();
    expect(isSectsRecord(good)).toBe(true);
    const broken: ((r: SectsRecord) => void)[] = [
      (r) => (r.own = null),
      (r) => (r.member!.rank = 9),
      (r) => (r.powers.own = NaN),
      (r) => ((r.own!.robe as string) = 'gold'),
      (r) => (r.own!.disciples[0].talent = 7),
      (r) => ((r.own!.goods as Record<string, number>)['khong-co'] = 1),
      (r) => ((r.member as { sect: string }).sect = 'khac'),
    ];
    for (const spoil of broken) {
      const bad = structuredClone(good);
      spoil(bad);
      let fine: boolean;
      try {
        fine = isSectsRecord(bad);
      } catch {
        fine = false;
      }
      expect(fine, spoil.toString()).toBe(false);
    }
  });
});
