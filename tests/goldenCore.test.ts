import { expect, test } from 'vitest';
import { Beast } from '../src/sim/beast.ts';
import { Character, FLIGHT_HEIGHT } from '../src/sim/character.ts';
import { Combat } from '../src/sim/combat.ts';
import { stageById } from '../src/sim/cultivation.ts';
import { POOR_ROOT } from '../src/sim/origins.ts';
import { Cultivator, type CultivatorEvent } from '../src/sim/cultivator.ts';
import type { TreasureId } from '../src/sim/items.ts';
import { Navigator } from '../src/sim/navigator.ts';
import { SPECIES, type SpeciesId } from '../src/sim/species.ts';
import { SpiritSense } from '../src/sim/spiritSense.ts';
import { techniqueById } from '../src/sim/techniques.ts';
import { CORE_WINGS, FORGE, natalLevel } from '../src/sim/treasures.ts';

const navigator = new Navigator(4000, 3200, () => 1);

/** Người ở (1000, 1000); mỗi con thú lệch đi một quãng cho trước. */
function meet({ stage = 'kim-dan-1', treasure, natal, beasts = [], qi = 4 }: { stage?: string; treasure?: TreasureId; natal?: number; beasts?: [SpeciesId, number, number][]; qi?: number } = {}) {
  const body = new Character({ x: 1000, y: 1000 }, navigator, () => 1);
  const identity = { name: 'Thử', origin: 'Làng', age: 60, root: POOR_ROOT, stats: { bone: 10, wit: 10, soul: 10, agility: 10 } };
  const me = new Cultivator(identity, stageById(stage), body, new SpiritSense(stageById(stage)), () => ({ key: 'grassland', qi }));
  me.learn(techniqueById('xich-viem'));
  if (treasure) {
    me.take(treasure);
    me.equip(treasure);
    if (natal !== undefined) me.natal = { id: treasure, nurture: natal };
  }
  const pack = beasts.map(([id, dx, dy], i) => new Beast(SPECIES.find((s) => s.id === id)!, `con${i}`, { x: 1000 + dx, y: 1000 + dy }, 0, () => true));
  const combat = new Combat(me, () => pack);
  const run = (seconds: number) => {
    const events: CultivatorEvent[] = [];
    for (let t = 0; t < Math.round(seconds * 60); t++) {
      events.push(...me.update(1 / 60).events);
      combat.update(1 / 60);
    }
    return events;
  };
  return { me, pack, combat, run };
}

function stock(me: Cultivator) {
  for (const { item, count } of FORGE.needs) me.bag[item] = count;
}

/** Thêm lửa ba lần, trúng đúng số lần cho trước. */
function temper(me: Cultivator, hits: number) {
  for (let n = 0; n < 3; n++) {
    const forge = me.forge!;
    const wanted = n < hits;
    for (let t = 0; t < 2000; t++) {
      const inside = Math.abs(forge.heat - forge.zone - forge.width / 2) < 0.03;
      const outside = forge.heat < forge.zone - 0.05;
      if (wanted ? inside : outside) break;
      me.update(1 / 60);
    }
    const done = me.temper();
    if (done) return done;
  }
  return undefined;
}

test('Kim Đan bay được dù không có pháp bảo nào', () => {
  const { me, run } = meet();
  expect(me.takeOff()).toBeUndefined();
  me.walkTo({ x: 3000, y: 1000 });
  run(2);
  expect([me.soaring, me.body.altitude, me.stealth]).toEqual([true, FLIGHT_HEIGHT, 0]);
  expect(me.body.x).toBeCloseTo(1000 + CORE_WINGS.speed * 2, 0);
  expect(me.mana).toBeCloseTo(me.maxMana - CORE_WINGS.drain * 2, 1);
  me.land();
  run(1);
  expect(me.flying).toBe(false);
});

