import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { expect, test } from 'vitest';
import { PEOPLE, ROVER_TONES, ROVERS, roverSprite, spriteOf } from '../src/render/people.ts';
import { Character } from '../src/sim/character.ts';
import { Combat } from '../src/sim/combat.ts';
import { stageById, STAGES } from '../src/sim/cultivation.ts';
import { Cultivator } from '../src/sim/cultivator.ts';
import { DEN_CLEAR } from '../src/sim/bosses.ts';
import { densOf } from '../src/sim/dens.ts';
import { Navigator, type Point } from '../src/sim/navigator.ts';
import { POOR_ROOT } from '../src/sim/origins.ts';
import { Roads, walkways } from '../src/sim/roads.ts';
import { HAIL_SECONDS, Rover, SEARCH_SECONDS } from '../src/sim/rover.ts';
import { HUNTED_FROM, LINES, meetRover, OWN_ROBE, realmOf, rollSpoils, ROVER_LOOKS, SIN, tollOf, type RoverKind } from '../src/sim/rovers.ts';
import { STAR_LOOKS } from '../src/sim/tourney.ts';
import { OWN_ROBES } from '../src/sim/ownSect.ts';
import { SpiritSense } from '../src/sim/spiritSense.ts';
import { hash2 } from '../src/world/noise.ts';
import { WorldMap } from '../src/world/map.ts';

const STEP = 1 / 60;
const flat = new Navigator(4000, 3200, () => 1);
const dice = (seed: number) => {
  let n = 0;
  return () => hash2(seed, n++, 77);
};
const file = (name: string) => readFileSync(new URL(`../public/map/${name}`, import.meta.url));
const map = new WorldMap(JSON.parse(file('map.json').toString()), inflateSync(file('biomes.bin')));

/** Người chơi ở (1000, 1000), một tu sĩ hơn người chơi gap bậc đứng cách away pixel về bên phải. */
function meet(kind: RoverKind, { gap = 2, away = 90, stage = 'luyen-khi-5', stones = 100, calm = false } = {}) {
  const mine = stageById(stage);
  const body = new Character({ x: 1000, y: 1000 }, flat, () => 1);
  const identity = { name: 'Thử', origin: 'Làng', age: 16, root: POOR_ROOT, stats: { bone: 10, wit: 10, soul: 10, agility: 10 } };
  const me = new Cultivator(identity, mine, body, new SpiritSense(mine), () => ({ key: 'grassland', qi: 1 }));
  me.health = me.maxHealth;
  me.stones = stones;
  const rank = STAGES.indexOf(mine) + gap;
  const design = meetRover(kind, STAGES.indexOf(mine), dice(1));
  if (kind !== 'elder') Object.assign(design, { rank, level: STAGES[rank].level });
  const rover = new Rover(design, [{ x: 1000 + away, y: 1000 }], 0, 1, { navigator: flat, costAt: () => 1, isCalm: () => calm }, dice(2));
  const combat = new Combat(me, () => [rover]);
  const run = (seconds: number, each = () => {}) => {
    for (let t = 0; t < seconds; t += STEP) {
      me.update(STEP);
      combat.update(STEP);
      each();
    }
  };
  /** Khoá rồi ấn đánh hai lần: lần đầu chỉ là hỏi lại. */
  const provoke = () => {
    combat.lock.hold(rover);
    combat.press();
    run(6, () => {
      if (rover.peaceful && body.swinging <= 0) combat.press();
    });
  };
  return { me, body, rover, combat, run, provoke };
}

test('kiếp tu mạnh hơn thì hô trước, hết giờ mới ra tay', () => {
  const { me, rover, run } = meet('robber');
  run(0.1);
  expect(rover.hostile).toBe(true);
  expect(LINES.hail).toContain(rover.speech?.text);
  run(HAIL_SECONDS - 0.5);
  expect(me.health).toBe(me.maxHealth);
  run(6);
  expect(me.health).toBeLessThan(me.maxHealth);
});

