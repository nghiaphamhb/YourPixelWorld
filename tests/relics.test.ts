import { expect, test } from 'vitest';
import { Beast } from '../src/sim/beast.ts';
import { Boss } from '../src/sim/boss.ts';
import { BOSSES, RELIC_CHANCE, rollRelic } from '../src/sim/bosses.ts';
import { Character } from '../src/sim/character.ts';
import { Combat, type Blow, type Target } from '../src/sim/combat.ts';
import { stageById } from '../src/sim/cultivation.ts';
import { Cultivator, type CultivatorEvent } from '../src/sim/cultivator.ts';
import { createBoss } from '../src/sim/dens.ts';
import type { TreasureId } from '../src/sim/items.ts';
import { Market, MERCHANTS } from '../src/sim/market.ts';
import { Navigator } from '../src/sim/navigator.ts';
import { POOR_ROOT } from '../src/sim/origins.ts';
import { lockReason } from '../src/sim/skills.ts';
import { SPECIES } from '../src/sim/species.ts';
import { SpiritSense } from '../src/sim/spiritSense.ts';
import { techniqueById } from '../src/sim/techniques.ts';
import { ALOFT_COST, CORE_WINGS, FORGE, natalLevel, TREASURES, treasureById } from '../src/sim/treasures.ts';

const navigator = new Navigator(4000, 3200, () => 1);
/** Bia thịt đứng yên, không chết; ghi lại lúc bị đẩy hay choáng. */
class Dummy implements Target {
  readonly girth = 10;
  readonly height = 20;
  readonly maxHealth = 1e6;
  readonly lethal: boolean = false;
  readonly threat = 0;
  readonly alarm = 0;
  readonly bound = 0;
  readonly down = false;
  readonly name = 'bia';
  health = 1e6;
  daze = 0;
  x: number;
  y: number;
  constructor(x: number, y: number) {
    this.x = x;
    this.y = y;
  }
  get lost() {
    return 1e6 - this.health;
  }
  hurt(damage: number) {
    this.health -= damage;
    return damage;
  }
  shove(dx: number, dy: number, daze: number) {
    this.x += dx;
    this.y += dy;
    this.daze = daze;
  }
  update(_seconds: number): Blow | undefined {
    return undefined;
  }
}

function meet(treasure: TreasureId, spots: [number, number][] = [], { stage = 'kim-dan-1', natal, qi = 4 }: { stage?: string; natal?: number; qi?: number } = {}) {
  const body = new Character({ x: 1000, y: 1000 }, navigator, () => 1);
  const identity = { name: 'Thử', origin: 'Làng', age: 60, root: POOR_ROOT, stats: { bone: 10, wit: 10, soul: 10, agility: 10 } };
  const me = new Cultivator(identity, stageById(stage), body, new SpiritSense(stageById(stage)), () => ({ key: 'grassland', qi }));
  me.learn(techniqueById('truong-thanh'));
  me.take(treasure);
  me.equip(treasure);
  if (natal !== undefined) me.natal = { id: treasure, nurture: natal };
  me.health = me.maxHealth;
  me.mana = me.maxMana;
  const targets: Target[] = spots.map(([dx, dy]) => new Dummy(1000 + dx, 1000 + dy));
  const combat = new Combat(me, () => targets);
  const run = (seconds: number) => {
    const events: CultivatorEvent[] = [];
    for (let t = 0; t < Math.round(seconds * 60); t++) {
      events.push(...me.update(1 / 60).events);
      combat.update(1 / 60);
    }
    return events;
  };
  return { me, combat, targets, dummies: targets as Dummy[], run };
}

test('món Kim Đan: Trúc Cơ không cầm được, chợ không bán; kết đan thì mua được', () => {
  const { me } = meet('mountain-seal', [], { stage: 'truc-co-10' });
  expect([me.treasure, me.outranked('mountain-seal'), me.outranked('wind-fan')]).toEqual([undefined, true, false]);
  const offer = MERCHANTS.flatMap((m) => m.sells).find((o) => o.item === 'bronze-bell')!;
  const market = new Market();
  me.stones = 2000;
  expect([market.buyBlock(me, offer), market.buy(me, offer)]).toEqual(['level', false]);
  me.setStage(stageById('kim-dan-1'));
  expect(market.buy(me, offer)).toBe(true);
  expect([me.stones, me.equip('bronze-bell'), lockReason('strike', me)]).toEqual([2000 - offer.price, true, undefined]);
  expect(market.buyBlock(me, offer)).toBe('owned');
});

