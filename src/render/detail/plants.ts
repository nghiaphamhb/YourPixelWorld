/**
 * Cây cỏ khi xem gần. Người cao 14 pixel là thước đo: cây cao gấp 4–6 lần người.
 * Hình dựng từ khối lá và tầng lá, mỗi loại có vài biến thể.
 * Ánh sáng từ trên bên trái, năm sắc độ, không viền đen.
 */
import { hash2 } from '../../world/noise.ts';
import { hex, Stamp, tint } from './stamp.ts';

export const VARIANTS = 4;

const TRUNK = hex('5c3e2a');
const TRUNK_LIGHT = hex('7d573a');
const TRUNK_DARK = hex('432c1d');
const SNOW = hex('fafcff');

type Draw = (light: number, dark: number, seed: number) => Stamp;

/** Số nguyên trong [0, n), cố định theo seed. */
const pick = (seed: number, salt: number, n: number) => Math.floor(hash2(seed, salt, 5) * n);

/** Tán lá trong khung elip: nhiều cụm lá chồng nhau, cụm thấp nằm trước. */
export function canopy(s: Stamp, cx: number, cy: number, rx: number, ry: number, clumps: number, light: number, dark: number, seed: number): void {
  const middle = tint(light, -14);
  const tones = [tint(light, 26), light, middle, dark, tint(dark, -20)];
  const size = Math.min(rx, ry) * (clumps > 8 ? 0.42 : 0.62);
  const balls = Array.from({ length: clumps }, (_, k) => {
    const angle = k * 2.4 + seed;
    const reach = Math.sqrt((k + 0.5) / clumps);
    const r = size * (0.85 + hash2(k, seed, 6) * 0.35);
    return { x: cx + Math.cos(angle) * reach * (rx - r), y: cy + Math.sin(angle) * reach * (ry - r), r };
  }).sort((a, b) => a.y - b.y);
  for (let y = 0; y < s.height; y++) {
    for (let x = 0; x < s.width; x++) {
      let local = -9;
      // Mép cụm lá lởm chởm theo từng lá 2×2 pixel.
      const leaf = hash2((x + (y >> 1)) >> 1, y >> 1, seed);
      for (const b of balls) {
        const u = (x - b.x) / b.r;
        const v = (y - b.y) / (b.r * 0.88);
        if (u * u + v * v < 0.86 + leaf * 0.3) local = u * 0.5 + v * 0.85;
      }
      if (local < -5) continue;
      const whole = ((x - cx) / rx) * 0.45 + ((y - cy) / ry) * 0.7;
      const shade = local * 0.62 + whole * 0.62 + (leaf - 0.5) * 0.55;
      s.put(x, y, tones[shade < -0.72 ? 0 : shade < -0.2 ? 1 : shade < 0.24 ? 2 : shade < 0.72 ? 3 : 4]);
    }
  }
}

function trunk(s: Stamp, cx: number, top: number, width: number): void {
  const left = cx - (width >> 1);
  for (let y = top; y < s.height; y++) {
    const flare = Math.max(0, 3 - (s.height - y));
    for (let x = left - flare; x < left + width + flare; x++) {
      const side = (x - left) / width;
      s.put(x, y, side < 0.3 ? TRUNK_LIGHT : side < 0.72 ? ((x * 3 + y) % 7 === 0 ? TRUNK_DARK : TRUNK) : TRUNK_DARK);
    }
  }
}

const broadleaf = (width: number, height: number): Draw => (light, dark, seed) => {
  const s = new Stamp(width, height - pick(seed, 1, 7));
  const crown = s.height * 0.8;
  trunk(s, s.footX, Math.round(crown * 0.6), Math.round(width / 10));
  canopy(s, s.footX, crown / 2, width / 2 - 0.5, crown / 2, 17, light, dark, seed);
  return s;
};

