import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { expect, test } from 'vitest';
import { Character } from '../src/sim/character.ts';
import { Navigator, type Point } from '../src/sim/navigator.ts';
import { WorldMap } from '../src/world/map.ts';

const file = (name: string) => readFileSync(new URL(`../public/map/${name}`, import.meta.url));
const map = new WorldMap(
  JSON.parse(file('map.json').toString()),
  inflateSync(file('biomes.bin')),
);
const costAt = (x: number, y: number) => map.moveCostAt(x, y);
const navigator = new Navigator(map.width, map.height, (x, y, size) => map.areaCost(x, y, size));
const site = (id: string) => map.sites.find((s) => s.id === id)!;
const village = site('lang-thanh-thach');

/** Đi tới nơi, trả về số giây và số bước giẫm vào chỗ cấm. */
function walk(c: Character, to: Point) {
  const end = c.walkTo(to);
  let seconds = 0;
  let forbidden = 0;
  while (c.destination && seconds < 3000) {
    c.update(1 / 30);
    seconds += 1 / 30;
    if (costAt(c.x, c.y) === 0) forbidden++;
  }
  return { end, seconds, forbidden };
}

test('từ làng đi bộ tới được mọi địa danh trên đất liền, không giẫm xuống biển', () => {
  for (const id of ['van-an-tong', 'phuong-thi-ben-da', 'vuong-truong-thuong-lang', 'co-thanh-lau-sa', 'thien-do', 'thai-hu-kiem-phai', 'han-nguyet-cung']) {
    const c = new Character(village, navigator, costAt);
    const { forbidden } = walk(c, site(id));
    expect(Math.hypot(c.x - site(id).x, c.y - site(id).y), id).toBeLessThan(48);
    expect(forbidden, id).toBe(0);
  }
});

test('nhấp vào đảo thì dừng ở bờ, đúng nơi đã báo', () => {
  const c = new Character(village, navigator, costAt);
  const island = site('thanh-toai-tinh');
  const { end, forbidden } = walk(c, island);
  expect([c.x, c.y]).toEqual([end.x, end.y]);
  expect(Math.hypot(end.x - island.x, end.y - island.y)).toBeGreaterThan(400);
  expect(forbidden).toBe(0);
});

test('đang đi mà nhấp chỗ khác thì đổi hướng ngay, đứng yên khi tới nơi', () => {
  const c = new Character(village, navigator, costAt);
  c.walkTo(site('thien-do'));
  c.update(2);
  const target = { x: village.x + 5, y: village.y + 20 };
  c.walkTo(target);
  expect(c.destination).toEqual(target);
  c.update(60);
  expect([c.x, c.y, c.destination]).toEqual([target.x, target.y, undefined]);
});

test('đi vòng qua tường, đi chậm trên đất khó, nhấp ngoài bản đồ không lỗi', () => {
  const wall = (x: number, y: number) =>
    x < 0 || y < 0 || x >= 208 || y >= 208 || (x >= 96 && x < 104 && y < 160) ? 0 : 1;
  /** Ô chỉ đi được khi mọi pixel trong ô đi được. */
  const areaOf = (cost: (x: number, y: number) => number) => (x: number, y: number, size: number) => {
    let sum = 0;
    for (let j = 0; j < size; j++) {
      for (let i = 0; i < size; i++) {
        if (!cost(x + i, y + j)) return 0;
        sum += cost(x + i, y + j);
      }
    }
    return sum / size ** 2;
  };
  const nav = new Navigator(208, 208, areaOf(wall));
  const c = new Character({ x: 20, y: 20 }, nav, wall);
  c.walkTo({ x: 180, y: 20 });
  let lowest = 0;
  while (c.destination) {
    c.update(0.05);
    lowest = Math.max(lowest, c.y);
    expect(wall(c.x, c.y)).toBe(1);
  }
  expect(lowest).toBeGreaterThanOrEqual(160);
  c.walkTo({ x: -500, y: 9999 });
  expect(c.destination).toBeDefined();

  const time = (cost: number) => {
    const flat = new Character({ x: 10, y: 10 }, new Navigator(208, 208, areaOf(() => cost)), () => cost);
    flat.walkTo({ x: 130, y: 10 });
    let t = 0;
    for (; flat.destination; t += 0.01) flat.update(0.01);
    return t;
  };
  expect(time(1)).toBeCloseTo(2, 1);
  expect(time(3)).toBeCloseTo(6, 1);
});

test('chỗ tìm đường cho là đi được thì mọi pixel trong ô đều đi được', () => {
  let open = 0;
  for (let k = 0; k < 40_000; k++) {
    const x = ((k * 7919) % (map.width / 16)) * 16;
    const y = ((k * 104_729) % (map.height / 16)) * 16;
    if (!map.areaCost(x, y, 16)) continue;
    open++;
    for (let j = 0; j < 16; j += 5) for (let i = 0; i < 16; i += 5) if (!costAt(x + i, y + j)) expect.fail(`${x + i},${y + j}`);
  }
  expect(open).toBeGreaterThan(5000);
});

test('nhà chặn đường nhưng tâm mọi địa danh trên đất liền vẫn tới được, cầu cảng đi được', () => {
  const house = map.buildings.find((b) => b.kind === 'house')!;
  expect(costAt(house.x, house.y - 3)).toBe(0);
  for (const s of map.sites) expect(costAt(s.x, s.y), s.name).toBeGreaterThan(0);
  const port = site('cang-vong-hai');
  const { end } = navigator.findRoute(village, { x: port.x, y: port.y + 160 });
  expect(Math.hypot(end.x - port.x, end.y - port.y - 160)).toBeLessThan(18);
});
