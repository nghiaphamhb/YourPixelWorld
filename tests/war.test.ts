import { describe, expect, test } from 'vitest';
import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { Battle, FIELD_REACH, type BattleStage } from '../src/sim/battle.ts';
import { Character } from '../src/sim/character.ts';
import { STAGES, stageById } from '../src/sim/cultivation.ts';
import { Cultivator } from '../src/sim/cultivator.ts';
import { Duty, DUTY_NAMES } from '../src/sim/duties.ts';
import { Navigator, type Point } from '../src/sim/navigator.ts';
import { POOR_ROOT } from '../src/sim/origins.ts';
import { HALLS } from '../src/sim/ownSect.ts';
import { CALM_RADIUS } from '../src/sim/roads.ts';
import { Rover } from '../src/sim/rover.ts';
import { DUTIES, FOE, OWN_SITE, SECTS, Sects, siteOf, type SectId, type War } from '../src/sim/sects.ts';
import { SpiritSense } from '../src/sim/spiritSense.ts';
import { fellow, fieldOf, gatherForces, postsOf, pupilDesign, raider } from '../src/sim/warband.ts';
import { hash2 } from '../src/world/noise.ts';
import { WorldMap } from '../src/world/map.ts';
import { GROUNDS, SEATS } from '../src/world/sectGrounds.ts';

const STEP = 1 / 30;
const file = (name: string) => readFileSync(new URL(`../public/map/${name}`, import.meta.url));
const map = new WorldMap(JSON.parse(file('map.json').toString()), inflateSync(file('biomes.bin')));
const navigator = new Navigator(map.width, map.height, (x, y, size) => map.areaCost(x, y, size));
const canStand = (x: number, y: number) => map.moveCostAt(x, y) > 0;
const costAt = (x: number, y: number) => map.moveCostAt(x, y);
const isCalm = (p: Point) => map.havens.some((h) => Math.hypot(h.x - p.x, h.y - p.y) < Math.max(CALM_RADIUS, h.reach ?? 0));
const apart = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const placeOf = (id: string) => map.sites.find((s) => s.id === id)!;
const dice = (seed: number) => {
  let n = 0;
  return () => hash2(seed, n++, 77);
};
const IDS: SectId[] = [...SECTS.map((s) => s.id), 'own'];
const MINE = STAGES.indexOf(stageById('truc-co-5'));

function founded(stage = 'kim-dan-1'): { me: Cultivator; sects: Sects } {
  const me = new Cultivator({ name: 'Thử', origin: 'Làng', age: 20, root: POOR_ROOT, stats: { bone: 10, wit: 10, soul: 10, agility: 10 } }, stageById(stage), new Character({ x: 0, y: 0 }, navigator, () => 1), new SpiritSense(stageById(stage)), () => undefined);
  me.stones = 9999;
  const sects = new Sects('thu');
  sects.found(me, 'Thanh Vân Môn', 'green', 0);
  return { me, sects };
}

describe('chiến địa', () => {
  test('chỗ hiện ra, chỗ dàn quân, trụ trận đều đứng được, đi bộ tới nhau được, kể cả khi sơn môn đã xây đủ', () => {
    const own = new WorldMap(JSON.parse(file('map.json').toString()), inflateSync(file('biomes.bin')));
    own.rebuild(['main', ...HALLS.map((h) => h.id)]);
    for (const ground of [map, own]) {
      for (const war of [...IDS.map((sect) => ({ sect, kind: 'defend' as const })), { sect: 'own' as const, kind: 'assault' as const }]) {
        const { centre, entry, ours, theirs, pillars } = fieldOf(ground.sites, { ...war, year: 0 });
        for (const p of [entry, ours, theirs, ...pillars]) {
          expect(ground.moveCostAt(p.x, p.y), `${war.sect} ${war.kind} ${p.x},${p.y}`).toBeGreaterThan(0);
          expect(apart(navigator.findRoute(entry, p).end, p), `${war.sect} ${war.kind}`).toBeLessThan(40);
          expect(apart(p, centre)).toBeLessThan(FIELD_REACH / 2);
        }
      }
    }
  });

  test('chỗ ngồi trong sân của đệ tử không vướng nhà nào, không trùng nhau', () => {
    const own = new WorldMap(JSON.parse(file('map.json').toString()), inflateSync(file('biomes.bin')));
    own.rebuild(['main', ...HALLS.map((h) => h.id)]);
    const site = placeOf(OWN_SITE);
    for (const ground of [map, own]) for (const [dx, dy] of SEATS) expect(ground.moveCostAt(site.x + dx, site.y + dy), `${dx},${dy}`).toBeGreaterThan(0);
    SEATS.forEach(([x, y], i) => SEATS.slice(i + 1).forEach(([u, v]) => expect(Math.hypot(x - u, y - v)).toBeGreaterThan(24)));
  });
});

