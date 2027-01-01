import { expect, test } from 'vitest';
import { Beast } from '../src/sim/beast.ts';
import { Character } from '../src/sim/character.ts';
import { Combat, RECOIL_SECONDS, type Blow, type Target } from '../src/sim/combat.ts';
import { stageById } from '../src/sim/cultivation.ts';
import { Cultivator } from '../src/sim/cultivator.ts';
import { Navigator } from '../src/sim/navigator.ts';
import { POOR_ROOT } from '../src/sim/origins.ts';
import { lockReason, manaCost, moveOf } from '../src/sim/skills.ts';
import { SPECIES } from '../src/sim/species.ts';
import { SpiritSense } from '../src/sim/spiritSense.ts';
import { SCRIPTURES, scriptureById, TECHNIQUES, techniqueById } from '../src/sim/techniques.ts';
import { TrainingDummy } from '../src/sim/trainingDummy.ts';

const STEP = 1 / 60;

/** Kẻ địch đứng yên, đánh đúng lúc được bảo; dịch chuyển và choáng thì ghi lại. */
class Foe implements Target {
  name = 'Thử';
  health = 1e6;
  maxHealth = 1e6;
  lethal = true;
  down = false;
  girth = 6;
  height = 14;
  threat = 0;
  alarm = 0;
  bound = 0;
  dazed = 0;
  next: Blow | undefined;
  x: number;
  y: number;
  constructor(x: number, y = 1000) {
    this.x = x;
    this.y = y;
  }
  get lost() {
    return this.maxHealth - this.health;
  }
  hurt(amount: number) {
    this.health -= amount;
    return amount;
  }
  shove(dx: number, dy: number, daze: number) {
    this.x += dx;
    this.y += dy;
    this.dazed = Math.max(this.dazed, daze);
  }
  update() {
    const blow = this.next;
    this.next = undefined;
    return blow;
  }
}

function arena(scripture?: string, spots: [number, number][] = [[1030, 1000]], { stage = 'truc-co-5', wall = Infinity } = {}) {
  const open = (x: number) => (x >= wall && x < wall + 20 ? 0 : 1);
  const body = new Character({ x: 1000, y: 1000 }, new Navigator(4000, 3200, () => 1), open);
  const me = new Cultivator({ name: 'Thử', origin: 'Làng', age: 30, root: POOR_ROOT, stats: { bone: 10, wit: 10, soul: 10, agility: 10 } }, stageById(stage), body, new SpiritSense(stageById(stage)), () => ({ key: 'grassland', qi: 1 }));
  me.learn(techniqueById('xich-viem'));
  const foes = spots.map(([x, y]) => new Foe(x, y));
  /** Những kẻ coi như đã bị thần thức quét trúng. */
  const marked = new Set<Target>();
  const combat = new Combat(me, () => foes, (t) => marked.has(t));
  if (scripture) {
    // Thiên Kim Đan thì đọc thẳng, không cần thiên Trúc Cơ, để đo riêng từng thiên.
    expect(me.study(scriptureById(scripture))).toBe(true);
    expect(me.assign(0, scriptureById(scripture).art.id)).toBe(true);
    me.health = me.maxHealth;
  }
  const run = (seconds: number, each = () => {}) => {
    for (let t = 0; t < Math.round(seconds / STEP); t++) {
      each();
      me.update(STEP);
      combat.update(STEP);
    }
  };
  return { me, body, foes, foe: foes[0], combat, run, marked };
}

test('mỗi cảnh giới có ba thiên, mã và kỹ năng không trùng nhau', () => {
  for (const grade of [1, 2, 3] as const) expect(SCRIPTURES.filter((s) => s.grade === grade)).toHaveLength(3);
  const arts = [...TECHNIQUES.flatMap((t) => t.arts), ...SCRIPTURES.map((s) => s.art)].map((a) => a.id);
  expect(new Set(arts).size).toBe(arts.length);
  expect(new Set(SCRIPTURES.map((s) => s.id)).size).toBe(SCRIPTURES.length);
});

