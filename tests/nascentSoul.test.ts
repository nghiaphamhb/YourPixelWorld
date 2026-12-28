import { expect, test } from 'vitest';
import { Beast } from '../src/sim/beast.ts';
import { Character } from '../src/sim/character.ts';
import { Combat } from '../src/sim/combat.ts';
import { STAGES, stageById } from '../src/sim/cultivation.ts';
import { POOR_ROOT } from '../src/sim/origins.ts';
import { Cultivator, type CultivatorEvent } from '../src/sim/cultivator.ts';
import { Exploration } from '../src/sim/exploration.ts';
import { Navigator } from '../src/sim/navigator.ts';
import { Rover } from '../src/sim/rover.ts';
import { HUNTED_FROM, SIN, type RoverKind } from '../src/sim/rovers.ts';
import { applySave, readSave, writeSave } from '../src/sim/saveGame.ts';
import { BLINK, BLINK_LENGTH, BLINK_RETREAT, ESCAPE_SECONDS, LEAST_YEARS, REBIRTH_YEARS, SEIZE_SIN, SEIZE_SLIP, SOUL_RANGE, SOUL_SPEED } from '../src/sim/soul.ts';
import { SPECIES } from '../src/sim/species.ts';
import { SpiritSense } from '../src/sim/spiritSense.ts';
import { techniqueById } from '../src/sim/techniques.ts';
import { NURTURE_MARKS } from '../src/sim/treasures.ts';
import { Wilds } from '../src/sim/wilds.ts';

/** Lưới đường rộng bằng thế giới nên dựng lâu; cùng một dải tường thì dùng chung. */
const navigators = new Map<string, Navigator>();
function navigatorFor(wall: [number, number]): Navigator {
  const key = wall.join();
  if (!navigators.has(key)) navigators.set(key, new Navigator(32000, 20000, (x, _y, size) => (x + size > wall[0] && x < wall[1] ? 0 : 1)));
  return navigators.get(key)!;
}

/** Người ở (1000, 5000). Từ x = haven trở đi là linh địa; wall là dải không đứng được. */
function meet({ stage = 'nguyen-anh-1', age = 300, haven = 3000, wall = [0, 0], start = 1000, qi = 1 }: { stage?: string; age?: number; haven?: number; wall?: [number, number]; start?: number; qi?: number } = {}) {
  const cost = (x: number) => (x > wall[0] && x < wall[1] ? 0 : 1);
  const navigator = navigatorFor(wall);
  const body = new Character({ x: start, y: 5000 }, navigator, cost);
  const identity = { name: 'Thử', origin: 'Làng', age, root: POOR_ROOT, stats: { bone: 10, wit: 10, soul: 10, agility: 10 } };
  const ground = (x: number) => (x >= haven ? { key: 'spirit-land', qi: 4 } : { key: 'grassland', qi });
  const me = new Cultivator(identity, stageById(stage), body, new SpiritSense(stageById(stage)), ground);
  me.learn(techniqueById('xich-viem'));
  me.health = me.maxHealth;
  const run = (seconds: number) => {
    const events: CultivatorEvent[] = [];
    for (let t = 0; t < Math.round(seconds * 60); t++) events.push(...me.update(1 / 60).events);
    return events;
  };
  return { me, body, run };
}

test('xuất khiếu: nguyên anh bay xuyên mọi thứ, thân xác ngồi lại, không rời xa quá tầm', () => {
  const { me, body, run } = meet({ haven: Infinity, wall: [1100, 1300] });
  expect(me.project()).toBe(true);
  expect([body.sitting, me.eye === me.spirit]).toEqual([true, true]);
  const end = me.walkTo({ x: 9000, y: 5000 });
  expect(end.x).toBeCloseTo(1000 + SOUL_RANGE);
  run(1);
  expect(me.eye.x).toBeCloseTo(1000 + SOUL_SPEED, -1);
  expect([body.x, me.stealth]).toEqual([1000, 1]);
  me.stopMeditating();
  expect([me.spirit, me.eye === body, body.sitting]).toEqual([undefined, true, false]);
});

test('xuất khiếu tốn thần thức, cạn thì tự về; thân xác bị đánh cũng về ngay', () => {
  const { me, run } = meet();
  me.project();
  expect(run(20)).toEqual([]);
  expect(me.sense.energy).toBeLessThan(50);
  expect(run(14)).toEqual(['soul-drained']);
  expect([me.spirit, me.project()]).toEqual([undefined, false]);
  run(30);
  expect(me.project()).toBe(true);
  me.takeHit(10);
  expect(me.spirit).toBeUndefined();
  expect(run(0.1)).toEqual(['soul-startled']);
});

