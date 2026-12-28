import { expect, test } from 'vitest';
import { Beast } from '../src/sim/beast.ts';
import { Character } from '../src/sim/character.ts';
import { Combat, type ArtSlot } from '../src/sim/combat.ts';
import { stageById } from '../src/sim/cultivation.ts';
import { POOR_ROOT } from '../src/sim/origins.ts';
import { Cultivator } from '../src/sim/cultivator.ts';
import { Navigator } from '../src/sim/navigator.ts';
import { lockReason } from '../src/sim/skills.ts';
import { beastSprite } from '../src/render/beastSprites.ts';
import { POSES } from '../src/render/beasts/brush.ts';
import { rollLoot, SPECIES, type SpeciesId } from '../src/sim/species.ts';
import { Scan } from '../src/sim/scan.ts';
import { SpiritSense } from '../src/sim/spiritSense.ts';
import { techniqueById } from '../src/sim/techniques.ts';
import { RESPAWN_DAYS, Wilds } from '../src/sim/wilds.ts';

const navigator = new Navigator(4000, 3200, () => 1);
const speciesOf = (id: SpeciesId) => SPECIES.find((s) => s.id === id)!;

/** Người ở (1000, 1000), yêu thú cách một quãng về bên phải. */
function meet(id: SpeciesId, distance: number, technique = 'truong-thanh', stage = 'luyen-khi-7', chief = false) {
  const body = new Character({ x: 1000, y: 1000 }, navigator, () => 1);
  const identity = { name: 'Thử', origin: 'Làng', age: 16, root: POOR_ROOT, stats: { bone: 10, wit: 10, soul: 10, agility: 10 } };
  const me = new Cultivator(identity, stageById(stage), body, new SpiritSense(stageById(stage)), () => ({ key: 'grassland', qi: 1 }));
  me.learn(techniqueById(technique));
  me.mana = me.maxMana;
  me.health = me.maxHealth;
  const beast = new Beast(speciesOf(id), 'thu', { x: 1000 + distance, y: 1000 }, 0, () => true, chief);
  const combat = new Combat(me, () => [beast, ...beast.images]);
  const scan = new Scan();
  const run = (seconds: number, each = () => {}) => {
    for (let t = 0; t < seconds * 60; t++) {
      each();
      me.update(1 / 60);
      scan.update(1 / 60, me, combat.targets, []);
      combat.update(1 / 60);
    }
  };
  /** Chạy tới khi yêu thú sắp ra đòn. */
  const untilThreat = () => {
    for (let t = 0; t < 1200 && !beast.threat; t++) run(1 / 60);
    expect(beast.threat).toBeGreaterThan(0);
  };
  return { me, body, beast, combat, run, untilThreat };
}

test('yêu thú thấy người thì đuổi, báo trước rồi mới đánh trúng', () => {
  const { me, beast, run, untilThreat } = meet('wolf', 90);
  run(0.1);
  expect([beast.hostile, beast.alarm > 0]).toEqual([true, true]);
  untilThreat();
  expect(me.health).toBe(me.maxHealth);
  run(0.6);
  expect(me.health).toBeLessThan(me.maxHealth - 5);
});

test('lùi ra khỏi tầm hoặc nhảy đúng lúc thì đòn hụt', () => {
  const away = meet('bear', 60);
  away.untilThreat();
  away.me.walkTo({ x: 800, y: 1000 });
  away.run(0.95);
  expect(away.me.health).toBe(away.me.maxHealth);
  const hop = meet('bear', 60);
  hop.untilThreat();
  hop.run(0.65);
  hop.me.jump();
  hop.run(0.3);
  expect(hop.me.health).toBe(hop.me.maxHealth);
  expect(hop.combat.effects.some((e) => e.kind === 'dodged')).toBe(true);
});