test('chưa Trúc Cơ thì không đọc được; đọc một thiên rồi là thôi, khí huyết giữ nguyên phần đang có', () => {
  const young = arena(undefined, [], { stage: 'luyen-khi-10' }).me;
  expect([young.unread, young.study(SCRIPTURES[0])]).toEqual([undefined, false]);
  const { me } = arena(undefined, []);
  expect(me.unread).toBe(1);
  me.health = me.maxHealth / 2;
  const before = me.maxHealth;
  expect(me.study(scriptureById('du-van'))).toBe(true);
  expect(me.maxHealth / before).toBeCloseTo(0.9, 1);
  expect(me.health / me.maxHealth).toBeCloseTo(0.5);
  expect([me.unread, me.study(scriptureById('ban-thach')), me.scriptures.length]).toEqual([undefined, false, 1]);
});

test('gắn kỹ năng mới vào phím thì kỹ năng cũ rời ra; gắn thứ đang có thì hai phím đổi chỗ', () => {
  const { me } = arena(undefined, []);
  expect(me.assign(0, 'flurry')).toBe(false);
  me.study(scriptureById('liet-phong'));
  expect(me.loadout.map((a) => a.id)).toEqual(['firebolt', 'flames', 'blast']);
  expect(me.assign(1, 'flurry')).toBe(true);
  expect(me.loadout.map((a) => a.id)).toEqual(['firebolt', 'flurry', 'blast']);
  expect(me.assign(0, 'flurry')).toBe(true);
  expect(me.loadout.map((a) => a.id)).toEqual(['flurry', 'firebolt', 'blast']);
  expect(moveOf('art1', me)?.name).toBe('Liên Trảm');
  expect(me.arts).toHaveLength(4);
});

test('đang đánh nhau hoặc kỹ năng chưa hồi thì không đổi được phím', () => {
  const { me, combat, run } = arena('liet-phong');
  combat.useArt('art1');
  run(1);
  expect(combat.assign(0, 'firebolt')).toBe('fighting');
  run(5.5);
  expect(combat.cooldowns.art1).toBeGreaterThan(0);
  expect(combat.assign(0, 'firebolt')).toBe('cooldown');
  expect(combat.assign(1, 'flurry')).toBe('cooldown');
  run(4);
  expect([combat.assign(0, 'firebolt'), me.loadout[0].id]).toEqual([undefined, 'firebolt']);
});

test('lùi xuống dưới Trúc Cơ thì thiên đã đọc tạm khoá, trở lại thì dùng tiếp', () => {
  const { me } = arena('du-van', []);
  me.setStage(stageById('luyen-khi-8'));
  expect(lockReason('art1', me)).toContain('Trúc Cơ');
  expect([me.riposte, me.unread]).toEqual([1, undefined]);
  me.setStage(stageById('truc-co-1'));
  expect([lockReason('art1', me), me.riposte]).toEqual([undefined, 1.5]);
});

test('Liệt Phong: một nhát trúng mọi kẻ trước mặt, không đụng kẻ sau lưng; đỡ thì chịu nhiều hơn', () => {
  const spots: [number, number][] = [[1020, 1000], [1026, 1006], [980, 1000]];
  const struck = (scripture?: string) => {
    const { combat, foes, run } = arena(scripture, spots);
    combat.attack();
    run(0.3);
    return foes.map((f) => f.lost > 0);
  };
  expect(struck()).toEqual([true, false, false]);
  expect(struck('liet-phong')).toEqual([true, true, false]);
  const pain = (scripture?: string) => {
    const { me, foe, run } = arena(scripture);
    me.setGuard(true);
    run(1);
    foe.next = { damage: 50 };
    const before = me.health;
    run(STEP);
    return before - me.health;
  };
  expect(pain()).toBeCloseTo(15, 0);
  expect(pain('liet-phong')).toBeCloseTo(20, 0);
});

test('Liên Trảm chém ba nhát và áp sát kẻ đang lùi; bước đi giữa chừng là thôi', () => {
  const a = arena('liet-phong');
  expect(a.combat.useArt('art1')).toBeUndefined();
  a.run(1, () => (a.foe.x += 0.8));
  expect(a.foe.lost / a.me.attackPower).toBeCloseTo(4.5);
  expect(a.body.x).toBeGreaterThan(1005);
  const b = arena('liet-phong');
  b.combat.useArt('art1');
  b.run(0.1);
  b.me.walkTo({ x: 900, y: 1000 });
  b.run(1);
  expect(b.foe.lost / b.me.attackPower).toBeCloseTo(1.5);
  expect(b.combat.flurry).toBeUndefined();
});

