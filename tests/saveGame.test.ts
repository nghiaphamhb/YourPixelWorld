import { expect, test } from 'vitest';
import { Character } from '../src/sim/character.ts';
import { stageById } from '../src/sim/cultivation.ts';
import { POOR_ROOT } from '../src/sim/origins.ts';
import { Cultivator } from '../src/sim/cultivator.ts';
import { Exploration } from '../src/sim/exploration.ts';
import { Navigator } from '../src/sim/navigator.ts';
import { applySave, readSave, writeSave } from '../src/sim/saveGame.ts';
import { scriptureById, techniqueById } from '../src/sim/techniques.ts';
import { SpiritSense } from '../src/sim/spiritSense.ts';

const navigator = new Navigator(32000, 20000, () => 1);
function world() {
  const stage = stageById('luyen-khi-1');
  const body = new Character({ x: 2400, y: 5600 }, navigator, () => 1);
  const identity = { name: 'Vô Danh', origin: 'Làng', age: 16, root: POOR_ROOT, stats: { bone: 8, wit: 11, soul: 12, agility: 10 } };
  const me = new Cultivator(identity, stage, body, new SpiritSense(stage), () => ({ key: 'spirit-land', qi: 4 }));
  return { me, exploration: new Exploration(32000, 20000) };
}

function played() {
  const w = world();
  w.me.name = 'Lâm "Mộc" 木';
  w.me.learn(techniqueById('truong-thanh'));
  w.me.meditate();
  for (let i = 0; i < 25 * 30; i++) w.me.update(1 / 30);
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
  const text = writeSave(before.me, before.exploration, { slain: {}, picked: {}, trade: { year: 0, bought: {} } });
  const after = world();
  const save = readSave(text);
  after.me.name = save.name;
  applySave(save, after.me, after.exploration, () => true);
  expect(writeSave(after.me, after.exploration, { slain: {}, picked: {}, trade: { year: 0, bought: {} } })).toBe(text);
  expect(after.exploration.clarity).toEqual(before.exploration.clarity);
  expect(after.me.body.x).toBe(3000.25);
  expect(after.me.sense.multiplier).toBe(1.2);
  // Tư thế không lưu: mở lại là đang đứng.
  expect([after.me.hiding, after.me.meditating]).toEqual([false, false]);
});

test('bản lưu đủ nhỏ kể cả khi khám phá cả thế giới', () => {
  const { me, exploration } = world();
  for (let y = 0; y < 20000; y += 300) for (let x = 0; x < 32000; x += 300) exploration.reveal(x, y, me.sense);
  expect(writeSave(me, exploration, { slain: {}, picked: {}, trade: { year: 0, bought: {} } }).length).toBeLessThan(1_000_000);
});

test('bản lưu hỏng thì báo lỗi thay vì chơi tiếp với số sai', () => {
  const { me, exploration } = played();
  const good = JSON.parse(writeSave(me, exploration, { slain: {}, picked: {}, trade: { year: 0, bought: {} } }));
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
    { ...good, root: 'khong-co' },
    { ...good, robe: null },
    { ...good, look: undefined },
    { ...good, treasure: 'khong-co' },
    { ...good, natal: { id: 'pelt', nurture: 0 } },
    { ...good, natal: { id: 'wind-fan' } },
    { ...good, trade: undefined },
    { ...good, peak: 'pham-nhan' },
    { ...good, breaking: undefined },
    { ...good, boosts: { pelt: { left: 5, power: 1 } } },
    { ...good, doses: { 'mend-pill': { count: null, wait: 5 } } },
    { ...good, explored: { ...good.explored, cells: good.explored.cells.slice(0, 40) } },
  ];
  for (const b of broken) expect(() => readSave(typeof b === 'string' ? b : JSON.stringify(b)), JSON.stringify(b).slice(0, 80)).toThrow();
});

