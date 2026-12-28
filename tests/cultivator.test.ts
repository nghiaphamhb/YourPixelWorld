import { beforeEach, expect, test } from 'vitest';
import { Character } from '../src/sim/character.ts';
import { stageById, STAGES } from '../src/sim/cultivation.ts';
import { POOR_ROOT } from '../src/sim/origins.ts';
import { Cultivator, type CultivatorEvent } from '../src/sim/cultivator.ts';
import { Navigator } from '../src/sim/navigator.ts';
import { TECHNIQUES, techniqueById } from '../src/sim/techniques.ts';
import { SpiritSense } from '../src/sim/spiritSense.ts';

let qi = 1;
let ground = 'grassland';
beforeEach(() => {
  qi = 1;
  ground = 'grassland';
});

function hero(stage = 'luyen-khi-1', age = 16, technique: string | undefined = 'truong-thanh'): Cultivator {
  const body = new Character({ x: 1000, y: 1000 }, new Navigator(4000, 3200, () => 1), () => 1);
  const identity = { name: 'Thử', origin: 'Làng', age, root: POOR_ROOT, stats: { bone: 10, wit: 10, soul: 10, agility: 10 } };
  const c = new Cultivator(identity, stageById(stage), body, new SpiritSense(stageById(stage)), () => ({ key: ground, qi }));
  if (technique) c.learn(techniqueById(technique));
  return c;
}

function run(c: Cultivator, seconds: number): CultivatorEvent[] {
  const events: CultivatorEvent[] = [];
  for (let t = 0; t < seconds * 30; t++) events.push(...c.update(1 / 30).events);
  return events;
}

test('phàm nhân, rồi bốn cảnh giới, mỗi cảnh giới mười tầng chia bốn kỳ, càng lên càng mạnh', () => {
  expect(STAGES.map((s) => s.name)).toEqual([
    'Phàm nhân',
    ...['Luyện Khí', 'Trúc Cơ', 'Kim Đan', 'Nguyên Anh'].flatMap((realm) => [
      ...[1, 2, 3].map((n) => `${realm} tầng ${n} (sơ kỳ)`),
      ...[4, 5, 6].map((n) => `${realm} tầng ${n} (trung kỳ)`),
      ...[7, 8, 9].map((n) => `${realm} tầng ${n} (hậu kỳ)`),
      `${realm} tầng 10 (đại viên mãn)`,
    ]),
  ]);
  for (let i = 1; i < STAGES.length; i++) expect(STAGES[i].level).toBeGreaterThan(STAGES[i - 1].level);
});

test('thiền định tăng tu vi và tuổi, linh địa nhanh hơn, đủ thì lên tầng', () => {
  const plain = hero();
  expect(plain.meditate()).toBe(true);
  run(plain, 10);
  expect(plain.progress).toBeCloseTo(40);
  expect(plain.ageDays).toBeCloseTo(16 * 365 + 80);

  qi = 4;
  const rich = hero();
  rich.meditate();
  const events = run(rich, 18);
  expect(events).toEqual(['advanced']);
  expect(rich.stage.id).toBe('luyen-khi-2');
  expect(rich.progress).toBeGreaterThan(0);
  expect(rich.sense.multiplier).toBe(1);
});

/** Ngồi thiền tới khi không ngồi được nữa; gặp bình cảnh thì vượt qua luôn, trừ cửa ải Trúc Cơ. */
function cultivate(c: Cultivator): void {
  c.meditate();
  for (let t = 0; t < 40000 && !c.dead && (c.meditating || c.gate === 'minor' || c.lifespan - c.age <= 10); t++) {
    if (c.gate === 'minor' && !c.meditating) {
      c.setStage(STAGES[STAGES.indexOf(c.stage) + 1]);
      c.meditate();
    }
    // Sắp hết thọ nguyên thì tự đứng dậy một lần; vẫn ngồi tiếp.
    else if (!c.meditating) c.meditate();
    c.update(0.25);
  }
}