test('Liên Trảm từ xa thì bước tới rồi mới chém và mới tốn linh lực; không xuyên tường', () => {
  const far = arena('liet-phong', [[1075, 1000]]);
  expect(far.combat.useArt('art1')).toBeUndefined();
  expect(far.me.mana).toBe(far.me.maxMana);
  far.run(2.5);
  expect(far.foe.lost / far.me.attackPower).toBeCloseTo(4.5);
  expect(far.me.mana).toBeLessThan(far.me.maxMana);
  const blocked = arena('liet-phong', [], { wall: 1010 });
  blocked.combat.useArt('art1');
  blocked.run(1);
  expect(blocked.body.x).toBeLessThan(1010);
});

test('Bàn Thạch: đỡ đúng lúc thì không mất máu và kẻ đánh choáng; đỡ sớm, nhấp liên tục hay vũng độc thì không', () => {
  const hit = (wait: number, blow: Blow = { damage: 50, venom: 3, web: 2 }, before = (_: ReturnType<typeof arena>) => {}) => {
    const a = arena('ban-thach');
    before(a);
    a.me.setGuard(true);
    a.run(wait);
    a.foe.next = blow;
    const { health } = a.me;
    a.run(STEP);
    return { lost: Math.round(health - a.me.health), dazed: a.foe.dazed, venom: a.me.venom };
  };
  expect(hit(0.1)).toEqual({ lost: 0, dazed: 1, venom: 0 });
  expect(hit(0.6)).toEqual({ lost: 15, dazed: 0, venom: 0 });
  expect(hit(0.1, { damage: 50, seeps: true }).lost).toBeGreaterThan(0);
  const mashing = hit(0.1, undefined, (a) => {
    a.me.setGuard(true);
    a.run(0.3);
    a.me.setGuard(false);
    a.run(0.1);
  });
  expect(mashing).toMatchObject({ lost: 15, dazed: 0 });
});

test('Phản Chấn tích đòn rồi dội ra quanh người, có mức cao nhất; không đòn nào thì vẫn dội nhẹ', () => {
  const burst = (damage: number) => {
    const a = arena('ban-thach', [[1040, 1000], [1200, 1000]]);
    a.combat.useArt('art1');
    if (damage) a.foe.next = { damage };
    a.run(RECOIL_SECONDS - 0.1);
    expect(a.foe.lost).toBe(0);
    a.run(0.2);
    expect(a.foes[1].lost).toBe(0);
    expect(a.foe.x).toBeGreaterThan(1040);
    return a.foe.lost / a.me.attackPower;
  };
  expect(burst(0)).toBeCloseTo(1);
  const some = burst(40);
  expect(some).toBeGreaterThan(1.5);
  expect(some).toBeLessThan(6);
  expect(burst(200)).toBeCloseTo(6);
});

test('Du Vân: né được đòn thì nhát trúng kế tiếp mạnh gấp rưỡi, chém hụt không mất, chỉ một lần', () => {
  const { me, body, foe, combat, run } = arena('du-van');
  me.jump();
  run(0.2);
  foe.next = { damage: 50 };
  run(STEP);
  expect([me.health, combat.riposte > 0]).toEqual([me.maxHealth, true]);
  run(0.3);
  body.facingLeft = true;
  combat.attack();
  run(0.6);
  expect(foe.lost).toBe(0);
  body.facingLeft = false;
  combat.attack();
  run(0.6);
  expect(foe.lost / me.attackPower).toBeCloseTo(1.5);
  combat.attack();
  run(0.6);
  expect(foe.lost / me.attackPower).toBeCloseTo(2.5);
});

