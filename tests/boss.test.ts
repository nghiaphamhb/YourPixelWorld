import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { expect, test } from 'vitest';
import { POSES } from '../src/render/beasts/brush.ts';
import { bossSprite } from '../src/render/beastSprites.ts';
import type { BeastEmperor } from '../src/sim/beastEmperor.ts';
import { covers } from '../src/sim/boss.ts';
import { createBoss, Dens, densOf } from '../src/sim/dens.ts';
import { BOSS_RESPAWN_DAYS, BOSSES, DEN_CLEAR } from '../src/sim/bosses.ts';
import { Character } from '../src/sim/character.ts';
import { Combat, type Zone } from '../src/sim/combat.ts';
import { stageById } from '../src/sim/cultivation.ts';
import { Cultivator } from '../src/sim/cultivator.ts';
import { Navigator } from '../src/sim/navigator.ts';
import { POOR_ROOT } from '../src/sim/origins.ts';
import { SpiritSense } from '../src/sim/spiritSense.ts';
import { techniqueById } from '../src/sim/techniques.ts';
import { Wilds } from '../src/sim/wilds.ts';
import { WorldMap } from '../src/world/map.ts';

const navigator = new Navigator(4000, 3200, () => 1);
const king = BOSSES.find((b) => b.id === 'wolf-king')!;
const toad = BOSSES.find((b) => b.id === 'toad-king')!;
const ape = BOSSES.find((b) => b.id === 'ape-king')!;
const golem = BOSSES.find((b) => b.id === 'stone-king')!;
const rifter = BOSSES.find((b) => b.id === 'void-beast')!;
const emperor = BOSSES.find((b) => b.id === 'beast-emperor')!;

/** Người ở (2000, 1600), boss nằm cách một quãng về bên phải. */
function meet(distance: number, stage = 'luyen-khi-10', design = king) {
  const body = new Character({ x: 2000, y: 1600 }, navigator, () => 1);
  const identity = { name: 'Thử', origin: 'Làng', age: 16, root: POOR_ROOT, stats: { bone: 10, wit: 10, soul: 10, agility: 10 } };
  const me = new Cultivator(identity, stageById(stage), body, new SpiritSense(stageById(stage)), () => ({ key: 'grassland', qi: 1 }));
  me.learn(techniqueById('truong-thanh'));
  me.health = me.maxHealth;
  me.mana = me.maxMana;
  const boss = createBoss(design, { x: 2000 + distance, y: 1600 }, () => true);
  const combat = new Combat(me, () => [boss, ...boss.pack, ...boss.pillars]);
  const run = (seconds: number, each = () => {}) => {
    for (let t = 0; t < seconds * 60; t++) {
      each();
      me.update(1 / 60);
      combat.update(1 / 60);
    }
  };
  return { me, body, boss, combat, run };
}

test.each(BOSSES)('$name chỉ đánh trúng người đứng trong vùng đã báo, trong vòng lửa, hoặc trong vũng độc', (design) => {
  const { me, body, boss, combat, run } = meet(120, 'nguyen-anh-10', design);
  let hits = 0;
  let red = false;
  let step = 0;
  let before = me.health;
  // Bước tối đa một pixel mỗi khung, nên nới vùng ra một chút.
  const inRed = () => [...boss.zones.map((z) => z.omen), ...boss.pools.map((pool) => ({ kind: 'ring' as const, ...pool }))].some((omen) => [[0, 0], [2, 0], [-2, 0], [0, 2], [0, -2]].some(([dx, dy]) => covers(omen, { x: body.x + dx, y: body.y + dy })));
  boss.health = boss.maxHealth * 0.6;
  run(150, () => {
    // Đi vòng vòng, lúc đứng lúc bước, để vừa trúng vừa trượt.
    if (step++ % 50 === 0) me.walkTo({ x: 2060 + Math.cos(step) * 70, y: 1600 + Math.sin(step * 1.7) * 70 });
    // Có trận che thì phải phá trụ rồi mới đánh vào được.
    if (step === 3000) for (const p of boss.pillars) p.hurt(1e6);
    if (step === 3000) boss.hurt(boss.maxHealth * 0.2);
    for (const e of combat.effects) {
      if (e.kind !== 'hurt' || combat.lastFoe !== design.name) continue;
      hits++;
      // Vòng lửa vừa lan tới thì khung trước chưa có, khung này mới có.
      expect(red || inRed()).toBe(true);
    }
    combat.effects = [];
    red = inRed();
    before = me.health = me.maxHealth;
  });
  expect(before).toBeGreaterThan(0);
  expect(hits).toBeGreaterThan(5);
  expect(boss.enraged).toBe(true);
});

test('bước ngang ra khỏi đường lao thì thoát, và nó choáng', () => {
  const { me, body, boss, run } = meet(120);
  for (let t = 0; t < 1800 && !(boss.threat && boss.zones[0]?.omen.kind === 'lane'); t++) {
    me.health = me.maxHealth;
    run(1 / 60);
  }
  expect(boss.zones[0].omen.kind).toBe('lane');
  me.health = me.maxHealth;
  boss.pack = [];
  me.walkTo({ x: body.x, y: body.y + 60 });
  run(2.2);
  expect(me.health).toBe(me.maxHealth);
  expect(boss.dazed).toBeGreaterThan(0);
});

