import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { expect, test } from 'vitest';
import { DEN_CLEAR } from '../src/sim/bosses.ts';
import { densOf } from '../src/sim/dens.ts';
import { Garden } from '../src/sim/herbs.ts';
import { Navigator } from '../src/sim/navigator.ts';
import { Wilds, type Land } from '../src/sim/wilds.ts';
import { solidParts, type Rect } from '../src/world/buildings.ts';
import { DETAIL, WorldMap, type Segment } from '../src/world/map.ts';
import { sceneAt, SPOTS, type SceneKind } from '../src/world/scenery.ts';

const file = (name: string) => readFileSync(new URL(`../public/map/${name}`, import.meta.url));
const map = new WorldMap(JSON.parse(file('map.json').toString()), inflateSync(file('biomes.bin')));
const home = map.sites.find((s) => s.id === 'lang-thanh-thach')!;
const dens = densOf(map.sites).map((d) => d.at);

const scenes = Object.entries(SPOTS).flatMap(([kind, spots]) =>
  spots.map(([cx, cy]) => {
    const [x, y] = [cx * DETAIL, cy * DETAIL];
    const layout = sceneAt(kind as SceneKind, x, y);
    return { name: `${kind} ở ${cx},${cy}`, kind: kind as SceneKind, x, y, ...layout, solids: layout.buildings.flatMap(solidParts) };
  }),
);
const solids = scenes.flatMap((s) => s.solids);
const floors = scenes.flatMap((s) => s.patches);
const covers = (rects: Rect[], x: number, y: number) => rects.some((r) => x >= r.x && y >= r.y && x < r.x + r.w && y < r.y + r.h);

const canStand = (x: number, y: number) => map.moveCostAt(x, y) > 0;
/** Mặt đất như khi chưa có cảnh vật. */
const couldStand = (x: number, y: number) => canStand(x, y) || (covers(solids, Math.floor(x), Math.floor(y)) && map.biomeAt(x, y)!.moveCost > 0);
const land: Land = { biomeAt: (x, y) => map.biomeAt(x, y), canStand, havens: map.havens, home, dens };

const distance = ({ ax, ay, bx, by }: Segment, x: number, y: number) => {
  const [dx, dy] = [bx - ax, by - ay];
  const k = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(x - ax - k * dx, y - ay - k * dy);
};

test('loại cảnh nào cũng có mặt, toạ độ chẵn pixel', () => {
  for (const [kind, spots] of Object.entries(SPOTS)) expect(spots.length, kind).toBeGreaterThan(0);
  for (const s of scenes) expect([s.x, s.y].every(Number.isInteger), s.name).toBe(true);
});

test('cảnh vật không xê dịch tổ yêu thú, và không đè lên con nào', () => {
  for (const s of scenes) {
    // Đứng cách một quãng, vì tổ ở sát người chơi thì không hiện ra.
    const eye = { x: s.x + 700, y: s.y };
    const [now, before] = [canStand, couldStand].map((stand) => {
      const wilds = new Wilds({ ...land, canStand: stand });
      wilds.update(eye, 0);
      return wilds.beasts;
    });
    expect(now.map((b) => `${b.key} ${b.name} ${b.x},${b.y}`), s.name).toEqual(before.map((b) => `${b.key} ${b.name} ${b.x},${b.y}`));
    for (const b of now) expect(covers(solids, b.x, b.y), `${b.name} kẹt ở ${s.name}`).toBe(false);
  }
});

test('cảnh vật không làm mất cây linh thảo nào', () => {
  for (const s of scenes) {
    const [now, before] = [
      (x: number, y: number) => canStand(x, y) && !map.isPaved(x, y),
      (x: number, y: number) => couldStand(x, y) && (!map.isPaved(x, y) || covers(floors, x, y)),
    ].map((stand) => {
      const garden = new Garden({ ...land, canStand: stand });
      garden.update(s, 0);
      return garden.herbs.map((h) => h.key);
    });
    expect(now, s.name).toEqual(before);
  }
});

test('không chắn đường lớn, không lấn vào địa danh hay chỗ nằm của boss', () => {
  for (const s of scenes) {
    const roads = map.roads.filter((r) => distance(r, s.x, s.y) < 400);
    let [nearest, lowest] = [Infinity, Infinity];
    for (const r of s.solids) {
      for (let y = r.y; y <= r.y + r.h; y += 4) {
        for (let x = r.x; x <= r.x + r.w; x += 4) {
          nearest = Math.min(nearest, ...roads.map((road) => distance(road, x, y)));
          lowest = Math.min(lowest, map.biomeAt(x, y)!.level);
        }
      }
    }
    expect(nearest, `${s.name} chắn đường`).toBeGreaterThan(12);
    expect(lowest, `${s.name} rơi xuống nước`).toBeGreaterThan(0);
    // Linh mạch của tông môn và lôi đài ngoài cổng thành nằm sát khuôn viên, chỉ cần không lấn vào trong.
    for (const site of map.sites) expect(Math.hypot(site.x - s.x, site.y - s.y), `${s.name} sát ${site.name}`).toBeGreaterThan(map.yardOf(site) + (s.kind === 'vein' || s.kind === 'arena' ? 0 : 140));
    for (const den of dens) expect(Math.hypot(den.x - s.x, den.y - s.y), s.name).toBeGreaterThan(DEN_CLEAR);
  }
});

test('đi bộ được tới từng cảnh và đi vòng quanh được', () => {
  const navigator = new Navigator(map.width, map.height, (x, y, size) => map.areaCost(x, y, size));
  // Đi nối từ chỗ đã tới được gần nhất, khỏi phải tìm đường từ làng qua nửa thế giới cho từng cảnh.
  const reached: { x: number; y: number }[] = [home];
  const far = (s: { x: number; y: number }) => Math.hypot(s.x - home.x, s.y - home.y);
  for (const s of [...scenes].sort((a, b) => far(a) - far(b))) {
    const [left, right] = [Math.min(...s.solids.map((r) => r.x), s.x) - 40, Math.max(...s.solids.map((r) => r.x + r.w), s.x) + 40];
    const front = { x: s.x, y: Math.max(...s.solids.map((r) => r.y + r.h), s.y) + 30 };
    for (const from of [{ x: left, y: s.y }, { x: right, y: s.y }]) {
      const { end } = navigator.findRoute(from, front);
      expect(Math.hypot(end.x - front.x, end.y - front.y), s.name).toBeLessThan(24);
    }
    const start = reached.reduce((a, b) => (Math.hypot(a.x - s.x, a.y - s.y) <= Math.hypot(b.x - s.x, b.y - s.y) ? a : b));
    const { end } = navigator.findRoute(start, front);
    expect(Math.hypot(end.x - front.x, end.y - front.y), `${s.name}, đi từ làng`).toBeLessThan(24);
    reached.push(end);
  }
});

test('cầu nào cũng có lan can hai bên, không chặn người đi', () => {
  const rails = map.buildings.filter((b) => b.kind === 'railing');
  expect(rails.length).toBeGreaterThan(80);
  expect(rails.flatMap(solidParts)).toEqual([]);
  for (const r of rails) expect(Math.min(...map.roads.map((road) => distance(road, r.x, r.y))), `${r.x},${r.y}`).toBeLessThan(18);
});
