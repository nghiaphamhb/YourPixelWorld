import { describe, expect, test } from 'vitest';
import { NPC_NAMES } from '../server/src/npcs.ts';
import { PEOPLE, ROVERS } from '../src/render/people.ts';
import { covers } from '../src/sim/boss.ts';
import { Character, WALK_SPEED } from '../src/sim/character.ts';
import { Combat } from '../src/sim/combat.ts';
import { realmOf, STAGES, stageById } from '../src/sim/cultivation.ts';
import { Cultivator } from '../src/sim/cultivator.ts';
import { Exploration } from '../src/sim/exploration.ts';
import { FOLK } from '../src/sim/folk.ts';
import { itemById } from '../src/sim/items.ts';
import { COUNTDOWN, Match, MATCH_SECONDS, RING_OUT, type MatchEnd } from '../src/sim/match.ts';
import { Navigator } from '../src/sim/navigator.ts';
import { POOR_ROOT } from '../src/sim/origins.ts';
import { PEER_NAMES, Peers } from '../src/sim/peers.ts';
import { Rover } from '../src/sim/rover.ts';
import { meetRover, type RoverDesign } from '../src/sim/rovers.ts';
import { readSave, writeSave } from '../src/sim/saveGame.ts';
import { SPAR_YIELD } from '../src/sim/spar.ts';
import { SpiritSense } from '../src/sim/spiritSense.ts';
import { clampToRing, inRing, STYLES, type Duel, type Ring, type StyleId } from '../src/sim/styles.ts';
import { techniqueById } from '../src/sim/techniques.ts';
import {
  contender, ENTRY_YEARS, INSIGHTS, isTourneyRecord, newTourneyRecord, PRIZE_PILLS, PRIZE_SOULS, PRIZES, ROUNDS, STAR_LOOKS, STARS, Tourney, TOURNEY_EVERY, type Entrant,
} from '../src/sim/tourney.ts';
import { REGISTRAR } from '../src/tourneyHub.ts';
import { prizesOf } from '../src/ui/tourneyPanel.ts';
import { hash2 } from '../src/world/noise.ts';

const STEP = 1 / 30;
const navigator = new Navigator(4000, 3200, () => 1);
const ring: Ring = { x: 1000, y: 1000, half: [150, 95] };
const rankOf = (id: string) => STAGES.indexOf(stageById(id));
const dice = (seed: number) => {
  let n = 0;
  return () => hash2(seed, n++, 77);
};

function hero(stage: string): Cultivator {
  const body = new Character({ x: 912, y: 1006 }, navigator, () => 1);
  const me = new Cultivator({ name: 'Thử', origin: 'Làng', age: 20, root: POOR_ROOT, stats: { bone: 10, wit: 10, soul: 10, agility: 10 } }, stageById(stage), body, new SpiritSense(stageById(stage)), () => ({ key: 'grassland', qi: 1 }));
  me.learn(techniqueById('truong-thanh'));
  me.health = me.maxHealth;
  me.mana = me.maxMana;
  return me;
}

describe('lịch', () => {
  test('mười hai năm một kỳ, ghi danh mở ba năm', () => {
    const t = new Tourney('thu');
    expect([0, 11, 12, 23, 24].map((y) => t.edition(y))).toEqual([0, 0, 1, 1, 2]);
    expect([5, 12, 13, 14, 15, 23, 24].map((y) => t.openFor(y))).toEqual([0, ENTRY_YEARS, 2, 1, 0, 0, ENTRY_YEARS]);
    expect([t.nextIn(5), t.nextIn(12), t.nextIn(20)]).toEqual([7, TOURNEY_EVERY, 4]);
  });

  test('phàm nhân, người mang sát nghiệp và kỳ đã dự thì không ghi danh được', () => {
    const t = new Tourney('thu');
    const me = hero('luyen-khi-8');
    expect(t.block(me, 11)).toBe('closed');
    expect(t.block(hero('pham-nhan'), 12)).toBe('mortal');
    me.sin = 20;
    expect(t.block(me, 12)).toBe('sin');
    expect(t.enter(me, 12, [])).toBeUndefined();
    me.sin = 19;
    expect(t.enter(me, 12, [])).toBeDefined();
    expect(t.block(me, 13)).toBe('done');
    expect(t.block(me, 24)).toBeUndefined();
  });

  test('kỳ không dự thì vẫn có người vô địch, báo đúng một lần và chỉ sau khi đóng ghi danh', () => {
    const t = new Tourney('thu');
    expect([t.pass(12), t.pass(14)]).toEqual([undefined, undefined]);
    const crown = t.pass(15)!;
    expect(STARS.map((s) => s.name)).toContain(crown.name);
    expect(crown).not.toHaveProperty('mine');
    expect(t.pass(16)).toBeUndefined();
    expect(new Tourney('thu').pass(20)).toEqual(crown);
  });
});