test('kiếp tu bỏ qua người ngang sức hay mạnh hơn, phàm nhân, người đang liễm tức từ xa, và không ra tay gần nơi có người', () => {
  const robbed = (options: Parameters<typeof meet>[1], ready = (_: Cultivator) => {}) => {
    const { me, rover, run } = meet('robber', options);
    ready(me);
    run(1);
    return rover.hostile;
  };
  expect(robbed({})).toBe(true);
  expect(robbed({ gap: 0 })).toBe(false);
  expect(robbed({ gap: -2 })).toBe(false);
  expect(robbed({ stage: 'pham-nhan' })).toBe(false);
  expect(robbed({ calm: true })).toBe(false);
  expect(robbed({ stage: 'luyen-khi-5' }, (me) => Object.defineProperty(me, 'stealth', { value: 0.35 }))).toBe(false);
});

test('nộp linh thạch thì được tha, và nó không quay lại cướp ngay', () => {
  const { me, rover, run } = meet('robber');
  run(1);
  const price = rover.toll(me.stones)!;
  expect(rover.settle(me)).toBe(price);
  expect(me.stones).toBe(100 - price);
  expect(rover.settle(me)).toBe(0);
  run(30);
  expect(rover.peaceful).toBe(true);
  expect(me.health).toBe(me.maxHealth);
});

test('không có linh thạch thì không nộp được; đã đánh nó thì hết đường thương lượng', () => {
  const poor = meet('robber', { stones: 0 });
  poor.run(1);
  expect(poor.rover.toll(0)).toBeUndefined();
  const { me, rover, run } = meet('robber');
  run(1);
  rover.hurt(5);
  expect(rover.toll(me.stones)).toBeUndefined();
  expect(rover.settle(me)).toBe(0);
  expect(me.stones).toBe(100);
});

test('tiền đòi không bao giờ quá túi tiền', () => {
  const design = meetRover('robber', 10, dice(3));
  for (let stones = 0; stones < 300; stones++) {
    const toll = tollOf(design, stones);
    if (toll !== undefined) expect(toll > 0 && toll <= stones && Number.isInteger(toll)).toBe(true);
  }
});

test('chạy thoát khỏi kiếp tu được, vì nó chậm hơn', () => {
  const { me, rover, run } = meet('robber');
  run(1);
  me.walkTo({ x: 100, y: 1000 });
  run(25);
  expect(rover.peaceful).toBe(true);
  expect(me.dead).toBe(false);
});

test('tán tu không gây sự; đòn của người chơi bỏ qua họ cho tới khi quyết đánh', () => {
  const { me, body, rover, combat, run } = meet('drifter', { away: 20 });
  run(2);
  expect(me.health).toBe(me.maxHealth);
  body.facingLeft = false;
  combat.press();
  run(1);
  expect(combat.lock.target).toBeUndefined();
  expect(rover.health).toBe(rover.maxHealth);
  // Khoá rồi ấn lần đầu là hỏi lại, lần sau mới đánh.
  combat.lock.hold(rover);
  expect(combat.press()).toBe(rover);
  run(1);
  expect(rover.health).toBe(rover.maxHealth);
  expect(combat.press()).toBeUndefined();
  run(1);
  expect(rover.health).toBeLessThan(rover.maxHealth);
  expect(rover.hostile).toBe(true);
});

test('khoá người không gây sự mà cạnh đó có kẻ địch thì ấn đánh là đổi sang kẻ địch', () => {
  const { me, rover } = meet('drifter', { away: 30 });
  const robber = meet('robber', { away: 60 }).rover;
  robber.hurt(1);
  const combat = new Combat(me, () => [rover, robber]);
  combat.lock.hold(rover);
  expect(combat.press()).toBeUndefined();
  expect(combat.lock.target).toBe(robber);
});

test('tán tu bị đánh thì đánh trả, yếu máu thì bỏ chạy rồi thôi', () => {
  const { me, rover, run, provoke } = meet('drifter', { away: 30 });
  provoke();
  expect(me.health).toBeLessThan(me.maxHealth);
  expect(me.dead).toBe(false);
  me.health = me.maxHealth;
  while (rover.health > rover.maxHealth * 0.29) {
    rover.hurt(rover.maxHealth * 0.05);
    run(0.1);
  }
  run(12, () => (me.health = me.maxHealth));
  expect(rover.hostile).toBe(false);
  expect(Math.hypot(rover.x - me.body.x, rover.y - me.body.y)).toBeGreaterThan(200);
});