/** Dựng một trận trên bản đồ thật. */
function wage(sects: Sects, war: War, seed: number, mine = MINE) {
  const random = dice(seed);
  const people: Rover[] = [];
  const field = fieldOf(map.sites, war);
  const forces = gatherForces(sects, war, mine, { ours: [], theirs: [] }, random);
  const battle = new Battle(war, field, forces, { canStand, bring: (design, at) => people[people.push(new Rover(design, [at], 0, 1, { navigator, costAt, isCalm }, random)) - 1] }, random);
  return { battle, field, people };
}
/** Người chơi đứng yên một chỗ, không tính vào trận. */
function run(battle: Battle, people: Rover[], me: Point & { dead: boolean }, seconds: number, each: () => void = () => {}): BattleStage[] {
  const stages: BattleStage[] = [battle.stage];
  for (let t = 0; t < seconds && battle.stage !== 'over'; t += STEP) {
    battle.update(STEP, me);
    for (const p of people) p.update(STEP, { ...me, sheltered: true } as never);
    each();
    if (stages.at(-1) !== battle.stage) stages.push(battle.stage);
  }
  return stages;
}

describe('đại chiến', () => {
  const defend: War = { year: 20, sect: 'van-an-tong', kind: 'defend' };
  const assault: War = { year: 20, sect: 'van-an-tong', kind: 'assault' };
  /** Chặng nào cũng hạ sạch phe địch ngay khi họ tới. */
  const sweep = (battle: Battle) => () => {
    for (const s of battle.standing('theirs')) s.hurt(1e9);
    if (!battle.defending) for (const p of battle.pillars) if (!p.down && battle.stage === 'pillars') p.hurt(1e9);
  };

  test('qua đủ ba chặng theo thứ tự rồi thắng, mỗi chặng mới thì được tiếp thuốc', () => {
    for (const war of [defend, assault]) {
      const { battle, field, people } = wage(new Sects('a'), war, 3);
      let healed = 0;
      const strike = sweep(battle);
      const stages = run(battle, people, { ...field.entry, dead: false }, 120, () => {
        if (battle.respite) healed++;
        battle.respite = false;
        strike();
      });
      expect(stages).toEqual(['muster', 'pillars', 'melee', 'duel', 'over']);
      expect([battle.won, battle.retreated, healed]).toEqual([true, false, 2]);
    }
  });

  test('bỏ đi quá xa là rút lui, ngã xuống là thua', () => {
    const fled = wage(new Sects('a'), defend, 4);
    run(fled.battle, fled.people, { x: fled.field.centre.x, y: fled.field.centre.y + FIELD_REACH + 50, dead: false }, 10);
    expect([fled.battle.stage, fled.battle.retreated, fled.battle.won]).toEqual(['over', true, false]);
    const dead = wage(new Sects('a'), defend, 4);
    run(dead.battle, dead.people, { ...dead.field.entry, dead: true }, 1);
    expect([dead.battle.stage, dead.battle.retreated, dead.battle.won]).toEqual(['over', false, false]);
  });

  test('thế lực mạnh hơn thì đông người và đánh đau hơn; hộ sơn đại trận làm trụ bền gấp đôi', () => {
    const weak = new Sects('a');
    weak.record.powers['van-an-tong'] = 15;
    const strong = new Sects('a');
    strong.record.powers['van-an-tong'] = 90;
    const [few, many] = [weak, strong].map((s) => gatherForces(s, defend, MINE, { ours: [], theirs: [] }, dice(1)));
    expect(many.ours.length).toBeGreaterThan(few.ours.length);
    expect(many.might.ours).toBeGreaterThan(few.might.ours);
    const { me, sects } = founded();
    const war: War = { year: 20, sect: 'own', kind: 'defend' };
    expect(gatherForces(sects, war, 21, { ours: [], theirs: [] }, dice(1)).sturdy).toBe(1);
    sects.own!.halls.array = 1;
    expect(gatherForces(sects, war, 21, { ours: [], theirs: [] }, dice(1)).sturdy).toBe(2);
    expect(me.dead).toBe(false);
  });

  test('đệ tử lành lặn thì ra trận cùng chưởng môn, người còn yếu thì có tán tu tới giúp thêm', () => {
    const { sects } = founded();
    const war: War = { year: 20, sect: 'own', kind: 'defend' };
    const [a, b] = sects.own!.disciples;
    b.hurt = 99;
    const { ours } = gatherForces(sects, war, 21, { ours: [], theirs: [] }, dice(1));
    expect(ours.filter((d) => d.pupil).map((d) => d.pupil!.id)).toEqual([a.id]);
    expect(ours.filter((d) => d.rank >= 15).length).toBeGreaterThanOrEqual(5);
  });

  test('phản đồ đứng ở phe địch', () => {
    const { sects } = founded();
    sects.own!.traitors = [{ name: 'Viên Đại Hổ', look: 'swordling', rank: 8 }];
    const { theirs } = gatherForces(sects, { year: 20, sect: 'own', kind: 'defend' }, 21, { ours: [], theirs: [] }, dice(1));
    expect(theirs.some((d) => d.name.startsWith('Viên Đại Hổ') && d.kind === 'cultist')).toBe(true);
  });
});