test('liễm tức thì lẻn qua được; chạy đủ xa thì yêu thú bỏ cuộc, về tổ và hồi máu', () => {
  const sneak = meet('wolf', 80);
  sneak.me.setHiding(true);
  sneak.run(1);
  expect(sneak.beast.hostile).toBe(false);
  const { me, body, beast, run } = meet('bear', 60);
  run(0.1);
  beast.hurt(50);
  expect(beast.hostile).toBe(true);
  me.walkTo({ x: 200, y: 1000 });
  run(12);
  expect(beast.hostile).toBe(false);
  expect(me.health).toBeGreaterThan(0);
  run(12);
  expect(beast.health).toBe(beast.maxHealth);
  expect(Math.hypot(beast.x - 1060, beast.y - 1000)).toBeLessThan(90);
  expect(body.x).toBeCloseTo(200, 0);
});

test('sói bị thương nặng thì bỏ chạy', () => {
  const { beast, run } = meet('wolf', 40);
  run(0.1);
  beast.hurt(33);
  const { x } = beast;
  run(1);
  expect(beast.x).toBeGreaterThan(x + 30);
  expect(beast.hostile).toBe(false);
});

test('rắn cắn thì trúng độc, đỡ được thì không; Hồi Xuân giải độc', () => {
  const bitten = meet('snake', 40);
  bitten.untilThreat();
  bitten.run(0.7);
  expect(bitten.me.venom).toBeGreaterThan(0);
  expect(bitten.combat.useArt('art1')).toBeUndefined();
  expect(bitten.me.venom).toBe(0);
  const guarded = meet('snake', 40);
  guarded.untilThreat();
  guarded.me.setGuard(true);
  guarded.run(0.7);
  expect(guarded.me.venom).toBe(0);
  expect(guarded.me.health).toBeLessThan(guarded.me.maxHealth);
});

test('Thiết Nha Trư húc theo đường đã báo: đứng yên thì trúng, bước sang bên thì nó choáng', () => {
  const still = meet('boar', 90);
  still.untilThreat();
  expect(still.beast.omen).toMatchObject({ kind: 'lane' });
  still.run(1.5);
  expect(still.me.health).toBeLessThan(still.me.maxHealth - 5);
  expect(still.beast.dazed).toBe(0);

  const aside = meet('boar', 90);
  aside.untilThreat();
  // Đường húc chốt lại lúc còn 0,35 giây; sau đó mới bước ra.
  aside.run(0.5);
  aside.me.walkTo({ x: 1000, y: 1060 });
  aside.run(1);
  expect(aside.me.health).toBe(aside.me.maxHealth);
  expect(aside.beast.dazed).toBeGreaterThan(0);

  const hop = meet('boar', 90);
  hop.untilThreat();
  for (let t = 0; t < 300 && !hop.beast.rushing; t++) hop.run(1 / 60);
  hop.run(0.1);
  hop.me.jump();
  hop.run(1);
  expect(hop.me.health).toBe(hop.me.maxHealth);
});

test('Độc Chu phun tơ thì không bước đi được một lúc; đỡ được thì không dính', () => {
  const caught = meet('spider', 100);
  caught.untilThreat();
  caught.run(0.7);
  expect(caught.body.rooted).toBeGreaterThan(1);
  caught.me.walkTo({ x: 800, y: 1000 });
  expect(caught.me.jump()).toBe(false);
  caught.run(0.5);
  expect(caught.body.x).toBe(1000);
  // Đứt tơ thì tự đi tiếp tới chỗ đã nhấp.
  caught.run(2.5);
  expect(caught.body.x).toBeLessThan(980);

  const guarded = meet('spider', 100);
  guarded.untilThreat();
  guarded.me.setGuard(true);
  guarded.run(0.7);
  expect(guarded.body.rooted).toBe(0);
});

test('Thiết Giáp Giải chỉ hở mai sau khi ra đòn', () => {
  const { beast, run, untilThreat } = meet('crab', 60);
  expect(beast.hurt(50)).toBeCloseTo(10);
  untilThreat();
  expect(beast.hurt(50)).toBeCloseTo(10);
  run(1);
  expect(beast.threat).toBe(0);
  expect(beast.hurt(50)).toBe(50);
});

test('Huyết Bức cắn trúng thì hồi máu, bị đỡ thì không', () => {
  for (const guard of [false, true]) {
    const { me, beast, run, untilThreat } = meet('bat', 60);
    beast.hurt(30);
    const { health } = beast;
    untilThreat();
    if (guard) me.setGuard(true);
    run(0.6);
    expect(me.health).toBeLessThan(me.maxHealth);
    expect(beast.health > health).toBe(!guard);
  }
});