test('món Kim Đan nào cũng mua được ở chợ, và có đúng một boss Kim Đan rơi nó', () => {
  const sold = MERCHANTS.flatMap((m) => m.sells).map((o) => o.item);
  for (const { id } of TREASURES.filter((t) => t.grade === 2)) {
    expect(sold).toContain(id);
    expect(BOSSES.filter((b) => b.relics?.includes(id))).toHaveLength(1);
  }
  const ape = BOSSES.find((b) => b.id === 'ape-king')!;
  expect(rollRelic(ape, {}, () => RELIC_CHANCE - 0.01)).toBe('mountain-seal');
  expect(rollRelic(ape, {}, () => RELIC_CHANCE)).toBeUndefined();
  expect(rollRelic(ape, { 'mountain-seal': 1 }, () => 0)).toBeUndefined();
  expect(rollRelic(BOSSES[0], {}, () => 0)).toBeUndefined();
});

test.each(['mountain-seal', 'thunder-flags', 'bronze-bell', 'sword-casket', 'river-scroll', 'moon-mirror'] as const)('cầm %s thì ngự không theo số của nó', (id) => {
  const { me, run } = meet(id, [], { stage: treasureById(id).grade === 3 ? 'nguyen-anh-1' : 'kim-dan-1' });
  const { speed, drain } = treasureById(id);
  me.takeOff();
  me.walkTo({ x: 3000, y: 1000 });
  run(2);
  expect(me.soaring).toBe(true);
  expect(me.body.x).toBeCloseTo(1000 + speed * 2, 0);
  expect(me.mana).toBeCloseTo(me.maxMana - drain * 2, 1);
});

test('đang bay mà ra đòn thì Trấn Sơn Ấn không tốn thêm linh lực, Lôi Trận Kỳ thì tốn thêm', () => {
  for (const [id, times] of [['mountain-seal', 1], ['thunder-flags', ALOFT_COST]] as const) {
    const { me, combat } = meet(id);
    me.takeOff();
    const before = me.mana;
    expect(combat.useArt('strike', { x: 1080, y: 1000 })).toBeUndefined();
    expect(before - me.mana).toBeCloseTo(me.strike!.mana * times, 5);
  }
});

test('Trấn Áp rơi sau 0,7 giây, chỉ đè thứ đứng trong vòng, làm choáng', () => {
  const { me, combat, dummies, run } = meet('mountain-seal', [[80, 0], [80, 50]]);
  combat.useArt('strike', { x: 1080, y: 1000 });
  run(0.65);
  expect(dummies[0].lost).toBe(0);
  run(0.1);
  expect(dummies[0].lost).toBeCloseTo(me.treasurePower * 7, 4);
  expect([dummies[0].daze > 0, dummies[1].lost]).toEqual([true, 0]);
  run(1.2);
  expect(combat.seal).toBeUndefined();
});

test('ngắm quá xa thì ấn và trận cờ rơi ở hết tầm', () => {
  const seal = meet('mountain-seal');
  seal.combat.useArt('strike', { x: 2000, y: 1000 });
  expect(seal.combat.seal!.x).toBeCloseTo(1170, 5);
  const flags = meet('thunder-flags');
  flags.combat.useArt('strike', { x: 1000, y: 100 });
  expect(flags.combat.array!.y).toBeCloseTo(830, 5);
});

test('Sơn Băng nện ba lần, nhích theo kẻ đang khoá', () => {
  const { combat, targets, dummies, run } = meet('mountain-seal', [[80, 0]], { natal: 0 });
  combat.lock.hold(targets[0]);
  combat.useArt('strike', { x: 1080, y: 1000 });
  run(0.75);
  const once = dummies[0].lost;
  dummies[0].x += 60;
  run(2);
  expect(dummies[0].lost).toBeCloseTo(once * 3, 3);
  expect(combat.seal!.x).toBeGreaterThan(1120);
});

test('Lôi Trận: sáu nhịp, mỗi nhịp một kẻ, kẻ đang khoá trước; ngoài trận thì yên', () => {
  const { me, combat, targets, dummies, run } = meet('thunder-flags', [[80, 0], [110, 0], [200, 0]]);
  combat.lock.hold(targets[1]);
  combat.useArt('strike', { x: 1080, y: 1000 });
  run(7);
  expect(dummies.map((d) => d.lost)).toEqual([0, expect.closeTo(me.treasurePower * 1.25 * 6, 3), 0]);
  expect(combat.array).toBeUndefined();
});

