import { expect, test } from 'vitest';
import { outlineCells } from '../src/render/outline.ts';

test('viền ôm sát hình, kể cả ở mép khung, không lấn vào trong', () => {
  expect(outlineCells(['a'], 1)).toEqual([[0, -1], [-1, 0], [1, 0], [0, 1]]);
  // Khe giữa hai chân không bị tô, viền dày thì vẫn chỉ lan ra ngoài.
  const rows = ['.aaa.', '.a.a.'];
  for (const thickness of [1, 3]) {
    const cells = outlineCells(rows, thickness);
    for (const [i, j] of cells) expect(rows[j]?.[i] ?? '.').toBe('.');
    expect(cells).not.toContainEqual([2, 1]);
    expect(cells).toContainEqual([0, 0]);
  }
});