const conifer = (width: number, height: number, snowy = false): Draw => (light, dark, seed) => {
  const s = new Stamp(width, height - pick(seed, 1, 9));
  const cx = s.footX;
  trunk(s, cx, s.height - 11, 5);
  const leaves = s.height - 8;
  const tiers = 6;
  for (let y = 0; y < leaves; y++) {
    for (let x = 0; x < width; x++) {
      const u = Math.abs(x - cx);
      // Mép dưới mỗi tầng rủ răng cưa, hai đầu cành rủ thấp hơn.
      const droop = hash2(x >> 1, seed, 7) * 3 - (u / width) * 5;
      const tier = Math.max(0, ((y + droop) / leaves) * tiers);
      const n = Math.min(tiers - 1, Math.floor(tier));
      const within = Math.min(1, tier - n);
      const half = Math.min(width / 2 - 0.5, 0.8 + (n * 0.58 + within * 1.7) * (width / 2 / (tiers * 0.58 + 0.9)));
      if (u > half) continue;
      const side = (x - cx) / (half + 0.5);
      let color = side < -0.5 ? tint(light, 18) : side < 0.05 ? light : side < 0.6 ? dark : tint(dark, -16);
      if (within < 0.2 && n > 0) color = tint(dark, -24);
      else if (within > 0.8 && side < 0.3) color = tint(light, 12);
      if (hash2(x, y >> 1, seed) > 0.8) color = tint(color, -11);
      if (snowy && within > 0.42 && side < 0.5 && hash2(x >> 1, y >> 1, seed + 9) > 0.22) color = side < -0.1 ? SNOW : hex('d3e3ee');
      s.put(x, y, color);
    }
  }
  return s;
};

const palm: Draw = (light, dark, seed) => {
  const s = new Stamp(61, 74 - pick(seed, 1, 11));
  const cx = s.footX;
  const bend = seed & 2 ? 1 : -1;
  const lean = (y: number) => cx + Math.round(bend * 8 * (1 - (y - 20) / (s.height - 21)) ** 2);
  for (let y = 20; y < s.height; y++) {
    const x = lean(y);
    const ring = y % 5 === 0;
    s.rect(x - 2, y, 1, 1, ring ? TRUNK : hex('a17a54'));
    s.rect(x - 1, y, 2, 1, ring ? TRUNK_DARK : TRUNK_LIGHT);
    s.rect(x + 1, y, 1, 1, TRUNK);
  }
  const top = lean(20);
  for (const [dx, drop] of [[-6, -8], [8, -7], [-18, 0], [20, 1], [-24, 16], [24, 17], [-13, 26], [14, 27], [1, 24]]) {
    const steps = 34;
    for (let k = 0; k <= steps; k++) {
      const q = k / steps;
      const x = Math.round(top + dx * q);
      const y = Math.round(19 - Math.sin(q * 2.1) * 9 + drop * q * q);
      const blade = Math.round((1 - Math.abs(q - 0.45) * 1.6) * 6);
      s.put(x, y, tint(light, 26));
      for (let j = 1; j <= blade; j++) if ((x + j) % 3 || j < 3) s.put(x, y + j, j < blade / 2 ? (dx < 0 ? tint(light, 8) : light) : dark);
    }
  }
  for (const [x, y] of [[-3, 20], [1, 21], [-1, 23]]) {
    s.rect(top + x, y, 3, 3, hex('8a5a38'));
    s.put(top + x, y, hex('b98352'));
  }
  return s;
};

const umbrella: Draw = (light, dark, seed) => {
  const s = new Stamp(67, 54 - pick(seed, 1, 7));
  const cx = s.footX;
  for (let y = 14; y < s.height; y++) {
    const spread = Math.round(Math.max(0, 34 - y) * 0.7);
    const thick = y > 34 ? 5 : 3;
    for (const side of spread ? [-1, 1] : [0]) {
      const x = cx + side * spread - (thick >> 1);
      s.rect(x, y, thick, 1, TRUNK);
      s.put(x, y, TRUNK_LIGHT);
      s.put(x + thick - 1, y, TRUNK_DARK);
    }
  }
  canopy(s, cx, 11, 33, 11, 14, light, dark, seed);
  return s;
};

