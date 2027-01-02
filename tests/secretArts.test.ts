import { expect, test } from 'vitest';
import { Beast } from '../src/sim/beast.ts';
import { Character } from '../src/sim/character.ts';
import { Combat, type Target } from '../src/sim/combat.ts';
import { stageById } from '../src/sim/cultivation.ts';
import { Cultivator } from '../src/sim/cultivator.ts';
import { placesOf } from '../src/sim/fortunes.ts';
import { bequestOf, BEQUESTS, copyManual, divine, HIDDEN, hidingPlace, manualAt } from '../src/sim/manuals.ts';
import { Navigator } from '../src/sim/navigator.ts';
import { POOR_ROOT } from '../src/sim/origins.ts';
import { isSecret } from '../src/sim/secretArts.ts';
import { SPECIES } from '../src/sim/species.ts';
import { SpiritSense } from '../src/sim/spiritSense.ts';
import { SPECIALS, techniqueById, TECHNIQUES } from '../src/sim/techniques.ts';
import { FOLK } from '../src/sim/folk.ts';
import { ICONS } from '../src/ui/skillIcons.ts';

const navigator = new Navigator(4000, 3200, () => 1);

function fighter(technique: string, away = 60, count = 1, age = 30) {
  const body = new Character({ x: 1000, y: 1000 }, navigator, () => 1);
  const identity = { hero: 'thuhero', name: 'Thử', origin: 'Làng', age, root: POOR_ROOT, stats: { bone: 10, wit: 10, soul: 10, agility: 10 } };
  const me = new Cultivator(identity, stageById('luyen-khi-9'), body, new SpiritSense(stageById('luyen-khi-9')), () => ({ key: 'grassland', qi: 1 }));
  me.learn(techniqueById(technique));
  me.health = me.maxHealth;
  me.mana = me.maxMana;
  const foes: Target[] = Array.from({ length: count }, (_, i) => new Beast(SPECIES.find((s) => s.id === 'bear')!, `thử${i}`, { x: 1000 + away + i * 16, y: 1000 }, 0, () => true));
  const combat = new Combat(me, () => foes);
  const run = (seconds: number) => {
    for (let t = 0; t < seconds - 1e-9; t += 0.05) {
      combat.update(0.05);
      me.update(0.05);
    }
  };
  return { me, body, foes, combat, run };
}
const lost = (t: Target) => t.maxHealth - t.health;

test('mỗi bộ ba kỹ năng ở tầng 1, 4, 7, có hình và có cách đánh', () => {
  expect(SPECIALS).toHaveLength(4);
  for (const t of SPECIALS) {
    expect(t.arts.map((a) => a.level)).toEqual([1, 4, 7]);
    for (const a of t.arts) {
      expect(isSecret(a.id), a.id).toBe(true);
      expect(ICONS[a.id].rows.every((r) => r.length === 12) && ICONS[a.id].rows.length === 12, a.id).toBe(true);
    }
  }
  const ids = [...TECHNIQUES, ...SPECIALS].map((t) => t.id);
  expect(new Set(ids).size).toBe(ids.length);
});

test('Kiếm Khí xuyên qua cả hàng, Nhất Tự Trảm lướt qua rồi đứng sau lưng', () => {
  const { foes, combat, body, run } = fighter('thai-hu', 60, 3);
  expect(combat.useArt('art1')).toBeUndefined();
  run(1);
  for (const f of foes) expect(lost(f)).toBeGreaterThan(0);
  const before = foes.map(lost);
  combat.lock.hold(foes[0]);
  combat.cooldowns.art2 = 0;
  expect(combat.useArt('art2')).toBeUndefined();
  run(0.6);
  expect(body.x).toBeGreaterThan(foes[0].x - 8);
  expect(lost(foes[0])).toBeGreaterThan(before[0]);
});

test('Hộ Thân Kiếm chém nhiều lượt rồi tắt', () => {
  const { foes, combat, run } = fighter('thai-hu', 30);
  expect(combat.useArt('art3')).toBeUndefined();
  run(2);
  const early = lost(foes[0]);
  expect(early).toBeGreaterThan(0);
  expect(combat.secret.isRunning('sword-ring')).toBe(true);
  run(8);
  expect(combat.secret.ring).toBeUndefined();
});

test('băng làm chậm, Băng Giáp đỡ thay rồi vỡ', () => {
  const { me, foes, combat, run } = fighter('han-nguyet', 80);
  expect(combat.useArt('art1')).toBeUndefined();
  run(0.5);
  expect(combat.burdens.get(foes[0])).toMatchObject({ cold: true, pace: 0.5 });
  expect(combat.useArt('art2')).toBeUndefined();
  const full = me.health;
  const { pool } = combat.secret.shell!;
  expect(pool).toBeCloseTo(me.maxHealth * 0.3);
  expect(combat.secret.absorb(pool * 0.5)).toBe(0);
  expect(me.health).toBe(full);
  expect(combat.secret.absorb(pool)).toBeCloseTo(pool * 0.5);
  expect(combat.secret.shell).toBeUndefined();
});