describe('nhánh đấu', () => {
  test('tám người khác tên, đủ bốn thiên kiêu, càng vào sâu càng khó, không ai khác cảnh giới', () => {
    for (const stage of ['luyen-khi-1', 'luyen-khi-8', 'truc-co-5', 'kim-dan-10', 'nguyen-anh-10']) {
      for (let seed = 0; seed < 12; seed++) {
        const { entrants } = new Tourney(`do${seed}`).enter(hero(stage), 12, [])!;
        expect(entrants).toHaveLength(8);
        expect(entrants[0]).toEqual({ name: 'Thử', edge: 0 });
        expect(new Set(entrants.map((e) => e.name)).size).toBe(8);
        expect(entrants.flatMap((e) => e.star ?? []).sort()).toEqual(STARS.map((s) => s.id).sort());
        expect([-2, -1]).toContain(entrants[1].edge);
        expect([entrants[2].edge, entrants[3].edge]).toEqual([0, 0]);
        for (const e of entrants.slice(4)) expect([1, 2]).toContain(e.edge);
        for (const { design } of entrants.slice(1)) expect(realmOf(STAGES[design!.rank])).toBe(realmOf(stageById(stage)));
      }
    }
  });

  test('tải lại trang không đổi được đối thủ; kỳ khác, người khác thì khác', () => {
    const names = (who: string, year: number) => new Tourney(who).enter(hero('truc-co-5'), year, [])!.entrants.map((e) => e.name).join();
    expect(names('a', 12)).toBe(names('a', 14));
    expect(new Set([names('a', 12), names('a', 24), names('b', 12)]).size).toBe(3);
  });

  test('hết tầng thì đối thủ chỉ mạnh thêm chứ không lên cảnh giới', () => {
    const design = meetRover('drifter', 10, dice(1));
    const [top, over] = [contender(rankOf('luyen-khi-10'), 0, design), contender(rankOf('luyen-khi-10'), 2, design)];
    expect([top.rank, over.rank]).toEqual([rankOf('luyen-khi-10'), rankOf('luyen-khi-10')]);
    expect(over.level - top.level).toBeCloseTo(2);
  });

  test('đồng đạo ngang bậc vào đúng chỗ hợp sức, nhiều nhất ba người, khác cảnh giới thì không', () => {
    const mine = rankOf('truc-co-2');
    const peer = (id: number, rank: number): RoverDesign => ({ ...meetRover('drifter', rank, dice(id)), name: `Bạn ${id}`, rank, level: STAGES[rank].level, peer: { id, lines: [] } });
    const t = new Tourney('do1');
    const { entrants } = t.enter(hero('truc-co-2'), 12, [peer(1, mine - 2), peer(2, mine), peer(3, mine + 1), peer(4, mine + 2), peer(5, mine + 1)])!;
    const invited = entrants.filter((e) => e.design?.peer);
    expect(invited.length).toBeGreaterThan(0);
    expect(invited.length).toBeLessThanOrEqual(3);
    expect(invited.map((e) => e.name)).not.toContain('Bạn 1');
    for (const e of invited) {
      expect(e.edge).toBe(e.design!.rank - mine);
      expect(entrants.indexOf(e) < 4 ? e.edge === 0 : e.edge > 0).toBe(true);
    }
  });

  test('thắng ba trận thì vô địch, còn nợ phần thưởng, giữ danh hiệu tới kỳ sau', () => {
    const t = new Tourney('thu');
    const contest = t.enter(hero('kim-dan-3'), 12, [])!;
    for (const round of ROUNDS.keys()) {
      expect([contest.round, t.record.wins]).toEqual([round, round]);
      expect(t.settle(true)).toHaveLength([3, 1, 0][round]);
    }
    expect(contest.champion).toBe(contest.entrants[0]);
    expect(t.record).toMatchObject({ wins: null, crowned: 1, owed: 2, crowns: [{ edition: 1, name: 'Thử', mine: true }] });
    expect([13, 23, 24].map((y) => t.reigns(y))).toEqual([true, true, false]);
    // Đóng trang trước khi chọn thì vẫn còn nợ.
    const again = new Tourney('thu', t.record);
    expect([again.lapsed, again.record.owed]).toEqual([undefined, 2]);
    again.collect();
    expect(again.record.owed).toBeNull();
  });

  test('thua ở vòng nào thì giải vẫn đánh tới cùng và có người khác vô địch', () => {
    for (const lost of ROUNDS.keys()) {
      const t = new Tourney('thu');
      const contest = t.enter(hero('luyen-khi-8'), 12, [])!;
      for (let i = 0; i < lost; i++) t.settle(true);
      const { rival } = contest;
      t.settle(false);
      expect(contest.rival).toBeUndefined();
      expect(contest.champion).not.toBe(contest.entrants[0]);
      if (lost === 2) expect(contest.champion).toBe(rival);
      expect(t.record).toMatchObject({ wins: null, crowned: 0, owed: null });
      expect(t.record.crowns[0].name).toBe(contest.champion!.name);
      if (rival!.star) expect(t.record.met[rival!.star]).toBe('lost');
    }
  });

  test('tải lại trang giữa chừng là xử thua, dở ở chung kết thì vẫn là á quân', () => {
    for (const wins of [0, 1, 2]) {
      const t = new Tourney('thu');
      t.enter(hero('truc-co-5'), 12, []);
      for (let i = 0; i < wins; i++) t.settle(true);
      const again = new Tourney('thu', t.record);
      expect(again.lapsed).toEqual({ wins, stones: wins === 2 ? PRIZES.second[1] : 0 });
      expect(again.block(hero('truc-co-5'), 13)).toBe('done');
      expect(again.record.crowns).toHaveLength(1);
      expect(new Tourney('thu', again.record).lapsed).toBeUndefined();
    }
  });

  test('thưởng: viên đan cho cửa ải trước mặt, hoặc thú hồn đủ năm hệ; thắng cả ba trận được trọn một tầng', () => {
    for (let realm = 0; realm < 4; realm++) {
      const prizes = prizesOf(realm);
      expect(prizes[0]).toBe(PRIZE_PILLS[realm]);
      expect(prizes).toHaveLength(6);
      for (const id of prizes.slice(1)) expect(itemById(id).name).toContain(`cấp ${PRIZE_SOULS[realm]}`);
      if (realm) expect(PRIZES.champion[realm]).toBeGreaterThan(PRIZES.champion[realm - 1] * 1.9);
    }
    expect(INSIGHTS.reduce<number>((a, b) => a + b, 0)).toBeCloseTo(1);
  });
});

