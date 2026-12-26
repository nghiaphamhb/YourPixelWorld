/** Ghép các bước dựng bản đồ. Thứ tự bước quan trọng vì chúng dùng chung bộ số ngẫu nhiên. */
import { MapCanvas } from './canvas.ts';
import { biomes, design, sites } from './design.ts';
import { createNoise } from '../../src/world/noise.ts';
import { paintGround, paintRoads, plantFlora, routeRoads } from './paint.ts';
import { placeSites, type Placed } from './places.ts';
import { carveRivers } from './rivers.ts';
import { SITE_SPRITES } from './sprites.ts';
import { addSpecialLands, buildTerrain, type Terrain } from './terrain.ts';

export interface BuiltMap {
  terrain: Terrain;
  canvas: MapCanvas;
  places: Placed[];
  roads: [number, number][][];
}

export function buildMap(): BuiltMap {
  const noise = createNoise(design.seed);
  const terrain = buildTerrain(design, noise);
  carveRivers(terrain, noise);
  addSpecialLands(terrain, design, noise);

  const canvas = new MapCanvas(design.width, design.height);
  paintGround(canvas, terrain, biomes, noise);
  plantFlora(canvas, terrain, biomes, noise);

  const places = placeSites(terrain, sites);
  const roads = routeRoads(design.roads, places, noise);
  paintRoads(canvas, terrain, roads);
  for (const s of places) SITE_SPRITES[s.type](canvas, s.x, s.y, s.size ?? 2);
  return { terrain, canvas, places, roads };
}