test('ngự không thì ra đòn pháp bảo được, tốn hơn và lộ mình; chém hay kỹ năng công pháp vẫn không', () => {
  const { me, combat, pack, run } = meet({ treasure: 'flying-sword', beasts: [['bear', 60, 0]] });
  me.takeOff();
  run(0.6);
  const { mana } = me;
  expect([combat.attack(), combat.useArt('art1')]).toEqual([false, 'flying']);
  // Không chỉ đâu thì kiếm chếch xuống đất trước mặt, vẫn trúng.
  expect(combat.useArt('strike')).toBeUndefined();
  expect(mana - me.mana).toBeCloseTo(25 * 1.5);
  expect([me.flying, me.stealth]).toEqual([true, 1]);
  run(0.5);
  expect(pack[0].health).toBeLessThan(pack[0].maxHealth);
  run(15);
  expect(me.stealth).toBe(0);
  // Trúc Cơ đứng trên kiếm thì không phóng kiếm được.
  const lesser = meet({ stage: 'truc-co-10', treasure: 'flying-sword' });
  lesser.me.takeOff();
  expect([lesser.me.soaring, lesser.combat.useArt('strike')]).toEqual([false, 'flying']);
});

test('lộ mình trên không thì Ma Viêm Thú phun tới, gấu thì không; chưa ra đòn thì không ai để ý', () => {
  const harmed = (id: SpeciesId, strikes: boolean) => {
    const { me, combat, run } = meet({ treasure: 'wind-fan', beasts: [[id, 45, 0]] });
    me.takeOff();
    run(0.6);
    if (strikes) combat.useArt('strike', { x: 900, y: 1000 });
    run(8);
    expect(me.flying).toBe(true);
    return me.health < me.maxHealth;
  };
  expect([harmed('fiend', true), harmed('bear', true), harmed('fiend', false)]).toEqual([true, false, false]);
});

test('dưới đất thì nhảy vẫn né được ma hoả', () => {
  const { me, combat, pack, run } = meet({ beasts: [['fiend', 45, 0]] });
  const [fiend] = pack;
  for (let i = 0; i < 1200 && !(fiend.threat > 0 && fiend.threat < 0.2); i++) run(1 / 60);
  me.jump();
  run(0.4);
  expect(combat.effects.some((e) => e.kind === 'dodged')).toBe(true);
  expect(me.health).toBe(me.maxHealth);
});

test('luyện bản mệnh: trả giá ngay, trúng hai lần lửa thì thành, và không đổi ngang sang món khác được', () => {
  const { me } = meet({ treasure: 'cloud-gourd' });
  expect([me.forgeBlock('flying-sword'), me.forgeBlock('cloud-gourd')]).toEqual(['base', 'ingredients']);
  stock(me);
  const { age, health, mana } = me;
  expect(me.startForge('cloud-gourd', () => 0.5)).toBe(true);
  expect([me.bag['core-top'], me.bag['demon-horn'], me.body.sitting]).toEqual([0, 0, true]);
  expect([me.age - age, me.health, me.mana]).toEqual([expect.closeTo(5), expect.closeTo(health - me.maxHealth * 0.4), mana - 100]);
  expect([me.startForge('cloud-gourd', () => 0.5), me.breakBlock]).toEqual([false, 'no-gate']);
  expect(temper(me, 2)?.success).toBe(true);
  expect([me.natal, me.strike?.id, me.bag['cloud-gourd'], me.body.sitting]).toEqual([{ id: 'cloud-gourd', nurture: 0 }, 'swallow', 1, false]);
  me.take('wind-fan');
  expect(me.forgeBlock('wind-fan')).toBe('owned');
  // Cầm món khác thì chỉ có đòn thường.
  me.equip('wind-fan');
  expect(me.strike?.id).toBe('gale');
});