test('kiếp tu yếu máu vẫn đánh tới cùng', () => {
  const { rover, run } = meet('robber');
  run(1);
  while (rover.health > rover.maxHealth * 0.1) rover.hurt(rover.maxHealth * 0.05);
  run(2);
  expect(rover.hostile).toBe(true);
});

test('cao nhân lờ đi; bị đánh thì giáng trả rất nặng, lần đầu không giết, lần sau thì giết', () => {
  const { me, rover, run } = meet('elder', { away: 40 });
  run(5);
  expect(me.health).toBe(me.maxHealth);
  rover.hurt(10);
  expect(rover.omen?.kind).toBe('ring');
  run(1.2);
  expect(me.dead).toBe(false);
  expect(me.health).toBeLessThan(me.maxHealth * 0.15);
  rover.hurt(10);
  run(1.2);
  expect(me.dead).toBe(true);
});

test('bước ra khỏi vòng đỏ thì tránh được đòn của cao nhân', () => {
  const { me, rover, run } = meet('elder', { away: 60 });
  run(0.1);
  rover.hurt(10);
  // Chỗ đánh chốt lúc còn 0,35 giây: đi liên tục thì không kịp, phải nhảy.
  run(0.7);
  me.walkTo({ x: 800, y: 1000 });
  run(0.15);
  me.jump();
  run(0.4);
  expect(me.health).toBe(me.maxHealth);
});

test('ăn hai nhát liền thì giơ kiếm đỡ, đỡ thì mất ít máu hơn', () => {
  const { rover, run } = meet('robber', { gap: 3 });
  run(HAIL_SECONDS + 0.2);
  const hit = rover.maxHealth * 0.05;
  expect(rover.hurt(hit)).toBe(hit);
  expect(rover.hurt(hit)).toBe(hit);
  expect(rover.hurt(hit)).toBeCloseTo(hit * 0.3);
});

test('ở xa thì phóng kiếm theo đường báo trước', () => {
  const { me, rover, combat, run } = meet('robber', { away: 110 });
  rover.hurt(1);
  let lane = false;
  run(4, () => {
    lane ||= rover.omen?.kind === 'lane';
  });
  expect(lane).toBe(true);
  expect(combat.effects.length + (me.maxHealth - me.health)).toBeGreaterThan(0);
});

test('cảnh giới cao hơn nhiều thì không nhìn thấu', () => {
  const design = { ...meetRover('drifter', 10, dice(4)), rank: 14 };
  expect(realmOf(design, 10)).toBe(STAGES[14].name);
  expect(realmOf(design, 8)).toBe('không nhìn thấu');
  expect(realmOf(design, 0)).toBe('không nhìn thấu');
  expect(realmOf(meetRover('elder', 40, dice(5)), 40)).toBe('không nhìn thấu');
});

test('cao nhân luôn hơn hẳn người chơi, tán tu và kiếp tu thì quanh quẩn bậc người chơi', () => {
  for (let rank = 0; rank < STAGES.length; rank++) {
    for (let i = 0; i < 20; i++) {
      expect(meetRover('elder', rank, dice(i)).level).toBeGreaterThanOrEqual(STAGES[rank].level + 15);
      for (const kind of ['drifter', 'robber'] as const) {
        const theirs = meetRover(kind, rank, dice(i)).rank;
        expect(theirs).toBeGreaterThanOrEqual(1);
        expect(theirs).toBeLessThan(STAGES.length);
        expect(theirs - rank).toBeLessThanOrEqual(3);
      }
    }
  }
});

test('hạ kiếp tu được nhiều linh thạch hơn tán tu cùng bậc', () => {
  const sum = (kind: RoverKind) => Array.from({ length: 100 }, (_, i) => rollSpoils({ ...meetRover(kind, 10, dice(i)), level: 10 }, dice(i + 9)).stones).reduce((a, b) => a + b);
  expect(sum('robber')).toBeGreaterThan(sum('drifter') * 1.3);
});