test('chỗ cũ không còn đứng được thì về nơi xuất phát', () => {
  const { me, exploration } = played();
  const after = world();
  applySave(readSave(writeSave(me, exploration, { slain: {}, picked: {}, trade: { year: 0, bought: {} } })), after.me, after.exploration, () => false);
  expect([after.me.body.x, after.me.body.y]).toEqual([2400, 5600]);
  expect(after.me.stage.id).toBe('luyen-khi-2');
});

test('bản lưu cũ chưa có công pháp vẫn đọc được, giữ nguyên tu vi', () => {
  const { me, exploration } = played();
  const { technique: _, ...old } = JSON.parse(writeSave(me, exploration, { slain: {}, picked: {}, trade: { year: 0, bought: {} } }));
  const after = world();
  applySave(readSave(JSON.stringify({ ...old, version: 1 })), after.me, after.exploration, () => true);
  expect([after.me.stage.id, after.me.technique]).toEqual(['luyen-khi-2', undefined]);
  expect(after.me.learn(techniqueById('xich-viem'))).toBe(true);
});

test('thiên đã đọc và phím đã gắn còn nguyên sau khi lưu; bản 21 chưa có thì phím như cũ và được đọc bù', () => {
  const land = { slain: {}, picked: {}, trade: { year: 0, bought: {} } };
  const { me, exploration } = played();
  me.setStage(stageById('truc-co-2'));
  const before = JSON.parse(writeSave(me, exploration, land));
  me.study(scriptureById('ban-thach'));
  me.assign(2, 'recoil');
  const good = JSON.parse(writeSave(me, exploration, land));
  const load = (save: object) => {
    const w = world();
    applySave(readSave(JSON.stringify(save)), w.me, w.exploration, () => true);
    return w.me;
  };
  const after = load(good);
  expect([after.scriptures.map((s) => s.id), after.loadout.map((a) => a.id), after.unread]).toEqual([['ban-thach'], ['heal', 'bind', 'recoil'], undefined]);
  me.setHiding(false);
  expect(after.body.pace).toBeCloseTo(me.body.pace);
  const { scriptures: _, arts: __, ...old } = before;
  const caught = load({ ...old, version: 21 });
  expect([caught.loadout.map((a) => a.id), caught.unread]).toEqual([['heal', 'bind', 'feign'], 1]);
  for (const bad of [{ scriptures: undefined }, { scriptures: ['khong-co'] }, { scriptures: ['ban-thach', 'du-van'] }, { arts: ['heal', 'bind'] }, { arts: ['heal', 'heal', 'bind'] }, { arts: ['heal', 'bind', 'flurry'] }, { technique: null }]) {
    expect(() => readSave(JSON.stringify({ ...good, ...bad }))).toThrow();
  }
});

test('lượt cứu mạng của Bất Diệt Thể còn chờ bao lâu thì lưu bấy nhiêu; bản 22 chưa có thì đang sẵn sàng', () => {
  const { me, exploration } = played();
  me.deathlessWait = 100;
  const good = JSON.parse(writeSave(me, exploration, { slain: {}, picked: {}, trade: { year: 0, bought: {} } }));
  const { deathless, ...old } = good;
  expect(deathless).toBe(100);
  const after = world();
  applySave(readSave(JSON.stringify(good)), after.me, after.exploration, () => true);
  expect(after.me.deathlessWait).toBe(100);
  expect(readSave(JSON.stringify({ ...old, version: 22 })).deathless).toBe(0);
  expect(() => readSave(JSON.stringify(old))).toThrow();
});

test('bản lưu trước khi chọn được linh căn thì vẫn là Tạp linh căn, áo lam', () => {
  const { me, exploration } = played();
  const good = JSON.parse(writeSave(me, exploration, { slain: {}, picked: {}, trade: { year: 0, bought: {} } }));
  const old = readSave(JSON.stringify({ ...good, version: 8, root: { name: 'Tạp linh căn ngũ hành (kém)', speed: 0.5 }, robe: undefined }));
  expect([old.root, old.robe]).toEqual(['tap', 'blue']);
});