test('Kim Đan chưa xuất khiếu hay thuấn di được; đang bay hay luyện đan thì không xuất khiếu', () => {
  const core = meet({ stage: 'kim-dan-10' });
  expect(core.me.soulBlock).toBe('locked');
  expect(new Combat(core.me, () => []).useArt('blink')).toBe('locked');
  const { me } = meet();
  me.takeOff();
  expect([me.soulBlock, me.project()]).toEqual(['flying', false]);
});

test('nguyên anh ở ngoài thì thân xác không ra đòn, không đỡ được', () => {
  const { me } = meet();
  me.project();
  expect(new Combat(me, () => []).useArt('blink')).toBe('away');
  me.setGuard(true);
  expect([me.guarding, me.spirit !== undefined]).toEqual([false, true]);
});

test('bị giết thì thoát xác; tới linh địa kịp thì dựng lại thân xác, lùi về Kim Đan', () => {
  const { me, body, run } = meet({ age: 200 });
  me.takeHit(Infinity);
  expect(run(1 / 60)).toEqual(['soul-escaped']);
  expect([me.dead, me.fleeing, body.lying]).toEqual([true, true, true]);
  expect(me.haven!.x).toBeGreaterThanOrEqual(3000);
  expect(me.haven!.x).toBeLessThan(3100);
  me.walkTo(me.haven!);
  expect(run(10)).toEqual(['reborn']);
  expect([me.dead, me.fleeing, me.spirit, me.stage.id, body.lying]).toEqual([false, false, undefined, 'kim-dan-8', false]);
  expect(body.x).toBeGreaterThanOrEqual(3000);
  expect(me.age).toBeCloseTo(200 + REBIRTH_YEARS, 0);
});

test('già hơn thọ nguyên Kim Đan mà thoát xác thì vẫn còn ít năm để gỡ', () => {
  const { me, run } = meet({ age: 700 });
  me.takeHit(Infinity);
  run(1 / 60);
  me.walkTo(me.haven!);
  run(10);
  expect(me.dead).toBe(false);
  expect(me.lifespan - me.age).toBeCloseTo(LEAST_YEARS, 0);
});

test('không kịp tới linh địa thì chết hẳn; chết già hay chưa có nguyên anh cũng vậy', () => {
  const slow = meet();
  slow.me.takeHit(Infinity);
  expect(slow.run(ESCAPE_SECONDS + 1)).toEqual(['soul-escaped', 'died']);
  expect([slow.me.dead, slow.me.fleeing]).toEqual([true, false]);
  const old = meet({ age: 5000 });
  expect(old.run(0.1)).toEqual(['died']);
  const core = meet({ stage: 'kim-dan-10', age: 200 });
  core.me.takeHit(Infinity);
  expect(core.run(0.1)).toEqual(['died']);
});

test('đang xuất khiếu mà thân xác bị giết thì nguyên anh thoát từ chỗ thân xác', () => {
  const { me, run } = meet();
  me.project();
  me.walkTo({ x: 2900, y: 5000 });
  run(5);
  me.takeHit(Infinity);
  expect(run(1 / 60)).toEqual(['soul-escaped']);
  expect(me.eye.x).toBeCloseTo(1000);
});

test('tải lại trang giữa lúc thoát xác thì đồng hồ chạy tiếp, không thoát chết được', () => {
  const { me, run } = meet();
  const map = new Exploration(32000, 20000);
  me.takeHit(Infinity);
  me.update(1 / 60);
  me.walkTo({ x: 2000, y: 5000 });
  run(2);
  const save = readSave(writeSave(me, map, { slain: {}, picked: {}, trade: { year: 0, bought: {} } }));
  const again = meet();
  applySave(save, again.me, new Exploration(32000, 20000), () => true);
  expect([again.me.dead, again.me.fleeing]).toEqual([true, true]);
  expect(again.me.eye.x).toBeCloseTo(me.eye.x);
  expect(again.me.escapeLeft).toBeCloseTo(me.escapeLeft);
  expect(again.run(ESCAPE_SECONDS)).toEqual(['died']);
});

