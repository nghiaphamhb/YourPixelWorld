import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { expect, test } from 'vitest';
import { POSES } from '../src/render/beasts/brush.ts';
import { bossSprite } from '../src/render/beastSprites.ts';
import { covers } from '../src/sim/boss.ts';
import { createBoss, Dens, densOf } from '../src/sim/dens.ts';
import { BOSS_RESPAWN_DAYS, BOSSES, DEN_CLEAR } from '../src/sim/bosses.ts';
import { Character } from '../src/sim/character.ts';
import { Combat } from '../src/sim/combat.ts';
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

/** Người ở (2000, 1600), boss nằm cách một quãng về bên phải. */
function meet(distance: number, stage = 'luyen-khi-10', design = king) {
  const body = new Character({ x: 2000, y: 1600 }, navigator, () => 1);
  const identity = { name: 'Thử', origin: 'Làng', age: 16, root: POOR_ROOT, stats: { bone: 10, wit: 10, soul: 10, agility: 10 } };
  const me = new Cultivator(identity, stageById(stage), body, new SpiritSense(stageById(stage)), () => ({ key: 'grassland', qi: 1 }));
  me.learn(techniqueById('truong-thanh'));
  me.health = me.maxHealth;
  me.mana = me.maxMana;
  const boss = createBoss(design, { x: 2000 + distance, y: 1600 }, () => true);
  const combat = new Combat(me, () => [boss, ...boss.pack]);
  const run = (seconds: number, each = () => {}) => {
    for (let t = 0; t < seconds * 60; t++) {
      each();
      me.update(1 / 60);
      combat.update(1 / 60);
    }
  };
  return { me, body, boss, combat, run };
}

test.each(BOSSES)('$name chỉ đánh trúng người đứng trong vùng đã báo, hoặc trong vũng độc', (design) => {
  const { me, body, boss, combat, run } = meet(120, 'nguyen-anh-10', design);
  let hits = 0;
  let red = false;
  let step = 0;
  let before = me.health;
  boss.health = boss.maxHealth * 0.6;
  run(150, () => {
    // Đi vòng vòng, lúc đứng lúc bước, để vừa trúng vừa trượt.
    if (step++ % 50 === 0) me.walkTo({ x: 2060 + Math.cos(step) * 70, y: 1600 + Math.sin(step * 1.7) * 70 });
    if (step === 3000) boss.hurt(boss.maxHealth * 0.2);
    for (const e of combat.effects) {
      if (e.kind !== 'hurt' || combat.lastFoe !== design.name) continue;
      hits++;
      expect(red).toBe(true);
    }
    combat.effects = [];
    // Bước tối đa một pixel mỗi khung, nên nới vùng ra một chút.
    red = [...boss.zones.map((z) => z.omen), ...boss.pools.map((pool) => ({ kind: 'ring' as const, ...pool }))].some((omen) => [[0, 0], [2, 0], [-2, 0], [0, 2], [0, -2]].some(([dx, dy]) => covers(omen, { x: body.x + dx, y: body.y + dy })));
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

/** Chạy tới khi cóc vừa bắt đầu lấy đà cho đòn cần xem; máu luôn đầy, đất luôn sạch độc. */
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