test('Vạn Lôi: tám nhịp, mỗi nhịp hai kẻ khác nhau', () => {
  const { dummies, combat, run } = meet('thunder-flags', [[80, 0], [110, 0], [80, 30]], { natal: 0 });
  combat.useArt('strike', { x: 1080, y: 1000 });
  run(9);
  const each = dummies[0].lost / 8;
  expect(each).toBeGreaterThan(0);
  expect(dummies.reduce((sum, d) => sum + d.lost, 0) / each).toBeCloseTo(16, 3);
});

/** Kẻ cứ mỗi giây ra một đòn trúng người. */
class Bully extends Dummy {
  private clock = 0;
  blow: Partial<Blow> = {};
  outcomes: string[] = [];
  onLanding(outcome: string) {
    this.outcomes.push(outcome);
  }
  override update(seconds: number): Blow | undefined {
    this.clock += seconds;
    if (this.clock < 0.5) return undefined;
    this.clock = 0;
    return { damage: 30, ...this.blow };
  }
}

test('Hộ Thân đỡ trọn ba đòn rồi vỡ và đẩy lùi; đòn thứ tư thì trúng', () => {
  const { me, combat, targets, run } = meet('bronze-bell');
  const bully = new Bully(1030, 1000);
  bully.blow = { web: 3, venom: 3 };
  targets.push(bully);
  combat.useArt('strike');
  const { health } = me;
  run(1.6);
  expect([me.health >= health, me.venom, me.body.rooted]).toEqual([true, 0, 0]);
  expect(bully.outcomes).toEqual(['guarded', 'guarded', 'guarded']);
  expect(combat.shell).toBeUndefined();
  expect([bully.x > 1060, bully.lost > 0]).toEqual([true, true]);
  run(0.6);
  expect(me.health).toBeLessThan(health);
});

test('chuông không cản vũng độc, và vũng độc không làm chuông nứt', () => {
  const { me, combat, targets, run } = meet('bronze-bell');
  const bully = new Bully(1030, 1000);
  bully.blow = { seeps: true };
  targets.push(bully);
  combat.useArt('strike');
  const { health } = me;
  run(0.6);
  expect(me.health).toBeLessThan(health);
  expect(combat.shell!.blocks).toBe(3);
});

test('chuông hết giờ thì cũng vỡ; chết thì mọi thứ đang bày ra biến mất', () => {
  const { me, combat, dummies, run } = meet('bronze-bell', [[30, 0]]);
  combat.useArt('strike');
  run(3.9);
  expect([combat.shell !== undefined, dummies[0].lost]).toEqual([true, 0]);
  run(0.2);
  expect([combat.shell, dummies[0].lost > 0]).toEqual([undefined, true]);
  const other = meet('thunder-flags');
  other.combat.useArt('strike');
  other.me.takeHit(1e9);
  other.run(0.1);
  expect(other.combat.array).toBeUndefined();
  expect(me.dead).toBe(false);
});

test('Hồng Chung ngân sóng mỗi giây', () => {
  const { me, combat, dummies, run } = meet('bronze-bell', [[40, 0], [120, 0]], { natal: 0 });
  combat.useArt('strike');
  run(3.1);
  expect(dummies[0].lost).toBeGreaterThan(me.attackPower * 2);
  expect(dummies[1].lost).toBe(0);
});

test('boss bị ấn đè thì mất máu mà không choáng', () => {
  const { combat, targets, run } = meet('mountain-seal');
  const boss: Boss = createBoss(BOSSES.find((b) => b.id === 'ape-king')!, { x: 1080, y: 1000 }, () => true);
  targets.push(boss);
  combat.useArt('strike', { x: 1080, y: 1000 });
  run(0.75);
  expect(boss.health).toBeLessThan(boss.maxHealth);
  expect(boss.dazed).toBeFalsy();
});

/** Thêm lửa ba lần, trúng hết hoặc trượt hết. */
function temper(me: Cultivator, good: boolean) {
  for (let n = 0; n < 3; n++) {
    const forge = me.forge!;
    for (let t = 0; t < 2000; t++) {
      if (good ? Math.abs(forge.heat - forge.zone - forge.width / 2) < 0.03 : forge.heat < forge.zone - 0.05) break;
      me.update(1 / 60);
    }
    const done = me.temper();
    if (done) return done;
  }
  return undefined;
}

