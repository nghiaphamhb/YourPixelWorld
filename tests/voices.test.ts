import { expect, test } from 'vitest';
import { loudness, RATE, type Stereo } from '../src/audio/synth.ts';
import { melody, PLACES, VOICES, type PlaceId } from '../src/audio/voices.ts';

// Tạo tiếng tốn nhiều phép tính, nên để riêng file này cho chạy song song với các bài khác.
const peakOf = (sound: Stereo) => sound.reduce((top, channel) => channel.reduce((a, v) => Math.max(a, Math.abs(v)), top), 0);

test('tiếng nào cũng nghe được, không vỡ, tắt hẳn ở cuối và lần nào tính cũng như nhau', () => {
  for (const [id, make] of Object.entries(VOICES)) {
    const sound = make();
    const peak = peakOf(sound);
    expect([Number.isFinite(peak), peak > 0.05, peak < 1, sound[0].length === sound[1].length, sound[0].length < 8 * RATE], id).toEqual([true, true, true, true, true]);
    expect(Math.abs(sound[0].at(-1)!), id).toBeLessThan(0.001);
  }
  const [once, again] = [VOICES.hit(), VOICES.hit()];
  expect(once[0].every((v, i) => v === again[0][i])).toBe(true);
});

test.each(Object.keys(PLACES) as PlaceId[])('tiếng nền %s nhỏ hơn tiếng đánh nhau, và chỗ nối lại từ đầu không bị giật', (id) => {
  const sound = PLACES[id]();
  expect(loudness(sound)).toBeLessThan(loudness(VOICES.hit()) - 6);
  for (const channel of sound) {
    let steepest = 0;
    for (let i = 1; i < channel.length; i++) steepest = Math.max(steepest, Math.abs(channel[i] - channel[i - 1]));
    expect(Math.abs(channel[0] - channel.at(-1)!)).toBeLessThanOrEqual(steepest);
  }
});

test('khúc nhạc ngồi thiền không vỡ tiếng', () => {
  const peak = peakOf(melody());
  expect([peak > 0.05, peak < 1]).toEqual([true, true]);
});
