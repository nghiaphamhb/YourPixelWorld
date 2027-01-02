import { expect, test } from 'vitest';
import { Character } from '../src/sim/character.ts';
import { Combat, type Blow, type Target } from '../src/sim/combat.ts';
import { stageById } from '../src/sim/cultivation.ts';
import { Cultivator } from '../src/sim/cultivator.ts';
import type { TreasureId } from '../src/sim/items.ts';
import { Navigator } from '../src/sim/navigator.ts';
import { POOR_ROOT } from '../src/sim/origins.ts';
import { SIDE_FLOOR, SIDE_NATAL, SIDE_RELICS } from '../src/sim/sideRelics.ts';
import { SpiritSense } from '../src/sim/spiritSense.ts';
import { techniqueById } from '../src/sim/techniques.ts';
import { FORGE, TREASURES } from '../src/sim/treasures.ts';

const open = new Navigator(4000, 3200, () => 1);
const ALL = TREASURES.map((t) => t.id);

/** Bia đứng yên, ghi lại từng đòn phải chịu; gài sẵn blow thì bước kế nó đánh người chơi. */
class Foe implements Target {
  readonly girth = 10;
  readonly height = 20;
  readonly maxHealth = 1e6;
  readonly lethal = true;
  readonly threat = 0;
  readonly alarm = 0;
  readonly bound = 0;
  readonly name = 'bia';
  down = false;
  mighty = false;
  health = 1e6;
  daze = 0;
  /** Tổng số giây nó đã sống, để biết có bị làm chậm không. */
  lived = 0;
  blow: Blow | undefined;
  readonly taken: number[] = [];
  x: number;
  y: number;
  constructor(x: number, y: number) {
    this.x = x;
    this.y = y;
  }
  hurt(damage: number) {
    this.taken.push(damage);
    this.health -= damage;
    return damage;
  }
  shove(dx: number, dy: number, daze: number) {
    this.x += dx;
    this.y += dy;
    this.daze = daze;
  }
  update(seconds: number): Blow | undefined {
    this.lived += seconds;
    const { blow } = this;
    this.blow = undefined;
    return blow;
  }
}

/** Một người cầm main, mang sides, đứng ở (1000, 1000) giữa các bia. */
function meet(main: TreasureId, sides: TreasureId[], { stage = 'nguyen-anh-5', spots = [[14, 0]] as [number, number][], natal }: { stage?: string; spots?: [number, number][]; natal?: { id: TreasureId; nurture: number } } = {}) {
  const body = new Character({ x: 1000, y: 1000 }, open, () => 1);
  const identity = { name: 'Thử', origin: 'Làng', age: 60, root: POOR_ROOT, stats: { bone: 10, wit: 10, soul: 10, agility: 10 } };
  const me = new Cultivator(identity, stageById(stage), body, new SpiritSense(stageById(stage)), () => ({ key: 'grassland', qi: 1 }));
  me.learn(techniqueById('truong-thanh'));
  for (const id of ALL) me.take(id);
  me.equip(main);
  me.natal = natal;
  me.health = me.maxHealth;
  me.mana = me.maxMana;
  const foes = spots.map(([dx, dy]) => new Foe(1000 + dx, 1000 + dy));
  const marked = new Set<Target>();
  const combat = new Combat(me, () => foes, (t) => marked.has(t));
  sides.forEach((id, slot) => expect(combat.setSide(slot, id)).toBeUndefined());
  const run = (seconds: number) => {
    for (let t = 0; t < Math.round(seconds * 60); t++) {
      me.update(1 / 60);
      combat.update(1 / 60);
    }
  };
  /** Sức những đòn vừa trúng, tính bằng nhát chém thường. */
  const cuts = (foe = foes[0]) => foe.taken.splice(0).map((d) => Math.round((d / me.attackPower) * 100) / 100);
  return { me, combat, foes, marked, run, cuts };
}
const kinds = (combat: Combat) => combat.effects.map((e) => e.kind);

