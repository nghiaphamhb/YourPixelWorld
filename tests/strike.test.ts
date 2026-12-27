import { expect, test } from 'vitest';
import { Beast } from '../src/sim/beast.ts';
import { Character } from '../src/sim/character.ts';
import { Combat } from '../src/sim/combat.ts';
import { stageById } from '../src/sim/cultivation.ts';
import { POOR_ROOT } from '../src/sim/origins.ts';
import { Cultivator } from '../src/sim/cultivator.ts';
import type { TreasureId } from '../src/sim/items.ts';
import { Navigator } from '../src/sim/navigator.ts';
import { SPECIES } from '../src/sim/species.ts';
import { SpiritSense } from '../src/sim/spiritSense.ts';
import { techniqueById } from '../src/sim/techniques.ts';

const navigator = new Navigator(4000, 3200, () => 1);
const bear = SPECIES.find((s) => s.id === 'bear')!;

/** Người ở (1000, 1000), mỗi con gấu ở một chỗ lệch cho trước. */
function meet(id: TreasureId, spots: [number, number][], stage = 'truc-co-1', canStand: (x: number, y: number) => boolean = () => true) {
  const body = new Character({ x: 1000, y: 1000 }, navigator, () => 1);
  const identity = { name: 'Thử', origin: 'Làng', age: 30, root: POOR_ROOT, stats: { bone: 10, wit: 10, soul: 10, agility: 10 } };
  const me = new Cultivator(identity, stageById(stage), body, new SpiritSense(stageById(stage)), () => ({ key: 'grassland', qi: 1 }));
  me.learn(techniqueById('truong-thanh'));
  me.take(id);
  me.equip(id);
  me.mana = me.maxMana;
  const bears = spots.map(([dx, dy], i) => new Beast(bear, `gau${i}`, { x: 1000 + dx, y: 1000 + dy }, 0, canStand));
  const combat = new Combat(me, () => bears);
  const run = (seconds: number) => {
    for (let t = 0; t < seconds * 60; t++) {
      me.update(1 / 60);
      combat.update(1 / 60);
    }
  };
  return { me, bears, combat, run };
}

test('phải Trúc Cơ mới ra đòn được; tốn linh lực, phải hồi, và không dùng được khi bay', () => {
  expect(meet('flying-sword', [], 'luyen-khi-10').combat.useArt('strike')).toBe('locked');
  const { me, combat, run } = meet('wind-fan', []);
  expect(combat.useArt('strike')).toBeUndefined();
  expect(me.mana).toBe(me.maxMana - 20);
  expect(combat.useArt('strike')).toBe('cooldown');
  run(10.1);
  me.takeOff();
  expect(combat.useArt('strike')).toBe('flying');
});

test('Ngự Kiếm xuyên qua cả hàng, trúng cả lượt đi lẫn lượt về, rồi về tay', () => {
  const { me, bears, combat, run } = meet('flying-sword', [[60, 0], [130, 0], [0, 100]]);
  combat.useArt('strike', { x: 1200, y: 993 });
  run(0.45);
  const once = me.attackPower * 2.2;
  expect(bears.map((b) => bear.health - b.health)).toEqual([once, once, 0].map((v) => expect.closeTo(v, 5)));
  run(1.2);
  expect(bears.map((b) => bear.health - b.health)).toEqual([once * 2, once * 2, 0].map((v) => expect.closeTo(v, 5)));
  expect(combat.blade).toBeUndefined();
});

test('Cuồng Phong hất văng thứ ở trước mặt và làm hỏng đòn sắp ra; vật cản thì chặn lại', () => {
  const { me, bears, combat, run } = meet('wind-fan', [[40, 0], [-40, 0]]);
  for (let i = 0; i < 600 && !bears[0].threat; i++) run(1 / 60);
  const { x } = bears[0];
  const behind = bears[1].health;
  combat.useArt('strike', { x: 1100, y: 1000 });
  expect(bears[0].threat).toBe(0);
  expect(bears[0].x).toBeCloseTo(x + 80, 0);
  expect([bears[0].health < bear.health, bears[1].health]).toEqual([true, behind]);
  expect(me.health).toBeGreaterThan(0);
  const walled = meet('wind-fan', [[40, 0]], 'truc-co-1', (px) => px < 1060);
  walled.combat.useArt('strike');
  expect(walled.bears[0].x).toBeLessThan(1060);
});

test('Thu Yêu hút yêu thú lại, bào máu, và chúng không đánh được khi đang bị hút', () => {
  const { me, bears, combat, run } = meet('cloud-gourd', [[80, 20], [-60, -30], [300, 0]]);
  combat.useArt('strike');
  run(2.9);
  for (const b of bears.slice(0, 2)) expect(Math.hypot(b.x - 1018, b.y - 1000)).toBeLessThan(10);
  expect(me.health).toBe(me.maxHealth);
  run(0.2);
  expect(bears.map((b) => bear.health - b.health)).toEqual([me.attackPower * 3.6, me.attackPower * 3.6, 0].map((v) => expect.closeTo(v, 5)));
  expect(combat.gourd).toBeUndefined();
});

test('bay lên thì pháp bảo quay về ngay', () => {
  const { me, combat, run } = meet('cloud-gourd', []);
  combat.useArt('strike');
  me.takeOff();
  run(0.1);
  expect(combat.gourd).toBeUndefined();
});