test('còn nửa máu thì nổi giận, và chỉ một lần', () => {
  const { me, boss, run } = meet(100, 'nguyen-anh-10');
  run(2);
  expect(boss.enraged).toBe(false);
  boss.hurt(boss.maxHealth * 0.55);
  run(8, () => (me.health = me.maxHealth));
  expect(boss.enraged).toBe(true);
});

test('tru lên thì có sói tới; chạy ra khỏi vòng đấu thì sói tan, boss về chỗ và hồi đầy máu', () => {
  const { me, body, boss, run } = meet(100, 'nguyen-anh-10');
  for (let t = 0; t < 40 && !boss.pack.length; t++) run(1, () => (me.health = me.maxHealth));
  expect(boss.pack.length).toBe(2);
  boss.hurt(200);
  body.stop();
  body.x = boss.lair.x - king.arena - 60;
  run(0.2);
  expect([boss.hostile, boss.pack.length, boss.zones.length]).toEqual([false, 0, 0]);
  run(12);
  expect(boss.health).toBe(boss.maxHealth);
  expect([Math.round(boss.x), Math.round(boss.y), boss.enraged]).toEqual([boss.lair.x, boss.lair.y, false]);
});

test('Luyện Khí tầng 10 chạy thẳng ra khỏi vòng đấu thì sống sót', () => {
  const { me, boss, run } = meet(100);
  run(3);
  expect(boss.hostile).toBe(true);
  me.walkTo({ x: 1100, y: 1600 });
  run(10);
  expect(me.dead).toBe(false);
  expect(boss.hostile).toBe(false);
});

/** Chạy tới khi boss vừa bắt đầu lấy đà cho đòn cần xem; máu luôn đầy, đất luôn sạch độc. */
function awaitMove(fight: ReturnType<typeof meet>, move: string): void {
  const { me, boss, run } = fight;
  for (let t = 0; t < 3600; t++) {
    if ((boss as unknown as { move: string }).move === move && boss.threat > 0.9) return;
    me.health = me.maxHealth;
    me.venom = 0;
    boss.pools = [];
    run(1 / 60);
  }
  throw new Error(`Không thấy đòn ${move}`);
}

test('Thiềm Vương để lại vũng độc: đứng vào thì mất máu, có giới hạn, và khô hết khi người bỏ chạy', () => {
  const { me, body, boss, run } = meet(100, 'nguyen-anh-10', toad);
  let most = 0;
  run(60, () => {
    me.health = me.maxHealth;
    most = Math.max(most, boss.pools.length);
  });
  expect(most).toBeGreaterThan(4);
  expect(most).toBeLessThanOrEqual(7);
  const pool = boss.pools[0];
  boss.pools = [{ ...pool, x: body.x, y: body.y, left: 30 }];
  boss.dazed = 3;
  me.venom = 0;
  run(1.2);
  expect(me.venom).toBeGreaterThan(0);
  expect(me.health).toBeLessThan(me.maxHealth);
  body.stop();
  body.x = boss.lair.x - toad.arena - 60;
  run(0.2);
  expect([boss.hostile, boss.pools.length, boss.zones.length]).toEqual([false, 0, 0]);
});

test('lưỡi kéo người lại gần, đỡ được thì đứng yên', () => {
  for (const guards of [false, true]) {
    const fight = meet(120, 'nguyen-anh-10', toad);
    const { me, body, boss, run } = fight;
    awaitMove(fight, 'tongue');
    boss.x = body.x + 130;
    boss.y = body.y;
    me.setGuard(guards);
    run(1.4, () => (boss.pools = []));
    const gap = Math.hypot(boss.x - body.x, boss.y - body.y);
    if (guards) expect(gap).toBeGreaterThan(110);
    else expect(gap).toBeLessThan(60);
  }
});

test('Thiềm Vương nhảy lên cao rồi đáp đúng vùng đã báo; bước ra kịp thì nó choáng', () => {
  const fight = meet(120, 'nguyen-anh-10', toad);
  const { me, body, boss, run } = fight;
  awaitMove(fight, 'leap');
  let highest = 0;
  for (let t = 0; t < 120 && !boss.lift; t++) run(1 / 60);
  const { omen } = boss.zones[0];
  me.health = me.maxHealth;
  me.walkTo({ x: body.x - 70, y: body.y });
  run(1.1, () => (highest = Math.max(highest, boss.lift)));
  expect(highest).toBeGreaterThan(60);
  expect(highest).toBeLessThanOrEqual(boss.headroom);
  expect([boss.x, boss.y, boss.lift]).toEqual([omen.x, omen.y, 0]);
  expect(me.health).toBe(me.maxHealth);
  expect(boss.dazed).toBeGreaterThan(1);
});

test('Bách Độc Châu làm mọi loại độc hết nhanh gấp đôi', () => {
  const { me } = meet(1000);
  me.poison(6);
  expect(me.venom).toBe(6);
  me.venom = 0;
  const { pace } = me.body;
  expect(me.triumph(toad.id)).toBe(true);
  me.poison(6);
  expect(me.venom).toBe(3);
  expect(me.body.pace).toBe(pace);
});