test('dung luyện: giữ cấp ôn dưỡng, món cũ tan; hỏng thì cả hai còn; không lùi hay đổi ngang được', () => {
  const { me } = meet('flying-sword', [], { natal: 5000 });
  const level = natalLevel(me.natal!);
  const stock = () => FORGE.needs.forEach(({ item, count }) => (me.bag[item] = count));
  me.take('wind-fan');
  me.take('thunder-flags');
  stock();
  expect([me.forgeBlock('wind-fan'), me.forgeBlock('bronze-bell'), me.forgeBlock('thunder-flags')]).toEqual(['owned', 'base', undefined]);

  expect(me.startForge('thunder-flags', () => 0.5)).toBe(true);
  expect(temper(me, false)!.success).toBe(false);
  expect([me.natal!.id, me.bag['flying-sword'], me.bag['thunder-flags']]).toEqual(['flying-sword', 1, 1]);

  stock();
  me.health = me.maxHealth;
  me.startForge('thunder-flags', () => 0.5);
  expect(temper(me, true)!.success).toBe(true);
  expect(me.natal!.id).toBe('thunder-flags');
  expect(natalLevel(me.natal!)).toBe(level);
  expect([me.bag['flying-sword'], me.treasure!.id, me.strike!.id]).toEqual([0, 'thunder-flags', 'thunder-storm']);
  me.take('mountain-seal');
  stock();
  expect(me.forgeBlock('mountain-seal')).toBe('owned');
});

test('yêu thú thật bị ấn đè thì choáng, bị chuông vỡ thì văng ra', () => {
  const bear = SPECIES.find((s) => s.id === 'bear')!;
  const { combat, targets, run } = meet('bronze-bell');
  const beast = new Beast({ ...bear, health: 1e6 }, 'gau', { x: 1040, y: 1000 }, 0, () => true);
  targets.push(beast);
  combat.useArt('strike');
  run(4.1);
  expect(Math.hypot(beast.x - 1000, beast.y - 1000)).toBeGreaterThan(60);
  expect(beast.dazed).toBeTruthy();
});

/** Chạy tới khi điều kiện đúng, quá lâu thì thôi. */
function until(run: (seconds: number) => unknown, done: () => boolean, most = 30) {
  for (let t = 0; t < most && !done(); t += 1 / 60) run(1 / 60);
}
const soul = { stage: 'nguyen-anh-5' };

test('món Nguyên Anh: Kim Đan không cầm, không dung luyện được; chợ bán khi có nguyên anh; Yêu Hoàng rơi món còn thiếu', () => {
  const ids = TREASURES.filter((t) => t.grade === 3).map((t) => t.id);
  const sells = MERCHANTS.flatMap((m) => m.sells);
  const market = new Market();
  const { me } = meet('mountain-seal', [], { stage: 'kim-dan-10', natal: 5000 });
  me.stones = 1e5;
  for (const id of ids) {
    me.take(id);
    expect([me.equip(id), me.forgeBlock(id), me.canForge(id)]).toEqual([false, 'rank', false]);
    me.bag[id] = 0;
    expect(market.buyBlock(me, sells.find((o) => o.item === id)!)).toBe('level');
  }
  me.setStage(stageById('nguyen-anh-1'));
  for (const id of ids) {
    expect(market.buy(me, sells.find((o) => o.item === id)!)).toBe(true);
    expect([me.canForge(id), me.equip(id), lockReason('strike', me)]).toEqual([true, true, undefined]);
  }
  const emperor = BOSSES.find((b) => b.id === 'beast-emperor')!;
  expect(emperor.relics).toEqual(ids);
  expect(rollRelic(emperor, { [ids[0]]: 1, [ids[2]]: 1 }, () => 0)).toBe(ids[1]);
  expect(rollRelic(emperor, me.bag, () => 0)).toBeUndefined();
});

test('dung luyện bản mệnh Kim Đan lên Nguyên Anh', () => {
  const { me } = meet('bronze-bell', [], { ...soul, natal: 5000 });
  me.take('moon-mirror');
  FORGE.needs.forEach(({ item, count }) => (me.bag[item] = count));
  expect(me.startForge('moon-mirror', () => 0.5)).toBe(true);
  expect(temper(me, true)!.success).toBe(true);
  expect([me.natal!.id, me.strike!.id, me.bag['bronze-bell']]).toEqual(['moon-mirror', 'moon-glory', 0]);
});

