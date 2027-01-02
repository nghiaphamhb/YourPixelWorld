/**
 * Vẽ mặt đất chi tiết cho một khung bất kỳ của thế giới. Kết quả chỉ phụ thuộc vào bản đồ
 * và toạ độ, nên các khung vẽ riêng ghép lại khít nhau. Không dùng pixi.js hay DOM,
 * để chạy được trong luồng nền, trong test và trong tools/.
 */
import type { Building, GroundPatch } from '../../world/buildings.ts';
import type { Segment, WorldMap } from '../../world/map.ts';
import { createNoise, hash2 } from '../../world/noise.ts';
import { buildingStamp, LIGHTS } from './buildingStamps.ts';
import { LAMP_LIVE, LAVA_LIVE, RIVER_LIVE, SEA_LIVE, SPIRIT_LIVE, STILL, SWAY_MAX } from './live.ts';
import { FLORA, VARIANTS, type Flora } from './plants.ts';
import { hex, NONE, tint, type Stamp } from './stamp.ts';
import { sheetOf } from './townStamps.ts';

export interface Picture {
  width: number;
  height: number;
  /** RGBA, luôn đặc; worker.ts sẽ ghi mã live vào kênh alpha. */
  pixels: Uint8Array;
  /** 0 = mặt đất; n = pixel thuộc vật thể có chân nằm dưới nó n - 1 hàng. */
  depth: Uint8Array;
  /** Pixel này động đậy ra sao, xem live.ts. Sóng và bọt nước do shader vẽ, ở đây chỉ có màu nền. */
  live: Uint8Array;
}

/** Số pixel nhìn thêm quanh khung để biết vách núi và bờ nước. */
const MARGIN = 18;
const CLIFF = 16;
/** Lưới trồng cây: mỗi ô tối đa một cây, đặt lệch ngẫu nhiên trong ô. */
const CELL_X = 32;
const CELL_Y = 28;
/** Cây to nhất kể cả bóng: rộng mỗi bên và cao chừng này pixel. */
const MAX_SIDE = 54;
const MAX_TALL = 110;
const ROAD_HALF = 9;
/** Chỗ một người ngồi choán, để biết có bị che không. */
const SITTER = { half: 14, height: 30 };
/** Nhà ở xa hơn chừng này thì không che tới. */
const NEARBY = 400;
const SHADOW = 0.76;

const DECALS: Record<string, { chance: number; shapes: string[][]; colors: Record<string, string> }> = {
  grassland: { chance: 0.3, shapes: [['.a..', 'aa.a', '.aba'], ['a.a', 'bab'], ['w', 'b'], ['.y.', 'yoy', '.y.'], ['a..a', 'ba.b']], colors: { a: '9ccb5c', b: '6da23c', w: 'ffffff', y: 'ffe27a', o: 'e08a3a' } },
  forest: { chance: 0.32, shapes: [['.a.a', 'bab.'], ['a.a', 'bab'], ['rr.', '.s.'], ['bb.b']], colors: { a: '78b850', b: '4a8234', r: 'd2604a', s: 'f3ecd6' } },
  jungle: { chance: 0.36, shapes: [['a..a', 'baab'], ['.a.', 'aba', 'b.b'], ['m', 'a']], colors: { a: '5bb04c', b: '2b6e30', m: 'f08ac0' } },
  savanna: { chance: 0.3, shapes: [['a.a', 'bab'], ['.a..a', 'aba.b'], ['bb.b']], colors: { a: 'e6d070', b: 'a8923c' } },
  desert: { chance: 0.07, shapes: [['.aa', 'bbb'], ['b.b', '.b.'], ['w.w', 'www']], colors: { a: 'f8e2a4', b: 'c9a058', w: 'f3ecd6' } },
  beach: { chance: 0.07, shapes: [['.w', 'wp'], ['p.p', '.p.', 'p.p'], ['bb']], colors: { w: 'ffffff', p: 'f0a088', b: 'c9b478' } },
  swamp: { chance: 0.4, shapes: [['.kkkk.', 'kkkkkk', '.kkkk.'], ['a.a', 'bab', 'b.b'], ['gg.', 'gkg']], colors: { k: '43583f', a: '9aa84e', b: '4c6136', g: '86a85a' } },
  tundra: { chance: 0.2, shapes: [['a.a', 'bab'], ['wwww', '.ww.'], ['bb']], colors: { a: 'c0c890', b: '7d8c68', w: 'eef4f6' } },
  ice: { chance: 0.12, shapes: [['.w..', 'wwww'], ['bbb..', '..bbb'], ['w']], colors: { w: 'ffffff', b: 'c3d8e6' } },
  hill: { chance: 0.24, shapes: [['a.a', 'bab'], ['ss.', 'sdd'], ['bb.b']], colors: { a: 'a6b070', b: '6e7848', s: 'b4b6a8', d: '6f7169' } },
  mountain: { chance: 0.2, shapes: [['ss.', 'sdd'], ['d...', '.dd.', '...d'], ['sss']], colors: { s: 'a2a5aa', d: '565a60' } },
  'high-mountain': { chance: 0.14, shapes: [['.ww', 'wwww'], ['d..', '.dd'], ['ddd']], colors: { w: 'ffffff', d: '8f979f' } },
  'snow-peak': { chance: 0.1, shapes: [['bb..', '..bb'], ['ddd']], colors: { b: 'd3e0ec', d: 'c0d0de' } },
  'spirit-land': { chance: 0.34, shapes: [['p.', '.p'], ['a.a', 'bab'], ['.c.', 'cwc', '.c.'], ['pp']], colors: { p: 'f6c3da', a: '9fe0b4', b: '4f9c74', c: 'b8fff0', w: 'ffffff' } },
  'demon-land': { chance: 0.24, shapes: [['k..', '.kk', '..k'], ['.v', 'vk'], ['bb.', '.b.']], colors: { k: '3b2f43', v: 'b86ae0', b: '78648a' } },
  'blood-forest': { chance: 0.3, shapes: [['a.a', 'bab'], ['.aa', 'bb.'], ['kk.', '.k.']], colors: { a: 'd06a62', b: '78303a', k: '5f2530' } },
  'volcanic-rock': { chance: 0.2, shapes: [['k...', '.kk.', '...k'], ['o..', '.oo'], ['ss']], colors: { k: '2b272b', o: 'ff7a26', s: '6a6068' } },
  'sea-ice': { chance: 0.1, shapes: [['b...', '.bb.', '...b'], ['www']], colors: { b: '9cc4dc', w: 'ffffff' } },
};