test('Trúc Cơ tầng 5 chạy thẳng ra khỏi vòng đấu của Thiềm Vương thì sống sót', () => {
  const { me, boss, run } = meet(100, 'truc-co-5', toad);
  run(3);
  expect(boss.hostile).toBe(true);
  // Bị lưỡi kéo thì đứng lại, nên phải chạy tiếp.
  let frame = 0;
  run(12, () => frame++ % 60 || me.walkTo({ x: 1100, y: 1600 }));
  expect([me.dead, boss.hostile]).toEqual([false, false]);
});

/** Đợi Cự Viên dậm cú cuối của chuỗi, rồi đặt người đứng yên cách nó một quãng. Trả về lúc vòng lửa vừa lan ra. */
function awaitLastWave(fight: ReturnType<typeof meet>, distance: number): void {
  const { me, body, boss, run } = fight;
  const inner = boss as unknown as { combo: number; scathed: boolean };
  awaitMove(fight, 'stomp');
  body.stop();
  // Trong lúc chuỗi dậm chưa hết thì đứng ngoài tầm, để không dính vòng nào.
  for (let t = 0; t < 600 && (inner.combo || boss.threat || !boss.zones.length); t++) {
    body.x = boss.x - 330;
    body.y = boss.y;
    me.health = me.maxHealth;
    run(1 / 60);
  }
  expect([inner.combo, inner.scathed, boss.zones.at(-1)!.omen.kind]).toEqual([0, false, 'wave']);
  body.x = boss.x - distance;
}

/** Mép vòng lửa mới nhất còn cách người bao xa. */
function gapOf({ body, boss }: ReturnType<typeof meet>): number {
  const { omen } = boss.zones.at(-1)!;
  return omen.kind === 'wave' ? Math.hypot(body.x - omen.x, (body.y - omen.y) / 0.8) - omen.radius : Infinity;
}

test('vòng lửa: đứng yên thì cháy một lần, nhảy đúng lúc thì qua và Cự Viên hụt hơi, đỡ thì nhẹ đi', () => {
  const lost = { stand: 0, jump: 0, early: 0, guard: 0 };
  for (const way of ['stand', 'jump', 'early', 'guard'] as const) {
    const fight = meet(120, 'kim-dan-2', ape);
    const { me, boss, run } = fight;
    awaitLastWave(fight, 120);
    me.health = me.maxHealth;
    if (way === 'guard') me.setGuard(true);
    if (way === 'early') me.jump();
    let jumped = false;
    let winded = 0;
    run(1.2, () => {
      if (way === 'jump' && !jumped && gapOf(fight) < 20) jumped = me.jump();
      winded = Math.max(winded, boss.dazed);
    });
    lost[way] = me.maxHealth - me.health;
    expect(winded > 1, way).toBe(way === 'jump');
  }
  expect(lost.jump).toBe(0);
  // Khí huyết tự hồi một chút trong lúc chờ.
  const burn = ape.damage * 0.8;
  for (const [amount, full] of [[lost.stand, burn], [lost.early, burn], [lost.guard, burn * 0.3]]) {
    expect(amount).toBeLessThanOrEqual(full);
    expect(amount).toBeGreaterThan(full - 2);
  }
});

test('vòng lửa đuổi kịp người đi bộ, lan hết tầm thì tắt, và các vòng cách nhau đủ để nhảy tiếp', () => {
  const fight = meet(120, 'nguyen-anh-10', ape);
  const { me, body, boss, run } = fight;
  boss.health = boss.maxHealth * 0.4;
  run(6, () => (me.health = me.maxHealth));
  expect(boss.enraged).toBe(true);
  awaitMove(fight, 'stomp');
  const born: number[] = [];
  const seen = new Set<string>();
  let time = 0;
  let widest = 0;
  body.stop();
  run(5.5, () => {
    time += 1 / 60;
    me.health = me.maxHealth;
    for (const { omen } of boss.zones) {
      if (omen.kind !== 'wave') continue;
      widest = Math.max(widest, omen.radius);
      if (omen.radius < 18 && !seen.has(`${Math.round(time)}`)) {
        seen.add(`${Math.round(time)}`);
        born.push(time);
      }
    }
  });
  expect(born.length).toBeGreaterThanOrEqual(3);
  for (let i = 1; i < 3; i++) expect(born[i] - born[i - 1]).toBeGreaterThan(1);
  expect(widest).toBeGreaterThan(260);
  expect(widest).toBeLessThanOrEqual(282);
});

test('bước ngang ra khỏi đường nứt thì thoát', () => {
  const fight = meet(120, 'kim-dan-2', ape);
  const { me, body, boss, run } = fight;
  awaitMove(fight, 'fissure');
  run(0.4);
  expect(boss.zones[0].omen.kind).toBe('lane');
  me.health = me.maxHealth;
  me.walkTo({ x: body.x, y: body.y + 60 });
  run(0.9);
  expect(me.health).toBe(me.maxHealth);
});

test('Kim Đan tầng 2 chạy thẳng ra khỏi vòng đấu của Cự Viên thì sống sót, lửa tắt hết', () => {
  const { me, boss, run } = meet(100, 'kim-dan-2', ape);
  run(3);
  expect(boss.hostile).toBe(true);
  me.walkTo({ x: 1100, y: 1600 });
  run(10);
  expect([me.dead, boss.hostile, boss.zones.length]).toEqual([false, false, 0]);
});