test('kiểu người được lưu; bản lưu trước khi chọn được thì là kiểu tóc xoã', () => {
  const { me, exploration } = played();
  const good = JSON.parse(writeSave(me, exploration, { slain: {}, picked: {}, trade: { year: 0, bought: {} } }));
  expect(readSave(JSON.stringify({ ...good, look: 'maiden' })).look).toBe('maiden');
  expect(readSave(JSON.stringify({ ...good, version: 11, look: undefined })).look).toBe('flowing');
});

test('túi đồ và yêu thú đã hạ được lưu; bản lưu trước khi có yêu thú thì túi trống', () => {
  const { me, exploration } = played();
  me.take('pelt');
  me.take('pelt');
  const save = readSave(writeSave(me, exploration, { slain: { '3,4,0': 6000 }, picked: { '1,1': 6000 }, trade: { year: 0, bought: {} } }));
  expect(save.slain).toEqual({ '3,4,0': 6000 });
  const after = world();
  applySave(save, after.me, after.exploration, () => true);
  expect(after.me.bag).toEqual({ pelt: 2 });
  const { bag: _, slain: __, ...old } = JSON.parse(writeSave(me, exploration, { slain: {}, picked: {}, trade: { year: 0, bought: {} } }));
  const migrated = readSave(JSON.stringify({ ...old, version: 2 }));
  expect([migrated.bag, migrated.slain]).toEqual([{}, {}]);
});

test('linh thảo đã hái và tác dụng đan dược được lưu; bản lưu phiên bản 3 vẫn đọc được', () => {
  const { me, exploration } = played();
  me.boosts['qi-pill'] = { left: 100, power: 0.4 };
  me.boosts['sense-pill'] = { left: 50, power: 0.25 };
  me.doses['qi-pill'] = { count: 2, wait: 0 };
  me.lifePills = 2;
  me.battles = 4;
  me.failures = 1;
  me.sin = 35;
  me.stones = 70;
  me.take('wind-fan');
  me.equip('wind-fan');
  me.natal = { id: 'wind-fan', nurture: 4100 };
  const text = writeSave(me, exploration, { slain: {}, picked: { '1,2': 5900 }, trade: { year: 0, bought: {} } });
  const save = readSave(text);
  expect(save.picked).toEqual({ '1,2': 5900 });
  const after = world();
  applySave(save, after.me, after.exploration, () => true);
  expect([after.me.boosts, after.me.doses, after.me.lifespan]).toEqual([me.boosts, me.doses, me.lifespan]);
  expect([after.me.battles, after.me.failures, after.me.sin]).toEqual([4, 1, 35]);
  const { sin: _sin, ...before } = JSON.parse(text);
  expect(readSave(JSON.stringify({ ...before, version: 13 })).sin).toBe(0);
  expect(readSave(JSON.stringify({ ...before, sin: 0, version: 15, possessed: undefined })).possessed).toBe(false);
  expect(readSave(JSON.stringify({ ...before, sin: 0, version: 16, auction: undefined })).auction.lots).toEqual([]);
  expect(readSave(JSON.stringify({ ...before, sin: 0, version: 17, hero: undefined })).hero).toBe('cu');
  expect([after.me.stones, after.me.treasure?.id]).toEqual([70, 'wind-fan']);
  expect(after.me.natal).toEqual({ id: 'wind-fan', nurture: 4100 });
  expect(after.me.sense.multiplier).toBeCloseTo(1.5);
  const { picked: _, boosts: __, doses: ___, lifePills: ____, battles: _____, failures: ______, stones: _s, treasure: _t, trade: _r, natal: _n, ...old } = JSON.parse(text);
  const migrated = readSave(JSON.stringify({ ...old, version: 3 }));
  expect([migrated.picked, migrated.boosts, migrated.lifePills, migrated.battles, migrated.failures, migrated.stones, migrated.treasure, migrated.trade.bought, migrated.natal]).toEqual([{}, {}, 0, 0, 0, 0, null, {}, null]);
});

