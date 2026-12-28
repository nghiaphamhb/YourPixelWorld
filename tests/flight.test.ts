import { expect, test } from 'vitest';
import { Character, FLIGHT_HEIGHT } from '../src/sim/character.ts';
import { Combat } from '../src/sim/combat.ts';
import { stageById } from '../src/sim/cultivation.ts';
import { POOR_ROOT } from '../src/sim/origins.ts';
import { Cultivator, type CultivatorEvent } from '../src/sim/cultivator.ts';
import { Navigator } from '../src/sim/navigator.ts';
import { lockReason } from '../src/sim/skills.ts';
import { SpiritSense } from '../src/sim/spiritSense.ts';
import { techniqueById } from '../src/sim/techniques.ts';
import { TREASURES } from '../src/sim/treasures.ts';
import type { TreasureId } from '../src/sim/items.ts';

/** Đất ở hai bên, giữa là biển từ x = 1200 tới 2800. */
const dry = (x: number) => (x < 1200 || x >= 2800 ? 1 : 0);
const navigator = new Navigator(4000, 3200, (x) => dry(x));

function rider(id: TreasureId | undefined = 'flying-sword', stage = 'truc-co-1') {
  const body = new Character({ x: 1000, y: 1000 }, navigator, dry);
  const identity = { name: 'Thử', origin: 'Làng', age: 30, root: POOR_ROOT, stats: { bone: 10, wit: 10, soul: 10, agility: 10 } };
  const me = new Cultivator(identity, stageById(stage), body, new SpiritSense(stageById(stage)), () => ({ key: 'grassland', qi: 1 }));
  me.learn(techniqueById('xich-viem'));
  if (id) {
    me.take(id);
    me.equip(id);
  }
  return me;
}

function run(me: Cultivator, seconds: number): CultivatorEvent[] {
  const events: CultivatorEvent[] = [];
  for (let t = 0; t < seconds * 60; t++) events.push(...me.update(1 / 60).events);
  return events;
}

test('phải Trúc Cơ và có pháp bảo mới phi hành được', () => {
  expect(rider('flying-sword', 'luyen-khi-10').takeOff()).toBe('locked');
  const bare = rider(undefined);
  bare.bag['flying-sword'] = 0;
  expect(bare.equip('flying-sword')).toBe(false);
  expect(lockReason('fly', rider('wind-fan'))).toBeUndefined();
  const tired = rider();
  tired.mana = 5;
  expect(tired.takeOff()).toBe('mana');
});

test('cả ba pháp bảo Trúc Cơ đều bay thẳng qua biển, đúng tốc độ, rồi đáp xuống được', () => {
  for (const t of TREASURES.filter((t) => t.grade === 1)) {
    const me = rider(t.id);
    expect(me.takeOff()).toBeUndefined();
    expect(me.walkTo({ x: 3000, y: 1000 })).toEqual({ x: 3000, y: 1000 });
    run(me, 2);
    expect(me.body.x).toBeCloseTo(1000 + t.speed * 2, 0);
    expect([me.body.altitude, me.stealth]).toEqual([FLIGHT_HEIGHT, 0]);
    expect(me.mana).toBeCloseTo(me.maxMana - t.drain * 2, 1);
    run(me, 2000 / t.speed);
    me.land();
    run(me, 1);
    expect([me.flying, me.body.altitude, me.body.x]).toEqual([false, 0, 3000]);
  }
});

test('đáp giữa biển, hoặc cạn linh lực, thì tự bay tới bờ gần nhất', () => {
  for (const drained of [false, true]) {
    const me = rider();
    me.takeOff();
    me.walkTo({ x: 1500, y: 1000 });
    run(me, 3);
    if (drained) me.mana = 0.001;
    else me.land();
    const events = run(me, 0.1);
    expect(events.includes('flight-drained')).toBe(drained);
    // Còn linh lực thì đổi ý được, hết rồi thì không.
    if (drained) me.walkTo({ x: 2000, y: 1000 });
    run(me, 3);
    expect(me.flying).toBe(false);
    expect(dry(me.body.x)).toBe(1);
    expect(me.body.x).toBeGreaterThan(1150);
  }
});

test('trên không thì không đánh, thiền, đỡ, nhảy hay dùng kỹ năng được', () => {
  const me = rider();
  const combat = new Combat(me, () => []);
  me.takeOff();
  me.setGuard(true);
  expect([combat.attack(), me.meditate(), me.guarding, me.jump(), me.setHiding(true), combat.useArt('art1')]).toEqual([false, false, false, false, false, 'flying']);
  expect(me.flying).toBe(true);
  expect(me.equip('flying-sword')).toBe(false);
});