test('Cự Viên Cốt thêm 5% khí huyết tối đa, chỉ một lần', () => {
  const { me } = meet(1000, 'kim-dan-2');
  const before = me.maxHealth;
  expect(me.triumph(ape.id)).toBe(true);
  expect(me.maxHealth / before).toBeCloseTo(1.05, 2);
  const after = me.maxHealth;
  expect(me.triumph(ape.id)).toBe(false);
  expect(me.maxHealth).toBe(after);
});

/** Đánh thức Thạch Khôi và đợi nó dựng xong trụ; người đứng ngoài tầm mọi đòn. */
function awaitPillars(fight: ReturnType<typeof meet>): void {
  const { me, boss, run } = fight;
  for (let t = 0; t < 1800 && !boss.ward; t++) run(1 / 60, () => (me.health = me.maxHealth));
  expect(boss.ward?.length).toBeGreaterThan(0);
}

test('còn trụ trận thì đánh Thạch Khôi không ăn thua; phá hết trụ thì nó choáng, rồi một lúc sau dựng trận mới', () => {
  const fight = meet(120, 'nguyen-anh-10', golem);
  const { me, boss, run } = fight;
  awaitPillars(fight);
  expect(boss.pillars.length).toBe(3);
  const full = boss.health;
  expect([boss.hurt(500), boss.health]).toEqual([0, full]);
  boss.pillars[0].hurt(1e6);
  boss.pillars[1].hurt(1e6);
  expect([boss.ward?.length, boss.hurt(500)]).toEqual([1, 0]);
  boss.pillars[2].hurt(1e6);
  run(0.1);
  expect(boss.ward).toBeUndefined();
  expect(boss.dazed).toBeGreaterThan(3);
  expect(boss.threat).toBe(0);
  expect(boss.hurt(100)).toBe(100);
  let open = 0;
  for (let t = 0; t < 2400 && !boss.ward; t++) {
    open += 1 / 60;
    run(1 / 60, () => (me.health = me.maxHealth));
  }
  expect(open).toBeGreaterThan(18);
  expect(open).toBeLessThan(32);
  expect([boss.pillars.length, boss.enraged]).toEqual([3, false]);
});

test('Thạch Khôi còn nửa máu thì dựng bốn trụ, hai trụ bắn cùng lúc', () => {
  const fight = meet(120, 'nguyen-anh-10', golem);
  const { me, boss, run } = fight;
  awaitPillars(fight);
  for (const p of boss.pillars) p.hurt(1e6);
  run(0.1);
  boss.hurt(boss.maxHealth * 0.6);
  expect(boss.ward).toBeUndefined();
  awaitPillars(fight);
  expect([boss.enraged, boss.pillars.length]).toEqual([true, 4]);
  let most = 0;
  run(4, () => {
    me.health = me.maxHealth;
    most = Math.max(most, boss.zones.filter((z) => z.omen.kind === 'lane').length);
  });
  expect(most).toBe(2);
});

test('tia trận: bước ngang thì thoát, đứng yên thì trúng, trụ vỡ trước khi bắn thì tia tắt', () => {
  for (const way of ['step', 'stand', 'break'] as const) {
    const fight = meet(130, 'kim-dan-5', golem);
    const { me, body, boss, run } = fight;
    awaitPillars(fight);
    const beam = () => boss.zones.find((z) => z.omen.kind === 'lane');
    for (let t = 0; t < 600 && !beam(); t++) {
      body.x = boss.lair.x - 220;
      body.y = boss.lair.y;
      run(1 / 60, () => (me.health = me.maxHealth));
    }
    const { omen } = beam()!;
    // Chỉ xét tia, không để boss ra đòn chen vào.
    boss.dazed = 5;
    me.health = me.maxHealth;
    body.stop();
    if (way === 'step' && omen.kind === 'lane') {
      const length = Math.hypot(omen.dx, omen.dy);
      me.walkTo({ x: body.x - (omen.dy / length) * 40, y: body.y + (omen.dx / length) * 40 });
    }
    if (way === 'break') boss.pillars.find((p) => p.x === omen.x && p.y === omen.y)!.hurt(1e6);
    run(1.4);
    expect(me.health < me.maxHealth - 10, way).toBe(way === 'stand');
  }
});

test('cú nện của Thạch Khôi làm nứt trụ của chính nó', () => {
  const fight = meet(120, 'nguyen-anh-10', golem);
  const { boss, run } = fight;
  awaitPillars(fight);
  awaitMove(fight, 'smash');
  const { omen } = boss.zones[0];
  const [pillar, other] = boss.pillars;
  Object.assign(pillar, { x: omen.x, y: omen.y, health: pillar.maxHealth });
  Object.assign(other, { x: omen.x + 200, health: other.maxHealth });
  run(1.1);
  expect(pillar.health).toBeCloseTo(pillar.maxHealth * 0.6);
  expect(other.health).toBe(other.maxHealth);
});