test('bản lưu trước khi chia mười tầng: giữ phần đường đã đi, không ai phải qua lại bình cảnh đã qua', () => {
  const { me, exploration } = played();
  const good = JSON.parse(writeSave(me, exploration, { slain: {}, picked: {}, trade: { year: 0, bought: {} } }));
  const move = (stage: string, progress: number) => {
    const save = readSave(JSON.stringify({ ...good, version: 9, stage, progress }));
    return [save.stage, Math.round(save.progress)];
  };
  // Bản 14 lại đổi tu vi cần, nên phần đã đi trong tầng nhân theo.
  expect(move('pham-nhan', 50)).toEqual(['pham-nhan', 50]);
  expect(move('luyen-khi-5', 700)).toEqual(['luyen-khi-5', Math.round((700 / 1520) * 1370)]);
  expect(move('luyen-khi-8', 1505)).toEqual(['luyen-khi-8', 1025]);
  // Đang đứng trước cửa ải thì vẫn đứng trước cửa ải.
  for (const [stage, need] of [['luyen-khi-9', 3460], ['luyen-khi-10', 0], ['truc-co-3', 4400], ['kim-dan-3', 5600]] as const) {
    const [id, progress] = move(stage, need);
    expect([id, progress]).toEqual([stage.startsWith('luyen-khi') ? stage : stage.replace(/3$/, '10'), stageById(id as string).need]);
  }
  expect(move('truc-co', 0)).toEqual(['truc-co-1', 0]);
  expect(move('truc-co-2', 0)).toEqual(['truc-co-4', Math.round((630 / 1110) * stageById('truc-co-4').need)]);
  expect(move('truc-co-3', 0)).toEqual(['truc-co-7', Math.round((1120 / 1290) * stageById('truc-co-7').need)]);
  expect(move('kim-dan', 0)).toEqual(['kim-dan-1', 0]);
  expect(move('kim-dan-2', 0)).toEqual(['kim-dan-4', Math.round((960 / 1440) * stageById('kim-dan-4').need)]);
  expect(move('kim-dan-3', 0)).toEqual(['kim-dan-7', Math.round((1600 / 1680) * stageById('kim-dan-7').need)]);
  expect(move('nguyen-anh', 0)).toEqual(['nguyen-anh-1', 0]);
});

test('bản lưu của thế giới cũ: chỗ đứng và phần đã khám phá giãn theo thế giới mới', () => {
  const { me } = played();
  const old = new Exploration(16000, 10000);
  old.reveal(3000, 7200, me.sense);
  const text = writeSave(me, old, { slain: { '3,4,0': 10 }, picked: { '1,2': 10 }, trade: { year: 0, bought: {} } });
  const save = readSave(JSON.stringify({ ...JSON.parse(text), version: 10, x: 3000, y: 7200, escape: { x: 3100, y: 7300, left: 5 } }));
  expect([save.version, save.x, save.y, save.escape]).toEqual([31, 6000, 14400, { x: 6200, y: 14600, left: 5 }]);
  expect([save.slain, save.picked]).toEqual([{}, {}]);
  const after = world();
  applySave({ ...save, escape: null }, after.me, after.exploration, () => true);
  for (const [x, y] of [[3000, 7200], [3060, 7150], [2000, 7200], [9000, 3000]]) {
    expect(after.exploration.isExplored(x * 2, y * 2), `${x},${y}`).toBe(old.isExplored(x, y));
  }
  expect(after.exploration.isExplored(6000, 14400)).toBe(true);
});

test('tu vi cần thay đổi thì giữ phần đường đã đi trong tầng; đan đang có tác dụng vẫn còn', () => {
  const { me, exploration } = played();
  const { peak: _, breaking: __, boosts: ___, doses: ____, ...good } = JSON.parse(writeSave(me, exploration, { slain: {}, picked: {}, trade: { year: 0, bought: {} } }));
  const move = (stage: string, progress: number) => readSave(JSON.stringify({ ...good, version: 14, stage, progress, qiBoost: 120, senseBoost: 0 }));
  expect(move('truc-co-2', 495)).toMatchObject({ stage: 'truc-co-2', peak: 'truc-co-2', progress: stageById('truc-co-2').need / 2, breaking: false, doses: {} });
  expect(move('luyen-khi-1', 0).boosts).toEqual({ 'qi-pill': { left: 120, power: 0.5 } });
  // Đang đứng trước cửa ải thì vẫn đứng trước cửa ải.
  for (const [id, need] of [['luyen-khi-3', 680], ['luyen-khi-10', 2280], ['truc-co-10', 1470], ['kim-dan-9', 1840], ['nguyen-anh-6', 2000]] as const) expect(move(id, need).progress, id).toBe(stageById(id).need);
});