test('số ô theo cảnh giới; món đang là chủ bảo, món chưa đủ cảnh giới và món không có trong túi thì không gắn được', () => {
  const { me, combat } = meet('flying-sword', [], { stage: 'truc-co-10' });
  expect([me.sideSlots, combat.setSide(0, 'wind-fan')]).toEqual([0, 'level']);
  me.setStage(stageById('kim-dan-1'));
  expect(me.sideSlots).toBe(1);
  expect([combat.setSide(0, 'flying-sword'), combat.setSide(0, 'moon-mirror'), combat.setSide(1, 'wind-fan')]).toEqual(['main', 'rank', 'level']);
  expect(me.sideWaiting).toBe(true);
  expect([combat.setSide(0, 'wind-fan'), me.activeSides, me.sideWaiting]).toEqual([undefined, ['wind-fan'], false]);
  me.setStage(stageById('nguyen-anh-1'));
  expect([me.sideSlots, me.sideWaiting]).toEqual([2, true]);
  me.bag['moon-mirror'] = 0;
  expect(combat.setSide(1, 'moon-mirror')).toBe('none');
});

test('gắn món đang ở ô kia thì hai ô đổi chỗ, gỡ ra thì ô trống; cầm một phụ bảo lên thì nó đổi chỗ với món đang cầm', () => {
  const { me, combat } = meet('flying-sword', ['wind-fan', 'bronze-bell']);
  combat.setSide(0, 'bronze-bell');
  expect(me.sides).toEqual(['bronze-bell', 'wind-fan']);
  combat.setSide(1);
  expect(me.sides).toEqual(['bronze-bell', undefined]);
  me.equip('bronze-bell');
  expect([me.treasure!.id, me.sides]).toEqual(['bronze-bell', ['flying-sword', undefined]]);
});

test('đang đánh nhau thì không đổi được phụ bảo, yên rồi thì được', () => {
  const { combat, foes, run } = meet('flying-sword', ['wind-fan']);
  foes[0].blow = { damage: 5 };
  run(0.1);
  expect(combat.setSide(0, 'bronze-bell')).toBe('fighting');
  run(10);
  expect(combat.setSide(0, 'bronze-bell')).toBeUndefined();
});

test('tái sinh về Kim Đan thì ô thứ hai tạm khoá, lên lại Nguyên Anh thì dùng tiếp', () => {
  const { me } = meet('flying-sword', ['moon-mirror', 'wind-fan']);
  me.setStage(stageById('kim-dan-8'));
  expect([me.sides, me.activeSides]).toEqual([['moon-mirror', 'wind-fan'], []]);
  me.setStage(stageById('nguyen-anh-1'));
  expect(me.activeSides).toEqual(['moon-mirror', 'wind-fan']);
});

test('dung luyện bản mệnh đang làm phụ bảo thì nó rời ô', () => {
  const { me } = meet('flying-sword', ['wind-fan'], { natal: { id: 'wind-fan', nurture: 0 } });
  FORGE.needs.forEach(({ item, count }) => (me.bag[item] = count));
  expect(me.startForge('thunder-flags', () => 0.5)).toBe(true);
  let done: ReturnType<Cultivator['temper']>;
  for (let n = 0; n < 3; n++) {
    const forge = me.forge!;
    for (let t = 0; t < 2000 && Math.abs(forge.heat - forge.zone - forge.width / 2) >= 0.03; t++) me.update(1 / 60);
    done = me.temper();
  }
  expect([done!.success, me.bag['wind-fan'], me.treasure!.id, me.sides]).toEqual([true, 0, 'thunder-flags', [undefined, undefined]]);
});

test('Phi Kiếm: chém trúng đủ 5 nhát thì một bóng kiếm bay tới, tốn linh lực', () => {
  const { me, combat, run, cuts } = meet('wind-fan', ['flying-sword']);
  combat.lock.hold(combat.targets[0]);
  for (let n = 0; n < 5; n++) {
    me.mana = me.maxMana;
    me.body.facingLeft = false;
    combat.attack();
    run(0.2);
    if (n === 4) expect(me.maxMana - me.mana).toBeGreaterThan(SIDE_RELICS['flying-sword'].mana - 1);
    run(0.5);
    expect(cuts()).toEqual(n < 4 ? [1] : [1, 1.2]);
  }
});

