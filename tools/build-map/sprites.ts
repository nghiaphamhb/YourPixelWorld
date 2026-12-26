/**
 * Hình pixel trên bản đồ. Cây là mảng chuỗi, mỗi ký tự một pixel:
 *   a = màu sáng, b = màu tối, w = tuyết/điểm sáng, t = thân cây, . = trong suốt
 * Chân hình nằm ở hàng cuối, đặt đúng toạ độ (x, y). Ánh sáng từ trên bên trái.
 */
import { rgb, type MapCanvas, type Rgb } from './canvas.ts';
import type { SiteType } from '../../src/world/map.ts';

export const PLANTS = {
  oak: ['.ab.', 'aabb', 'aabb', '.t..'],
  bigOak: ['.aa.', 'aaab', 'aabb', 'abbb', '.t..'],
  pine: ['..a..', '..a..', '.aab.', '.abb.', 'aabbb', '..t..'],
  snowPine: ['..w..', '.wa..', '.wab.', 'waabb', '..t..'],
  palm: ['aa.aa', '.aab.', 'a.t.b', '..t..', '..t..'],
  jungleTree: ['.aaa.', 'aaabb', 'aabbb', '.bbb.', '..t..', '..t..'],
  acacia: ['aaaab', '.abb.', '..t..', '..t..'],
  cactus: ['.a.', 'aa.', '.ab', '.a.'],
  deadTree: ['t.t', '.tt', '.t.'],
  spiritTree: ['.wa..', 'waaab', 'aaabb', '.abb.', '..t..', '..t..'],
  rock: ['.a.', 'aab'],
} satisfies Record<string, string[]>;

export interface Plant {
  shape: keyof typeof PLANTS;
  light: string;
  dark: string;
}

const plant = (shape: keyof typeof PLANTS, light: string, dark: string): Plant => ({ shape, light, dark });

/** Mỗi vùng đất có hai loại cây (chọn ngẫu nhiên nửa nửa) và mật độ trên mỗi pixel. */
export const FLORA: Record<string, { plants: [Plant, Plant]; density: number }> = {
  grassland: { plants: [plant('oak', '4f8f38', '3b7430'), plant('bigOak', '5c9c3c', '437c32')], density: 0.012 },
  forest: { plants: [plant('bigOak', '3f8034', '2f662c'), plant('pine', '357338', '28592e')], density: 0.075 },
  jungle: { plants: [plant('jungleTree', '2c7a35', '1f5f2b'), plant('palm', '3f9a3f', '2b7433')], density: 0.085 },
  savanna: { plants: [plant('acacia', '8f9a38', '71802f'), plant('oak', '9aa03c', '7a8230')], density: 0.01 },
  desert: { plants: [plant('cactus', '5f9a4a', '457a38'), plant('cactus', '5f9a4a', '457a38')], density: 0.005 },
  swamp: { plants: [plant('bigOak', '47623a', '344b2f'), plant('deadTree', '000000', '000000')], density: 0.05 },
  tundra: { plants: [plant('pine', '4c7a56', '396045'), plant('pine', '587f57', '416446')], density: 0.03 },
  ice: { plants: [plant('snowPine', '4d7f68', '3b6654'), plant('snowPine', '4d7f68', '3b6654')], density: 0.022 },
  hill: { plants: [plant('pine', '4a7a40', '376032'), plant('rock', '9b9d93', '6f7169')], density: 0.014 },
  mountain: { plants: [plant('rock', '989ba0', '5d6065'), plant('rock', '989ba0', '5d6065')], density: 0.012 },
  'spirit-land': { plants: [plant('spiritTree', 'eda3c2', 'c9759f'), plant('bigOak', '4fa583', '37805f')], density: 0.045 },
  'demon-land': { plants: [plant('deadTree', '2c2233', '2c2233'), plant('pine', '44354f', '33273c')], density: 0.03 },
  'blood-forest': { plants: [plant('bigOak', 'c4555a', '8a2f3a'), plant('deadTree', '000000', '000000')], density: 0.05 },
};

const TRUNK: Rgb = [92, 62, 42];
const SNOW: Rgb = [250, 252, 255];

