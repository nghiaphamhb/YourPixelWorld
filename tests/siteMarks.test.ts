import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { arrange, type Box, CHART_ZOOM, chartness, ICON_SIZE, SITE_ICONS, SITE_RANK } from '../src/render/siteMarks.ts';
import type { SiteType } from '../src/world/map.ts';

const SITES: { name: string; type: SiteType; x: number; y: number }[] = JSON.parse(readFileSync('data/sites.json', 'utf8'));
const sorted = [...SITES].sort((a, b) => SITE_RANK[a.type] - SITE_RANK[b.type]);
/** Chữ 13,5 pixel: mỗi ký tự rộng chừng 8 pixel. */
const at = (perCell: number): Box[] => sorted.map(({ name, x, y }) => ({ x: x * perCell, y: y * perCell, w: name.length * 8, h: 20 }));
const clash = (a: Box, b: Box) => Math.abs(a.x - b.x) * 2 < a.w + b.w && Math.abs(a.y - b.y) * 2 < a.h + b.h;

test('thu nhỏ hết cỡ vẫn thấy tên mọi địa danh, không chữ nào đè lên nhau', () => {
  // 0,64 là bản đồ vừa khít màn hình 1280×800.
  for (const perCell of [0.64, 0.8, 1.2, 2]) {
    const { icons, names } = arrange(at(perCell), []);
    expect(icons.every(Boolean)).toBe(true);
    const shown = names.filter((n) => n !== undefined);
    expect(shown.length).toBe(SITES.length);
    shown.forEach((a, i) => shown.forEach((b, j) => expect(i < j && clash(a, b)).toBe(false)));
  }
});

test('màn hình điện thoại chật thì bớt tên chứ không để chồng nhau', () => {
  const { icons, names } = arrange(at(0.19), []);
  const shown = names.filter((n) => n !== undefined);
  shown.forEach((a, i) => shown.forEach((b, j) => expect(i < j && clash(a, b)).toBe(false)));
  // Có tên thì phải có biểu tượng đi cùng.
  names.forEach((name, i) => expect(name === undefined || icons[i]).toBe(true));
  expect(shown.length).toBeGreaterThan(5);
});

test('địa danh sát mép thì tên lùi vào trong màn hình', () => {
  const { names } = arrange([{ x: 20, y: 100, w: 100, h: 20 }, { x: 360, y: 200, w: 100, h: 20 }], [], 375);
  for (const name of names) {
    expect(name!.x - name!.w / 2).toBeGreaterThanOrEqual(0);
    expect(name!.x + name!.w / 2).toBeLessThanOrEqual(375);
  }
});

test('tên vùng nhường chỗ cho địa danh', () => {
  const place = { x: 100, y: 100, w: 80, h: 20 };
  const { regions } = arrange([place], [{ x: 100, y: 100, w: 90, h: 20 }]);
  expect(regions[0]).toBeDefined();
  expect(clash(regions[0]!, { ...place, w: ICON_SIZE, h: ICON_SIZE })).toBe(false);
});

test('chơi bình thường thì nơi ngoài thần thức vẫn tối kín, thu nhỏ hẳn mới thấy lại', () => {
  expect([chartness(3), chartness(1), chartness(0.4), chartness(CHART_ZOOM), chartness(0.04)]).toEqual([0, 0, 0, 1, 1]);
});

test('biểu tượng nào cũng đều hàng và chỉ dùng màu đã khai báo', () => {
  for (const { rows, colors } of Object.values(SITE_ICONS)) {
    for (const row of rows) {
      expect(row.length).toBe(9);
      for (const ch of row) expect(ch === '.' || ch in colors).toBe(true);
    }
  }
});