test('bấm đánh mà chưa khoá ai thì khoá trụ trước, không khoá con đang có trận che', () => {
  const fight = meet(120, 'nguyen-anh-10', golem);
  const { body, boss, combat } = fight;
  awaitPillars(fight);
  const [pillar] = boss.pillars;
  for (const p of boss.pillars) Object.assign(p, { x: body.x + 400 });
  Object.assign(pillar, { x: body.x + 60, y: body.y });
  boss.x = body.x + 30;
  boss.y = body.y;
  expect(combat.lock.seize()).toBe(pillar);
  combat.lock.release();
  for (const p of boss.pillars) p.hurt(1e6);
  expect(combat.lock.seize()).toBe(boss);
});

test('Kim Đan tầng 5 chạy thẳng ra khỏi vòng đấu của Thạch Khôi thì sống sót, trụ sụp hết', () => {
  const { me, boss, run } = meet(100, 'kim-dan-5', golem);
  run(3);
  expect([boss.hostile, boss.pillars.length]).toEqual([true, 3]);
  me.walkTo({ x: 1100, y: 1600 });
  run(10);
  expect([me.dead, boss.hostile, boss.pillars.length, boss.zones.length]).toEqual([false, false, 0, 0]);
  run(10);
  expect(boss.health).toBe(boss.maxHealth);
});

test('Trấn Thành Thạch Tâm làm mọi đòn nhẹ đi 5%', () => {
  const { me } = meet(1000, 'kim-dan-5');
  expect(me.takeHit(100)).toBe(100);
  expect(me.triumph(golem.id)).toBe(true);
  expect(me.takeHit(100)).toBeCloseTo(95);
});

/** Chờ tới lúc ready đúng, người vẫn đầy máu. */
function until(fight: ReturnType<typeof meet>, ready: () => boolean): void {
  for (let t = 0; t < 3600 && !ready(); t++) fight.run(1 / 60, () => (fight.me.health = fight.me.maxHealth));
  expect(ready()).toBe(true);
}

test('Hư Không Thú biến mất thì không đánh trúng được, rồi hiện ra đúng chỗ người vừa đứng; bước đi kịp thì nó choáng', () => {
  for (const way of ['step', 'stand'] as const) {
    const fight = meet(120, 'kim-dan-8', rifter);
    const { me, body, boss, combat, run } = fight;
    until(fight, () => !!boss.hidden);
    body.stop();
    const spot = { x: boss.zones[0].omen.x, y: boss.zones[0].omen.y };
    expect(Math.hypot(spot.x - body.x, spot.y - body.y)).toBeLessThan(3);
    combat.lock.release();
    expect(combat.lock.seize()).toBeUndefined();
    boss.rifts = [];
    me.health = me.maxHealth;
    if (way === 'step') me.walkTo({ x: body.x - 90, y: body.y });
    run(1.2);
    expect(boss.hidden).toBe(false);
    // Hiện ra rồi thì nó có thể đã lừ lừ bước vài pixel.
    expect(Math.hypot(boss.x - spot.x, boss.y - spot.y)).toBeLessThan(10);
    expect(me.health < me.maxHealth).toBe(way === 'stand');
    expect(boss.dazed > 0).toBe(way === 'step');
  }
});

test('khe nứt đưa người sang khe cùng cặp một lần, nhảy qua thì không lọt, sắp khép thì báo rồi nổ', () => {
  const fight = meet(120, 'kim-dan-8', rifter);
  const { me, body, boss, run } = fight;
  until(fight, () => boss.rifts.length > 0);
  expect(boss.rifts.length).toBe(2);
  const [one, other] = boss.rifts;
  expect(one.twin).toBe(other);
  expect(Math.hypot(one.x - body.x, one.y - body.y)).toBeGreaterThan(50);
  const put = (at: { x: number; y: number }) => {
    body.stop();
    body.x = at.x;
    body.y = at.y;
  };
  put({ x: one.x, y: one.y + 30 });
  boss.dazed = 60;
  me.jump();
  run(0.15);
  expect(body.lift).toBeGreaterThan(5);
  put(one);
  run(1 / 60);
  expect(Math.hypot(body.x - one.x, body.y - one.y)).toBeLessThan(2);
  put({ x: one.x, y: one.y + 40 });
  run(1);
  put(one);
  run(1 / 60);
  expect([body.x, body.y]).toEqual([other.x, other.y]);
  // Đứng yên trên khe kia thì không bị đưa ngược lại.
  run(1);
  expect(Math.hypot(body.x - other.x, body.y - other.y)).toBeLessThan(2);
  put({ x: boss.lair.x, y: boss.lair.y + 200 });
  until(fight, () => boss.zones.some((z) => covers(z.omen, one) && covers(z.omen, { x: one.x + 40, y: one.y })));
  expect(one.left).toBeGreaterThan(1.2);
  put({ x: other.x + 25, y: other.y });
  me.health = me.maxHealth;
  run(1.6);
  expect(me.health).toBeLessThan(me.maxHealth);
  expect(boss.rifts.length).toBe(0);
});