/** Một tu sĩ đứng cách người chơi chừng này. */
function passerby(kind: RoverKind, stage: string, away = 600) {
  const rank = kind === 'elder' ? Infinity : STAGES.indexOf(stageById(stage));
  const at = { x: 1000 + away, y: 5000 };
  return new Rover({ kind, name: 'Người lạ', look: 'trader', robe: 2, rank, level: 40 }, [at], 0, 1, { navigator: navigatorFor([0, 0]), costAt: () => 1, isCalm: () => false }, () => 0.5);
}
function slain(options: Parameters<typeof meet>[0] = {}) {
  const it = meet(options);
  it.me.takeHit(Infinity);
  it.run(1 / 60);
  return it;
}
/** Chờ tới lúc vạch nằm trong hay ngoài vùng vàng rồi bấm. */
function pressWhen(me: Cultivator, inside: boolean) {
  for (let i = 0; i < 300; i++) {
    const { heat, zone, width } = me.resistance!;
    if ((heat > zone && heat < zone + width) === inside) break;
    me.update(1 / 60);
  }
  me.wrest();
}

test('đoạt xá kẻ yếu hơn: chạm vào là chiếm được, mang tu vi, dáng vẻ và thương tích của nó, không già thêm', () => {
  const { me, body, run } = slain({ age: 200 });
  const host = passerby('merchant', 'kim-dan-9');
  host.health = host.maxHealth * 0.6;
  me.bag['mend-pill'] = 3;
  expect(me.pursue(host, () => 0.5)).toBeUndefined();
  expect(run(2)).toEqual(['possessed']);
  expect([me.dead, me.fleeing, me.stage.id, me.look, me.robe, me.possessed]).toEqual([false, false, 'kim-dan-9', 'trader', '2', true]);
  expect([body.x, body.lying, host.down, me.bag['mend-pill']]).toEqual([1600, false, true, 3]);
  expect(me.age).toBeCloseTo(200, 0);
  expect(me.health / me.maxHealth).toBeCloseTo(0.6, 1);
  expect(me.sin).toBeCloseTo(SIN.merchant + SEIZE_SIN, 0);
});

test('chiếm xác một tán tu là đủ bị truy sát', () => {
  const { me, run } = slain();
  me.pursue(passerby('drifter', 'nguyen-anh-1'), () => 0.5);
  run(3);
  expect(me.possessed).toBe(true);
  expect(me.sin).toBeGreaterThan(HUNTED_FROM);
});

test('đoạt xá kẻ mạnh hơn thì phải giằng co: trượt mất thời gian, trúng thì hơn bậc cũ', () => {
  const { me, run } = slain();
  const host = passerby('robber', 'nguyen-anh-4');
  me.pursue(host, () => 0.5);
  expect(run(2)).toEqual(['soul-resisted']);
  expect([me.fleeing, me.resistance !== undefined, host.dazed > 0]).toEqual([true, true, true]);
  pressWhen(me, false);
  const { escapeLeft } = me;
  expect(run(1 / 60)).toEqual(['soul-slipped']);
  expect(escapeLeft).toBeLessThan(ESCAPE_SECONDS - 1 - SEIZE_SLIP);
  pressWhen(me, true);
  expect(run(1 / 60)).toEqual(['possessed']);
  expect([me.stage.id, me.dead, me.sin]).toEqual(['nguyen-anh-4', false, 0]);
});

test('đoạt xá rồi thì bị giết là chết hẳn, tải lại trang cũng vậy', () => {
  const { me, run } = slain();
  me.pursue(passerby('drifter', 'nguyen-anh-1'), () => 0.5);
  run(2);
  const again = meet();
  applySave(readSave(writeSave(me, new Exploration(32000, 20000), { slain: {}, picked: {}, trade: { year: 0, bought: {} } })), again.me, new Exploration(32000, 20000), () => true);
  expect(again.me.possessed).toBe(true);
  for (const one of [{ me, run }, again]) {
    one.me.takeHit(Infinity);
    expect(one.run(0.1)).toEqual(['died']);
  }
});

test('không đoạt xá được khi còn sống, cũng không nhập được vào cao nhân; bay đi chỗ khác thì thôi nhắm', () => {
  const { me } = meet();
  me.project();
  expect(me.pursue(passerby('drifter', 'kim-dan-9'), () => 0.5)).toBe('not-fleeing');
  const gone = slain();
  expect(gone.me.pursue(passerby('elder', ''), () => 0.5)).toBe('too-strong');
  gone.me.pursue(passerby('drifter', 'kim-dan-9', 3000), () => 0.5);
  gone.me.walkTo({ x: 1000, y: 6000 });
  expect(gone.me.prey).toBeUndefined();
  expect(gone.run(ESCAPE_SECONDS + 1)).toEqual(['died']);
});

