/** Viền đỏ quanh những thứ tác động được mà thần thức vừa quét trúng. Vẽ trên màn hình nên cây che vẫn thấy. */
import type { Graphics } from 'pixi.js';
import type { Camera } from './camera.ts';

/** Hình đang hiện của một thứ: các hàng pixel, `.` là trong suốt, và góc trên trái trong thế giới. */
export interface Shape {
  /** Chân của nó, để xét có nằm trong thần thức không. */
  at: { x: number; y: number };
  rows: string[];
  flipped: boolean;
  left: number;
  top: number;
}

const COLOR = '#ff3b30';
/** Bề dày viền tối thiểu trên màn hình; khi quét, khung nhìn lùi xa nên một pixel hình là quá mảnh. */
const MIN_THICKNESS = 2;

const cache = new WeakMap<string[], Map<number, [number, number][]>>();

/**
 * Các ô ngoài hình, cách hình không quá thickness ô. Khe giữa hai chân tính là trong hình,
 * để viền không lấp kín con vật.
 */
export function outlineCells(rows: string[], thickness: number): [number, number][] {
  const sizes = cache.get(rows) ?? new Map<number, [number, number][]>();
  cache.set(rows, sizes);
  const known = sizes.get(thickness);
  if (known) return known;
  const spans = rows.map((row) => [row.search(/[^.]/), row.length - 1 - [...row].reverse().join('').search(/[^.]/)]);
  const inside = (i: number, j: number) => spans[j] !== undefined && spans[j][0] >= 0 && i >= spans[j][0] && i <= spans[j][1];
  const cells: [number, number][] = [];
  for (let j = -thickness; j < rows.length + thickness; j++) {
    for (let i = -thickness; i < rows[0].length + thickness; i++) {
      if (inside(i, j)) continue;
      let near = false;
      for (let dy = -thickness; dy <= thickness && !near; dy++) {
        const reach = thickness - Math.abs(dy);
        for (let dx = -reach; dx <= reach && !near; dx++) near = inside(i + dx, j + dy);
      }
      if (near) cells.push([i, j]);
    }
  }
  sizes.set(thickness, cells);
  return cells;
}

export function drawOutline(g: Graphics, { rows, flipped, left, top }: Shape, camera: Camera): void {
  const { zoom } = camera;
  for (const [i, j] of outlineCells(rows, Math.max(1, Math.ceil(MIN_THICKNESS / zoom)))) {
    g.rect(...camera.toScreen(left + (flipped ? rows[0].length - 1 - i : i), top + j), zoom, zoom);
  }
  g.fill(COLOR);
}
