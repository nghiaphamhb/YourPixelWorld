/** Ghép các bước dựng bản đồ. Thứ tự bước quan trọng vì chúng dùng chung bộ số ngẫu nhiên. */
import { MapCanvas } from './canvas.ts';
import { biomes, design, sites } from './design.ts';
import { createNoise } from '../../src/world/noise.ts';
import { paintGround, paintRoads, plantFlora, routeRoads } from './paint.ts';
import { placeSites, yardsOf, type Placed } from './places.ts';
import { carveRivers } from './rivers.ts';
import { DETAIL } from '../../src/world/map.ts';
import { scenery } from '../../src/world/scenery.ts';
import { layoutSprite } from './sprites.ts';
import { siteLayout } from '../../src/world/buildings.ts';
import { addIsle, addSpecialLands, buildTerrain, type Terrain } from './terrain.ts';

export interface BuiltMap {
  terrain: Terrain;
  canvas: MapCanvas;
  places: Placed[];
  roads: [number, number][][];
}

export function buildMap(): BuiltMap {
  const noise = createNoise(design.seed);
  const terrain = buildTerrain(design, noise);
  carveRivers(terrain, noise, yardsOf(sites));
  addSpecialLands(terrain, design, noise);
  addIsle(terrain, noise);

  const canvas = new MapCanvas(design.width, design.height);
  paintGround(canvas, terrain, biomes, noise);
  plantFlora(canvas, terrain, biomes, noise);

  const places = placeSites(terrain, sites);
  const roads = routeRoads(design.roads, places, noise);
  paintRoads(canvas, terrain, roads);
  layoutSprite(canvas, 0, 0, scenery(DETAIL));
  for (const s of places) layoutSprite(canvas, s.x, s.y, siteLayout(s.type, s.size ?? 2, s.id));
  return { terrain, canvas, places, roads };
}