test('luyện hỏng hay bị ngắt thì mất nguyên liệu, còn phôi; Trúc Cơ chưa luyện được', () => {
  const failed = meet({ treasure: 'flying-sword' }).me;
  stock(failed);
  failed.startForge('flying-sword', () => 0.5);
  expect(temper(failed, 1)?.success).toBe(false);
  expect([failed.natal, failed.bag['flying-sword'], failed.bag['core-top']]).toEqual([undefined, 1, 0]);

  const hit = meet({ treasure: 'flying-sword' });
  stock(hit.me);
  hit.me.startForge('flying-sword', () => 0.5);
  hit.me.takeHit(1);
  expect(hit.run(0.1)).toEqual(['forge-spoiled']);
  expect([hit.me.forge, hit.me.natal, hit.me.dead]).toEqual([undefined, undefined, false]);

  const early = meet({ stage: 'truc-co-10', treasure: 'flying-sword' }).me;
  stock(early);
  expect(early.forgeBlock('flying-sword')).toBe('level');
});

test('thiền thì ôn dưỡng bản mệnh tới cấp 3 rồi thôi; nơi không có linh khí thì không được', () => {
  const { me, run } = meet({ treasure: 'flying-sword', natal: 3990 });
  expect([me.nurturing, me.meditate()]).toEqual([true, true]);
  expect(run(1)).toEqual(['natal-grown']);
  expect([natalLevel(me.natal!), me.meditating]).toEqual([2, true]);
  me.natal!.nurture = 11990;
  expect(run(1)).toEqual(['natal-grown']);
  expect([natalLevel(me.natal!), me.meditating, me.meditationBlock]).toEqual([3, true, undefined]);
  expect([me.nurturing, me.progress > 0]).toEqual([false, true]);
  expect(meet({ treasure: 'flying-sword', natal: 0, qi: 0 }).me.meditationBlock).toBe('no-qi');
});

test('Kiếm Vũ tự chia bóng kiếm cho yêu thú ở mọi phía, kể cả khi bay; cấp cao thì mạnh hơn', () => {
  for (const aloft of [false, true]) {
    const { me, combat, pack, run } = meet({ treasure: 'flying-sword', natal: 0, beasts: [['fiend', 90, 0], ['fiend', -90, 40]] });
    if (aloft) me.takeOff();
    run(0.6);
    expect(combat.useArt('strike')).toBeUndefined();
    expect(combat.shades).toHaveLength(5);
    run(1.4);
    expect(combat.shades).toHaveLength(0);
    const hit = me.attackPower * 1.5;
    expect(pack.map((b) => b.maxHealth - b.health)).toEqual([expect.closeTo(hit * 3, 3), expect.closeTo(hit * 2, 3)]);
  }
  const top = meet({ treasure: 'flying-sword', natal: 12000, beasts: [['fiend', 90, 0]] });
  top.combat.useArt('strike');
  expect([top.combat.shades.length, top.combat.shades[0].damage]).toEqual([7, expect.closeTo(top.me.attackPower * 1.5 * 1.5)]);
});

test('Long Quyển cuốn yêu thú đi theo và bào máu', () => {
  const { me, combat, pack, run } = meet({ treasure: 'wind-fan', natal: 0, beasts: [['fiend', 60, 10]] });
  combat.useArt('strike', { x: 1300, y: 1000 });
  run(3.9);
  expect(pack[0].x).toBeGreaterThan(1180);
  expect(me.health).toBe(me.maxHealth);
  run(0.2);
  expect(pack[0].maxHealth - pack[0].health).toBeGreaterThan(me.attackPower * 5);
  expect(combat.cyclone).toBeUndefined();
});

test('Thôn Yêu thu luôn con đã yếu, con còn khoẻ thì không', () => {
  const { combat, pack, run } = meet({ treasure: 'cloud-gourd', natal: 0, beasts: [['fiend', 70, 0], ['fiend', -60, 0]] });
  pack[0].hurt(450);
  combat.useArt('strike');
  run(1.5);
  expect([pack[0].down, pack[1].down]).toEqual([true, false]);
});