test('Phong Phiến: nhảy né được đòn thì quạt bật lại kẻ vừa đánh và mọi kẻ ở gần, rồi nghỉ', () => {
  const { me, combat, foes, run, cuts } = meet('flying-sword', ['wind-fan'], { spots: [[14, 0], [0, 40], [300, 0]] });
  const dodge = () => {
    combat.effects = [];
    me.jump();
    run(0.15);
    foes[0].blow = { damage: 5 };
    run(0.02);
  };
  dodge();
  expect(kinds(combat)).toContain('whirl');
  expect([cuts(foes[0]), cuts(foes[1]), cuts(foes[2])]).toEqual([[2], [0.5], []]);
  expect([foes[0].x, foes[1].y, foes[0].daze]).toEqual([1054, 1080, 0.6]);
  run(1.5);
  dodge();
  expect([kinds(combat).includes('dodged'), cuts(foes[0])]).toEqual([true, []]);
});

test('Vân Hồ Lô: hạ một kẻ hoặc đánh trúng 12 đòn thì hồi 5% linh lực', () => {
  const { me, combat, foes, run } = meet('flying-sword', ['cloud-gourd']);
  const gains: number[] = [];
  /** Linh lực tăng vọt thêm bao nhiêu trong lúc đánh, chưa kể phần tự hồi. */
  const sipped = (act: () => void) => {
    me.mana = 20;
    let most = 0;
    act();
    for (let t = 0; t < 42; t++) {
      const before = me.mana;
      run(1 / 60);
      most = Math.max(most, me.mana - before);
    }
    return most;
  };
  for (let n = 0; n < 12; n++) {
    me.body.facingLeft = false;
    gains.push(sipped(() => combat.attack()));
  }
  expect(gains.slice(0, 11).every((g) => g < 1)).toBe(true);
  expect(gains[11] / me.maxMana).toBeCloseTo(0.05, 2);
  foes[0].hurt = (damage) => ((foes[0].down = true), damage);
  expect(sipped(() => combat.attack()) / me.maxMana).toBeCloseTo(0.05, 2);
});

test('Trấn Sơn Ấn: giơ đỡ được đòn thì ấn nện xuống kẻ vừa đánh; đỡ vũng độc thì không', () => {
  const { me, combat, foes, run, cuts } = meet('flying-sword', ['mountain-seal']);
  me.setGuard(true);
  run(1);
  foes[0].blow = { damage: 5, seeps: true };
  run(1);
  expect(cuts()).toEqual([]);
  foes[0].blow = { damage: 5 };
  run(0.1);
  expect(combat.side.errands).toHaveLength(1);
  run(0.5);
  expect([cuts(), foes[0].daze]).toEqual([[2.2], 0.6]);
  foes[0].blow = { damage: 5 };
  run(1);
  expect(cuts()).toEqual([]);
});

test('Lôi Trận Kỳ: ra kỹ năng thì sét đánh xuống kẻ đang khoá', () => {
  const { me, combat, foes, run, cuts } = meet('flying-sword', ['thunder-flags'], { spots: [[30, 0], [90, 0]] });
  combat.lock.hold(foes[1]);
  me.health = me.maxHealth / 2;
  expect(me.loadout[0].id).toBe('heal');
  expect(combat.useArt('art1')).toBeUndefined();
  run(0.5);
  expect([cuts(foes[0]), cuts(foes[1]), kinds(combat).includes('lightning')]).toEqual([[], [2.5], true]);
});

test('Thanh Đồng Chung: đòn đầu không đỡ thì chuông nhận thay và dội lại; đòn sau và vũng độc thì vẫn mất máu', () => {
  const { me, combat, foes, run, cuts } = meet('flying-sword', ['bronze-bell']);
  const hit = (blow: Blow) => {
    me.health = me.maxHealth;
    foes[0].blow = blow;
    run(0.05);
    return me.health < me.maxHealth - 1;
  };
  expect([hit({ damage: 20, seeps: true }), cuts()]).toEqual([true, []]);
  expect([hit({ damage: 20, web: 2 }), cuts(), me.body.rooted]).toEqual([false, [1], 0]);
  expect(kinds(combat)).toContain('chime');
  expect([hit({ damage: 20 }), cuts()]).toEqual([true, []]);
  run(SIDE_RELICS['bronze-bell'].rest);
  me.mana = me.maxMana;
  expect(hit({ damage: 20 })).toBe(false);
});

test('Thất Tinh Kiếm Hạp: ra đòn phím 4 thì thêm hai thanh kiếm', () => {
  const { combat, foes, run, cuts } = meet('cloud-gourd', ['sword-casket'], { spots: [[40, 0]] });
  combat.lock.hold(foes[0]);
  expect(combat.useArt('strike')).toBeUndefined();
  expect(combat.side.errands).toHaveLength(2);
  run(1);
  expect(cuts().filter((c) => c === 2)).toHaveLength(2);
});