test('tải lại trang giữa lúc đột phá thì tính là thất bại; bậc cao nhất từng đạt được lưu', () => {
  const { me, exploration } = played();
  me.setStage(stageById('luyen-khi-6'));
  me.progress = me.stage.need;
  expect(me.startBreak(false, () => 0.5)).toBe(true);
  const after = world();
  applySave(readSave(writeSave(me, exploration, { slain: {}, picked: {}, trade: { year: 0, bought: {} } })), after.me, after.exploration, () => true);
  expect([after.me.stage.id, after.me.peak.id, after.me.progress, after.me.failures, after.me.trial]).toEqual(['luyen-khi-5', 'luyen-khi-6', 0, 1, undefined]);
  expect(after.me.update(1 / 60).events).toEqual(['break-failed']);
  const again = world();
  applySave(readSave(writeSave(after.me, after.exploration, { slain: {}, picked: {}, trade: { year: 0, bought: {} } })), again.me, again.exploration, () => true);
  expect([again.me.stage.id, again.me.peak.id, again.me.failures]).toEqual(['luyen-khi-5', 'luyen-khi-6', 1]);
});

test('boss đã hạ được lưu cùng phần thưởng; bản lưu trước khi có boss thì chưa hạ con nào', () => {
  const { me, exploration } = played();
  me.triumph('wolf-king');
  const text = writeSave(me, exploration, { slain: {}, picked: {}, trade: { year: 0, bought: {} } });
  const after = world();
  applySave(readSave(text), after.me, after.exploration, () => true);
  expect(after.me.trophies).toEqual({ 'wolf-king': me.ageDays });
  expect(after.me.body.pace).toBeCloseTo(1.05);
  const { trophies: _, ...old } = JSON.parse(text);
  expect(readSave(JSON.stringify({ ...old, version: 12 })).trophies).toEqual({});
});

test('phụ bảo lưu theo từng ô, bản 30 chưa có thì hai ô trống; trùng món, trùng chủ bảo hay món lạ thì báo hỏng', () => {
  const { me, exploration } = played();
  me.setStage(stageById('nguyen-anh-1'));
  for (const id of ['flying-sword', 'wind-fan', 'moon-mirror'] as const) me.take(id);
  me.equip('flying-sword');
  me.setSide(0, 'wind-fan');
  me.setSide(1, 'moon-mirror');
  const good = JSON.parse(writeSave(me, exploration, { slain: {}, picked: {}, trade: { year: 0, bought: {} } }));
  const load = (save: object) => {
    const w = world();
    applySave(readSave(JSON.stringify(save)), w.me, w.exploration, () => true);
    return w.me;
  };
  expect(load(good).sides).toEqual(['wind-fan', 'moon-mirror']);
  expect(load({ ...good, sides: [null, 'moon-mirror'] }).sides).toEqual([undefined, 'moon-mirror']);
  const { sides: _, ...old } = good;
  const caught = load({ ...old, version: 30 });
  expect([caught.treasure!.id, caught.sides]).toEqual(['flying-sword', [undefined, undefined]]);
  // Món không còn trong túi thì ô để trống.
  expect(load({ ...good, bag: { ...good.bag, 'wind-fan': 0 } }).sides).toEqual([undefined, 'moon-mirror']);
  for (const sides of [undefined, ['wind-fan', 'wind-fan'], ['flying-sword', null], ['pelt', null], [5, null]]) expect(() => readSave(JSON.stringify({ ...good, sides }))).toThrow();
});
