/** Đọc các file thiết kế trong data/. Mọi công cụ bản đồ lấy dữ liệu từ đây. */
import { readFileSync } from 'node:fs';
import type { Biome, SiteType } from '../../src/world/map.ts';


export interface SiteDesign {
  id: string;
  name: string;
  type: SiteType;
  /** Vị trí mong muốn; bản build dời tới ô hợp lệ gần nhất. */
  x: number;
  y: number;
  /** Chỉ dùng cho thành: 2 (mặc định) hoặc 3. */
  size?: number;
  /** Sông tránh khuôn viên, chảy vòng ra ngoài. Chỉ dùng cho nơi có bố cục riêng. */
  dry?: boolean;
  realm: string;
  description: string;
}

export interface Region {
  name: string;
  x: number;
  y: number;
}

interface Circle {
  x: number;
  y: number;
  radius: number;
}

interface Ellipse {
  x: number;
  y: number;
  rx: number;
  ry: number;
}

export interface MapDesign {
  seed: string;
  width: number;
  height: number;
  land: Ellipse[];
  mountains: { width: number; points: [number, number][] }[];
  climate: { x: number; y: number; temperature: number; wetness: number }[];
  demonLand: Ellipse[];
  volcanoes: Circle[];
  spiritLands: Circle[];
  bloodForests: Circle[];
  /** leave, arrive: lệch so với tâm địa danh, để đường tới cổng thay vì xuyên qua nhà. bend nhân vào độ cong, số âm là cong ngược lại. */
  roads: { from: string; to: string; leave?: [number, number]; arrive?: [number, number]; bend?: number }[];
}

const read = <T>(file: string): T =>
  JSON.parse(readFileSync(new URL(`../../data/${file}`, import.meta.url), 'utf8')) as T;

export const design = read<MapDesign>('map-design.json');
export const sites = read<SiteDesign[]>('sites.json');
export const regions = read<Region[]>('regions.json');
export const biomes = read<Biome[]>('biomes.json');

/** Số hiệu vùng đất chính là thứ tự dòng trong biomes.json. */
export function biomeId(key: string): number {
  const id = biomes.findIndex((b) => b.key === key);
  if (id < 0) throw new Error(`Không có vùng đất "${key}" trong data/biomes.json`);
  return id;
}

export const ID = {
  deepSea: biomeId('deep-sea'),
  ocean: biomeId('ocean'),
  shallows: biomeId('shallows'),
  beach: biomeId('beach'),
  grassland: biomeId('grassland'),
  forest: biomeId('forest'),
  jungle: biomeId('jungle'),
  savanna: biomeId('savanna'),
  desert: biomeId('desert'),
  swamp: biomeId('swamp'),
  tundra: biomeId('tundra'),
  ice: biomeId('ice'),
  hill: biomeId('hill'),
  mountain: biomeId('mountain'),
  highMountain: biomeId('high-mountain'),
  lava: biomeId('lava'),
  spiritLand: biomeId('spirit-land'),
  river: biomeId('river'),
  seaIce: biomeId('sea-ice'),
  volcanicRock: biomeId('volcanic-rock'),
  snowPeak: biomeId('snow-peak'),
  demonLand: biomeId('demon-land'),
  bloodForest: biomeId('blood-forest'),
};

const SEA = new Set([ID.deepSea, ID.ocean, ID.shallows, ID.seaIce]);
const HIGHLAND = new Set([ID.hill, ID.mountain, ID.highMountain, ID.snowPeak]);

export const isSea = (b: number) => SEA.has(b);
export const isWater = (b: number) => SEA.has(b) || b === ID.river;
export const isHighland = (b: number) => HIGHLAND.has(b);
/** Đất đặt được nhà: không nước, không núi, không dung nham. */
export const isBuildable = (b: number) =>
  !isWater(b) && !isHighland(b) && b !== ID.lava && b !== ID.volcanicRock;