test('Giang Sơn Đồ: thuấn di để lại vệt mực 3 giây, kẻ đứng trong chậm lại và đau dần, boss thì chậm ít hơn', () => {
  const { me, combat, foes, run, cuts } = meet('flying-sword', ['river-scroll'], { spots: [[200, 0], [200, 20], [200, 300]] });
  foes[1].mighty = true;
  expect(combat.useArt('blink', { x: 1400, y: 1000 })).toBeUndefined();
  expect(me.body.x).toBeGreaterThan(1300);
  run(1);
  expect(foes[0].lived).toBeCloseTo(0.6);
  expect(foes[1].lived).toBeCloseTo(0.85);
  expect(foes[2].lived).toBeCloseTo(1);
  run(3);
  expect([cuts(foes[0]), cuts(foes[2]), combat.side.trail]).toEqual([[0.6, 0.6, 0.6], [], undefined]);
});

test('Minh Nguyệt Kính: quét thần thức thì kẻ bị quét chịu đòn nặng thêm 15% trong 8 giây', () => {
  const { me, combat, foes, marked, run, cuts } = meet('flying-sword', ['moon-mirror']);
  const swing = () => {
    me.body.facingLeft = false;
    combat.attack();
    run(0.7);
    return cuts();
  };
  expect(swing()).toEqual([1]);
  expect(me.scan()).toBeTruthy();
  run(0.1);
  expect(combat.side.light).toBeGreaterThan(7.8);
  // Sóng chưa tới nơi thì chưa có dấu.
  expect(swing()).toEqual([1]);
  marked.add(foes[0]);
  expect(swing()).toEqual([1.15]);
  run(8);
  expect(swing()).toEqual([1]);
});

test('linh lực xuống dưới mức giữ lại thì phụ bảo nghỉ, riêng hồ lô vẫn hồi', () => {
  const { me, foes, run, cuts } = meet('flying-sword', ['mountain-seal', 'bronze-bell']);
  me.mana = me.maxMana * SIDE_FLOOR - 1;
  foes[0].blow = { damage: 20 };
  const before = me.health;
  run(0.05);
  expect(me.health).toBeLessThan(before - 1);
  expect(cuts()).toEqual([]);
});

test('bản mệnh làm phụ bảo thì mạnh hơn theo cấp; thú hồn trong món phụ không có tác dụng', () => {
  for (const [level, nurture] of [[1, 0], [3, 1e6]] as const) {
    const { me, foes, run, cuts } = meet('flying-sword', ['mountain-seal'], { natal: { id: 'mountain-seal', nurture } });
    expect(me.sideNatal('mountain-seal')).toBe(level);
    const plain = me.measures;
    me.settings['mountain-seal'] = { souls: { hoa: 3, tho: 3 } };
    expect(me.measures).toEqual(plain);
    me.setGuard(true);
    run(1);
    foes[0].blow = { damage: 5 };
    run(0.6);
    expect(cuts()).toEqual([Math.round(2.2 * SIDE_NATAL[level - 1] * 100) / 100]);
  }
});

test('nơi cấm phụ bảo thì không món nào ra tay hay hiện ra; liễm tức và chết thì cũng thu lại', () => {
  const { me, combat, foes, run, cuts } = meet('flying-sword', ['mountain-seal', 'bronze-bell']);
  expect(combat.side.shown).toEqual(['mountain-seal', 'bronze-bell']);
  combat.side.barred = () => true;
  foes[0].blow = { damage: 20 };
  run(0.05);
  expect([me.health < me.maxHealth, cuts(), combat.side.shown]).toEqual([true, [], []]);
  combat.side.barred = () => false;
  me.setHiding(true);
  expect(combat.side.shown).toEqual([]);
});

test('cách chơi và giá của từng món viết đủ', () => {
  for (const id of ALL) {
    const { when, deed, mana, rest } = SIDE_RELICS[id];
    expect(when.length * deed.length, id).toBeGreaterThan(0);
    expect(deed.endsWith('.'), id).toBe(true);
    expect(mana <= 12 && rest <= 30, id).toBe(true);
  }
});