test('tái sinh về Kim Đan thì món Nguyên Anh rời tay, vẫn ở trong túi, ngự không như tay không', () => {
  const { me, run } = meet('sword-casket', [], { ...soul, natal: 100, qi: 9 });
  expect(lockReason('strike', me)).toBeUndefined();
  me.takeHit(1e9);
  expect(run(1)).toContain('reborn');
  expect([me.stage.id, me.treasure, me.bag['sword-casket'], me.natal!.id]).toEqual(['kim-dan-8', undefined, 1, 'sword-casket']);
  expect(lockReason('strike', me)).toContain('Túi đồ');
  me.mana = me.maxMana;
  me.takeOff();
  const { x } = me.body;
  me.walkTo({ x: 3000, y: me.body.y });
  run(1);
  expect(me.body.x - x).toBeCloseTo(CORE_WINGS.speed, 0);
});

test('Thất Tinh: mỗi nhát chém phóng một kiếm, đủ bảy thì kiếm sao giáng xuống cả vùng', () => {
  const { me, combat, dummies, run } = meet('sword-casket', [[24, 0], [50, 20], [160, 0]], soul);
  combat.useArt('strike');
  combat.attack();
  expect(combat.casket!.shots).toHaveLength(0);
  run(1.4);
  until(run, () => (combat.attack(), combat.casket!.shots.length === 7));
  const before = dummies.map((d) => d.lost);
  expect(before[1]).toBe(0);
  until(run, () => !combat.casket);
  expect(dummies[1].lost).toBeGreaterThan(me.treasurePower * 6);
  expect(dummies[0].lost - before[0]).toBeGreaterThan(me.treasurePower * 6);
  expect(dummies[2].lost).toBe(0);
});

test('Thất Tinh: chém dở dang thì hết giờ kiếm tan, không có đòn kết; không có ai thì giữ kiếm lại', () => {
  const { combat, dummies, run } = meet('sword-casket', [[500, 0]], soul);
  combat.useArt('strike');
  run(1.4);
  combat.attack();
  expect(combat.casket!.shots).toHaveLength(0);
  run(12.6);
  expect([combat.casket, dummies[0].lost]).toEqual([undefined, 0]);
});

test('đang ngự không thì kiếm tự phóng; Cửu Tinh có chín kiếm', () => {
  const { me, combat, dummies, run } = meet('sword-casket', [[60, 0]], { ...soul, natal: 0 });
  me.takeOff();
  combat.useArt('strike');
  expect(combat.casket!.count).toBe(9);
  run(9);
  expect(combat.casket).toBeUndefined();
  expect(dummies[0].lost).toBeGreaterThan(me.attackPower * 9);
});

/** Bia đếm xem thời gian của nó trôi bao nhiêu. */
class Clock extends Dummy {
  readonly mighty: boolean;
  passed = 0;
  constructor(x: number, y: number, mighty = false) {
    super(x, y);
    this.mighty = mighty;
  }
  override update(seconds: number): Blow | undefined {
    this.passed += seconds;
    return undefined;
  }
}

test('Khai Đồ: trong tranh thì chậm và bị cắn, boss chậm nhẹ hơn, ngoài tranh thì yên; cuối cùng đóng triện', () => {
  const { me, combat, targets, run } = meet('river-scroll', [], soul);
  const [inside, boss, outside] = [new Clock(1100, 1000), new Clock(1120, 1030, true), new Clock(1100, 1200)];
  targets.push(inside, boss, outside);
  combat.useArt('strike', { x: 1100, y: 1000 });
  run(0.65);
  const start = inside.passed;
  run(5.8);
  expect(inside.passed - start).toBeLessThan(5.8 * 0.5);
  expect(boss.passed).toBeGreaterThan(inside.passed * 1.5);
  expect(boss.passed).toBeLessThan(outside.passed);
  const bitten = inside.lost;
  expect(bitten).toBeGreaterThan(me.treasurePower * 4);
  run(0.4);
  expect(inside.lost - bitten).toBeGreaterThan(me.treasurePower * 4);
  expect([inside.daze > 0, outside.lost]).toEqual([true, 0]);
  run(1.3);
  expect(combat.painting).toBeUndefined();
});