test('linh căn kém vẫn tới đại viên mãn lúc còn trẻ ở linh địa, còn ngồi lì ở làng thì đã già', () => {
  const reach = (richness: number) => {
    qi = richness;
    const c = hero();
    cultivate(c);
    return c;
  };
  const rich = reach(4);
  expect(rich.stage.id).toBe('luyen-khi-10');
  expect(rich.age).toBeGreaterThan(30);
  expect(rich.age).toBeLessThan(45);
  expect([rich.meditationBlock, rich.gate]).toEqual(['bottleneck', 'major']);
  const poor = reach(1);
  expect(poor.age).toBeGreaterThan(75);
});

test('Luyện Khí từ tầng 6 thì mỗi tầng cần như nhau; các cảnh giới sau thì tăng dần, và không bao giờ cần ít hơn cảnh giới trước', () => {
  for (let i = 2; i < STAGES.length; i++) expect(STAGES[i].need, STAGES[i].id).toBeGreaterThanOrEqual(STAGES[i - 1].need);
  expect(new Set(STAGES.slice(6, 11).map((s) => s.need)).size).toBe(1);
  for (const first of [11, 21, 31]) {
    const needs = STAGES.slice(first, first + 10).map((s) => s.need);
    expect(needs).toEqual([...needs].sort((a, b) => a - b));
  }
});

test('Luyện Khí tầng 10 phải ngồi cho đầy tu vi mới tới cửa ải Trúc Cơ', () => {
  const c = hero('luyen-khi-10');
  expect([c.gate, c.meditate()]).toEqual([undefined, true]);
  c.progress = c.stage.need - 1;
  expect(run(c, 2)).toEqual(['bottleneck']);
  expect(c.gate).toBe('major');
});

test('hết thọ nguyên thì chết, và không làm được gì nữa', () => {
  const c = hero();
  c.ageDays = 119.9 * 365;
  c.meditate();
  expect(run(c, 10)).toEqual(['died']);
  expect([c.meditating, c.meditate(), c.setHiding(true), c.scan()]).toEqual([false, false, false, false]);
  c.walkTo({ x: 1500, y: 1000 });
  run(c, 1);
  expect(c.body.x).toBe(1000);
});

test('sắp hết thọ nguyên thì đứng dậy và báo một lần ở mỗi mốc', () => {
  const c = hero();
  c.ageDays = 109.95 * 365;
  c.update(0);
  c.meditate();
  expect(run(c, 10)).toEqual(['aging']);
  expect([c.meditating, c.dead]).toEqual([false, false]);
  c.meditate();
  run(c, 5);
  expect(c.meditating).toBe(true);
});

test('Nguyên Anh cũng tích tu vi từng tầng; đầy tầng 10 thì báo một lần rồi thôi', () => {
  const c = hero('nguyen-anh-10');
  c.progress = c.stage.need - 1;
  expect([c.peaked, c.meditate()]).toEqual([false, true]);
  expect(run(c, 5)).toEqual(['peaked']);
  expect([c.peaked, c.progress, c.meditating, c.meditationBlock]).toEqual([true, c.stage.need, false, 'peak']);
});

test('Nguyên Anh đại viên mãn là đích, vẫn ngồi thiền để hồi khí huyết và linh lực, đầy thì đứng dậy', () => {
  const c = hero('nguyen-anh-10');
  c.progress = c.stage.need;
  c.health = c.maxHealth / 2;
  c.mana = 0;
  expect(c.meditate()).toBe(true);
  for (let t = 0; t < 6000 && c.meditating; t++) c.update(1 / 30);
  expect([c.health, c.mana, c.meditating, c.meditationBlock]).toEqual([c.maxHealth, c.maxMana, false, 'peak']);
});

test('đang giơ đỡ mà liễm tức hay ra pháp thuật thì hạ thế đỡ', () => {
  for (const act of [(c: Cultivator) => c.setHiding(true), (c: Cultivator) => c.cast(1)]) {
    const c = hero();
    c.setGuard(true);
    act(c);
    expect([c.guarding, c.body.guarding]).toEqual([false, false]);
  }
});