const cactus: Draw = (light, dark, seed) => {
  const s = new Stamp(25, 38 - pick(seed, 1, 12));
  const column = (x: number, top: number, bottom: number, width: number) => {
    for (let y = top; y < bottom; y++) {
      const cap = y - top < 2 ? 2 - (y - top) : 0;
      for (let i = cap; i < width - cap; i++) {
        s.put(x + i, y, i === 0 ? tint(light, 20) : i >= width - 2 ? dark : i % 2 ? light : tint(light, -14));
      }
      if (y % 4 === 1) s.put(x + 1 + ((y >> 2) % (width - 2)), y, hex('f3ecd6'));
    }
  };
  column(9, 0, s.height, 7);
  const left = 9 + pick(seed, 2, 4);
  s.rect(3, left + 8, 7, 4, dark);
  column(1, left, left + 12, 5);
  if (seed % 3) {
    s.rect(15, left + 4, 6, 4, dark);
    column(19, left - 4, left + 8, 5);
  }
  return s;
};

const bareTree: Draw = (light, dark, seed) => {
  const s = new Stamp(47, 58 - pick(seed, 1, 9));
  const cx = s.footX;
  trunk(s, cx, 30, 5);
  const branch = (x: number, y: number, angle: number, length: number, thick: number, depth: number) => {
    let px = x;
    let py = y;
    for (let k = 0; k < length; k++) {
      px += Math.sin(angle);
      py -= Math.cos(angle);
      const w = Math.max(1, Math.round(thick * (1 - (k / length) * 0.5)));
      s.rect(Math.round(px), Math.round(py), w, 1, TRUNK);
      s.put(Math.round(px), Math.round(py), TRUNK_LIGHT);
      if (w > 1) s.put(Math.round(px) + w - 1, Math.round(py), TRUNK_DARK);
    }
    if (!depth) {
      if (light !== dark) for (let i = 0; i < 4; i++) s.rect(Math.round(px) - 3 + i * 2, Math.round(py) + (i % 3) - 1, 2, 2, i & 1 ? light : dark);
      return;
    }
    const turn = 0.35 + hash2(seed, length + depth, 8) * 0.35;
    branch(px, py, angle - turn, length * 0.68, thick * 0.6, depth - 1);
    branch(px, py, angle + turn, length * 0.6, thick * 0.6, depth - 1);
  };
  branch(cx - 2, 33, -0.6, 14, 3, 2);
  branch(cx + 1, 32, 0.55, 13, 3, 2);
  branch(cx - 1, 31, 0.05 - (seed & 1) * 0.1, 13, 3, 2);
  return s;
};

const bamboo: Draw = (light, dark, seed) => {
  const s = new Stamp(41, 82 - pick(seed, 1, 13));
  [5, 12, 18, 25, 33].forEach((x, n) => {
    const top = pick(seed, n + 3, 16);
    const foot = s.height - pick(seed, n + 20, 5) - (n === 2 ? 0 : 1);
    for (let y = top; y < foot; y++) {
      const joint = (y + n * 4) % 11;
      s.put(x, y, joint === 0 ? dark : tint(light, 34));
      s.put(x + 1, y, joint === 0 ? tint(dark, -20) : light);
      s.put(x + 2, y, joint < 2 ? tint(dark, -26) : dark);
    }
    for (let k = 0; k < 9; k++) {
      const y = top + pick(seed, n * 11 + k, 38);
      const dir = (k + n) & 1 ? 1 : -1;
      for (let i = 1; i < 8; i++) {
        s.put(x + 1 + dir * i, y + (i >> 1), i < 5 ? tint(light, 10) : light);
        if (i > 2 && i < 7) s.put(x + 1 + dir * i, y + (i >> 1) + 1, dark);
      }
    }
  });
  return s;
};