test('mỗi kiểu người có hình, không trùng nhau và không trùng người có tên', () => {
  expect(Object.keys(ROVERS).sort()).toEqual([...ROVER_LOOKS, ...STAR_LOOKS].sort());
  expect(ROVER_TONES).toHaveLength(OWN_ROBE + OWN_ROBES.length);
  const drawn = [...[...ROVER_LOOKS, ...STAR_LOOKS].map((look) => roverSprite(look, 0)), ...Object.keys(PEOPLE).map(spriteOf)].map((s) => JSON.stringify([s.idle, s.colors]));
  expect(new Set(drawn).size).toBe(drawn.length);
});

const DEN_SPOTS = densOf(map.sites).map((d) => d.at);
const land = { navigator: flat, costAt: (x: number, y: number) => map.moveCostAt(x, y), biomeAt: (x: number, y: number) => map.biomeAt(x, y), routes: map.routes, havens: map.havens, dens: DEN_SPOTS };

test('đường của tu sĩ đi được cả, và tránh chỗ nằm của boss', () => {
  const paths = walkways(land);
  expect(paths.length).toBeGreaterThanOrEqual(map.routes.length);
  for (const p of paths.flat()) {
    expect(map.moveCostAt(p.x, p.y)).toBeGreaterThan(0);
    for (const den of DEN_SPOTS) expect(Math.hypot(den.x - p.x, den.y - p.y)).toBeGreaterThanOrEqual(DEN_CLEAR);
  }
});

test('người đi đường hiện ra ngoài tầm nhìn, không quá bảy, đi xa thì cất đi', () => {
  const roads = new Roads(land, dice(6));
  const spot: Point = walkways(land)[0][20];
  let most = 0;
  const known = new Set<Rover>();
  for (let t = 0; t < 600; t += 1) {
    roads.update(1, [spot], 10, 300);
    for (const rover of roads.rovers) {
      if (!known.has(rover)) expect(Math.hypot(rover.x - spot.x, rover.y - spot.y)).toBeGreaterThanOrEqual(460);
      known.add(rover);
    }
    most = Math.max(most, roads.rovers.length);
  }
  expect(most).toBeGreaterThan(3);
  expect(most).toBeLessThanOrEqual(7);
  roads.update(1, [{ x: spot.x + 4000, y: spot.y }], 10, 300);
  expect(roads.rovers.filter((r) => known.has(r))).toHaveLength(0);
});

test('người bị hạ chỉ báo một lần rồi biến mất', () => {
  const roads = new Roads(land, dice(7));
  const rover = roads.place('drifter', 5, [{ x: 1000, y: 1000 }]);
  rover.hurt(Infinity);
  expect(roads.update(STEP, [{ x: 1000, y: 1000 }], 5)).toEqual([rover]);
  expect(roads.update(STEP, [{ x: 1000, y: 1000 }], 5)).toEqual([]);
  rover.update(3, { x: 1000, y: 1000, stealth: 1 });
  roads.update(STEP, [{ x: 1000, y: 1000 }], 5);
  expect(roads.rovers).not.toContain(rover);
});

/** Đất trống, không có nơi nào yên ổn. */
const wild = { navigator: flat, costAt: () => 1, biomeAt: () => undefined, routes: [], havens: [] as (Point & { reach?: number })[] };

function caravan() {
  const { me, body } = meet('drifter');
  const roads = new Roads(wild, dice(8));
  const merchant = roads.placeCaravan(5, [{ x: 1060, y: 1000 }]);
  const guards = roads.rovers.filter((r) => r.design.kind === 'guard');
  const combat = new Combat(me, () => roads.rovers);
  const run = (seconds: number, each = () => {}) => {
    for (let t = 0; t < seconds; t += STEP) {
      me.health = me.maxHealth;
      me.update(STEP);
      combat.update(STEP);
      each();
    }
  };
  return { me, body, roads, merchant, guards, run };
}

test('thương nhân có hai hộ vệ đi cùng, không ai gây sự trước', () => {
  const { merchant, guards, run } = caravan();
  expect(guards).toHaveLength(2);
  run(4);
  expect([merchant, ...guards].every((r) => r.peaceful)).toBe(true);
  for (const g of guards) expect(Math.hypot(g.x - merchant.x, g.y - merchant.y)).toBeLessThan(45);
});