interface Item {
  x: number;
  y: number;
  stamp: Stamp;
  /** Nửa bề rộng bóng đổ. */
  shadow: number;
  flat: boolean;
  plant: boolean;
}

/** Màu đá lát của từng nơi. */
const PAVING = { plain: 'c9c2b0', ice: 'cddde9', dark: '9ea3a8', royal: 'd9c9a0', sand: 'd8b67c' };

/** Không có bóng đổ. */
const SHADELESS = new Set<Building['kind']>(['ship', 'pond', 'ledge', 'railing', 'campfire', 'ashes', 'cavern', 'fence', 'bench']);
/** Chân không phẳng như tường nhà nên bóng tròn. */
const ROUND = new Set<Building['kind']>(['log', 'cart', 'tomb', 'grave', 'ancient-tree', 'scarecrow']);

export class DetailPainter {
  private readonly map: WorldMap;
  private readonly noise = createNoise('mat-dat');
  private readonly colors: number[];
  private readonly levels: number[];
  private readonly keys: string[];
  private readonly flora: (Flora | undefined)[];

  constructor(map: WorldMap) {
    this.map = map;
    this.colors = map.biomes.map((b) => hex(b.color));
    this.levels = map.biomes.map((b) => b.level);
    this.keys = map.biomes.map((b) => b.key);
    this.flora = map.biomes.map((b) => FLORA[b.key]);
  }

  paint(left: number, top: number, width: number, height: number): Picture {
    const picture: Picture = {
      width,
      height,
      pixels: new Uint8Array(width * height * 4).fill(255),
      depth: new Uint8Array(width * height),
      live: new Uint8Array(width * height).fill(STILL),
    };
    const roads = this.map.roads.filter(
      (r) =>
        Math.max(r.ax, r.bx) > left - 120 && Math.min(r.ax, r.bx) < left + width + 120 &&
        Math.max(r.ay, r.by) > top - 60 && Math.min(r.ay, r.by) < top + height + 180,
    );
    this.paintGround(picture, left, top);
    this.paintDecals(picture, left, top);
    this.paintRoads(picture, left, top, roads);
    for (const p of this.map.patches) this.paintPatch(picture, left, top, p);

    const items = [...this.plantsAround(left, top, width, height, roads), ...this.buildingsAround(left, top, width, height)];
    items.sort((a, b) => a.y - b.y || a.x - b.x);
    for (const i of items) if (i.shadow) this.castShadow(picture, i.x - left, i.y - top, i.shadow, i.flat);
    for (const i of items) this.place(picture, i.x - left, i.y - top, i.stamp, i.plant);
    return picture;
  }

  /** Người ngồi ở đây có bị cây hay nhà phía trước che không. */
  isHidden(x: number, y: number): boolean {
    const [left, top] = [x - SITTER.half, y - SITTER.height];
    const [width, height] = [SITTER.half * 2, SITTER.height];
    return [...this.plantsAround(left, top, width, height, []), ...this.buildingsAround(left, top, width, height, this.map.buildings.filter((b) => Math.hypot(b.x - x, b.y - y) < NEARBY))].some(
      ({ x: at, y: foot, stamp }) => foot >= y && foot - stamp.height < y && at - stamp.footX < left + width && at - stamp.footX + stamp.width > left,
    );
  }