test('đang đuổi theo một người thì bay ngang linh địa không dừng; hết giờ ở linh địa thì vẫn dựng lại được thân xác', () => {
  const passing = slain({ haven: 1200 });
  passing.me.pursue(passerby('drifter', 'nguyen-anh-2', 900), () => 0.5);
  expect(passing.run(3)).toEqual(['soul-resisted']);
  expect(passing.run(ESCAPE_SECONDS)).toEqual(['reborn']);
  expect(passing.me.possessed).toBe(false);
});

test('thuấn di xuyên vật cản, tốn linh lực và phải chờ hồi; không hiện ra trong tường', () => {
  const { me, body } = meet({ wall: [1040, 1100] });
  const combat = new Combat(me, () => []);
  const { mana } = me;
  expect(combat.useArt('blink', { x: 2000, y: 5000 })).toBeUndefined();
  expect(body.x).toBeCloseTo(1000 + BLINK_LENGTH);
  expect(me.mana).toBe(mana - BLINK.mana);
  expect(combat.useArt('blink', { x: 2000, y: 5000 })).toBe('cooldown');
  const blocked = meet({ wall: [1010, 1010 + BLINK_LENGTH] });
  expect(new Combat(blocked.me, () => []).useArt('blink', { x: 2000, y: 5000 })).toBe('no-room');
  expect([blocked.body.x, blocked.me.mana]).toEqual([1000, blocked.me.maxMana]);
});

test('thuấn di mà không chỉ đâu thì chỉ lùi một quãng ngắn hơn', () => {
  const { me, body } = meet();
  expect(new Combat(me, () => []).useArt('blink')).toBeUndefined();
  expect(Math.abs(body.x - 1000)).toBeCloseTo(BLINK_RETREAT);
});

test('thuấn di được khi đang ngự không, ở trên cả chỗ không đứng được', () => {
  const { me, body, run } = meet({ wall: [1010, 1400] });
  me.takeOff();
  run(1);
  expect(new Combat(me, () => []).useArt('blink', { x: 2000, y: 5000 })).toBeUndefined();
  expect([me.flying, body.x]).toEqual([true, 1000 + BLINK_LENGTH]);
});

test('kết anh đòi bản mệnh cấp 3; đầy tu vi rồi vẫn ngồi ôn dưỡng tiếp được', () => {
  const { me, run } = meet({ stage: 'kim-dan-10', age: 100, haven: 0 });
  me.progress = me.stage.need!;
  expect(me.breakBlock).toBe('natal');
  me.natal = { id: 'flying-sword', nurture: NURTURE_MARKS[1] - 100 };
  expect([me.breakBlock, me.meditate()]).toEqual(['natal', true]);
  expect(run(8)).toEqual(['natal-grown', 'bottleneck']);
  expect(me.breakBlock).toBeUndefined();
  me.take('soul-pill');
  me.startBreak(true, () => 0.5);
  while (me.trial) {
    me.update(1 / 60);
    me.pushBreak(() => 0);
  }
  expect(run(0.1)).toEqual(['soul-formed']);
  expect([me.stage.id, me.lifespan]).toEqual(['nguyen-anh-1', 800 + (me.technique!.lifespan ?? 0)]);
});

test('Băng Giao ở vùng băng tuyết, không làm xê dịch tổ của loài khác, và đánh được người đang bay', () => {
  const others = SPECIES.filter((s) => s.id !== 'wyrm').flatMap((s) => s.habitats);
  const wyrm = SPECIES.find((s) => s.id === 'wyrm')!;
  expect(wyrm.habitats.some((h) => others.includes(h))).toBe(false);
  const wilds = new Wilds({ biomeAt: () => ({ key: 'ice' }), canStand: () => true, havens: [] });
  wilds.update({ x: 8000, y: 5000 }, 0, 4000);
  expect(wilds.beasts.length).toBeGreaterThan(5);
  expect(new Set(wilds.beasts.map((b) => b.species.id))).toEqual(new Set(['wyrm']));
  const beast = new Beast(wyrm, 'b', { x: 1000, y: 1000 }, 0, () => true);
  let blow;
  for (let t = 0; t < 600 && !blow; t++) blow = beast.update(1 / 60, { x: 1050, y: 1000, stealth: 1, aloft: true });
  expect(blow).toMatchObject({ sky: true, frost: true });
});