export function drawPlant(c: MapCanvas, x: number, y: number, p: Plant): void {
  const shape = PLANTS[p.shape];
  const half = shape[0].length >> 1;
  const colors: Record<string, Rgb> = { a: rgb(p.light), b: rgb(p.dark), w: SNOW, t: TRUNK };
  for (let i = 0; i <= half + 1; i++) c.shade(x + i, y, 0.78);
  shape.forEach((row, j) => {
    for (let i = 0; i < row.length; i++) {
      if (row[i] !== '.') c.putObject(x - half + i, y - shape.length + 1 + j, colors[row[i]]);
    }
  });
}

const ROOF = { teal: '2f6f6a', slate: '5d6a78', red: '9c4a35', brown: '8c4a35' };

function house(c: MapCanvas, x: number, y: number, roof: string): void {
  c.groundRect(x - 3, y + 1, 8, 1, '4d5a35');
  c.objectRect(x - 3, y - 2, 7, 3, 'ead9b2');
  c.objectRect(x, y - 1, 1, 2, '4b3122');
  c.objectRect(x - 4, y - 4, 9, 2, roof);
  c.objectRect(x - 3, y - 5, 7, 1, roof);
}

function pagoda(c: MapCanvas, x: number, y: number): void {
  c.groundRect(x - 9, y + 1, 19, 2, '6a6d6c');
  for (let i = 0; i < 3; i++) {
    const w = 13 - i * 4;
    const left = x - (w >> 1);
    const top = y - i * 6;
    c.objectRect(left, top - 3, w, 4, 'c9513d');
    c.objectRect(x, top - 2, 1, 3, 'ffd98a');
    c.objectRect(left - 2, top - 5, w + 4, 2, ROOF.teal);
    c.objectRect(left - 1, top - 6, w + 2, 1, '4a9a92');
  }
  c.objectRect(x, y - 21, 1, 3, 'ffd25e');
}

export const SITE_SPRITES: Record<SiteType, (c: MapCanvas, x: number, y: number, size: number) => void> = {
  village(c, x, y) {
    for (const [dx, dy] of [[-8, -4], [5, -6], [-3, 4], [9, 4]]) house(c, x + dx, y + dy, ROOF.brown);
  },
  sect(c, x, y) {
    house(c, x - 15, y + 3, ROOF.teal);
    house(c, x + 15, y + 3, ROOF.teal);
    pagoda(c, x, y);
  },
  city(c, x, y, n) {
    c.groundRect(x - n * 10 - 3, y - n * 7 - 3, n * 20 + 7, n * 14 + 5, 'b9ad97');
    c.groundRect(x - n * 10 - 1, y - n * 7 - 1, n * 20 + 3, n * 14 + 1, 'd3bf92');
    for (let j = -n; j < n; j++) {
      for (let i = -n; i < n; i++) {
        if (i || j) house(c, x + i * 10 + 5, y + j * 7 + 5, (i + j) & 1 ? ROOF.slate : ROOF.red);
      }
    }
    c.groundRect(x - 2, y + n * 7 - 1, 5, 3, '4b3122');
    pagoda(c, x, y + 3);
  },
  ruin(c, x, y) {
    c.objectRect(x - 7, y - 9, 15, 11, '5a5560');
    c.objectRect(x - 5, y - 11, 11, 2, '5a5560');
    c.objectRect(x - 4, y - 7, 9, 9, '1c1526');
    c.objectRect(x - 2, y - 5, 5, 6, 'a04be0');
    c.objectRect(x - 1, y - 4, 3, 4, 'e6b8ff');
  },
  port(c, x, y) {
    house(c, x - 8, y - 3, ROOF.slate);
    house(c, x + 6, y - 4, ROOF.brown);
    c.groundRect(x - 1, y, 3, 17, '8a5a38');
    c.objectRect(x + 5, y + 11, 9, 2, '5a3b26');
    c.objectRect(x + 9, y + 4, 1, 7, '5a3b26');
    c.objectRect(x + 6, y + 5, 3, 5, 'f3ecd6');
  },
};