describe('việc tông môn', () => {
  /** Một việc ở sơn môn thật; ai hiện ra thì nằm trong people. */
  function serve(kind: (typeof DUTIES)[number], sect: SectId, seed: number) {
    const random = dice(seed);
    const sects = sect === 'own' ? founded().sects : new Sects('a');
    const people: Rover[] = [];
    const posts = postsOf(map.sites, sect);
    const duty = new Duty(kind, {
      ...posts, canStand, isCalm,
      isReachable: (p) => apart(navigator.findRoute(posts.gate, p).end, p) < 40,
      bring: (design, at) => people[people.push(new Rover(design, [at], 0, 1, { navigator, costAt, isCalm }, random)) - 1],
      foe: () => raider(10, random), mate: () => fellow(sects, sect, 10, random),
    }, random);
    return { duty, posts, people };
  }

  test('tên việc nào cũng có; cổng và linh mạch của cả bốn nơi đi bộ tới nhau được, không quá xa', () => {
    for (const kind of DUTIES) expect(DUTY_NAMES[kind]).toBeTruthy();
    for (const sect of IDS) {
      const { gate, vein } = postsOf(map.sites, sect);
      expect(canStand(gate.x, gate.y), sect).toBe(true);
      const { points, end } = navigator.findRoute(gate, vein);
      expect(apart(end, vein), sect).toBeLessThan(60);
      const length = points.reduce((sum, p, i) => sum + apart(p, points[i - 1] ?? gate), 0);
      expect(length, sect).toBeGreaterThan(350);
      expect(length, sect).toBeLessThan(2600);
      expect(GROUNDS[siteOf(sect)]).toBeDefined();
    }
  });

  test('tuần sơn: nơi nào cũng có ba chỗ để xem, tới hết thì xong', () => {
    for (const sect of IDS) {
      const { duty, people } = serve('patrol', sect, 5);
      expect(duty.goals.length, sect).toBe(3);
      for (let i = 0; i < 400 && !duty.ending; i++) {
        duty.update(STEP, { ...duty.goals[0], dead: false });
        for (const p of people) if (!p.down) p.hurt(1e9);
      }
      expect(duty.ending, sect).toBe('done');
    }
  });

  test('đồng môn gục, trụ linh mạch vỡ hay bỏ đi xa là hỏng; bỏ giữa chừng thì ai về chỗ nấy', () => {
    const escort = serve('escort', 'van-an-tong', 6);
    escort.duty.mates[0].hurt(1e9);
    escort.duty.update(STEP, { ...escort.posts.gate, dead: false });
    expect(escort.duty.ending).toBe('fallen');
    const vein = serve('vein', 'van-an-tong', 6);
    vein.duty.update(STEP, { ...vein.posts.vein, dead: false });
    expect(vein.duty.mates.length).toBe(2);
    vein.duty.pillar!.health = 0;
    vein.duty.update(STEP, { ...vein.posts.vein, dead: false });
    expect(vein.duty.ending).toBe('fallen');
    const left = serve('escort', 'van-an-tong', 6);
    for (let t = 0; t < 15; t += STEP) left.duty.update(STEP, { x: left.posts.gate.x + 2000, y: left.posts.gate.y, dead: false });
    expect(left.duty.ending).toBe('left');
    const dropped = serve('vein', 'van-an-tong', 6);
    dropped.duty.update(STEP, { ...dropped.posts.vein, dead: false });
    dropped.duty.end('left');
    expect(dropped.duty.mates.every((m) => !m.troop)).toBe(true);
    expect(dropped.duty.mark).toBeUndefined();
  });

  test('đệ tử của mình mang đúng mã để biết ai vừa gục', () => {
    const { sects } = founded();
    const [one] = sects.own!.disciples;
    expect(pupilDesign(sects, one, []).pupil!.id).toBe(one.id);
    expect(placeOf(FOE)).toBeDefined();
  });
});
