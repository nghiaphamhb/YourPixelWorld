import { expect, test } from 'vitest';
import { Beast } from '../src/sim/beast.ts';
import { BOSSES } from '../src/sim/bosses.ts';
import { Character } from '../src/sim/character.ts';
import type { Target } from '../src/sim/combat.ts';
import { stageById } from '../src/sim/cultivation.ts';
import { Cultivator } from '../src/sim/cultivator.ts';
import { Navigator } from '../src/sim/navigator.ts';
import { POOR_ROOT } from '../src/sim/origins.ts';
import { Scan } from '../src/sim/scan.ts';
import { SPECIES, type SpeciesId } from '../src/sim/species.ts';
import { MARK_SECONDS, SpiritSense } from '../src/sim/spiritSense.ts';

const navigator = new Navigator(4000, 3200, () => 1);
const beastAt = (id: SpeciesId, distance: number, chief = false) => new Beast(SPECIES.find((s) => s.id === id)!, `${id}${distance}`, { x: 1000 + distance, y: 1000 }, 0, () => true, chief);

function setup(stage: string, targets: Target[], herbs: { x: number; y: number }[] = []) {
  const body = new Character({ x: 1000, y: 1000 }, navigator, () => 1);
  const identity = { name: 'Thử', origin: 'Làng', age: 16, root: POOR_ROOT, stats: { bone: 10, wit: 10, soul: 10, agility: 10 } };
  const me = new Cultivator(identity, stageById(stage), body, new SpiritSense(stageById(stage)), () => ({ key: 'grassland', qi: 1 }));
  const scan = new Scan();
  const run = (seconds: number) => {
    for (let t = 0; t < seconds * 60; t++) {
      me.update(1 / 60);
      scan.update(1 / 60, me, targets, herbs);
    }
  };
  return { me, scan, run };
}

test('sóng tới đâu đánh dấu tới đó, màu theo hơn kém, 20 giây sau thì hết', () => {
  const wolf = beastAt('wolf', 100);
  const fox = beastAt('fox', 400);
  const wyrm = beastAt('wyrm', 420);
  const far = beastAt('wolf', 900);
  const herb = { x: 1000, y: 800 };
  const { me, scan, run } = setup('luyen-khi-10', [wolf, fox, wyrm, far], [herb]);
  run(0.1);
  expect(scan.marks.size).toBe(0);
  expect(me.scan()).toBe(true);
  run(0.3);
  expect([...scan.marks.keys()]).toEqual([wolf, herb]);
  run(0.7);
  expect([wolf, fox, wyrm, far, herb].map((t) => scan.marks.get(t)?.kind)).toEqual(['weak', 'even', 'strong', undefined, 'herb']);
  // Bị hạ, bị hái thì mất dấu ngay.
  wolf.health = 0;
  run(1 / 60);
  expect(scan.marks.has(wolf)).toBe(false);
  run(MARK_SECONDS);
  expect(scan.marks.size).toBe(0);
});

test('từ Kim Đan thì yêu thú kém một cảnh giới bị choáng, ngang cảnh giới thì không; dưới Kim Đan thì không ai choáng', () => {
  for (const [stage, dazed] of [['truc-co-10', [false, false, false]], ['kim-dan-1', [true, true, false]], ['nguyen-anh-1', [true, true, true]]] as const) {
    const beasts = [beastAt('wolf', 60), beastAt('fox', 80), beastAt('wyrm', 90)];
    const { me, run } = setup(stage, beasts);
    me.scan();
    run(0.5);
    expect(beasts.map((b) => b.dazed > 0), stage).toEqual(dazed);
  }
});

test('Sa Hạt đang chui dưới cát thì phải trồi lên, nghỉ một lúc mới đánh tiếp', () => {
  const scorpion = beastAt('scorpion', 100);
  const { me, run } = setup('luyen-khi-7', [scorpion]);
  for (let t = 0; t < 300 && !scorpion.hidden; t++) scorpion.update(1 / 60, { x: 1000, y: 1000, stealth: 1 });
  expect(scorpion.hidden).toBe(true);
  me.scan();
  run(0.6);
  expect([scorpion.hidden, scorpion.threat, scorpion.dazed]).toEqual([false, 0, 0]);
  scorpion.update(1 / 60, { x: 1000, y: 1000, stealth: 1 });
  expect(scorpion.hidden).toBe(false);
});

test('đầu đàn được tính là mạnh hơn đồng loại, boss nào cũng có bậc đúng như lời ghi', () => {
  expect(beastAt('bear', 0, true).rank).toBeGreaterThan(beastAt('bear', 0).rank);
  for (const b of BOSSES) expect(stageById(b.stage).name.replace(/ \(.*/, ''), b.id).toBe(b.level);
});