test('Vân Tung nhảy qua đầu kẻ đang khoá, né đòn giữa đường, đáp sau lưng rồi chém', () => {
  const a = arena('du-van', [[1030, 1000], [1400, 1000]]);
  a.combat.lock.hold(a.foe);
  expect(a.combat.useArt('art1')).toBeUndefined();
  a.run(0.1);
  expect(a.body.lift).toBeGreaterThan(5);
  a.foe.next = { damage: 50 };
  a.run(0.5);
  expect(a.me.health).toBe(a.me.maxHealth);
  expect([a.body.x > 1030, a.body.facingLeft]).toEqual([true, true]);
  expect(a.foe.lost / a.me.attackPower).toBeCloseTo(3);
  expect([a.body.lift, a.body.dashing]).toEqual([0, false]);
  const free = arena('du-van', []);
  free.combat.useArt('art1', { x: 1000, y: 1060 });
  free.run(1);
  expect(free.body.y).toBeCloseTo(1060);
  expect(arena('du-van', [], { wall: 1004 }).combat.useArt('art1')).toBe('no-room');
});

test('chết giữa chừng thì mọi đòn đang dở đều dừng', () => {
  const { me, foe, combat, run } = arena('ban-thach');
  combat.useArt('art1');
  me.takeHit(1e9);
  run(6);
  expect([combat.recoil, foe.lost]).toEqual([undefined, 0]);
});

test('đỡ chuẩn làm hỏng đòn của yêu thú thật, và cọc gỗ không lỗi khi bị đỡ chuẩn', () => {
  const { me, body } = arena('ban-thach', []);
  const wolf = new Beast(SPECIES.find((s) => s.id === 'wolf')!, 'w', { x: 1030, y: 1000 }, 0, () => true);
  const dummy = new TrainingDummy({ x: 1000, y: 1020 });
  const combat = new Combat(me, () => [wolf, dummy]);
  let parried = 0;
  for (let t = 0; t < 60 * 20 && !wolf.down; t++) {
    const soon = wolf.rushing || (wolf.threat > 0 && wolf.threat * wolf.species.windup < 0.2);
    if (soon !== me.guarding) me.setGuard(soon);
    me.update(STEP);
    combat.update(STEP);
    parried += combat.effects.filter((e) => e.kind === 'parried').length;
    combat.effects = [];
  }
  expect(parried).toBeGreaterThan(0);
  expect(body.x).toBeCloseTo(1000);
});

const core = { stage: 'kim-dan-3' };
/** Chém n nhát, mỗi nhát đợi cho xong. */
const chop = (a: ReturnType<typeof arena>, n: number) => {
  for (let i = 0; i < n; i++) {
    a.combat.attack();
    a.run(0.55);
  }
};

test('Kim Đan đọc thêm một thiên bên cạnh thiên Trúc Cơ; bỏ lỡ thì đọc lần lượt; rơi xuống Trúc Cơ thì chỉ khoá thiên Kim Đan', () => {
  const { me } = arena(undefined, [], core);
  expect(me.unread).toBe(1);
  expect(me.study(scriptureById('du-van'))).toBe(true);
  expect(me.unread).toBe(2);
  expect(me.study(scriptureById('kiem-an'))).toBe(true);
  expect([me.unread, me.arts.length]).toEqual([undefined, 5]);
  me.assign(0, 'detonate');
  me.setStage(stageById('truc-co-9'));
  expect([me.brandsToBurst, me.slashShare, me.riposte]).toEqual([0, 1, 1.5]);
  expect(lockReason('art1', me)).toContain('Kim Đan');
});

test('Kiếm Ấn: nhát chém yếu hơn một phần mười, nhát thứ năm nổ lan sang kẻ đứng sát; để lâu thì ấn tan', () => {
  const a = arena('kiem-an', [[1020, 1000], [1034, 1012], [1200, 1000]], core);
  chop(a, 4);
  expect(a.foe.lost / a.me.attackPower).toBeCloseTo(3.6);
  expect(a.combat.brands.get(a.foe)?.count).toBe(4);
  chop(a, 1);
  expect(a.foe.lost / a.me.attackPower).toBeCloseTo(5.7);
  expect(a.foes.map((f) => f.lost > 0)).toEqual([true, true, false]);
  expect(a.combat.brands.size).toBe(0);
  chop(a, 1);
  a.run(10);
  expect(a.combat.brands.size).toBe(0);
});

