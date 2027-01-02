import { expect, test } from 'vitest';
import { SKILLS } from '../src/sim/skills.ts';

/** Phím không thuộc kỹ năng nào nhưng main.ts đã dùng. */
const TAKEN = ['KeyL', 'KeyR', 'KeyT', 'KeyG', 'KeyC', 'KeyB', 'Escape'];

test('mỗi kỹ năng một phím riêng, không đụng phím mở bảng', () => {
  const codes = [...SKILLS.map((s) => s.code), ...TAKEN];
  expect(new Set(codes).size).toBe(codes.length);
});

test('chữ trên ô khớp với phím thật', () => {
  for (const { code, key } of SKILLS) expect(code.replace(/^(Key|Digit)/, '')).toBe(key);
});