test('hộ vệ theo kịp khi thương nhân đi xa', () => {
  const { me } = meet('drifter');
  const roads = new Roads(wild, dice(8));
  const path = Array.from({ length: 30 }, (_, i) => ({ x: 1200 + i * 64, y: 1200 }));
  const merchant = roads.placeCaravan(5, path);
  const combat = new Combat(me, () => roads.rovers);
  for (let t = 0; t < 40; t += STEP) combat.update(STEP);
  expect(merchant.x).toBeGreaterThan(1600);
  for (const g of roads.rovers) expect(Math.hypot(g.x - merchant.x, g.y - merchant.y)).toBeLessThan(90);
});

test('đánh thương nhân thì người đó chạy, hộ vệ đánh thay; đánh hộ vệ cũng vậy', () => {
  for (const who of ['merchant', 'guard'] as const) {
    const { me, merchant, guards, run } = caravan();
    run(1);
    (who === 'merchant' ? merchant : guards[0]).hurt(3);
    expect(guards.every((g) => g.hostile)).toBe(true);
    expect([merchant.peaceful, merchant.hostile]).toEqual([false, false]);
    const from = Math.hypot(merchant.x - me.body.x, merchant.y - me.body.y);
    let hurt = false;
    run(3, () => {
      hurt ||= me.health < me.maxHealth;
    });
    expect(hurt).toBe(true);
    expect(Math.hypot(merchant.x - me.body.x, merchant.y - me.body.y)).toBeGreaterThan(from + 60);
  }
});

test('thương nhân chết rồi thì hộ vệ còn sống vẫn đi tiếp được', () => {
  const { me, merchant, guards, run } = caravan();
  merchant.hurt(Infinity);
  me.walkTo({ x: 100, y: 1000 });
  run(30);
  expect(guards.every((g) => g.peaceful)).toBe(true);
});

test('chỉ giết người vô tội mới mang sát nghiệp, năm tháng trôi thì tan dần', () => {
  const { me } = meet('drifter');
  expect([me.stain('robber'), me.stain('hunter'), me.sin]).toEqual([0, 0, 0]);
  expect(me.stain('drifter')).toBe(SIN.drifter);
  expect(me.sin).toBe(10);
  for (let i = 0; i < 20; i++) me.stain('merchant');
  expect(me.sin).toBe(100);
  me.meditate();
  const age = me.age;
  for (let t = 0; t < 80; t += 0.25) me.update(0.25);
  expect(me.sin).toBeCloseTo(100 - (me.age - age) * 2);
});

/** Đứng yên một chỗ chừng ấy giây; trả về những người đã tới, theo hạng. */
function wait(sin: number, seconds: number, havens: typeof wild.havens = [], routes: Point[][] = []) {
  const roads = new Roads({ ...wild, havens, routes }, dice(11));
  const spot = { x: 2000, y: 1600 };
  const seen = new Set<Rover>();
  let robbers = 0;
  for (let t = 0; t < seconds; t += 0.5) {
    roads.update(0.5, [spot], 10, 200, sin);
    for (const r of roads.rovers) {
      if (seen.has(r)) continue;
      seen.add(r);
      if (r.design.kind === 'robber') robbers++;
    }
    // Đi ngang qua rồi thôi, để có chỗ cho người sau.
    if (roads.rovers.length > 4) roads.rovers.length = 0;
  }
  return { hunters: [...seen].filter((r) => r.design.kind === 'hunter'), robbers, spot };
}

test('đủ sát nghiệp thì có người truy sát, hiện ra ngoài tầm nhìn; ở nơi yên ổn thì không', () => {
  expect(wait(0, 300).hunters).toHaveLength(0);
  expect(wait(HUNTED_FROM - 1, 300).hunters).toHaveLength(0);
  const { hunters, spot } = wait(HUNTED_FROM, 60);
  expect(hunters).toHaveLength(1);
  expect(Math.hypot(hunters[0].x - spot.x, hunters[0].y - spot.y)).toBeGreaterThanOrEqual(460);
  expect(wait(100, 300, [{ x: 2000, y: 1600 }]).hunters).toHaveLength(0);
});

test('sát nghiệp nặng thì kiếp tu tới nhiều hơn', () => {
  const road = [[{ x: 200, y: 1600 }, { x: 3800, y: 1600 }]];
  expect(wait(100, 3000, [], road).robbers).toBeGreaterThan(wait(0, 3000, [], road).robbers * 1.8);
});