test('Dẫn Bạo nổ mọi ấn theo số ấn; chưa có ấn thì không mất linh lực; kỹ năng khác không để lại ấn', () => {
  const a = arena('kiem-an', [[1020, 1000]], core);
  expect(a.combat.useArt('art1')).toBe('no-brand');
  expect([a.me.mana, a.combat.cooldowns.art1]).toEqual([a.me.maxMana, 0]);
  a.combat.useArt('art3');
  a.run(0.5);
  expect([a.foe.lost > 0, a.combat.brands.size]).toEqual([true, 0]);
  chop(a, 3);
  const before = a.foe.lost;
  expect(a.combat.useArt('art1')).toBeUndefined();
  expect((a.foe.lost - before) / a.me.attackPower).toBeCloseTo(2.4);
  expect(a.combat.brands.size).toBe(0);
});

test('Huyết Luyện: hút 8% sát thương gây ra, không hút được từ gỗ đá; khí huyết tự hồi chậm một nửa', () => {
  const a = arena('huyet-luyen', [[1020, 1000]], core);
  a.me.health = 100;
  a.combat.attack();
  a.run(0.2);
  const drawn = a.me.health - 100;
  expect(drawn).toBeGreaterThan(a.me.attackPower * 0.08);
  expect(drawn).toBeLessThan(a.me.attackPower * 0.08 + 2);
  const rest = (scripture: string | undefined, lethal: boolean) => {
    const b = arena(scripture, [[1020, 1000]], core);
    b.foe.lethal = lethal;
    b.me.health = 100;
    if (!lethal) b.combat.attack();
    b.run(5);
    return b.me.health - 100;
  };
  expect(rest('huyet-luyen', true) / rest(undefined, true)).toBeCloseTo(0.5);
  expect(rest('huyet-luyen', false)).toBeCloseTo(rest('huyet-luyen', true));
});

test('Nhiên Huyết đốt khí huyết lấy sức đánh 10 giây; yếu quá thì không đốt được, không đi cùng Cuồng Huyết Đan', () => {
  const a = arena('huyet-luyen', [], core);
  const plain = a.me.attackPower;
  expect(a.combat.useArt('art1')).toBeUndefined();
  expect(a.me.health / a.me.maxHealth).toBeCloseTo(0.8);
  expect(a.me.attackPower / plain).toBeCloseTo(1.4);
  a.me.take('rage-pill');
  expect(a.me.swallow('rage-pill')).toBe('clash');
  a.run(10.1);
  expect(a.me.attackPower).toBeCloseTo(plain);
  expect(a.me.swallow('rage-pill')).toBeUndefined();
  a.run(25);
  expect(a.combat.useArt('art1')).toBe('clash');
  const weak = arena('huyet-luyen', [], core);
  weak.me.health = weak.me.maxHealth * 0.15;
  expect(weak.combat.useArt('art1')).toBe('weak');
  expect([weak.me.health, weak.me.mana]).toEqual([weak.me.maxHealth * 0.15, weak.me.maxMana]);
});

test('Khôi Lỗi: đi tới chém kẻ đang khoá, hết 15 giây thì tan; linh lực hồi nhanh hơn một phần năm', () => {
  const a = arena('khoi-loi', [[1060, 1000], [1000, 1040]], core);
  a.combat.lock.hold(a.foe);
  expect(a.combat.useArt('art1')).toBeUndefined();
  a.run(14.5);
  expect(a.foe.lost / a.me.attackPower).toBeGreaterThan(8);
  expect(a.foes[1].lost).toBe(0);
  expect(a.combat.puppet).toBeDefined();
  a.run(1);
  expect(a.combat.puppet).toBeUndefined();
  const refill = (scripture?: string) => {
    const b = arena(scripture, [], core);
    b.me.mana = 0;
    b.run(5);
    return b.me.mana;
  };
  expect(refill('khoi-loi') / refill()).toBeCloseTo(1.2);
});