test('hư không sụp: đứng sát nó hoặc ra khỏi vòng thì yên, đứng giữa thì trúng', () => {
  for (const [away, safe] of [[30, true], [120, false], [210, true]] as const) {
    const fight = meet(120, 'kim-dan-8', rifter);
    const { me, body, boss, run } = fight;
    until(fight, () => boss.zones.some((z) => z.omen.kind === 'band'));
    boss.rifts = [];
    body.stop();
    me.health = me.maxHealth;
    run(1.8, () => {
      body.x = boss.x - away;
      body.y = boss.y;
    });
    expect(me.health === me.maxHealth).toBe(safe);
  }
});

test('Hư Không Thú còn nửa máu thì phóng ba tia, mở hai cặp khe và biến mất ba lần liền', () => {
  const fight = meet(120, 'nguyen-anh-10', rifter);
  const { me, boss, run } = fight;
  run(3);
  boss.hurt(boss.maxHealth * 0.55);
  until(fight, () => boss.enraged);
  let [lanes, rifts, gone, longest, was] = [0, 0, 0, 0, false];
  let quiet = 0;
  run(60, () => {
    me.health = me.maxHealth;
    boss.dazed = 0;
    lanes = Math.max(lanes, boss.zones.filter((z) => z.omen.kind === 'lane').length);
    rifts = Math.max(rifts, boss.rifts.length);
    quiet = boss.hidden ? 0 : quiet + 1 / 60;
    if (quiet > 0.6) gone = 0;
    if (boss.hidden && !was) longest = Math.max(longest, ++gone);
    was = !!boss.hidden;
  });
  expect([lanes, rifts, longest]).toEqual([3, 4, 3]);
});

test('Kim Đan tầng 8 chạy thẳng ra khỏi vòng đấu của Hư Không Thú thì sống sót, khe khép hết', () => {
  const { me, body, boss, run } = meet(120, 'kim-dan-8', rifter);
  run(4);
  me.health = me.maxHealth;
  for (let t = 0; t < 900 && boss.hostile; t++) run(1 / 60, () => !body.destination && me.walkTo({ x: boss.lair.x - 700, y: 1600 }));
  expect([boss.hostile, boss.hidden, boss.rifts.length, boss.zones.length]).toEqual([false, false, 0, 0]);
  expect(me.dead).toBe(false);
});

test('Hư Không Nhãn làm thần thức xa thêm 8%', () => {
  const { me } = meet(300, 'kim-dan-8', rifter);
  me.update(1 / 60);
  const plain = me.sense.multiplier;
  expect(me.triumph(rifter.id)).toBe(true);
  me.update(1 / 60);
  expect(me.sense.multiplier / plain).toBeCloseTo(1.08, 5);
});

/** Ép Yêu Hoàng sang giai đoạn thứ stage (1 hoặc 2), rồi trả nó về đúng mức máu đó. */
function awaken(fight: ReturnType<typeof meet>, stage: 1 | 2): BeastEmperor {
  const boss = fight.boss as BeastEmperor;
  fight.run(1);
  until(fight, () => {
    boss.health = Math.min(boss.health, boss.maxHealth * (stage === 1 ? 0.6 : 0.3));
    return boss.stage === stage;
  });
  return boss;
}

const lanes = (boss: { zones: readonly Zone[] }) => boss.zones.map((z) => z.omen).filter((omen) => omen.kind === 'lane');

test('bóng thú chạy ngang sân luôn chừa một hàng trống ngay cạnh người; đứng yên thì trúng, bước sang thì thoát', () => {
  for (const way of ['step', 'stand'] as const) {
    const fight = meet(120, 'nguyen-anh-8', emperor);
    const { me, body, boss, run } = fight;
    until(fight, () => boss.zones.some((z) => z.falls === 'herd'));
    expect(lanes(boss).length).toBe(8);
    const inRow = (y: number) => lanes(boss).some((omen) => covers(omen, { x: body.x, y }));
    expect(inRow(body.y)).toBe(true);
    const free = [-42, 42].map((dy) => body.y + dy).filter((y) => !inRow(y));
    expect(free.length).toBe(1);
    if (way === 'step') me.walkTo({ x: body.x, y: free[0] });
    boss.dazed = 5;
    me.health = me.maxHealth;
    run(2);
    expect(me.health < me.maxHealth, way).toBe(way === 'stand');
  }
});

test('bóng thú kéo tới một, hai, ba lượt theo giai đoạn, lượt sau chỉ hiện khi lượt trước đã qua', () => {
  for (const [stage, surges] of [[0, 1], [1, 2], [2, 3]] as const) {
    const fight = meet(120, 'nguyen-anh-10', emperor);
    const boss = stage ? awaken(fight, stage) : fight.boss;
    until(fight, () => boss.zones.some((z) => z.falls === 'herd'));
    let [count, was] = [1, 1];
    fight.run(surges * 1.75, () => {
      fight.me.health = fight.me.maxHealth;
      const left = boss.zones.find((z) => z.falls === 'herd')?.left ?? 0;
      if (left > was) count++;
      was = left;
      expect(boss.zones.filter((z) => z.falls === 'herd').length).toBeLessThanOrEqual(8);
    });
    expect(count).toBe(surges);
  }
});