const bush: Draw = (light, dark, seed) => {
  const s = new Stamp(25, 15 - pick(seed, 1, 3));
  canopy(s, 12, s.height / 2, 12.5, s.height / 2 + 0.5, 6, light, dark, seed);
  return s;
};

const boulder = (width: number, height: number): Draw => (light, dark, seed) => {
  const s = new Stamp(width, height - pick(seed, 1, 1 + (height >> 3)));
  const peak = width * (0.32 + 0.28 * hash2(seed, 2, 5));
  const jag = Math.max(1, height / 13);
  for (let x = 0; x < width; x++) {
    const slope = x < peak ? x / peak : (width - 1 - x) / (width - 1 - peak);
    const top = Math.round((s.height - 2) * (1 - slope ** 0.62) + hash2(x >> 2, seed, 6) * jag * 2);
    for (let y = top; y < s.height; y++) {
      // Sống núi chạy từ đỉnh xuống, ngoằn ngoèo; bên trái sáng, bên phải tối.
      const bend = (hash2(y >> 2, seed, 9) - 0.5) * jag * 3;
      const ridge = x - peak - (y - top) * 0.3 + bend;
      let color = ridge < -width * 0.2 ? light : ridge < 0 ? tint(light, 18) : ridge < width * 0.14 ? dark : tint(dark, -12);
      const crack = hash2((x + (y >> 1)) >> 2, y >> 3, seed + 4);
      if (crack > 0.82) color = tint(color, -14);
      else if (crack < 0.12) color = tint(color, 9);
      if (y >= s.height - 1 - (height > 20 ? 1 : 0)) color = tint(dark, -20);
      s.put(x, y, color);
    }
  }
  return s;
};

const crystal: Draw = (light, dark, seed) => {
  const s = new Stamp(25, 32 - pick(seed, 1, 7));
  for (const [x, w, top] of [[1, 7, 15], [17, 7, 11], [11, 6, 7], [6, 9, 0]]) {
    for (let y = top; y < s.height; y++) {
      const half = Math.min(w / 2, (y - top) * 0.6 + 0.5);
      for (let i = Math.ceil(x + w / 2 - half); i < x + w / 2 + half; i++) {
        const side = (i - x) / w;
        s.put(i, y, side < 0.18 ? light : side < 0.42 ? tint(light, 34) : side < 0.6 ? light : side < 0.85 ? dark : tint(dark, -20));
      }
    }
  }
  return s;
};

const SHAPES = {
  tree: broadleaf(49, 62),
  bigTree: broadleaf(63, 80),
  jungleTree: broadleaf(69, 96),
  pine: conifer(39, 80),
  snowPine: conifer(39, 80, true),
  palm,
  umbrella,
  cactus,
  bareTree,
  bamboo,
  bush,
  rock: boulder(15, 10),
  crag: boulder(55, 46),
  spire: boulder(43, 82),
  crystal,
};

export interface Plant {
  shape: keyof typeof SHAPES;
  light: number;
  dark: number;
  stamps: Stamp[];
}

const plant = (shape: keyof typeof SHAPES, light: string, dark: string): Plant => ({
  shape,
  light: hex(light),
  dark: hex(dark),
  stamps: Array.from({ length: VARIANTS }, (_, i) => SHAPES[shape](hex(light), hex(dark), i * 13 + 1)),
});

export interface Flora {
  /** Cây và phần của nó trong tổng số; các phần cộng lại không cần bằng 1. */
  plants: [Plant, number][];
  /** Xác suất mỗi ô trồng cây có cây, trước khi tính mảng rậm mảng thưa. */
  density: number;
}

const DEAD = ['5c3e2a', '5c3e2a'] as const;