test('khôi lỗi dụ kẻ ở gần nó hơn, không dụ kẻ ở gần người hơn hay người không gây sự; trúng bốn đòn là vỡ, đòn của boss tính gấp đôi', () => {
  const a = arena('khoi-loi', [[1060, 1000], [985, 1000], [1070, 1000]], core);
  const lures = new Map<Foe, unknown>();
  for (const f of a.foes) {
    f.update = ((_: number, foe: { lure?: unknown }) => void lures.set(f, foe.lure)) as never;
  }
  Object.assign(a.foes[2], { peaceful: true });
  a.combat.lock.hold(a.foe);
  a.combat.useArt('art1');
  a.run(2);
  expect(a.foes.map((f) => lures.get(f) !== undefined)).toEqual([true, false, false]);
  for (let i = 0; i < 3; i++) {
    expect(a.combat.puppet?.blocks).toBe(4 - i);
    // Đòn cuối là của boss: còn hai nấc mà một đòn là vỡ.
    if (i === 2) Object.assign(a.foe, { mighty: true });
    a.foe.threat = 0.5;
    a.run(0.1);
    a.foe.threat = 0;
    a.run(0.1);
  }
  expect(a.combat.puppet).toBeUndefined();
  expect(a.me.health).toBe(a.me.maxHealth);
});

test('khôi lỗi không đi xuyên tường, và chết thì nó cùng kiếm ấn tan theo', () => {
  const a = arena('khoi-loi', [[1080, 1000]], { ...core, wall: 1030 });
  a.combat.lock.hold(a.foe);
  a.combat.useArt('art1');
  a.run(4);
  expect(a.combat.puppet!.x).toBeLessThan(1030);
  a.me.takeHit(1e9);
  a.run(STEP);
  expect([a.combat.puppet, a.combat.brands.size]).toEqual([undefined, 0]);
});

const soul = { stage: 'nguyen-anh-5' };

test('Nguyên Anh đọc thêm một thiên; dựng lại thân xác ở Kim Đan thì thiên đó tạm khoá, linh lực và sức đánh về như cũ', () => {
  const { me } = arena(undefined, [], soul);
  for (const id of ['liet-phong', 'kiem-an']) expect(me.study(scriptureById(id))).toBe(true);
  expect(me.unread).toBe(3);
  const before = me.maxMana;
  me.mana = before / 2;
  expect(me.study(scriptureById('than-niem'))).toBe(true);
  expect([me.maxMana / before, me.mana / me.maxMana, me.unread]).toEqual([expect.closeTo(0.85, 2), expect.closeTo(0.5), undefined]);
  me.assign(0, 'mindblade');
  me.setStage(stageById('kim-dan-8'));
  expect(lockReason('art1', me)).toContain('Nguyên Anh');
  expect(me.maxMana).toBe(arena(undefined, [], { stage: 'kim-dan-8' }).me.maxMana);
  expect(me.sense.recovery).toBe(1);
});

test('Pháp Tướng Công: sức đánh thêm 8%, kỹ năng khác và thuấn di tốn thêm một phần năm, kỹ năng của nó thì không', () => {
  const [plain, grand] = [arena(undefined, [], soul).me, arena('phap-tuong', [], soul).me];
  expect(grand.attackPower / plain.attackPower).toBeCloseTo(1.08);
  const cost = (me: Cultivator, id: 'art1' | 'art2' | 'blink') => manaCost(moveOf(id, me)!, me);
  expect(cost(grand, 'art2') / cost(plain, 'art2')).toBeCloseTo(1.2);
  expect(cost(grand, 'blink') / cost(plain, 'blink')).toBeCloseTo(1.2);
  expect(cost(grand, 'art1')).toBe(scriptureById('phap-tuong').art.mana);
});

test('Pháp Tướng chém theo từng nhát lên cả vùng trước mặt, kể cả khi người chém hụt; không đụng kẻ sau lưng; 12 giây thì tan', () => {
  const a = arena('phap-tuong', [[1022, 1000], [1070, 1030], [940, 1000]], soul);
  a.body.facingLeft = false;
  expect(a.combat.useArt('art1')).toBeUndefined();
  a.combat.attack();
  a.run(0.2);
  expect(a.foe.lost).toBeCloseTo(a.me.attackPower);
  expect(a.foes[1].lost).toBe(0);
  a.run(0.4);
  expect(a.foes.map((f) => f.lost / a.me.attackPower)).toEqual([expect.closeTo(1.4), expect.closeTo(0.4), 0]);
  a.foe.x = 1075;
  a.combat.attack();
  a.run(0.6);
  expect(a.foe.lost / a.me.attackPower).toBeCloseTo(1.8);
  a.run(11);
  expect(a.combat.colossus).toBeUndefined();
  const before = a.foes[1].lost;
  a.combat.attack();
  a.run(0.6);
  expect(a.foes[1].lost).toBe(before);
});

