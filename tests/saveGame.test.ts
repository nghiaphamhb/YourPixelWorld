import { expect, test } from 'vitest';
import { Character } from '../src/sim/character.ts';
import { POOR_ROOT, stageById } from '../src/sim/cultivation.ts';
import { Cultivator } from '../src/sim/cultivator.ts';
import { Exploration } from '../src/sim/exploration.ts';
import { Navigator } from '../src/sim/navigator.ts';
import { applySave, readSave, writeSave } from '../src/sim/saveGame.ts';
import { techniqueById } from '../src/sim/techniques.ts';
import { SpiritSense } from '../src/sim/spiritSense.ts';

const navigator = new Navigator(16000, 10000, () => 1);
function world() {
  const stage = stageById('luyen-khi-1');
  const body = new Character({ x: 2400, y: 5600 }, navigator, () => 1);
  const identity = { name: 'Vô Danh', origin: 'Làng', age: 16, root: POOR_ROOT, stats: { bone: 8, wit: 11, soul: 12, agility: 10 } };
  const me = new Cultivator(identity, stage, body, new SpiritSense(stage), () => ({ key: 'spirit-land', qi: 4 }));
  return { me, exploration: new Exploration(16000, 10000) };
}

function played() {
  const w = world();
  w.me.name = 'Lâm "Mộc" 木';
  w.me.learn(techniqueById('truong-thanh'));
  w.me.meditate();
  for (let i = 0; i < 40 * 30; i++) w.me.update(1 / 30);
  w.me.setHiding(true);
  for (let i = 0; i < 30; i++) w.me.update(1 / 30);
  w.me.body.x = 3000.25;
  w.me.body.facingLeft = true;
  w.exploration.reveal(2400, 5600, w.me.sense);
  w.exploration.reveal(3000, 5600, w.me.sense);
  return w;
}

test('lưu rồi đọc lại thì nhân vật, vị trí và nơi đã khám phá y như cũ', () => {
  const before = played();
  expect(before.me.stage.id).toBe('luyen-khi-2');
  const text = writeSave(before.me, before.exploration, {});
  const after = world();
  const save = readSave(text);
  after.me.name = save.name;
  applySave(save, after.me, after.exploration, () => true);
  expect(writeSave(after.me, after.exploration, {})).toBe(text);
  expect(after.exploration.clarity).toEqual(before.exploration.clarity);
  expect(after.me.body.x).toBe(3000.25);
  expect(after.me.sense.multiplier).toBe(1.2);
  // Tư thế không lưu: mở lại là đang đứng.
  expect([after.me.hiding, after.me.meditating]).toEqual([false, false]);
});

test('bản lưu đủ nhỏ kể cả khi khám phá cả thế giới', () => {
  const { me, exploration } = world();
  for (let y = 0; y < 10000; y += 300) for (let x = 0; x < 16000; x += 300) exploration.reveal(x, y, me.sense);
  expect(writeSave(me, exploration, {}).length).toBeLessThan(1_000_000);
});

test('bản lưu hỏng thì báo lỗi thay vì chơi tiếp với số sai', () => {
  const { me, exploration } = played();
  const good = JSON.parse(writeSave(me, exploration, {}));
  const broken = [
    '', '{', 'null', '[]',
    { ...good, version: 99 },
    { ...good, stage: 'khong-co' },
    { ...good, technique: 'khong-co' },
    { ...good, ageDays: null },
    { ...good, stats: undefined },
    { ...good, name: 5 },
    { ...good, bag: { vang: 3 } },
    { ...good, bag: { pelt: -1 } },
    { ...good, slain: null },
    { ...good, explored: { ...good.explored, cells: good.explored.cells.slice(0, 40) } },
  ];
  for (const b of broken) expect(() => readSave(typeof b === 'string' ? b : JSON.stringify(b)), JSON.stringify(b).slice(0, 80)).toThrow();
});

test('chỗ cũ không còn đứng được thì về nơi xuất phát', () => {
  const { me, exploration } = played();
  const after = world();
  applySave(readSave(writeSave(me, exploration, {})), after.me, after.exploration, () => false);
  expect([after.me.body.x, after.me.body.y]).toEqual([2400, 5600]);
  expect(after.me.stage.id).toBe('luyen-khi-2');
});

test('bản lưu cũ chưa có công pháp vẫn đọc được, giữ nguyên tu vi', () => {
  const { me, exploration } = played();
  const { technique: _, ...old } = JSON.parse(writeSave(me, exploration, {}));
  const after = world();
  applySave(readSave(JSON.stringify({ ...old, version: 1 })), after.me, after.exploration, () => true);
  expect([after.me.stage.id, after.me.technique]).toEqual(['luyen-khi-2', undefined]);
  expect(after.me.learn(techniqueById('xich-viem'))).toBe(true);
});

test('túi đồ và yêu thú đã hạ được lưu; bản lưu trước khi có yêu thú thì túi trống', () => {
  const { me, exploration } = played();
  me.take('pelt');
  me.take('pelt');
  const save = readSave(writeSave(me, exploration, { '3,4,0': 6000 }));
  expect(save.slain).toEqual({ '3,4,0': 6000 });
  const after = world();
  applySave(save, after.me, after.exploration, () => true);
  expect(after.me.bag).toEqual({ pelt: 2 });
  const { bag: _, slain: __, ...old } = JSON.parse(writeSave(me, exploration, {}));
  const migrated = readSave(JSON.stringify({ ...old, version: 2 }));
  expect([migrated.bag, migrated.slain]).toEqual([{}, {}]);
});