/** Khoá là mã vùng đất trong data/biomes.json. */
export const FLORA: Record<string, Flora> = {
  beach: { plants: [[plant('rock', 'b9ad97', '8f846f'), 1]], density: 0.012 },
  grassland: {
    plants: [[plant('tree', '5c9c3c', '3b7430'), 3], [plant('bigTree', '4f8f38', '36702d'), 1], [plant('bush', '62a540', '437c32'), 4], [plant('rock', '9b9d93', '6f7169'), 1]],
    density: 0.085,
  },
  forest: {
    plants: [[plant('bigTree', '3f8034', '2a5f29'), 4], [plant('tree', '4b8f39', '2f6b2d'), 2], [plant('pine', '357338', '234f2a'), 3], [plant('bamboo', '6fae45', '44822f'), 1], [plant('bush', '4b8f39', '2f662c'), 2]],
    density: 0.42,
  },
  jungle: {
    plants: [[plant('jungleTree', '2f8038', '1a5627'), 4], [plant('palm', '3f9a3f', '2b7433'), 3], [plant('bush', '3f9a3f', '1f5f2b'), 3]],
    density: 0.46,
  },
  savanna: {
    plants: [[plant('umbrella', '8f9a38', '6a782c'), 3], [plant('bush', 'a8a640', '7f8232'), 4], [plant('rock', 'a89a78', '7c7058'), 1]],
    density: 0.075,
  },
  desert: { plants: [[plant('cactus', '5f9a4a', '3f7234'), 3], [plant('rock', 'c9a468', '96764a'), 3], [plant('crag', 'cfa262', '966c40'), 1]], density: 0.035 },
  swamp: { plants: [[plant('bigTree', '4b683c', '30472c'), 3], [plant('bareTree', ...DEAD), 2], [plant('bush', '54733c', '394f2e'), 4]], density: 0.28 },
  tundra: { plants: [[plant('pine', '587f57', '365940'), 3], [plant('bush', '7f9866', '5c7650'), 2], [plant('rock', '9b9d93', '6f7169'), 2]], density: 0.15 },
  ice: { plants: [[plant('snowPine', '4d7f68', '2f5a4a'), 4], [plant('rock', 'c4d6e2', '8ba4b6'), 2]], density: 0.12 },
  hill: { plants: [[plant('pine', '4a7a40', '2f552d'), 3], [plant('rock', '9b9d93', '6f7169'), 3], [plant('bush', '6f9148', '4f6f38'), 3], [plant('crag', 'a0a294', '6b6d62'), 1]], density: 0.14 },
  mountain: { plants: [[plant('crag', '989ba0', '5d6065'), 4], [plant('rock', '989ba0', '5d6065'), 3], [plant('spire', '92959b', '585b61'), 2], [plant('pine', '4a7048', '2c4c31'), 2]], density: 0.17 },
  'high-mountain': { plants: [[plant('crag', 'dbe1e6', '8d959f'), 3], [plant('spire', 'cfd6dc', '868e98'), 3], [plant('rock', 'cfd6dc', '868e98'), 2]], density: 0.17 },
  'snow-peak': { plants: [[plant('crag', 'ffffff', 'b4c4d4'), 3], [plant('spire', 'f6fbff', 'a9bbcd'), 3]], density: 0.13 },
  'volcanic-rock': { plants: [[plant('crag', '655d63', '332e33'), 2], [plant('rock', '6a6068', '3a343a'), 4]], density: 0.13 },
  'spirit-land': {
    plants: [[plant('bigTree', 'eda3c2', 'c06a96'), 3], [plant('tree', '4fa583', '2f7657'), 2], [plant('bush', 'f0b9d2', 'c9759f'), 2], [plant('crystal', '9ff0e0', '3fa7a0'), 1], [plant('bamboo', '6cc090', '3a8b66'), 2]],
    density: 0.25,
  },
  'demon-land': { plants: [[plant('bareTree', ...DEAD), 4], [plant('pine', '4d3d59', '2b2133'), 2], [plant('crystal', 'c07be8', '6a2f98'), 1], [plant('rock', '6d5c78', '41354a'), 2]], density: 0.18 },
  'blood-forest': { plants: [[plant('bigTree', 'c4555a', '7f2733'), 4], [plant('bareTree', 'c4555a', '8a2f3a'), 2], [plant('bush', 'b8484f', '7a2632'), 2]], density: 0.36 },
};