test('Sa Hạt chui dưới cát thì không đánh trúng, trồi lên đúng chỗ có vòng báo', () => {
  const flee = meet('scorpion', 100, 'xich-viem');
  flee.run(0.2);
  expect(flee.beast.hidden).toBe(true);
  expect(flee.beast.hurt(100)).toBe(0);
  flee.combat.useArt('art3');
  expect(flee.beast.health).toBe(flee.beast.maxHealth);
  flee.untilThreat();
  expect(flee.beast.omen).toMatchObject({ kind: 'ring' });
  flee.me.walkTo({ x: 1000, y: 1100 });
  flee.run(1);
  expect([flee.me.health, flee.beast.hidden]).toEqual([flee.me.maxHealth, false]);

  const stay = meet('scorpion', 100, 'xich-viem', 'truc-co-5');
  stay.untilThreat();
  stay.run(1);
  expect(stay.me.health).toBeLessThan(stay.me.maxHealth);
});

test('Phong Ưng bổ xuống vòng báo, với tới người đang bay, rồi phải đậu lại', () => {
  const { me, beast, run, untilThreat } = meet('eagle', 90, 'truong-thanh', 'truc-co-5');
  untilThreat();
  run(1.4);
  expect(me.health).toBeLessThan(me.maxHealth);
  expect(beast.settled).toBe(true);
  const { x, y } = beast;
  run(1);
  expect([beast.x, beast.y]).toEqual([x, y]);

  const hunter = new Beast(speciesOf('eagle'), 'ung', { x: 1000, y: 1000 }, 0, () => true);
  let blow;
  for (let t = 0; t < 600 && !blow; t++) blow = hunter.update(1 / 60, { x: 1080, y: 1000, stealth: 1, aloft: true });
  expect(blow).toMatchObject({ sky: true });
});

test('Huyễn Hồ tạo ảo ảnh: đánh trúng thì tan, quét thần thức thì tan và con thật choáng', () => {
  const { me, beast, combat, run } = meet('fox', 80, 'truong-thanh', 'truc-co-5');
  run(0.1);
  expect(beast.images).toHaveLength(2);
  const [first, second] = beast.images;
  expect([first.name, first.health, first.maxHealth]).toEqual([beast.name, beast.health, beast.maxHealth]);
  expect(first.hurt(500)).toBe(0);
  run(1 / 60);
  expect(beast.images).toEqual([second]);
  expect(beast.health).toBe(beast.maxHealth);
  expect(me.scan()).toBe(true);
  run(0.6);
  expect(beast.images).toEqual([]);
  expect(beast.dazed).toBeGreaterThan(0);
  expect(combat.targets).toEqual([beast]);
});

test('ảo ảnh không gây thương tích', () => {
  const { me, beast, run } = meet('fox', 80, 'truong-thanh', 'truc-co-5');
  run(0.1);
  // Con thật bị trói ở xa, chỉ còn ảo ảnh lao vào.
  beast.x = 1140;
  beast.bind(10);
  run(5);
  expect(me.health).toBe(me.maxHealth);
  expect(beast.images).toEqual([]);
});

test('Lôi Báo chớp ra sau lưng rồi đánh hai nhát', () => {
  const { me, body, beast, run, untilThreat } = meet('leopard', 120, 'truong-thanh', 'kim-dan-1');
  body.facingLeft = false;
  untilThreat();
  run(0.6);
  expect(beast.x).toBeLessThan(1000);
  let hits = 0;
  let { health } = me;
  run(1.3, () => {
    if (me.health < health - 1) hits++;
    health = me.health;
  });
  expect(hits).toBe(2);
});

test('con đầu đàn to khoẻ hơn và rơi đồ quý hơn', () => {
  const { beast } = meet('wolf', 100, 'truong-thanh', 'luyen-khi-7', true);
  const wolf = speciesOf('wolf');
  expect(beast.maxHealth).toBeGreaterThan(wolf.health * 2);
  expect(beast.girth).toBeGreaterThan(wolf.girth);
  expect(beast.name).toBe('Sói rừng đầu đàn');
  expect(rollLoot(wolf, () => 0.99)).toEqual(['pelt']);
  expect(rollLoot(wolf, () => 0.99, true)).toEqual(['core-low', 'pelt', 'core-high']);
});

