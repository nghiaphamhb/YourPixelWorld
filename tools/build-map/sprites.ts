/**
 * Hình pixel trên bản đồ. Cây là mảng chuỗi, mỗi ký tự một pixel:
 *   a = màu sáng, b = màu tối, w = tuyết/điểm sáng, t = thân cây, . = trong suốt
 * Chân hình nằm ở hàng cuối, đặt đúng toạ độ (x, y). Ánh sáng từ trên bên trái.
 */
import { rgb, type MapCanvas, type Rgb } from './canvas.ts';
import type { Building, SiteLayout } from '../../src/world/buildings.ts';
import { DETAIL } from '../../src/world/map.ts';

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

const ROOF = { teal: '2f6f6a', slate: '5d6a78', red: '9c4a35', brown: '8c4a35', ice: '8fb8d6', gold: 'cf9a34', indigo: '3f4f86', violet: '4a2f66' };
const WALLS: Partial<Record<keyof typeof ROOF, string>> = { ice: '7fa8cc', indigo: '8d95a5', violet: '6a5a72' };
const TONES = { plain: 'c9c2b0', ice: 'cddde9', dark: '9ea3a8', royal: 'd9c9a0', sand: 'd8b67c' };

type Kind = Building['kind'];
type Patch = SiteLayout['patches'][number]['kind'];

const GROUND: Partial<Record<Patch, string>> = {
  stairs: 'dcd6c6', emblem: '5f9c96', frozen: '7fb6dc', moon: '4a6ea4', swords: '8f99b0', array: '5d8a8c',
  dirt: 'cdb07c', herbs: '6fae7a', paddy: '74adb2', rice: 'd9ac3e', garden: '6f8a45', ruins: '6d6874', mire: '84774f', waypad: '6fa8a4', soil: '7a5638', pier: '8a5a38', flagstones: '8f9a78', arena: 'd9c9a0',
};
const ROUND = new Set<Patch>(['frozen', 'moon', 'swords', 'array', 'ruins', 'mire']);
const PROPS: Partial<Record<Kind, [w: number, h: number, color: string]>> = {
  ledge: [0, 1, 'a39e90'], screen: [0, 1, ROOF.teal], pond: [0, 3, '4a93cf'], cauldron: [2, 2, '8a6a3a'], well: [1, 1, '5d6a78'],
  crystal: [1, 3, 'a5e2f2'], stall: [3, 2, 'c9513d'], haystack: [2, 1, 'd9b45a'], pillar: [1, 2, '5a5560'], planter: [1, 1, '3f8a5c'],
  trellis: [3, 2, '5c9c3c'], teatable: [3, 1, 'dcb678'], noticeboard: [2, 2, '8f3a2c'], waystone: [1, 2, '8cf2e0'], statue: [1, 2, '9a9c9a'], brazier: [1, 1, 'b765ec'], abode: [0, 3, '898b8a'],
  ruinwall: [0, 2, '87827b'], ruingate: [3, 3, '87827b'], column: [2, 1, 'a8a39a'], turtle: [1, 3, '87827b'], tomb: [2, 1, '625e5a'], shrine: [2, 2, 'a8483a'], bench: [0, 1, 'a8483a'], drum: [2, 2, 'a8483a'], cart: [3, 1, '8a5a38'],
};

