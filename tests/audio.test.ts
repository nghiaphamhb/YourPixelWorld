import { expect, test } from 'vitest';
import { cueOf, Ear, Mood, placeOf, type Scene } from '../src/audio/cues.ts';
import { Beast } from '../src/sim/beast.ts';
import type { Effect, Target } from '../src/sim/combat.ts';
import { SPECIES } from '../src/sim/species.ts';
import { DEFAULT_SOUND, parseSound } from '../src/storage/sound.ts';

const quiet: Scene = { effects: [], targets: [], leaping: false, flying: false, waving: false, bolts: 0 };
const voices = (ear: Ear, scene: Partial<Scene>) => ear.listen({ ...quiet, ...scene }).map((c) => c.voice);

test('việc kéo dài chỉ kêu một lần lúc bắt đầu', () => {
  const ear = new Ear();
  expect(voices(ear, {})).toEqual([]);
  expect(voices(ear, { leaping: true })).toEqual(['dodge']);
  expect(voices(ear, { leaping: true, waving: true })).toEqual(['scan']);
  expect(voices(ear, { leaping: true, waving: true })).toEqual([]);
  expect(voices(ear, { bolts: 1 })).toEqual(['thunder']);
  expect(voices(ear, { bolts: 1, flying: true })).toEqual(['dodge']);
});

test('canh lúc: trúng và trượt kêu khác nhau, kể cả lần cuối khi thanh canh lúc đã bị dọn đi', () => {
  const ear = new Ear();
  const gauge = { strokes: [] as boolean[] };
  const press = (hit: boolean, shown = true) => {
    gauge.strokes.push(hit);
    return voices(ear, shown ? { gauge } : {});
  };
  expect(voices(ear, { gauge })).toEqual([]);
  expect([press(true), press(false), voices(ear, { gauge }), press(true, false), voices(ear, {})]).toEqual([['bell'], ['block'], [], ['bell'], []]);
  // Bỏ dở giữa chừng rồi mở mẻ khác thì không kêu.
  expect([voices(ear, { gauge: { strokes: [] } }), voices(ear, {})]).toEqual([[], []]);
});

test('yêu thú vừa phát hiện ra người thì kêu một tiếng, tới lần phát hiện sau mới kêu lại', () => {
  const wolf = new Beast(SPECIES.find((s) => s.id === 'wolf')!, 'tổ', { x: 0, y: 0 }, 1, () => true);
  const ear = new Ear();
  const hear = (alarm: number) => {
    wolf.alarm = alarm;
    return voices(ear, { targets: [wolf] });
  };
  expect([hear(0), hear(1), hear(0.5), hear(0), hear(1)]).toEqual([[], ['roar'], [], [], ['roar']]);
  // Tu sĩ, cọc gỗ thì không gầm.
  expect(voices(ear, { targets: [{ alarm: 1, x: 0, y: 0 } as Target] })).toEqual([]);
});

test('nhặt được đồ thì kêu, câu báo khác thì im; đòn hiểm kêu đanh hơn', () => {
  const note = (text: string): Effect => ({ kind: 'note', x: 3, y: 4, text });
  expect(cueOf(note('+1 Linh thảo'))).toMatchObject({ voice: 'pickup', x: 3, y: 4 });
  expect(cueOf(note('Ảo ảnh tan'))).toBeUndefined();
  const hit = (keen: boolean) => cueOf({ kind: 'hit', x: 0, y: 0, amount: 5, keen })!;
  expect(hit(true).rate).toBeGreaterThan(hit(false).rate ?? 1);
});

test('tiếng nền theo đất, nước ở gần và ngày đêm', () => {
  const on = (key: string) => () => ({ key });
  const shore = (x: number) => ({ key: x > 150 ? 'river' : 'grassland' });
  expect([placeOf(0, 0, on('forest'), false), placeOf(0, 0, on('forest'), true)]).toEqual(['forest', 'night']);
  expect([placeOf(0, 0, on('ice'), true), placeOf(0, 0, on('demon-land'), true)]).toEqual(['wind', 'cursed']);
  expect([placeOf(0, 0, shore, false), placeOf(-400, 0, shore, false)]).toEqual(['stream', 'forest']);
  expect(placeOf(0, 0, () => undefined, false)).toBe('stream');
});

test('đi lướt qua một chỗ thì tiếng nền chưa đổi; ngồi yên mới nổi nhạc, và nghỉ một quãng giữa hai khúc', () => {
  const mood = new Mood();
  const pass = (seconds: number, place: 'forest' | 'stream', sitting = false) => {
    for (let t = 0; t < seconds; t += 0.25) mood.update(0.25, place, sitting);
    return [mood.place, mood.tunes];
  };
  expect(pass(0.25, 'forest')).toEqual(['forest', 0]);
  expect(pass(1, 'stream')).toEqual(['forest', 0]);
  expect(pass(1, 'forest')).toEqual(['forest', 0]);
  expect(pass(3, 'stream')).toEqual(['stream', 0]);
  expect(pass(1, 'stream', true)).toEqual(['stream', 0]);
  expect(pass(5, 'stream', true)).toEqual(['stream', 1]);
  // Đứng dậy rồi ngồi lại ngay thì không nổi lại từ đầu.
  pass(1, 'stream');
  expect(pass(60, 'stream', true)).toEqual(['stream', 1]);
  expect(pass(40, 'stream', true)).toEqual(['stream', 2]);
});

test('cài đặt tiếng bị hỏng thì lấy mức mặc định, chỗ nào đọc được thì giữ', () => {
  expect([parseSound(null), parseSound('hỏng'), parseSound('3')]).toEqual([DEFAULT_SOUND, DEFAULT_SOUND, DEFAULT_SOUND]);
  expect(parseSound('{"on":false,"effects":30,"places":900,"music":"to"}')).toEqual({ ...DEFAULT_SOUND, on: false, effects: 30 });
});