/** Lên đài với một lối đánh. act được gọi mỗi bước; người chơi không làm gì thì đứng yên chịu đòn. */
function bout(style: StyleId | undefined, act: (me: Cultivator, rival: Rover, combat: Combat, time: number) => void, { stage = 'truc-co-5', stamina = 3, seconds = 120 } = {}) {
  const me = hero(stage);
  const rank = rankOf(stage);
  const design = { ...meetRover('drifter', rank, dice(3)), rank, level: STAGES[rank].level };
  const rival = new Rover(design, [{ x: 1088, y: 1006 }], 0, 1, { navigator, costAt: () => 1, isCalm: () => false }, dice(5));
  const combat = new Combat(me, () => [rival]);
  const duel: Duel = { ring, style, stamina };
  const match = new Match(me, rival, duel);
  let end: MatchEnd | undefined;
  let time = 0;
  for (; !end && time < seconds; time += STEP) {
    if (match.fighting) act(me, rival, combat, time);
    me.update(STEP);
    combat.update(STEP);
    end = match.update(STEP);
  }
  return { me, rival, combat, match, end, time };
}

describe('một trận', () => {
  test('đếm ngược xong mới đánh; cạn còn một phần năm khí huyết là thua, không ai chết', () => {
    const { me, rival, end, time } = bout(undefined, () => {});
    expect(end).toEqual({ won: false, how: 'yield' });
    expect(time).toBeGreaterThan(COUNTDOWN);
    expect(me.dead).toBe(false);
    expect(me.health / me.maxHealth).toBeLessThanOrEqual(SPAR_YIELD);
    // Xong trận thì người ta thu tay, không đuổi theo nữa.
    expect([rival.sparring, rival.peaceful, rival.pools.length]).toEqual([false, true, 0]);
  });

  test('đánh tới cùng thì đối thủ nhận thua chứ không chết', () => {
    const { rival, end } = bout(undefined, (me, foe, combat) => {
      me.health = me.maxHealth;
      if (me.body.swinging <= 0) combat.lock.hold(foe), combat.press();
    }, { stamina: 1 });
    expect(end).toEqual({ won: true, how: 'yield' });
    expect([rival.down, rival.sparring]).toEqual([false, false]);
  });

  test('ra khỏi đài quá năm giây là thua, quay lại kịp thì không', () => {
    const heal = (me: Cultivator) => (me.health = me.maxHealth);
    const gone = bout(undefined, (me) => {
      heal(me);
      me.body.x = 700;
    });
    expect(gone.end).toEqual({ won: false, how: 'ring' });
    expect(gone.time).toBeCloseTo(COUNTDOWN + RING_OUT, 0);
    const back = bout(undefined, (me, _foe, _combat, time) => {
      heal(me);
      me.body.x = time % 6 < 4 ? 700 : 912;
    }, { seconds: 40 });
    expect(back.end).toBeUndefined();
  });

  test('đối thủ bị hất ra ngoài thì tự quay lại, không quay lại được thì thua', () => {
    const shut = bout(undefined, (me, foe) => {
      me.health = me.maxHealth;
      foe.body.x = 1400;
    });
    expect(shut.end).toEqual({ won: true, how: 'ring' });
    let pushed = false;
    const free = bout(undefined, (me, foe, _combat, time) => {
      me.health = me.maxHealth;
      if (!pushed && time > 6) foe.body.x = 1180, pushed = true;
    }, { seconds: 14 });
    expect(free.end).toBeUndefined();
    expect(inRing(ring, free.rival)).toBe(true);
  });

  test('hết giờ thì ai còn nhiều phần khí huyết hơn thắng; nhận thua thì thua ngay', () => {
    for (const mine of [1, 0.5]) {
      const { end, time } = bout(undefined, (me, foe) => {
        me.health = me.maxHealth * mine;
        foe.health = foe.maxHealth * 0.7;
      });
      expect(end).toEqual({ won: mine === 1, how: 'time' });
      expect(time).toBeCloseTo(COUNTDOWN + MATCH_SECONDS, 0);
    }
    const match = new Match(hero('truc-co-5'), bout('frost', () => {}).rival, { ring });
    match.concede();
    expect([match.update(STEP), match.update(STEP)]).toEqual([{ won: false, how: 'quit' }, undefined]);
  });

  test('đối thủ không tự bước ra khỏi đài dù người chơi đứng ngoài mép', () => {
    bout('pierce', (me, foe, _combat, time) => {
      me.health = me.maxHealth;
      Object.assign(me.body, { x: time % 5 < 4 ? 1000 + ring.half[0] + 30 : 1000, y: 1000 });
      expect(inRing(ring, foe)).toBe(true);
    }, { seconds: 30 });
    expect(clampToRing(ring, { x: 2000, y: 0 }, 10)).toEqual({ x: 1140, y: 915 });
  });
});

