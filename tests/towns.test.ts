import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { expect, test } from 'vitest';
import { sheetOf } from '../src/render/detail/townStamps.ts';
import { FOLK } from '../src/sim/folk.ts';
import { MERCHANTS, MARKET_SITE } from '../src/sim/market.ts';
import { Navigator } from '../src/sim/navigator.ts';
import { DUMMY, ELDER } from '../src/sim/village.ts';
import { siteLayout, solidParts } from '../src/world/buildings.ts';
import { WorldMap } from '../src/world/map.ts';

const file = (name: string) => readFileSync(new URL(`../public/map/${name}`, import.meta.url));
const map = new WorldMap(JSON.parse(file('map.json').toString()), inflateSync(file('biomes.bin')));
const towns = ['lang-thanh-thach', MARKET_SITE].map((id) => map.sites.find((s) => s.id === id)!);
const [village, market] = towns;

test('không món nào ở làng hay chợ rơi xuống nước mà mất; tường chừa chỗ cho đường', () => {
  for (const s of towns) {
    const wanted = siteLayout(s.type, s.size, s.id).buildings.filter((b) => b.kind !== 'wall');
    for (const b of wanted) expect(map.buildings.some((o) => o.kind === b.kind && o.x === b.x + s.x && o.y === b.y + s.y), `${b.kind} ở ${b.x},${b.y}`).toBe(true);
  }
});

test('chỉ phường thị có sạp bày hàng, các thành khác giữ nguyên', () => {
  const goods = (id: string) => siteLayout('city', 2, id).buildings.filter((b) => b.goods).length;
  expect(goods(MARKET_SITE)).toBe(5);
  expect(goods('thanh-toai-tinh')).toBe(0);
});

// Ở phường thị thì đường nằm dưới nền lát, vốn đã xuyên qua nhà; ở đó chỉ cần tới được mọi nơi (test dưới).
test('đồ đạc trong làng không chắn đường lớn', () => {
  const solids = siteLayout(village.type, village.size, village.id).buildings.filter((b) => ['fence', 'scarecrow', 'clothesline', 'trellis'].includes(b.kind)).flatMap(solidParts);
  expect(solids.length).toBeGreaterThan(20);
  for (const { ax, ay, bx, by } of map.roads) {
    if (Math.min(Math.hypot(ax - village.x, ay - village.y), Math.hypot(bx - village.x, by - village.y)) > 900) continue;
    const steps = Math.ceil(Math.hypot(bx - ax, by - ay) / 4);
    for (let k = 0; k <= steps; k++) {
      const [x, y] = [ax + ((bx - ax) * k) / steps - village.x, ay + ((by - ay) * k) / steps - village.y];
      for (const r of solids) expect(x > r.x - 8 && x < r.x + r.w + 8 && y > r.y - 6 && y < r.y + r.h + 6, `${r.x},${r.y}`).toBe(false);
    }
  }
});

test('từ ngoài đi vào được tới từng người, vườn rau, ruộng và sân sau', () => {
  const navigator = new Navigator(map.width, map.height, (x, y, size) => map.areaCost(x, y, size));
  const folk = (id: string) => FOLK.filter((f) => f.site === id).flatMap((f) => [f.at, ...(f.stroll ?? [])].map((at) => [f.name, ...at] as [string, number, number]));
  const spots: [typeof village, [string, number, number][]][] = [
    [village, [...folk(village.id), ['ông lão', ELDER.dx, ELDER.dy], ['cọc gỗ', DUMMY.dx, DUMMY.dy], ['vườn rau', 209, 40], ['ruộng lúa', -220, 110], ['ruộng mạ', -220, -10]]],
    [market, [...folk(market.id), ...MERCHANTS.filter((m) => m.site === market.id).map((m): [string, number, number] => [m.name, m.dx, m.dy]), ['sạp gốm', 92, -108], ['sạp rau', -180, 44], ['sạp bánh', 180, 44]]],
  ];
  for (const [s, list] of spots) {
    const outside = { x: s.x, y: s.y + 330 };
    for (const [name, dx, dy] of list) {
      const { end } = navigator.findRoute(outside, { x: s.x + dx, y: s.y + dy });
      expect(Math.hypot(end.x - s.x - dx, end.y - s.y - dy), name).toBeLessThan(20);
    }
  }
});

test('quầy nào cũng có sạp ngay sau lưng, và từ ngoài thành đi vào tới được', () => {
  const navigator = new Navigator(map.width, map.height, (x, y, size) => map.areaCost(x, y, size));
  for (const { site, name, dx, dy } of MERCHANTS) {
    const s = map.sites.find((o) => o.id === site)!;
    const stall = map.buildings.find((b) => b.kind === 'stall' && !b.goods && Math.abs(b.x - s.x - dx) < 6 && s.y + dy - b.y > 4 && s.y + dy - b.y < 24);
    expect(stall, name).toBeDefined();
    const { end } = navigator.findRoute({ x: s.x, y: s.y + (site === 'thien-do' ? 760 : 250) }, { x: s.x + dx, y: s.y + dy });
    expect(Math.hypot(end.x - s.x - dx, end.y - s.y - dy), name).toBeLessThan(20);
  }
});

test('mảng vẽ sẵn phủ đúng cỡ khai báo', () => {
  const sheets = map.patches.filter((p) => sheetOf(p));
  expect(sheets.map((p) => p.kind).sort()).toEqual(['garden', 'mat', 'paddy', 'rice', 'trays']);
  for (const p of sheets) expect([sheetOf(p)!.width, sheetOf(p)!.height]).toEqual(p.kind === 'mat' ? [46, 24] : p.kind === 'trays' ? [60, 27] : [p.w, p.h]);
});