test('kỹ năng mở ở tầng 1, 4 và 7', () => {
  const locks = (stage: string) => (['art1', 'art2', 'art3'] as ArtSlot[]).map((id) => lockReason(id, meet('wolf', 500, 'xich-viem', stage).me) === undefined);
  expect(locks('luyen-khi-3')).toEqual([true, false, false]);
  expect(locks('luyen-khi-4')).toEqual([true, true, false]);
  expect(locks('luyen-khi-7')).toEqual([true, true, true]);
});

test('Đằng Trói giữ chân yêu thú, Quy Tức làm nó bỏ đi và cử động là lộ', () => {
  const a = meet('wolf', 80);
  a.run(0.1);
  expect(a.combat.useArt('art2')).toBeUndefined();
  const { x } = a.beast;
  a.run(3.5);
  expect(a.beast.x).toBe(x);
  a.run(1);
  expect(a.beast.x).toBeLessThan(x);
  expect(meet('wolf', 300).combat.useArt('art2')).toBe('no-target');

  const b = meet('wolf', 80);
  b.run(0.1);
  expect(b.combat.useArt('art3')).toBeUndefined();
  b.run(1);
  expect([b.me.feigning, b.beast.hostile]).toEqual([true, false]);
  b.me.walkTo({ x: 900, y: 1000 });
  expect(b.me.feigning).toBe(false);

  // Giả chết lúc nó sắp ra đòn cũng kịp.
  const c = meet('bear', 40);
  c.untilThreat();
  c.combat.useArt('art3');
  c.run(2);
  expect([c.me.feigning, c.me.health]).toEqual([true, c.me.maxHealth]);
});

test('Viêm Giáp đốt lại kẻ đánh trúng, Bạo Viêm đánh quanh người', () => {
  const a = meet('bear', 40, 'xich-viem');
  a.combat.useArt('art2');
  a.untilThreat();
  a.run(1);
  expect(a.beast.health).toBeCloseTo(a.beast.maxHealth - a.me.attackPower);
  const b = meet('bear', 50, 'xich-viem');
  b.combat.useArt('art3');
  expect(b.beast.health).toBeCloseTo(b.beast.maxHealth - b.me.attackPower * 3);
});

test('Thế Thân hút yêu thú vào bóng, Nhất Kích chỉ dùng khi liễm tức', () => {
  const a = meet('wolf', 80, 'vo-anh');
  a.run(0.1);
  expect(a.combat.useArt('art2')).toBeUndefined();
  a.me.walkTo({ x: 1000, y: 1060 });
  a.run(4.5);
  expect(a.me.health).toBe(a.me.maxHealth);
  expect(Math.abs(a.beast.y - 1000)).toBeLessThan(10);

  const b = meet('bear', 26, 'vo-anh');
  expect(b.combat.useArt('art3')).toBe('not-hidden');
  b.me.setHiding(true);
  expect(b.combat.useArt('art3')).toBeUndefined();
  b.run(0.3);
  expect(b.beast.health).toBeCloseTo(b.beast.maxHealth - b.me.attackPower * 3);
});

test('luyện hoá yêu đan được tu vi, mất khí huyết, bị thương thì không cho', () => {
  const { me } = meet('wolf', 500, 'truong-thanh', 'luyen-khi-5');
  expect(me.refine('core-low')).toBe('none');
  me.take('core-low');
  me.take('core-low');
  me.take('pelt');
  expect(me.refine('pelt')).toBe('none');
  const { progress } = me;
  expect(me.refine('core-low')).toBeUndefined();
  expect(me.progress).toBe(progress + 150);
  expect(me.health).toBeCloseTo(me.maxHealth * 0.85);
  me.health = me.maxHealth * 0.2;
  expect(me.refine('core-low')).toBe('weak');
  expect(me.bag['core-low']).toBe(1);
});