test('bốn đuôi quất lần lượt; né được cả bốn thì Yêu Hoàng mắc đuôi, đứng yên thì trúng', () => {
  for (const way of ['step', 'stand'] as const) {
    const fight = meet(120, 'nguyen-anh-8', emperor);
    const { me, body, boss, run } = fight;
    const tails = () => boss.zones.filter((z) => z.omen.kind === 'lane' && !z.falls);
    until(fight, () => tails().length === 4);
    expect(new Set(tails().map((z) => z.left)).size).toBe(1);
    body.stop();
    if (way === 'step') body.x = boss.x + (body.x < boss.x ? 60 : -60);
    me.health = me.maxHealth;
    let least = 4;
    run(1.2);
    least = tails().length;
    // Đuôi đầu đã xuống, ba đuôi sau còn đang tới.
    expect(least).toBe(3);
    run(0.8);
    expect(me.health < me.maxHealth, way).toBe(way === 'stand');
    expect((boss.dazed ?? 0) > 0, way).toBe(way === 'step');
  }
});

test('Yêu Hoàng đổi giai đoạn ở hai phần ba và một phần ba máu, mỗi mốc một lần, đánh thật mạnh cũng không nhảy cóc', () => {
  const fight = meet(120, 'nguyen-anh-10', emperor);
  const boss = fight.boss as BeastEmperor;
  expect(boss.turns).toEqual([2 / 3, 1 / 3]);
  fight.run(1);
  expect([boss.stage, boss.enraged]).toEqual([0, false]);
  boss.hurt(boss.maxHealth * 0.8);
  const seen = [0];
  fight.run(40, () => {
    fight.me.health = fight.me.maxHealth;
    if (boss.stage !== seen.at(-1)) seen.push(boss.stage);
  });
  expect(seen).toEqual([0, 1, 2]);
  expect(boss.enraged).toBe(true);
});

test('yêu đan: đập vỡ thì Yêu Hoàng choáng và bỏ dở mọi đòn, để lâu thì nó nuốt lại và hồi máu', () => {
  for (const way of ['break', 'leave'] as const) {
    const fight = meet(120, 'nguyen-anh-8', emperor);
    const boss = awaken(fight, 1);
    until(fight, () => boss.pillars.some((p) => !p.down));
    const [pearl] = boss.pillars;
    expect([pearl.kind, pearl.name, boss.ward]).toEqual(['pearl', 'Yêu đan', undefined]);
    expect(Math.hypot(pearl.x - fight.body.x, pearl.y - fight.body.y)).toBeGreaterThan(60);
    // Đan ở ngoài thì vẫn đánh boss được.
    expect(boss.hurt(10)).toBe(10);
    const before = (boss.health = boss.maxHealth * 0.5);
    if (way === 'break') {
      pearl.hurt(1e6);
      fight.run(1 / 60);
      expect(boss.dazed).toBeGreaterThan(4);
      expect([boss.zones.length, boss.threat, boss.health]).toEqual([0, 0, before]);
    } else {
      fight.run(14.2, () => (fight.me.health = fight.me.maxHealth));
      expect(boss.pillars.includes(pearl)).toBe(false);
      expect(boss.health / boss.maxHealth).toBeCloseTo(0.56, 3);
    }
  }
});

test('uy áp hai nhịp: ra xa rồi vào sát ngay thì thoát, chỉ ra xa thì trúng nhịp sau', () => {
  for (const way of ['back', 'stay'] as const) {
    const fight = meet(120, 'nguyen-anh-8', emperor);
    const { me, body, run } = fight;
    const boss = awaken(fight, 2);
    until(fight, () => boss.zones.some((z) => z.omen.kind === 'ring' && z.omen.radius === 92));
    const band = () => boss.zones.some((z) => z.omen.kind === 'band');
    const hold = (away: number) => () => {
      body.x = boss.x - away;
      body.y = boss.y;
    };
    body.stop();
    until(fight, () => {
      hold(100)();
      return band();
    });
    me.health = me.maxHealth;
    // Từ mép ngoài vào tới chỗ yên phải kịp với người đi bộ thường.
    run(0.75, hold(100));
    run(1, hold(way === 'back' ? 40 : 100));
    expect(me.health < me.maxHealth, way).toBe(way === 'stay');
  }
});

test('ngọc hoả không rơi chen vào lúc phải tìm khe trống hay phải vào sát nó', () => {
  const fight = meet(120, 'nguyen-anh-10', emperor);
  const { me, run } = fight;
  const boss = awaken(fight, 2);
  let [dropped, before, pressed] = [0, 0, 0];
  let step = 0;
  run(120, () => {
    if (step++ % 90 === 0) me.walkTo({ x: 2060 + Math.cos(step) * 90, y: 1600 + Math.sin(step) * 70 });
    me.health = me.maxHealth;
    boss.health = boss.maxHealth * 0.3;
    const embers = boss.zones.filter((z) => z.falls === 'ember').length;
    const cramped = boss.zones.some((z) => z.falls === 'herd' || z.omen.kind === 'band');
    if (cramped) pressed++;
    if (embers > before) {
      dropped++;
      expect(cramped).toBe(false);
    }
    before = embers;
  });
  expect(dropped).toBeGreaterThan(8);
  expect(pressed).toBeGreaterThan(300);
});