test('liễm tức giảm một nửa thần thức và tốc độ, kể cả khi chỉ có mắt thường; cạn linh lực thì tắt', () => {
  for (const id of ['luyen-khi-1', 'truc-co-1']) {
    const c = hero(id);
    const { range } = c.sense;
    expect(c.setHiding(true)).toBe(true);
    run(c, 1);
    expect(c.sense.range).toBeCloseTo(range / 2);
    const from = c.body.x;
    c.walkTo({ x: 1600, y: 1000 });
    run(c, 2);
    expect(c.body.x - from).toBeCloseTo(60, 0);
    c.setHiding(false);
    run(c, 1);
    expect(c.sense.range).toBeCloseTo(range);
  }
  const c = hero();
  c.setHiding(true);
  expect(run(c, 30)).toEqual(['mana-drained']);
  expect(c.hiding).toBe(false);
  expect(hero('pham-nhan').setHiding(true)).toBe(false);
});

test('mỗi lúc một việc: đi, thiền, đỡ đòn và liễm tức thay nhau đúng cách', () => {
  const c = hero();
  c.walkTo({ x: 1500, y: 1000 });
  c.meditate();
  expect(c.body.destination).toBeUndefined();
  c.setHiding(true);
  expect(c.meditating).toBe(false);
  c.meditate();
  expect(c.hiding).toBe(false);
  c.setGuard(true);
  expect([c.meditating, c.guarding, c.body.guarding]).toEqual([false, true, true]);
  c.walkTo({ x: 1500, y: 1000 });
  expect([c.guarding, c.meditating, c.body.sitting]).toEqual([false, false, false]);
  c.body.stop();
  qi = 0;
  expect(c.meditate()).toBe(false);
});

test('quét thần thức mở từ Luyện Khí, đang đi hay ngồi thiền đều dùng được mà không bị ngắt', () => {
  expect(hero('pham-nhan').scan()).toBe(false);
  const c = hero('luyen-khi-1');
  c.walkTo({ x: 1500, y: 1000 });
  expect([c.scan(), c.body.destination !== undefined]).toEqual([true, true]);
  const sitter = hero('luyen-khi-1');
  sitter.meditate();
  expect([sitter.scan(), sitter.meditating]).toEqual([true, true]);
});

test('phàm nhân chưa có công pháp thì không tu luyện được; có rồi thì dẫn khí vào Luyện Khí ở bất cứ đâu', () => {
  const c = hero('pham-nhan', 16, '');
  expect([c.meditate(), c.meditationBlock, c.setHiding(true)]).toEqual([false, 'no-technique', false]);
  expect(c.learn(techniqueById('vo-anh'))).toBe(true);
  expect(c.learn(techniqueById('xich-viem'))).toBe(false);
  expect(c.technique?.id).toBe('vo-anh');
  qi = 0;
  expect(c.meditate()).toBe(true);
  expect(run(c, 19)).toEqual([]);
  expect(run(c, 1.2)).toEqual(['advanced']);
  expect(c.stage.id).toBe('luyen-khi-1');
});

test('ba công pháp khác nhau đúng như mô tả, và đều tới được đại viên mãn ở linh địa', () => {
  const [green, red, dark] = TECHNIQUES.map((t) => hero('luyen-khi-1', 16, t.id));
  expect([green.lifespan, red.lifespan, dark.lifespan]).toEqual([120, 85, 100]);
  expect(dark.maxHealth).toBeLessThan(green.maxHealth);
  expect(red.attackPower).toBeGreaterThan(dark.attackPower);
  expect(red.gainPerDay / green.gainPerDay).toBeCloseTo(1.25);
  ground = 'desert';
  qi = 0.5;
  expect([green.qi, red.qi, dark.qi]).toEqual([0.5, 1.5, 0.5]);
  ground = 'spirit-land';
  qi = 4;
  for (const c of [green, red, dark]) {
    cultivate(c);
    expect(c.stage.id).toBe('luyen-khi-10');
  }
  dark.setHiding(true);
  green.setHiding(true);
  expect([dark.sense.scale, green.sense.scale]).toEqual([0.75, 0.5]);
});
