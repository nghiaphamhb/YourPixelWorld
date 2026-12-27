/** Các file game tải lúc chạy, sinh từ BuiltMap. Toạ độ trong đó là toạ độ bản thiết kế. */
import { deflateSync } from 'node:zlib';
import type { MapData } from '../../src/world/map.ts';
import type { BuiltMap } from './build.ts';
import { flatten } from './canvas.ts';
import { biomes, regions } from './design.ts';
import { encodePng } from '../png.ts';

export const OUTPUT_DIR = new URL('../../public/map/', import.meta.url);

/** Giữ một điểm đường sau mỗi chừng này ô; đường cong thoải nên không cần dày hơn. */
const ROAD_STEP = 6;

const round = (v: number) => Math.round(v * 10) / 10;

export function mapData({ terrain, places, roads }: BuiltMap): MapData {
  return {
    width: terrain.width,
    height: terrain.height,
    biomes: biomes.map(({ key, name, color, level, moveCost, qi }) => ({ key, name, color, level, moveCost, qi })),
    regions,
    sites: places.map(({ id, name, type, x, y, size = 2, realm, description }) => ({ id, name, type, x, y, size, realm, description })),
    roads: roads.map((points) =>
      points
        .filter((_, i) => i % ROAD_STEP === 0 || i === points.length - 1)
        .map(([x, y]): [number, number] => [round(x), round(y)]),
    ),
  };
}

export const mapJson = (map: BuiltMap) => JSON.stringify(mapData(map)) + '\n';

export const overview = ({ canvas }: BuiltMap) => flatten(canvas.ground, canvas.objects);

export function outputFiles(map: BuiltMap): Record<string, Buffer | string> {
  return {
    'overview.png': encodePng(map.canvas.width, map.canvas.height, overview(map)),
    'biomes.bin': deflateSync(map.terrain.biome, { level: 9 }),
    'map.json': mapJson(map),
  };
}