describe('bốn lối đánh', () => {
  /** Đứng yên, lúc nào cũng đầy máu, xem đối thủ làm gì. */
  const watch = (style: StyleId, seconds: number, each: (me: Cultivator, foe: Rover, combat: Combat) => void = () => {}) =>
    bout(style, (me, foe, combat) => {
      each(me, foe, combat);
      me.health = me.maxHealth;
      me.venom = 0;
    }, { seconds });

  test('đòn riêng nào cũng báo trước bằng vùng trên đất, đủ lâu để né', () => {
    for (const style of ['pierce', 'frost', 'bulwark', 'furnace'] as const) {
      /** Mỗi vùng đã hiện trong bao lâu. */
      const shown: number[] = [];
      let on = false;
      watch(style, 40, (me, foe, combat) => {
        if (style === 'bulwark' && foe.body.guarding && me.body.swinging <= 0) combat.attack();
        if (foe.omen) shown[shown.length - (on ? 1 : 0)] = on ? shown[shown.length - 1] + STEP : STEP;
        on = foe.omen !== undefined;
      });
      expect(shown.length, style).toBeGreaterThan(2);
      expect(Math.min(...shown.slice(0, -1)), style).toBeGreaterThan(0.45);
    }
  });

  test('kiếm khí: bước ngang ra khỏi đường thì không trúng; còn nửa máu thì đâm liền hai lần', () => {
    /** Đường kiếm hiện liền lâu nhất bao nhiêu giây: đâm hai lần liền thì đường thứ hai nối ngay đường thứ nhất. */
    const longest = (vigor: number) => {
      let [now, most] = [0, 0];
      bout('pierce', (me, foe) => {
        foe.health = foe.maxHealth * vigor;
        me.health = me.maxHealth;
        Object.assign(me.body, { x: 900, y: 1000 });
        const lane = foe.omen?.kind === 'lane' && foe.omen.width === STYLES.pierce.width;
        now = lane ? now + STEP : 0;
        most = Math.max(most, now);
      }, { seconds: 30 });
      return most;
    };
    expect(longest(1)).toBeCloseTo(STYLES.pierce.windup, 0);
    expect(longest(0.4)).toBeCloseTo(STYLES.pierce.windup + STYLES.pierce.again, 0);
    // Ai cũng bước kịp: đường hẹp hơn nhiều so với quãng đi được lúc nó còn báo.
    expect(WALK_SPEED * STYLES.pierce.windup).toBeGreaterThan(STYLES.pierce.width * 2);
  });

  test('vòng băng: dính thì rét cóng, chậm chân; ở ngoài vòng thì không sao', () => {
    let numbed = 0;
    let far = 0;
    watch('frost', 25, (me) => void (numbed = Math.max(numbed, me.numbed)));
    expect(numbed).toBeGreaterThan(STYLES.frost.chill - 0.2);
    watch('frost', 25, (me, foe) => {
      const omen = foe.omen;
      if (omen && covers(omen, me.body)) Object.assign(me.body, { x: omen.x > 1000 ? 860 : 1140 });
      far = Math.max(far, me.numbed);
    });
    expect(far).toBe(0);
    const me = hero('truc-co-5');
    const walk = (cold: boolean) => {
      Object.assign(me.body, { x: 500, y: 500 });
      me.numbed = cold ? 3 : 0;
      me.walkTo({ x: 700, y: 500 });
      for (let t = 0; t < 1; t += STEP) me.update(STEP);
      return me.body.x - 500;
    };
    expect(walk(true) / walk(false)).toBeCloseTo(0.5, 1);
  });

  test('thế thủ: chém vào thì gần như không ăn thua và bị dội lại, chờ hết thì không có gì', () => {
    let [braced, lost, rebounds] = [0, 0, 0];
    watch('bulwark', 30, (me, foe, combat) => {
      if (!foe.body.guarding) return;
      if (!braced++) lost = foe.health;
      combat.lock.hold(foe);
      if (me.body.swinging <= 0) combat.press();
      rebounds += Number(foe.omen?.kind === 'ring');
    });
    expect(braced).toBeGreaterThan(10);
    expect(lost).toBeGreaterThan(0);
    let rings = 0;
    watch('bulwark', 30, (_me, foe) => void (rings += Number(foe.omen?.kind === 'ring')));
    expect(rings).toBe(0);
  });

  test('lò đan: để lại lửa trong đài, lửa tự tàn; yếu máu thì hồi lại đúng một lần', () => {
    let most = 0;
    const { rival } = watch('furnace', 25, (_me, foe) => {
      most = Math.max(most, foe.pools.length);
      for (const p of foe.pools) expect([p.matter, inRing(ring, p), p.left <= STYLES.furnace.burns]).toEqual(['fire', true, true]);
    });
    expect(most).toBeGreaterThan(0);
    expect(rival.pools.length).toBeLessThanOrEqual(2);
    let [mends, before, rising] = [0, 1, false];
    watch('furnace', 40, (_me, foe) => {
      const up = foe.vigor > before + 1e-6;
      if (up && !rising) mends++;
      rising = up;
      if (!up) foe.health = Math.min(foe.health, foe.maxHealth * 0.4);
      before = foe.vigor;
    });
    expect(mends).toBe(1);
  });
});

