import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { expect, test } from 'vitest';
import { Character } from '../src/sim/character.ts';
import { Navigator, type Point } from '../src/sim/navigator.ts';
import { ESTATES } from '../src/world/estates.ts';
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

/** Những chỗ phải tới được ở từng nơi: cổng, sân, trước điện, quanh các khu. */
const SPOTS: Record<string, [number, number][]> = {
  'van-an-tong': [[0, 400], [0, -220], [-346, -36], [-468, 300], [330, -80], [330, 30]],
  'thien-do': [[0, 690], [-770, 0], [770, 0], [0, -440], [-224, -310], [540, -200], [-620, -360], [440, -430], [-400, 600], [600, 580], [240, 300]],
  'thai-hu-kiem-phai': [[0, 440], [0, -250], [-400, 20], [390, 90], [390, -220], [-390, -180], [420, 274]],
  'han-nguyet-cung': [[0, 420], [0, -230], [-385, 40], [-385, -40], [380, -140], [430, 250], [-440, -250]],
  'thien-tru-son': [[0, 420], [0, -150], [-450, -66], [-360, -206], [370, -266], [400, 270], [292, 200]],
  'di-chi-lac-ha': [[0, 260], [0, 60], [0, -130]],
  'hac-uyen-giao': [[0, 290], [0, 150], [0, -82], [-170, 40], [170, 40]],
};

test('khuôn viên riêng đủ công trình, chỗ nào bên trong cũng đi bộ tới được', () => {
  expect(Object.keys(SPOTS).sort()).toEqual(Object.keys(ESTATES).sort());
  for (const [id, spots] of Object.entries(SPOTS)) {
    const s = site(id);
    // Công trình rơi xuống nước thì bị bỏ, nên thiếu là khuôn viên đã lệch khỏi chỗ khô. Tường thì chừa lối cho đường.
    for (const b of ESTATES[id]().buildings) {
      if (b.kind === 'wall') continue;
      expect(map.buildings.some((o) => o.kind === b.kind && o.x === b.x + s.x && o.y === b.y + s.y), `${id}: ${b.kind} ${b.x},${b.y}`).toBe(true);
    }
    for (const [x, y] of spots) {
      const to = { x: s.x + x, y: s.y + y };
      const { end } = navigator.findRoute(s, to);
      expect(Math.hypot(end.x - to.x, end.y - to.y), `${id}: ${x},${y}`).toBeLessThan(18);
    }
  }
});

test('sân lát trên núi, trên tuyết thì đi như đất bằng', () => {
  const s = site('thien-tru-son');
  expect(costAt(s.x - 440, s.y + 36)).toBe(1);
  expect(costAt(s.x - 480, s.y + 300)).toBeGreaterThan(1);
});