test('Bất Diệt Thể: đòn chí mạng chừa lại một hơi, đòn liền sau không lấy mạng; ba phút sau mới cứu được lần nữa; già thì vẫn chết', () => {
  const a = arena('bat-diet', undefined, soul);
  expect(a.me.attackPower / arena(undefined, [], soul).me.attackPower).toBeCloseTo(0.9);
  const kill = () => {
    a.foe.next = { damage: 1e9 };
    a.run(STEP);
  };
  kill();
  expect([a.me.health >= 1, a.me.health < 2, a.me.dead]).toEqual([true, true, false]);
  a.run(1);
  kill();
  expect([a.me.dead, a.me.deathlessWait > 170]).toEqual([false, true]);
  a.me.health = a.me.maxHealth;
  a.run(179);
  expect(a.me.deathlessWait).toBe(0);
  kill();
  expect(a.me.dead).toBe(false);
  a.run(2);
  kill();
  expect(a.me.dead).toBe(true);
  const old = arena('bat-diet', [], soul).me;
  old.ageDays = (old.lifespan + 1) * 365;
  old.update(STEP);
  expect(old.dead).toBe(true);
});

test('độc cũng không giết được người có Bất Diệt Thể đang sẵn sàng', () => {
  const { me, run } = arena('bat-diet', [], soul);
  me.health = 0.5;
  me.poison(1);
  run(1);
  expect([me.dead, me.deathlessWait > 0]).toEqual([false, true]);
});

test('Niết Bàn: ngồi yên 3 giây không mất máu, không dính độc hay tơ, hồi bốn phần mười; cử động là tắt', () => {
  const a = arena('bat-diet', undefined, soul);
  a.me.health = a.me.maxHealth * 0.3;
  expect(a.combat.useArt('art1')).toBeUndefined();
  a.run(2.9, () => (a.foe.next = { damage: 1e9, venom: 5, web: 3 }));
  expect([a.me.deathlessWait, a.me.venom, a.body.rooted, a.body.sitting]).toEqual([0, 0, 0, true]);
  a.run(0.2);
  expect(a.me.health / a.me.maxHealth).toBeGreaterThan(0.69);
  expect(a.me.health / a.me.maxHealth).toBeLessThan(0.74);
  expect([a.me.nirvana, a.body.sitting]).toEqual([0, false]);
  let b = a;
  for (const move of [() => b.me.walkTo({ x: 1100, y: 1000 }), () => b.me.jump(), () => b.combat.attack(), () => b.me.setGuard(true)]) {
    b = arena('bat-diet', undefined, soul);
    b.combat.useArt('art1');
    b.run(0.5);
    expect(b.me.nirvana).toBeGreaterThan(0);
    move();
    expect([b.me.nirvana, b.me.unharmed]).toEqual([0, false]);
  }
});

test('Thần Niệm Trảm chém mọi kẻ còn dấu quét trong tầm, tốn thần thức; không có dấu hay cạn thần thức thì không ra đòn', () => {
  const a = arena('than-niem', [[1040, 1000], [700, 1000], [1100, 1100], [1390, 1000]], soul);
  const { mana } = a.me;
  expect(a.combat.useArt('art1')).toBe('no-mark');
  for (const f of [a.foes[0], a.foes[1], a.foes[3]]) a.marked.add(f);
  a.me.sense.energy = 10;
  expect(a.combat.useArt('art1')).toBe('sense');
  expect(a.me.mana).toBe(mana);
  a.me.sense.energy = 50;
  expect(a.combat.useArt('art1')).toBeUndefined();
  expect(a.foes.map((f) => f.lost / a.me.attackPower)).toEqual([expect.closeTo(3), expect.closeTo(3), 0, 0]);
  expect(a.me.sense.energy).toBe(35);
  a.run(2);
  expect(a.me.sense.energy).toBeCloseTo(50, 0);
});