describe('người và bản lưu', () => {
  test('thiên kiêu và chấp sự có hình riêng, tên không trùng ai', () => {
    for (const look of STAR_LOOKS) expect(ROVERS).toHaveProperty(look);
    expect(PEOPLE).toHaveProperty(REGISTRAR);
    const names = [...STARS.map((s) => s.name), REGISTRAR];
    const taken = new Set([...FOLK.map((f) => f.name), ...PEER_NAMES, ...NPC_NAMES]);
    expect(new Set(names).size).toBe(5);
    expect(names.filter((n) => taken.has(n))).toEqual([]);
  });

  test('đồng đạo dự thi đúng khoảng bậc, khán giả là người quen kém bậc', () => {
    const peers = new Peers('thu', 28 * 365);
    const mine = rankOf('luyen-khi-8');
    for (const d of peers.contenders(mine, 2)) expect(Math.abs(d.rank - mine)).toBeLessThanOrEqual(2);
    expect(peers.audience(mine, 5)).toEqual([]);
    const known = peers.contenders(mine, 40).slice(0, 6);
    for (const d of known) peers.meet(d.peer!.id, mine);
    for (const d of peers.audience(mine, 5)) expect(d.rank).toBeLessThan(mine);
  });

  const me = hero('truc-co-5');
  const sky = new Exploration(32000, 20000);
  const save = (t?: Tourney) => JSON.parse(writeSave(me, sky, { slain: {}, picked: {}, trade: { year: 0, bought: {} }, ...(t && { tourney: t.record }) }));

  test('sổ đại hội đi cùng bản lưu; bản cũ chưa có thì để trống; sổ hỏng thì báo lỗi', () => {
    const t = new Tourney('thu');
    t.enter(me, 12, []);
    t.settle(true);
    const good = save(t);
    expect(readSave(JSON.stringify(good)).tourney).toEqual(t.record);
    const { tourney: _, ...old } = good;
    expect(readSave(JSON.stringify({ ...old, version: 29 }))).toMatchObject({ version: 30, tourney: null });
    expect(save().tourney).toBeNull();
    for (const bad of [{ wins: 3 }, { owed: 4 }, { entered: -1 }, { crowns: null }, { met: { ai: 'won' } }, { met: { 'van-an-tong': 'hoà' } }]) {
      expect(isTourneyRecord({ ...newTourneyRecord(), ...bad })).toBe(false);
      expect(() => readSave(JSON.stringify({ ...good, tourney: { ...t.record, ...bad } }))).toThrow('đại hội');
    }
  });

  test('sổ chỉ giữ vài kỳ gần nhất', () => {
    const t = new Tourney('thu');
    for (let year = 12; year < 12 * 12; year++) t.pass(year);
    expect(t.record.crowns.map((c) => c.edition)).toEqual([11, 10, 9, 8, 7, 6]);
    const entrants: readonly Entrant[] = t.enter(hero('nguyen-anh-5'), 144, [])!.entrants;
    expect(entrants).toHaveLength(8);
  });
});