test('tổ yêu thú cố định theo bản đồ, tránh nơi có người ở, và chỉ có con mới sau hai năm khi người chơi ở xa', () => {
  const land = { biomeAt: () => ({ key: 'forest' }), canStand: () => true, havens: [{ x: 5000, y: 5000 }] };
  const eye = { x: 5000, y: 5000 };
  const wilds = new Wilds(land);
  wilds.update(eye, 0);
  expect(wilds.beasts.length).toBeGreaterThan(5);
  const spots = (w: Wilds) => w.beasts.map((b) => `${b.key} ${b.x} ${b.y} ${b.species.id}`);
  const again = new Wilds(land);
  again.update(eye, 0);
  expect(spots(again)).toEqual(spots(wilds));
  for (const b of wilds.beasts) expect(Math.hypot(b.x - 5000, b.y - 5000)).toBeGreaterThan(400);

  const [prey] = wilds.beasts;
  prey.hurt(999);
  expect(wilds.update(eye, 100)).toEqual([prey]);
  expect(wilds.update(eye, 100)).toEqual([]);
  prey.fallen = 10;
  wilds.update(eye, 100);
  const alive = () => wilds.beasts.some((b) => b.key === prey.key);
  expect(alive()).toBe(false);
  // Tải lại trang cũng không làm nó sống lại.
  const reloaded = new Wilds(land, wilds.remembered(200));
  reloaded.update(eye, 200);
  expect(reloaded.beasts.some((b) => b.key === prey.key)).toBe(false);
  wilds.update({ x: prey.x, y: prey.y }, 100 + RESPAWN_DAYS);
  expect(alive()).toBe(false);
  wilds.update(eye, 100 + RESPAWN_DAYS);
  expect(alive()).toBe(true);
});

test('loài thêm sau có tổ riêng, không xê dịch tổ cũ; loài mạnh tránh xa làng khởi đầu', () => {
  const home = { x: 5000, y: 5000 };
  const at = (key: string, home?: { x: number; y: number }) => {
    const wilds = new Wilds({ biomeAt: () => ({ key }), canStand: () => true, havens: [], home });
    wilds.update({ x: 5000, y: 5000 }, 0, 2400);
    return wilds.beasts;
  };
  const old = at('forest').filter((b) => !b.key.startsWith('b'));
  // Vị trí này nằm trong bản lưu của người chơi (mã tổ đã dọn), không được đổi.
  expect(old.slice(0, 4).map((b) => `${b.key} ${b.species.id} ${b.x},${b.y}`)).toEqual(['9,5,0 wolf 4362,2649', '9,5,1 wolf 4376,2649', '10,5,0 wolf 5134,2747', '10,5,1 wolf 5148,2747']);
  expect(new Set(old.map((b) => b.species.wave))).toEqual(new Set([undefined]));
  const late = at('forest', home).filter((b) => b.species.wave);
  expect(new Set(late.map((b) => b.species.id))).toEqual(new Set(['boar', 'spider']));
  for (const b of late) if (b.species.remote) expect(Math.hypot(b.x - 5000, b.y - 5000)).toBeGreaterThan(b.species.remote - 60);
  expect(at('savanna', home).filter((b) => b.species.id === 'leopard').length).toBeLessThan(at('savanna').filter((b) => b.species.id === 'leopard').length);
  // Huyết Bức đi cả đàn.
  const flocks = new Map<string, number>();
  for (const b of at('blood-forest')) flocks.set(b.key.replace(/,\d+$/, ''), (flocks.get(b.key.replace(/,\d+$/, '')) ?? 0) + 1);
  for (const size of flocks.values()) expect([4, 5]).toContain(size);
});

test('mọi loài đủ bảy dáng cùng kích thước, đầu đàn vẽ to hơn', () => {
  for (const { id } of SPECIES) {
    const [usual, big] = [beastSprite(id), beastSprite(id, true)].map((sprite) => {
      const frames = POSES.map((pose) => sprite.rows(pose));
      expect(new Set(frames.map((rows) => `${rows[0].length}×${rows.length}`)).size, id).toBe(1);
      for (const rows of frames) expect(rows.join('').replace(/\./g, '').length, id).toBeGreaterThan(80);
      return frames[0].length;
    });
    expect(big, id).toBeGreaterThan(usual);
  }
});