test('đánh kẻ trong tranh thì hiện ra ngay cạnh nó; kẻ ngoài tranh thì phải đi bộ tới', () => {
  const { me, combat, targets, run } = meet('river-scroll', [[120, 0], [120, 200]], soul);
  combat.useArt('strike', { x: 1120, y: 1000 });
  run(1);
  combat.lock.hold(targets[1]);
  combat.press();
  expect(me.body.x).toBeLessThan(1010);
  combat.lock.hold(targets[0]);
  combat.press();
  expect(Math.abs(me.body.x - targets[0].x)).toBeLessThan(40);
  expect(combat.painting!.flits).toHaveLength(1);
});

test('Chiếu Nguyệt: sáng rọi theo con trỏ, trúng mọi thứ trên đường, chỗ khác thì yên', () => {
  const { me, combat, dummies, run } = meet('moon-mirror', [[70, 0], [140, 0], [0, 110], [260, 0]], soul);
  combat.aim = { x: 1140, y: 1000 };
  combat.useArt('strike', { x: 1140, y: 1000 });
  run(2);
  expect([dummies[1].lost > 0, dummies[2].lost, dummies[3].lost]).toEqual([true, 0, 0]);
  combat.aim = { x: 1000, y: 1110 };
  run(1);
  const passed = dummies[1].lost;
  expect(dummies[2].lost).toBeGreaterThan(0);
  run(1);
  expect(dummies[1].lost).toBe(passed);
  // Chỉ xa mấy thì cũng chỉ rọi tới hết tầm.
  combat.aim = { x: 3000, y: 1000 };
  run(1);
  expect(combat.beam!.x).toBeLessThan(1000 + combat.beam!.reach + 1);
  run(2);
  expect([combat.beam, me.body.x]).toEqual([undefined, 1000]);
});

test('gương tắt ngay khi bước đi, chém, đỡ hay nhảy; đứng yên thì chiếu tới hết giờ', () => {
  const moves: ((it: ReturnType<typeof meet>) => unknown)[] = [
    ({ me }) => me.walkTo({ x: 1100, y: 1000 }),
    ({ combat }) => combat.attack(),
    ({ me }) => me.setGuard(true),
    ({ me }) => me.jump(),
  ];
  for (const move of moves) {
    const it = meet('moon-mirror', [[60, 0]], soul);
    it.combat.useArt('strike', { x: 1060, y: 1000 });
    it.run(1.5);
    expect(it.combat.shining).toBe(true);
    move(it);
    it.run(0.1);
    expect(it.combat.shining).toBe(false);
    expect(it.combat.cooldowns.strike).toBeLessThan(it.me.strike!.cooldown * 0.5);
  }
  const still = meet('moon-mirror', [[60, 0]], soul);
  still.combat.useArt('strike', { x: 1060, y: 1000 });
  still.run(5.5);
  expect(still.combat.shining).toBe(true);
});

test('đang đi mà ấn thì dừng lại chiếu; đang ngự không cũng chiếu được', () => {
  const walking = meet('moon-mirror', [], soul);
  walking.me.walkTo({ x: 1400, y: 1000 });
  walking.run(0.5);
  walking.combat.useArt('strike', { x: 1200, y: 1000 });
  walking.run(1);
  expect(walking.combat.shining).toBe(true);
  const flying = meet('moon-mirror', [[80, 0]], soul);
  flying.me.takeOff();
  flying.run(1);
  flying.combat.useArt('strike', { x: 1080, y: 990 });
  flying.run(2);
  expect(flying.combat.shining).toBe(true);
  expect(flying.dummies[0].lost).toBeGreaterThan(0);
});

test('ánh trăng làm tan ảo ảnh của Huyễn Hồ', () => {
  const fox = SPECIES.find((s) => s.id === 'fox')!;
  const { combat, targets, run } = meet('moon-mirror', [], soul);
  const master = new Beast(fox, 'cao', { x: 1300, y: 1000 }, 0, () => true);
  const shade = new Beast(fox, 'bong', { x: 1080, y: 1000 }, 0, () => true, false, master);
  expect([shade.phantom, master.phantom]).toEqual([true, false]);
  targets.push(shade);
  combat.useArt('strike', { x: 1080, y: 990 });
  run(1.5);
  expect(shade.down).toBe(true);
});