  private paintGround(picture: Picture, left: number, top: number): void {
    const { width, height } = picture;
    const { noise, levels, colors, keys } = this;
    const w = width + 2 * MARGIN;
    const biome = new Uint8Array(w * (height + 2 * MARGIN));
    for (let y = -MARGIN, p = 0; y < height + MARGIN; y++) {
      for (let x = -MARGIN; x < width + MARGIN; x++, p++) biome[p] = this.map.biomeIdAt(left + x, top + y);
    }
    const isSea = keys.map((k) => ['deep-sea', 'ocean', 'shallows'].includes(k));

    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const p = (y + MARGIN) * w + x + MARGIN;
        const b = biome[p];
        const wx = left + x;
        const wy = top + y;
        const level = levels[b];
        const key = keys[b];
        const speck = hash2(wx, wy, 1);
        let tone = noise.value(wx / 37 + 11, wy / 37) > 0.55 ? -4 : 0;
        let color = colors[b];

        if (isSea[b]) {
          tone = noise.value(wx / 40 + 60, wy / 30) > 0.6 ? -4 : 0;
        } else if (key === 'river') {
          tone = 0;
        } else if (key === 'lava') {
          const flow = noise.value(wx / 9, wy / 7);
          color = flow > 0.62 ? hex('ffd25e') : flow > 0.36 ? color : hex('c23e1c');
        } else if (key === 'desert' || key === 'beach') {
          const ripple = Math.sin((wy + noise.value(wx / 22, wy / 22) * 34) / 2.3);
          tone += ripple > 0.72 ? -9 : ripple < -0.85 ? 7 : 0;
        } else if (level >= 3) {
          const facet = noise.value(wx / 24 + wy / 48, wy / 15);
          tone += facet > 0.66 ? 12 : facet < 0.34 ? -13 : 0;
        } else {
          tone += noise.value(wx / 8 + 50, wy / 8) > 0.62 ? -6 : 0;
        }
        if (speck > 0.94) tone += 8;
        else if (speck < 0.07) tone -= 8;

        let live = key === 'spirit-land' ? SPIRIT_LIVE : key === 'lava' ? LAVA_LIVE : STILL;
        if (isSea[b] || key === 'river') {
          const shore = this.near(biome, w, p, (l) => l > 0);
          live = (isSea[b] ? SEA_LIVE : RIVER_LIVE) + (shore <= 6 ? shore : 0);
        } else if (level === 0) {
          // Băng biển: mép sáng ôm bờ, chỗ dày chỗ mỏng.
          const shore = this.near(biome, w, p, (l) => l > 0);
          const foam = noise.value(wx / 6, wy / 6 + 30);
          if (shore === 1) tone += 48;
          else if (shore <= 3 && foam > 0.45) tone += 26;
          else if (shore <= 6 && foam > 0.7) tone += 14;
        } else {
          let drop = 0;
          for (let k = 1; k <= CLIFF && !drop; k++) if (levels[biome[p + k * w]] < level) drop = k;
          if (level > 1 && drop) {
            // Vách đá: sọc dọc, càng gần chân càng tối.
            tone += -26 - (CLIFF - drop) * 1.6 + (noise.value(wx / 3, wy / 14) > 0.55 ? 13 : 0) - (noise.value(wx / 9, wy / 4) > 0.72 ? 12 : 0);
          } else if (drop && drop <= 2) tone -= 24;
          else if (level > 1 && (levels[biome[p - w]] < level || levels[biome[p - 2 * w]] < level)) tone += 18;
        }
        this.put(picture, y * width + x, tint(color, tone), live);
      }
    }
  }

  /** Khoảng cách theo bốn hướng tới pixel có độ cao thoả điều kiện; 9 nếu không có trong 6 pixel. */
  private near(biome: Uint8Array, w: number, p: number, accept: (level: number) => boolean): number {
    for (let k = 1; k <= 6; k++) {
      if (
        accept(this.levels[biome[p + k]]) || accept(this.levels[biome[p - k]]) ||
        accept(this.levels[biome[p + k * w]]) || accept(this.levels[biome[p - k * w]])
      ) return k;
    }
    return 9;
  }

  /** Cỏ, hoa, sỏi: hình nhỏ nằm phẳng trên đất. */
  private paintDecals(picture: Picture, left: number, top: number): void {
    const S = 10;
    for (let j = Math.floor(top / S) - 1; j <= (top + picture.height) / S; j++) {
      for (let i = Math.floor(left / S) - 1; i <= (left + picture.width) / S; i++) {
        const x = i * S + Math.floor(hash2(i, j, 11) * 5);
        const y = j * S + Math.floor(hash2(i, j, 12) * 7);
        const b = this.map.biomeIdAt(x, y);
        const decal = DECALS[this.keys[b]];
        if (!decal || hash2(i, j, 13) > decal.chance) continue;
        if (this.map.biomeIdAt(x + 5, y + 3) !== b) continue;
        const shape = decal.shapes[Math.floor(hash2(i, j, 14) * decal.shapes.length)];
        shape.forEach((row, dy) =>
          [...row].forEach((ch, dx) => {
            const px = x + dx - left;
            const py = y + dy - top;
            if (ch === '.' || px < 0 || py < 0 || px >= picture.width || py >= picture.height) return;
            const p = py * picture.width + px;
            this.put(picture, p, hex(decal.colors[ch]), picture.live[p]);
          }),
        );
      }
    }
  }

  private paintRoads(picture: Picture, left: number, top: number, roads: Segment[]): void {
    const { width, height } = picture;
    // Khoảng cách tới tim đường gần nhất; tính hết các đoạn rồi mới tô để chỗ nối liền mạch.
    const distance = new Float32Array(width * height).fill(99);
    const reach = ROAD_HALF + 4;
    for (const r of roads) {
      const x0 = Math.max(0, Math.floor(Math.min(r.ax, r.bx) - left - reach));
      const x1 = Math.min(width - 1, Math.ceil(Math.max(r.ax, r.bx) - left + reach));
      const y0 = Math.max(0, Math.floor(Math.min(r.ay, r.by) - top - reach));
      const y1 = Math.min(height - 1, Math.ceil(Math.max(r.ay, r.by) - top + reach));
      for (let y = y0; y <= y1; y++) {
        for (let x = x0; x <= x1; x++) {
          const d = distanceTo(r, left + x, top + y);
          if (d < distance[y * width + x]) distance[y * width + x] = d;
        }
      }
    }
    for (let y = 0, p = 0; y < height; y++) {
      for (let x = 0; x < width; x++, p++) {
        if (distance[p] > reach) continue;
        const wx = left + x;
        const wy = top + y;
        const b = this.map.biomeIdAt(wx, wy);
        const river = this.keys[b] === 'river';
        if (this.levels[b] === 0 && !river) continue;
        const half = river ? ROAD_HALF + 1 : ROAD_HALF - 2 + this.noise.value(wx / 7, wy / 7) * 5;
        if (distance[p] > half) continue;
        const edge = distance[p] > half - 1.3;
        let color: number;
        if (river) color = edge ? hex('4b3122') : tint(hex('8a5a38'), (wx + wy) % 4 === 0 ? -24 : 0);
        else {
          color = this.levels[b] > 1 ? hex('a59a86') : hex('c7a873');
          const speck = hash2(wx, wy, 21);
          color = tint(color, edge ? -18 : Math.abs(distance[p] - 4.5) < 1.1 ? -9 : speck > 0.9 ? 14 : 0);
        }
        this.put(picture, p, color, STILL);
      }
    }
  }

  private paintPatch(picture: Picture, left: number, top: number, r: GroundPatch): void {
    const { width, height } = picture;
    const sheet = sheetOf(r);
    const x1 = Math.min(width, r.x + r.w - left);
    const y1 = Math.min(height, r.y + r.h - top);
    for (let y = Math.max(0, r.y - top); y < y1; y++) {
      for (let x = Math.max(0, r.x - left); x < x1; x++) {
        const wx = left + x;
        const wy = top + y;
        const u = wx - r.x;
        const v = wy - r.y;
        if (r.kind !== 'pier' && this.levels[this.map.biomeIdAt(wx, wy)] === 0) continue;
        const edge = Math.min(u, v, r.w - 1 - u, r.h - 1 - v);
        const speck = hash2(wx, wy, 31);
        let color: number;
        if (sheet) {
          color = sheet.get(u, v);
          if (color === NONE) continue;
        } else if (r.kind === 'dirt') {
          // Mép đất nện ăn nham nhở vào cỏ.
          if (edge < this.noise.value(wx / 10, wy / 10) * 18) continue;
          color = tint(hex('cdb07c'), speck > 0.92 ? 12 : speck < 0.08 ? -14 : this.noise.value(wx / 9, wy / 9) > 0.6 ? -7 : 0);
        } else if (r.worn) {
          // Sân của sơn môn bỏ hoang: gạch lở từng mảng, cỏ mọc lấn vào khe.
          const row = Math.floor(v / 9);
          const slip = u + (row & 1) * 8;
          const gone = this.noise.value(wx / 17 + 40, wy / 13) + (edge < 14 ? 0.2 : 0);
          if (gone > 0.56 || hash2(slip >> 4, row + r.y, 90) > 0.86 || v % 9 === 8 || slip % 16 === 15) continue;
          color = tint(hex('a09b8c'), Math.floor(hash2(slip >> 4, row, 33) * 20) - 12 + (speck > 0.94 ? -18 : 0));
        } else if (r.kind === 'paving') {
          const row = Math.floor(v / 9);
          const column = Math.floor((u + (row & 1) * 8) / 16);
          const joint = v % 9 === 8 || (u + (row & 1) * 8) % 16 === 15;
          color = tint(hex(PAVING[r.tone ?? 'plain']), joint ? -34 : Math.floor(hash2(column, row, 33) * 16) - 8);
          if (edge === 0) color = tint(hex(PAVING[r.tone ?? 'plain']), -58);
        } else if (r.kind === 'stairs') {
          const step = v % 6;
          color = tint(hex(PAVING[r.tone ?? 'plain']), step === 0 ? 22 : step === 5 ? -46 : step === 4 ? -22 : hash2(Math.floor(u / 12), Math.floor(v / 6), 37) > 0.6 ? -8 : 0);
          // Hai thành bậc bằng đá.
          const side = Math.min(u, r.w - 1 - u);
          if (side < 5) color = tint(hex('dcd6c6'), side === 4 ? -48 : v % 18 === 17 ? -30 : 0);
        } else if (r.kind === 'emblem') {
          // Vòng tròn đá xanh giữa quảng trường, trong là hai dải mây cuộn vào nhau.
          const a = (u + 0.5 - r.w / 2) / (r.w / 2);
          const b = (v + 0.5 - r.h / 2) / (r.h / 2);
          const d = Math.hypot(a, b);
          if (d > 1) continue;
          const lobe = b < 0 ? Math.hypot(a, b + 0.36) : Math.hypot(a, b - 0.36);
          const dark = lobe < 0.36 ? b < 0 : a > 0;
          color = d > 0.96 ? hex('8f8776')
            : d > 0.84 ? tint(hex('4a9a92'), Math.sin(Math.atan2(b, a) * 16) > 0.75 ? 40 : 0)
            : d > 0.8 ? hex('e9d9a0')
            : d > 0.72 ? hex('b8b1a0')
            : lobe < 0.1 ? (b < 0 ? hex('e4ddca') : hex('2f6f6a'))
            : dark ? hex('5f9c96') : hex('e4ddca');
          color = tint(color, Math.floor(hash2(wx >> 3, wy >> 3, 38) * 10) - 5);
        } else if (r.kind === 'frozen') {
          // Hồ đóng băng: mép tuyết nham nhở, mặt băng nứt.
          const d = Math.hypot((u + 0.5 - r.w / 2) / (r.w / 2), (v + 0.5 - r.h / 2) / (r.h / 2)) + (this.noise.value(wx / 26, wy / 26) - 0.5) * 0.3;
          if (d > 0.92) continue;
          const crack = Math.abs(this.noise.value(wx / 30 + 9, wy / 24) - 0.5) < 0.012;
          const glint = this.noise.value(wx / 30 + wy / 40, wy / 9);
          color = d > 0.86 ? hex('f6fbff') : crack ? hex('e8f6ff') : tint(hex('7fb6dc'), (glint > 0.66 ? 22 : glint < 0.3 ? -12 : 0) - Math.round((0.86 - d) * 26));
        } else if (r.kind === 'mire') {
          // Bùn khô nứt nẻ, mép ăn nham nhở vào đầm, lác đác vũng rêu.
          const d = Math.hypot((u + 0.5 - r.w / 2) / (r.w / 2), (v + 0.5 - r.h / 2) / (r.h / 2)) + this.noise.value(wx / 34, wy / 34) * 0.3;
          if (d > 0.94) continue;
          const crack = d < 0.86 && Math.abs(this.noise.value((wx + wy) / 21 + 5, (wy - wx * 0.8) / 17) - 0.5) < 0.016;
          // Lấy mẫu chéo, cộng hai lớp, để mép rêu không thẳng hàng theo ô.
          const moss = this.noise.value((wx + wy) / 40 + 40, (wy - wx) / 34) * 0.7 + this.noise.value(wx / 9, wy / 8) * 0.3 > 0.68 - d * 0.1;
          const dry = this.noise.value(wx / 40 + 80, wy / 30) * 16 - 8;
          color = d > 0.9 ? hex('4f5a34') : crack ? hex('5e5236') : moss ? tint(hex('76803f'), speck > 0.85 ? 12 : 0) : tint(hex('8f7f56'), Math.round(dry / 4) * 4 + (speck > 0.94 ? 12 : speck < 0.05 ? -14 : 0));
        } else if (r.kind === 'moon') {
          // Trăng khuyết bằng ngọc giữa vòng tinh tú.
          const a = (u + 0.5 - r.w / 2) / (r.w / 2);
          const b = (v + 0.5 - r.h / 2) / (r.h / 2);
          const d = Math.hypot(a, b);
          if (d > 1) continue;
          const crescent = Math.hypot(a, b) < 0.62 && Math.hypot(a - 0.26, b + 0.12) > 0.52;
          const star = d > 0.68 && d < 0.8 && Math.abs(Math.sin(Math.atan2(b, a) * 7)) > 0.985;
          color = d > 0.95 ? hex('5f8fbe') : d > 0.9 ? hex('e6f0f7') : crescent ? hex('fbf6dc') : star ? hex('fff3c4') : d > 0.84 ? hex('7fa8d0') : tint(hex('3d5f92'), Math.round(d * 26));
          color = tint(color, Math.floor(hash2(wx >> 3, wy >> 3, 40) * 10) - 5);
        } else if (r.kind === 'swords') {
          // Kiếm trận: ba vòng đá, tám vạch chỉ vào tâm.
          const a = (u + 0.5 - r.w / 2) / (r.w / 2);
          const b = (v + 0.5 - r.h / 2) / (r.h / 2);
          const d = Math.hypot(a, b);
          if (d > 1) continue;
          const ray = Math.abs(Math.sin(Math.atan2(b, a) * 4)) < 0.06 / Math.max(0.12, d);
          const ring = [0.97, 0.7, 0.4].some((k) => Math.abs(d - k) < 0.022);
          color = ring ? hex('3f4f86') : ray && d > 0.4 && d < 0.95 ? hex('dfe6f2') : d < 0.4 ? hex('7f8aa4') : d < 0.7 ? hex('a8b0c0') : hex('b9bec9');
          color = tint(color, Math.floor(hash2(wx >> 3, wy >> 3, 41) * 14) - 7);
        } else if (r.kind === 'array') {
          // Trận tụ linh: đá sẫm, vòng phù văn ngọc và hai hình vuông lồng nhau.
          const a = (u + 0.5 - r.w / 2) / (r.w / 2);
          const b = (v + 0.5 - r.h / 2) / (r.h / 2);
          const d = Math.hypot(a, b);
          if (d > 1) continue;
          const square = Math.max(Math.abs(a), Math.abs(b));
          const diamond = (Math.abs(a) + Math.abs(b)) / Math.SQRT2;
          const angle = Math.atan2(b, a);
          const line = Math.abs(d - 0.93) < 0.018 || Math.abs(d - 0.74) < 0.014 || (d < 0.74 && (Math.abs(square - 0.52) < 0.014 || Math.abs(diamond - 0.52) < 0.014)) || Math.abs(d - 0.24) < 0.016;
          const rune = d > 0.79 && d < 0.88 && Math.sin(angle * 24) > 0.5 && hash2(Math.floor(angle * 30), Math.floor(d * 40), 42) > 0.35;
          color = line || rune ? hex('8cf2e0') : d < 0.24 ? hex('4f8f90') : tint(hex('5d6b74'), Math.floor(hash2(wx >> 3, wy >> 3, 43) * 14) - 7);
        } else if (r.kind === 'waypad') {
          // Vòng trận nhỏ của trạm truyền tống: nét vẽ tính theo pixel chứ không theo tỉ lệ, để vẫn rõ.
          const a = (u + 0.5 - r.w / 2) / (r.w / 2);
          const b = (v + 0.5 - r.h / 2) / (r.h / 2);
          const d = Math.hypot(a, b);
          if (d > 1) continue;
          const px = r.h / 2;
          const near = (k: number) => Math.abs(d - k) * px < 0.6;
          const angle = Math.atan2(b, a);
          const rune = d > 0.66 && d < 0.84 && Math.abs(Math.sin(angle * 6)) < 0.34;
          const star = d < 0.58 && Math.abs(Math.sin(angle * 2)) < 0.16;
          color = d > 0.94 ? hex('4a545c') : near(0.9) || near(0.6) ? hex('8cf2e0') : rune ? hex('5fc8ba') : star ? hex('6fa8a4') : tint(hex('6f7c86'), Math.floor(hash2(wx >> 3, wy >> 3, 44) * 14) - 7);
        } else if (r.kind === 'arena') {
          // Lôi đài đắp cao: mặt lát đá vàng nhạt, viền son, vòng tròn giữa đài; mặt trước là đá hộc.
          const face = v - (r.h - 12);
          if (face >= 0) {
            const stone = Math.floor((u + (face > 6 ? 9 : 0)) / 18);
            color = face === 0 ? hex('f0e4c4') : face === 11 ? hex('4f4a44') : tint(hex('8d8272'), (u + (face > 6 ? 9 : 0)) % 18 === 17 || face === 6 ? -34 : Math.floor(hash2(stone, face > 6 ? 1 : 0, 46) * 18) - 9 - face);
          } else {
            const rim = Math.min(u, v, r.w - 1 - u, r.h - 13 - v);
            const row = Math.floor(v / 14);
            const slip = u + (row & 1) * 13;
            const d = Math.hypot(u + 0.5 - r.w / 2, (v + 0.5 - (r.h - 12) / 2) * 1.25);
            const turn = Math.atan2(v - (r.h - 12) / 2, u - r.w / 2);
            color = tint(hex('d9c9a0'), v % 14 === 13 || slip % 26 === 25 ? -30 : Math.floor(hash2(Math.floor(slip / 26), row, 45) * 14) - 7 + (speck > 0.96 ? -10 : 0));
            if (Math.abs(d - 62) < 1.3 || Math.abs(d - 52) < 0.7) color = hex('a8483a');
            else if (d > 52 && d < 62 && Math.sin(turn * 18) > 0.35) color = hex('c98a52');
            else if (d < 20) color = d > 18.6 ? hex('a8483a') : tint(hex('e8dcb8'), Math.sin(turn * 3 + d / 5) > 0 ? -22 : 0);
            if (rim < 3) color = rim === 0 ? hex('7a6c58') : hex('b7a37c');
            else if (rim < 7) color = rim === 3 || rim === 6 ? hex('7f3428') : hex('b4503c');
          }
        } else if (r.kind === 'soil') {
          // Luống đất trống có bờ gỗ; cây trồng ở đó do HerbView vẽ.
          const line = v % 7;
          color = tint(hex('7a5638'), line === 0 ? 16 : line > 4 ? -20 : speck > 0.9 ? 12 : speck < 0.06 ? -12 : 0);
          if (edge < 2) color = edge ? hex('9a6a42') : hex('4b3122');
        } else if (r.kind === 'herbs') {
          // Luống linh thảo, mỗi luống một loại, bờ gỗ.
          const row = Math.floor(v / 8);
          const line = v % 8;
          color = tint(hex('7a5638'), line > 5 ? -18 : speck > 0.9 ? 10 : 0);
          const stem = u % 6;
          if (line < 6 && stem < 4 && hash2(Math.floor((r.x + u) / 6), Math.floor((r.y + v) / 8), 39) > 0.1) {
            const bloom = [hex('d2604a'), hex('9fd8f0'), hex('b99af0'), hex('ffe27a')][(row + (r.x & 3) + (r.y >> 3)) & 3];
            if (line < 2 ? stem === 1 || stem === 2 : stem >= (line & 1)) color = line < 2 ? bloom : line < 4 ? hex('6fc08a') : hex('3f8a5c');
          }
          if (edge < 2) color = edge ? hex('8a5a38') : hex('4b3122');
        } else if (r.kind === 'pier') {
          color = tint(hex('9a6a42'), v % 5 === 4 ? -36 : Math.floor(hash2(0, Math.floor(v / 5), 35) * 18) - 9);
          if (u === 0 || u === r.w - 1) color = v % 14 < 3 ? hex('3a2618') : hex('5a3b26');
        } else if (r.kind === 'flagstones') {
          // Sân đá cổ: càng ra mép càng mất nhiều tấm, cỏ mọc lấn vào khe.
          const row = Math.floor(v / 12);
          const slip = u + (row & 1) * 9;
          const column = Math.floor(slip / 18);
          const inner = Math.min(u / r.w, 1 - u / r.w, v / r.h, 1 - v / r.h) * 3.2;
          if (hash2(column + r.x, row + r.y, 90) > inner + 0.32 || v % 12 === 11 || slip % 18 === 17 || hash2(wx >> 1, wy >> 1, 91) > 0.95) continue;
          color = tint(hex(r.tone === 'sand' ? 'c9a46a' : 'a09b90'), Math.floor(hash2(column + r.x, row + r.y, 93) * 18) - 9 + (v % 12 === 0 ? 10 : 0));
        } else {
          // Sân đá tròn nứt nẻ, vòng phù văn tím.
          const d = Math.hypot((u - r.w / 2) / (r.w / 2), (v - r.h / 2) / (r.h / 2));
          if (d > 0.88 + this.noise.value(wx / 8, wy / 8) * 0.12) continue;
          const crack = Math.abs(this.noise.value(wx / 22, wy / 22) - 0.5) < 0.025;
          color = tint(hex('6d6874'), crack ? -34 : speck > 0.9 ? 10 : Math.floor(hash2(wx >> 3, wy >> 3, 36) * 12) - 6);
          if (Math.abs(d - 0.72) < 0.014 || (Math.abs(d - 0.62) < 0.05 && Math.sin(Math.atan2(v - r.h / 2, u - r.w / 2) * 12) > 0.6)) color = hex('a86fd0');
        }
        this.put(picture, y * width + x, color, STILL);
      }
    }
  }

  private plantsAround(left: number, top: number, width: number, height: number, roads: Segment[]): Item[] {
    const { map } = this;
    const items: Item[] = [];
    const clearings = map.clearings.filter(
      (c) => c.x < left + width + MAX_SIDE && c.x + c.w > left - MAX_SIDE && c.y < top + height + MAX_TALL && c.y + c.h > top,
    );
    for (let j = Math.floor((top - 6) / CELL_Y); j * CELL_Y < top + height + MAX_TALL; j++) {
      for (let i = Math.floor((left - MAX_SIDE) / CELL_X); i * CELL_X < left + width + MAX_SIDE; i++) {
        const x = i * CELL_X + Math.floor(hash2(i, j, 41) * CELL_X);
        const y = j * CELL_Y + Math.floor(hash2(i, j, 42) * CELL_Y);
        if (x < 0 || y < 0 || x >= map.width || y >= map.height) continue;
        const roll = hash2(i, j, 43);
        if (roll > 0.85) continue; // không vùng nào rậm hơn mức này, khỏi tra vùng đất
        const b = map.biomeIdAt(x, y);
        const flora = this.flora[b];
        if (!flora) continue;
        const clump = this.noise.value(x / 150 + 200, y / 130 + 60);
        if (roll > flora.density * (clump > 0.5 ? 1.7 : 0.45)) continue;
        if (map.biomeIdAt(x - 9, y) !== b || map.biomeIdAt(x + 9, y) !== b || map.biomeIdAt(x, y + 6) !== b) continue;
        if (clearings.some((c) => x >= c.x && y >= c.y && x < c.x + c.w && y < c.y + c.h)) continue;
        if (roads.some((r) => distanceTo(r, x, y) < ROAD_HALF + 8)) continue;

        const total = flora.plants.reduce((sum, [, share]) => sum + share, 0);
        let left = hash2(i, j, 44) * total;
        const [plant] = flora.plants.find(([, share]) => (left -= share) < 0) ?? flora.plants[0];
        const stamp = plant.stamps[Math.floor(hash2(i, j, 45) * VARIANTS)];
        items.push({ x, y, stamp, shadow: stamp.width * 0.4, flat: false, plant: true });
      }
    }
    return items;
  }

  private buildingsAround(left: number, top: number, width: number, height: number, among: readonly Building[] = this.map.buildings): Item[] {
    return among
      .map((b) => ({ b, stamp: buildingStamp(b) }))
      .filter(
        ({ b, stamp }) =>
          b.x + stamp.width > left && b.x - stamp.width < left + width && b.y + 12 > top && b.y - stamp.height < top + height,
      )
      .map(({ b, stamp }) => ({ x: Math.floor(b.x), y: b.y, stamp, shadow: SHADELESS.has(b.kind) ? 0 : b.w / 2, flat: b.w > 9 && !ROUND.has(b.kind), plant: false }));
  }

  /** Bóng ngả sang phải. Vật có chân phẳng thì bóng là dải, cây thì bóng tròn. */
  private castShadow({ pixels, width, height }: Picture, x: number, y: number, half: number, flat: boolean): void {
    const tall = flat ? 7 : Math.max(2, half * 0.36);
    const cx = x + (flat ? 7 : half * 0.35);
    for (let j = flat ? -9 : Math.ceil(-tall); j <= tall; j++) {
      for (let i = Math.ceil(cx - half); i <= cx + half; i++) {
        if (!flat && ((i - cx) / half) ** 2 + (j / tall) ** 2 > 1) continue;
        if (i < 0 || y + j < 0 || i >= width || y + j >= height) continue;
        const p = ((y + j) * width + i) * 4;
        for (let c = 0; c < 3; c++) pixels[p + c] *= SHADOW;
      }
    }
  }

  private place(picture: Picture, x: number, y: number, s: Stamp, plant: boolean): void {
    const left = x - s.footX;
    const top = y - s.height + 1;
    const x1 = Math.min(s.width, picture.width - left);
    const y1 = Math.min(s.height, picture.height - top);
    for (let j = Math.max(0, -top); j < y1; j++) {
      for (let i = Math.max(0, -left); i < x1; i++) {
        const color = s.pixels[j * s.width + i];
        if (color === NONE) continue;
        const p = (top + j) * picture.width + left + i;
        this.put(picture, p, color, plant ? Math.min(SWAY_MAX, s.height - j) : LIGHTS.has(color) ? LAMP_LIVE : STILL);
        picture.depth[p] = Math.min(255, s.height - j);
      }
    }
  }

  private put({ pixels, live }: Picture, p: number, color: number, kind: number): void {
    pixels[p * 4] = color >> 16;
    pixels[p * 4 + 1] = color >> 8;
    pixels[p * 4 + 2] = color;
    live[p] = kind;
  }
}

function distanceTo({ ax, ay, bx, by }: Segment, x: number, y: number): number {
  const dx = bx - ax;
  const dy = by - ay;
  const k = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(x - ax - k * dx, y - ay - k * dy);
}