/** Vẽ một địa danh thu nhỏ, đúng theo bố cục khi xem gần. Mỗi ô là 2 mét nên nhà chỉ còn vài pixel. */
export function layoutSprite(c: MapCanvas, x: number, y: number, { buildings, patches }: SiteLayout): void {
  const cells = (v: number) => Math.round(v / DETAIL);
  for (const p of patches) {
    const color = p.kind === 'paving' || p.tone === 'sand' ? TONES[p.tone ?? 'plain'] : GROUND[p.kind];
    if (!color) continue;
    if (ROUND.has(p.kind)) {
      const [rx, ry] = [p.w / DETAIL / 2, p.h / DETAIL / 2];
      for (let j = Math.ceil(-ry); j < ry; j++) {
        const half = Math.floor(rx * Math.sqrt(1 - (j / ry) ** 2));
        c.groundRect(x + cells(p.x + p.w / 2) - half, y + cells(p.y + p.h / 2) + j, half * 2 + 1, 1, color);
      }
    } else c.groundRect(x + cells(p.x), y + cells(p.y), Math.max(1, cells(p.w)), Math.max(1, cells(p.h)), color);
  }
  for (const b of [...buildings].sort((p, q) => p.y - q.y)) {
    const bx = x + cells(b.x);
    const by = y + cells(b.y);
    const w = Math.max(1, cells(b.w));
    const left = bx - (w >> 1);
    const roof = ROOF[b.roof ?? (b.kind === 'house' || b.kind === 'resthouse' ? 'brown' : 'teal')];
    const wall = WALLS[b.roof ?? 'teal'] ?? 'c9513d';
    const tier = (at: number, width: number, height: number, side: string) => {
      const from = bx - (width >> 1);
      c.objectRect(from, at - height + 1, width, height, side);
      c.objectRect(from - 1, at - height - 1, width + 2, 2, roof);
    };
    if (b.kind === 'house' || b.kind === 'resthouse') tier(by, w, 1, 'ead9b2');
    else if (b.kind === 'pagoda') {
      for (let i = 0; i < 3; i++) tier(by - i * 3, 5 - i * 2 || 1, 1, wall);
      c.objectRect(bx, by - 10, 1, 1, 'ffd25e');
    } else if (b.kind === 'auction') {
      for (let i = 0; i < 4; i++) tier(by - i * 3, 7 - i * 2, 1, wall);
      c.objectRect(bx, by - 13, 1, 1, 'ffd25e');
    } else if (b.kind === 'hall') {
      tier(by, w - 1, 2, wall);
      for (let i = 1; i < w - 1; i += 2) c.objectRect(left + i, by, 1, 1, 'ffd98a');
      tier(by - 4, w - 5, 1, wall);
    } else if (b.kind === 'gate' || b.kind === 'pavilion') {
      for (const side of [left, left + w - 1]) c.objectRect(side, by - 2, 1, 3, wall);
      c.objectRect(left - 1, by - 3, w + 2, 1, roof);
    } else if (b.kind === 'gatehouse') {
      c.objectRect(left, by - 2, w, 3, '978a73');
      c.objectRect(bx - 1, by - 1, 3, 2, TONES.royal);
      c.objectRect(left + 1, by - 3, w - 2, 1, wall);
      c.objectRect(left + 1, by - 5, w - 2, 2, roof);
    } else if (b.kind === 'wall') {
      if (b.d > b.w) c.objectRect(bx, by - cells(b.d) - 1, 1, cells(b.d) + 2, 'b8ab93');
      else c.objectRect(left, by - 1, w + 1, 2, 'a3957d');
    } else if (b.kind === 'sword') {
      c.objectRect(bx, by - 8, 1, 2, '3f4f86');
      c.objectRect(bx - 1, by - 6, 3, 1, 'ffd25e');
      c.objectRect(bx, by - 5, 1, 5, 'c8d0d8');
      c.objectRect(bx - 1, by, 3, 1, 'a39e90');
    } else if (b.kind === 'spire') {
      for (let k = 0; k < 14; k++) {
        const reach = Math.max(1, Math.round((w / 2) * (1 - k / 28)));
        c.objectRect(bx - reach, by - k, reach, 1, '9da2a4');
        c.objectRect(bx, by - k, reach, 1, '686d72');
      }
      c.objectRect(bx - 1, by - 14, 3, 1, '4f9560');
    } else if (b.kind === 'cave' || b.kind === 'cavern') {
      c.objectRect(left, by - 2, w, 1, '6f9a58');
      c.objectRect(left, by - 1, w, 2, '858a8d');
      c.objectRect(bx, by, 1, 1, b.kind === 'cave' ? '4b3122' : '17141c');
    } else if (b.kind === 'ancient-tree') {
      c.objectRect(bx, by - 3, 2, 4, '6b4a34');
      c.objectRect(bx - 3, by - 7, 8, 4, '2f6a30');
      c.objectRect(bx - 3, by - 8, 7, 4, '4f9440');
      c.objectRect(bx - 1, by - 9, 4, 1, '4f9440');
    } else if (b.kind === 'portal') {
      c.objectRect(bx - 3, by - 5, 7, 6, '5a5560');
      c.objectRect(bx - 2, by - 4, 5, 5, '1c1526');
      c.objectRect(bx - 1, by - 3, 3, 3, 'a04be0');
    } else if (b.kind === 'ship') {
      c.objectRect(left, by - 1, w, 2, '5a3b26');
      c.objectRect(bx, by - 6, 1, 5, '5a3b26');
      c.objectRect(bx - 2, by - 5, 2, 3, 'f3ecd6');
    } else {
      const prop = PROPS[b.kind];
      if (prop) c.objectRect(bx - ((prop[0] || w) >> 1), by - prop[1] + 1, prop[0] || w, prop[1], b.kind === 'screen' ? roof : prop[2]);
    }
  }
}