test('Địa Thứ đánh mỗi kẻ một lần, Thạch Phu giảm sát thương', () => {
  const { foes, me, combat, run } = fighter('hau-tho', 40);
  expect(combat.useArt('art1')).toBeUndefined();
  run(1);
  expect(lost(foes[0])).toBeCloseTo(me.attackPower * 2.4, 0);
  expect(combat.secret.armour).toBe(1);
  combat.useArt('art2');
  expect(combat.secret.armour).toBe(0.6);
  run(9);
  expect(combat.secret.armour).toBe(1);
});

test('U Minh Hoả tự tìm kẻ địch, Nhiếp Hồn rút máu về, Hoá Vụ tan khi ra đòn', () => {
  const { foes, me, combat, run } = fighter('u-minh', 90);
  expect(combat.useArt('art1')).toBeUndefined();
  run(1);
  expect(combat.secret.haunts.has(foes[0])).toBe(true);
  const burnt = lost(foes[0]);
  run(2);
  expect(lost(foes[0])).toBeGreaterThan(burnt);
  me.health = me.maxHealth * 0.5;
  const hurt = me.health;
  expect(combat.useArt('art2')).toBeUndefined();
  run(1.2);
  expect(me.health).toBeGreaterThan(hurt);
  expect(combat.useArt('art3')).toBeUndefined();
  expect(me.misty).toBe(true);
  expect(me.stealth).toBe(0);
  me.cast(1);
  expect(me.misty).toBe(false);
});

test('đổi bộ thì kỹ năng đổi theo phím, linh lực cạn, khí huyết giữ nguyên phần', () => {
  const { me, combat, run } = fighter('truong-thanh', 900);
  const other = techniqueById('hau-tho');
  expect(combat.practise(other)).toBe('unknown');
  expect(me.acquire(other)).toBe(true);
  expect(me.acquire(other)).toBe(false);
  me.health = me.maxHealth * 0.5;
  combat.update(0.05);
  run(6);
  me.health = me.maxHealth * 0.5;
  expect(combat.practise(other)).toBeUndefined();
  expect(me.technique).toBe(other);
  expect(me.loadout.map((a) => a.id)).toEqual(other.arts.map((a) => a.id));
  expect(me.mana).toBe(0);
  expect(me.health / me.maxHealth).toBeCloseTo(0.5);
  expect(me.techniques).toHaveLength(2);
});

test('bộ làm giảm thọ nguyên thì người già không vận được', () => {
  const { me } = fighter('truong-thanh', 900, 1, 78);
  const u = techniqueById('u-minh');
  me.acquire(u);
  expect(me.practiseBlock(u)).toBe(me.age >= me.lifespan - me.technique!.lifespan - 31 ? 'lifespan' : undefined);
});

test('chép sách ở tông môn phải đủ điều kiện', () => {
  for (const b of BEQUESTS) expect(FOLK.some((f) => f.name === b.keeper), b.keeper).toBe(true);
  const { me } = fighter('truong-thanh');
  const sword = bequestOf('Tống Minh')!;
  me.stones = 1000;
  expect(copyManual(me, sword)).toBe(false);
  me.trophies['wolf-king'] = 1;
  expect(copyManual(me, sword)).toBe(true);
  expect(me.stones).toBe(700);
  expect(copyManual(me, sword)).toBe(false);
  const ice = bequestOf('Lãnh Thư')!;
  me.take('ice-lotus', 3);
  expect(copyManual(me, ice)).toBe(true);
  expect(me.bag['ice-lotus']).toBe(1);
});

test('hai bộ giấu nằm ở hai nơi khác nhau, mỗi nhân vật một chỗ, và luôn tìm được', () => {
  const places = placesOf({ x: 4800, y: 11200 });
  const spots = new Set<string>();
  for (let i = 0; i < 12; i++) {
    const { me } = fighter('truong-thanh');
    Object.assign(me, { hero: `nhanvat${i}` });
    const found = HIDDEN.map((h) => hidingPlace(me, places, h)!);
    expect(found[0]).not.toBe(found[1]);
    expect(found.every((p) => p.rank > 1)).toBe(true);
    spots.add(found[0].id);
    // Hưởng hết phế tích từ trước thì sách nằm ở nơi khác.
    for (const p of places.filter((p) => p.kind === 'ruin')) me.fortunes.done[p.id] = 1;
    const moved = hidingPlace(me, places, HIDDEN[0])!;
    expect(moved.kind).not.toBe('ruin');
    expect(moved).not.toBe(hidingPlace(me, places, HIDDEN[1]));
    expect(manualAt(me, places, moved)?.id).toBe('hau-tho');
    expect(divine(me, places, { x: 0, y: 0, name: 'làng' }, [{ x: 0, y: 0, name: 'vùng' }], i)).toHaveLength(2);
  }
  expect(spots.size).toBeGreaterThan(2);
});