test('Nguyên Anh tầng 8 chạy thẳng ra khỏi vòng đấu của Yêu Hoàng thì sống sót, mọi thứ nó gọi ra tan hết', () => {
  const fight = meet(120, 'nguyen-anh-8', emperor);
  const { me, body, run } = fight;
  const boss = awaken(fight, 2);
  me.health = me.maxHealth;
  for (let t = 0; t < 900 && boss.hostile; t++) run(1 / 60, () => !body.destination && me.walkTo({ x: boss.lair.x - 700, y: 1600 }));
  expect([boss.hostile, boss.pillars.length, boss.zones.length]).toEqual([false, 0, 0]);
  expect(me.dead).toBe(false);
  run(8);
  expect([boss.asleep, boss.stage, boss.enraged, boss.health]).toEqual([true, 0, false, boss.maxHealth]);
});

test('Vạn Thú Lệnh thêm 8% sức đánh', () => {
  const { me } = meet(1000, 'nguyen-anh-8');
  const before = me.attackPower;
  expect(me.triumph(emperor.id)).toBe(true);
  expect(me.attackPower / before).toBeCloseTo(1.08, 5);
});

test('boss không bị hất, không bị hút, không bị thu vào hồ lô', () => {
  const { me, boss, combat, run } = meet(100, 'kim-dan-5');
  me.take('cloud-gourd');
  me.natal = { id: 'cloud-gourd', nurture: 0 };
  me.equip('cloud-gourd');
  boss.health = boss.maxHealth * 0.3;
  expect(combat.useArt('strike')).toBeUndefined();
  const from = { x: boss.x, y: boss.y };
  run(0.5);
  expect(Math.hypot(boss.x - from.x, boss.y - from.y)).toBeLessThan(8);
  run(3.5);
  expect(boss.down).toBe(false);
  expect('shove' in boss).toBe(false);
});

test('hạ rồi thì mười năm sau mới sống lại, và mỗi lần chỉ báo một lần', () => {
  const won: Record<string, number> = {};
  const at = { x: 2000, y: 1600 };
  const dens = new Dens([{ design: king, at }], () => true, won);
  const far = [{ x: 2000, y: 2200 }];
  dens.update(far, 100);
  expect(dens.bosses.length).toBe(1);
  dens.bosses[0].hurt(1e6);
  expect(dens.update(far, 100).length).toBe(1);
  expect(dens.update(far, 100).length).toBe(0);
  won[king.id] = 100;
  dens.bosses.length = 0;
  dens.update(far, 100 + BOSS_RESPAWN_DAYS - 1);
  expect(dens.bosses.length).toBe(0);
  dens.update(far, 100 + BOSS_RESPAWN_DAYS);
  expect(dens.bosses.length).toBe(1);
});

test('thưởng vĩnh viễn chỉ cho lần hạ đầu tiên', () => {
  const { me, body } = meet(1000);
  const pace = body.pace;
  expect(me.triumph(king.id)).toBe(true);
  expect(body.pace).toBeCloseTo(pace * 1.05);
  expect(me.triumph(king.id)).toBe(false);
  expect(body.pace).toBeCloseTo(pace * 1.05);
});

test('chỗ nằm của boss đứng được, thoáng, và không có tổ yêu thú nào chen vào', () => {
  const read = (name: string) => readFileSync(new URL(`../public/map/${name}`, import.meta.url));
  const map = new WorldMap(JSON.parse(read('map.json').toString()), inflateSync(read('biomes.bin')));
  const home = map.sites.find((s) => s.id === 'lang-thanh-thach')!;
  const homes = densOf(map.sites);
  const canStand = (x: number, y: number) => map.moveCostAt(x, y) > 0;
  const wilds = new Wilds({ biomeAt: (x, y) => map.biomeAt(x, y), canStand, havens: map.havens, home, dens: homes.map((h) => h.at) });
  for (const { design, at } of homes) {
    expect(Math.hypot(at.x - home.x, at.y - home.y)).toBeGreaterThan(1500);
    for (let a = 0; a < 16; a++) for (const r of [0, 40, 80]) expect(canStand(at.x + Math.cos(a) * r, at.y + Math.sin(a) * r)).toBe(true);
    // Đất đánh boss đi lại nhanh như đất bằng, kẻo né không kịp.
    for (let a = 0; a < 16; a++) for (const r of [0, 80, 160]) expect(map.moveCostAt(at.x + Math.cos(a) * r, at.y + Math.sin(a) * r * 0.8), design.name).toBeLessThanOrEqual(1.3);
    for (const y of [-600, 600]) wilds.update({ x: at.x, y: at.y + y }, 0, 1400);
    // Tổ một đàn trải ra chừng 50 pixel quanh tâm.
    for (const b of wilds.beasts) expect(Math.hypot(b.x - at.x, b.y - at.y), `${b.name} gần ${design.name}`).toBeGreaterThan(DEN_CLEAR - 60);
  }
});

test('hình boss đủ bảy dáng, cùng cỡ, và to đúng tầm', () => {
  for (const { id } of BOSSES) {
    const sprite = bossSprite(id);
    const sizes = POSES.map((pose) => sprite.rows(pose)).map((rows) => `${rows[0].length}×${rows.length}`);
    expect(new Set(sizes).size).toBe(1);
    expect(sprite.rows('stand')[0].length).toBeGreaterThan(60);
  }
});