test('sát nghiệp nặng thì người truy sát mạnh hơn, nhưng không quá hai bậc', () => {
  const ranks = (sin: number) => Array.from({ length: 40 }, (_, i) => meetRover('hunter', 10, dice(i), sin).rank - 10);
  expect([Math.min(...ranks(20)), Math.max(...ranks(20))]).toEqual([0, 1]);
  expect([Math.min(...ranks(80)), Math.max(...ranks(80))]).toEqual([1, 2]);
});

test('người truy sát lần tới tận nơi rồi đánh, không nhận tiền', () => {
  const { me, rover, run } = meet('hunter', { gap: 0, away: 600 });
  expect(rover.peaceful).toBe(false);
  run(15);
  expect(rover.toll(me.stones)).toBeUndefined();
  expect(me.health).toBeLessThan(me.maxHealth);
});

test('người chơi ở nơi yên ổn thì người truy sát chờ, không vào', () => {
  const { me, rover, run } = meet('hunter', { gap: 0, away: 600, calm: true });
  run(20);
  expect(me.health).toBe(me.maxHealth);
  expect(Math.hypot(rover.x - me.body.x, rover.y - me.body.y)).toBeGreaterThan(500);
});

test('liễm tức thì người truy sát mất dấu rồi bỏ về, dù người chơi đứng yên; bỏ liễm tức họ cũng không quay lại', () => {
  for (const hideAt of [500, 300, 150]) {
    const { me, body, rover, run } = meet('hunter', { gap: 0, away: 600 });
    const apart = () => Math.hypot(rover.x - body.x, rover.y - body.y);
    run(20, () => {
      if (!me.hiding && !rover.retired && apart() <= hideAt) expect(me.setHiding(true)).toBe(true);
      me.mana = me.maxMana;
    });
    expect([me.hiding, me.health], String(hideAt)).toEqual([true, me.maxHealth]);
    run(SEARCH_SECONDS);
    expect([rover.retired, rover.peaceful], String(hideAt)).toEqual([true, true]);
    me.setHiding(false);
    run(10);
    expect(me.health, String(hideAt)).toBe(me.maxHealth);
  }
});

test('liễm tức mà để người truy sát đi sát bên cạnh, hoặc tự tới bắt chuyện, thì vẫn lộ', () => {
  const near = meet('hunter', { gap: 0, away: 30 });
  near.me.setHiding(true);
  near.run(8);
  expect(near.me.health).toBeLessThan(near.me.maxHealth);
  const { me, rover, run } = meet('hunter', { gap: 0, away: 600 });
  rover.retired = true;
  run(1);
  rover.tell();
  run(15);
  expect(me.health).toBeLessThan(me.maxHealth);
});

test('đang giấu khí tức thì không có người truy sát mới; người đã bỏ về thì khuất mắt là đi hẳn', () => {
  const roads = new Roads({ ...wild, havens: [], routes: [] }, dice(11));
  const spot = { x: 2000, y: 1600 };
  const hunters = () => roads.rovers.filter((r) => r.design.kind === 'hunter');
  for (let t = 0; t < 300; t += 0.5) roads.update(0.5, [spot], 10, 200, 100, 0.35);
  expect(hunters()).toHaveLength(0);
  for (let t = 0; t < 60; t += 0.5) roads.update(0.5, [spot], 10, 200, 100);
  expect(hunters()).toHaveLength(1);
  hunters()[0].retired = true;
  roads.update(0.5, [spot], 10, 200, 100);
  expect(hunters()).toHaveLength(0);
});

const asPeer = (rover: Rover) => Object.assign(rover.design, { peer: { id: 1, lines: ['Chào.', 'Chuyện.'] } });

test('đánh một đồng đạo thì bị ghi thù ngay, chạy thoát thì báo; tán tu thường thì không có chuyện đó', () => {
  const { rover, run, provoke } = meet('drifter', { gap: 0, stage: 'kim-dan-5' });
  asPeer(rover);
  provoke();
  const seen = new Set([rover.verdict]);
  expect(seen).toEqual(new Set(['wronged']));
  rover.verdict = undefined;
  rover.health = rover.maxHealth * 0.2;
  run(20, () => void seen.add(rover.verdict));
  expect(rover.down).toBe(false);
  expect(seen).toContain('escaped');
  const stranger = meet('drifter', { gap: 0, stage: 'kim-dan-5' });
  stranger.provoke();
  expect(stranger.rover.verdict).toBeUndefined();
});

test('kẻ mang thù tìm tới, hô rồi mới đánh; đền linh thạch trước khi đánh trả thì xoá thù', () => {
  const { me, rover, run } = meet('avenger');
  asPeer(rover);
  expect(rover.peaceful).toBe(false);
  run(1);
  expect(LINES.avenger).toContain(rover.speech?.text);
  expect([rover.bargains, me.health]).toEqual([true, me.maxHealth]);
  expect(rover.settle(me)).toBeGreaterThan(0);
  expect([rover.verdict, rover.design.kind, rover.peaceful, rover.bargains]).toEqual(['paid', 'drifter', true, false]);
  run(90);
  expect(me.health).toBe(me.maxHealth);
  const other = meet('avenger');
  asPeer(other.rover);
  other.run(1);
  other.combat.lock.hold(other.rover);
  other.provoke();
  expect([other.rover.bargains, other.rover.settle(other.me)]).toEqual([false, 0]);
});

test('kẻ mang thù thua mà được để đi thì thôi thù; giết thì vẫn mang sát nghiệp', () => {
  const { me, rover, run } = meet('avenger');
  asPeer(rover);
  run(7);
  rover.hurt(rover.health - rover.maxHealth * 0.2);
  run(25, () => (me.health = me.maxHealth));
  expect([rover.down, rover.verdict, rover.design.kind]).toEqual([false, 'spared', 'drifter']);
  expect(me.stain('avenger')).toBe(SIN.drifter);
});

test('người chơi đã mạnh ngang thì kẻ mang thù bỏ về; giấu khí tức thì nó lùng một lúc rồi thôi', () => {
  const equal = meet('avenger', { gap: 0, away: 300 });
  asPeer(equal.rover);
  equal.run(1);
  expect([equal.rover.retired, equal.rover.peaceful, equal.rover.verdict]).toEqual([true, true, undefined]);
  const hidden = meet('avenger', { away: 250 });
  asPeer(hidden.rover);
  hidden.me.setHiding(true);
  hidden.run(SEARCH_SECONDS + 2);
  expect([hidden.rover.retired, hidden.me.health]).toEqual([true, hidden.me.maxHealth]);
});

test('kẻ mang thù tới từ ngoài tầm nhìn, mỗi lúc một người; ở nơi yên ổn hay giấu khí tức thì không', () => {
  const design = () => ({ ...meetRover('avenger', 10, dice(3)), peer: { id: 7, lines: ['…'] } });
  const count = (options: { calm?: boolean; stealth?: number; willing?: boolean }) => {
    const spot = { x: 2000, y: 1600 };
    const roads = new Roads({ navigator: flat, costAt: () => 1, biomeAt: () => undefined, routes: [], havens: options.calm ? [spot] : [] }, dice(5), undefined, (_, present) => (options.willing === false || present.has(7) ? undefined : design()));
    let [most, came] = [0, 0];
    for (let t = 0; t < 1200; t++) {
      const before = roads.rovers.length;
      roads.update(1, [spot], 10, 0, 0, options.stealth ?? 1);
      if (roads.rovers.length > before) {
        came++;
        const [r] = roads.rovers.slice(-1);
        expect(Math.hypot(r.x - spot.x, r.y - spot.y)).toBeGreaterThan(450);
      }
      most = Math.max(most, roads.rovers.length);
      // Người trước bỏ về rồi thì người sau mới tới.
      if (t % 200 === 199) roads.rovers.length = 0;
    }
    return [most, came];
  };
  const [most, came] = count({});
  expect(most).toBe(1);
  expect(came).toBeGreaterThanOrEqual(3);
  expect(came).toBeLessThanOrEqual(4);
  for (const options of [{ calm: true }, { stealth: 0.3 }, { willing: false }]) expect(count(options)).toEqual([0, 0]);
});
