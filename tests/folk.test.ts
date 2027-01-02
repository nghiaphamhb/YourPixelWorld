import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { expect, test } from 'vitest';
import { PEOPLE, roverSprite, spriteOf } from '../src/render/people.ts';
import { STAGES } from '../src/sim/cultivation.ts';
import type { Cultivator } from '../src/sim/cultivator.ts';
import { FOLK, Folk, Townsfolk } from '../src/sim/folk.ts';
import { AUCTION_SITE, AUCTIONEER, RIVALS } from '../src/sim/auction.ts';
import { MERCHANTS } from '../src/sim/market.ts';
import { TAMER } from '../src/sim/pet.ts';
import type { Navigator } from '../src/sim/navigator.ts';
import { ROOTS } from '../src/sim/origins.ts';
import { ELDER } from '../src/sim/village.ts';
import { REGISTRAR } from '../src/tourneyHub.ts';
import { WorldMap } from '../src/world/map.ts';

const file = (name: string) => readFileSync(new URL(`../public/map/${name}`, import.meta.url));
const map = new WorldMap(JSON.parse(file('map.json').toString()), inflateSync(file('biomes.bin')));
const navigator = {} as Navigator; // người đi dạo không tìm đường
const site = (id: string) => map.sites.find((s) => s.id === id)!;

test('chỗ đứng và đường đi dạo không vướng tường, nước', () => {
  for (const { name, site: id, at, stroll = [] } of FOLK) {
    const { x, y } = site(id);
    const stops = [at, ...stroll];
    stops.forEach(([bx, by], i) => {
      const [ax, ay] = stops[Math.max(0, i - 1)];
      const steps = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay)));
      for (let k = 0; k <= steps; k++) {
        const [px, py] = [x + ax + ((bx - ax) * k) / steps, y + ay + ((by - ay) * k) / steps];
        if (!map.moveCostAt(px, py)) expect.fail(`${name} vướng ở ${px - x},${py - y}`);
      }
    });
  }
});

test('tên không trùng, người đứng yên không chồng nhau, không che người bán', () => {
  expect(new Set(FOLK.map((f) => f.name)).size).toBe(FOLK.length);
  const still = FOLK.filter((f) => !f.stroll).map((f) => ({ site: f.site, name: f.name, at: f.at }));
  still.push({ site: AUCTION_SITE, name: AUCTIONEER.name, at: [AUCTIONEER.dx, AUCTIONEER.dy] as [number, number] });
  still.push(...MERCHANTS.map((m) => ({ site: m.site, name: m.name, at: [m.dx, m.dy] as [number, number] })));
  still.push({ site: TAMER.site, name: TAMER.name, at: [TAMER.dx, TAMER.dy] });
  for (const [i, a] of still.entries()) {
    for (const b of still.slice(i + 1)) {
      if (a.site === b.site) expect(Math.hypot(a.at[0] - b.at[0], a.at[1] - b.at[1]), `${a.name}, ${b.name}`).toBeGreaterThan(24);
    }
  }
});

test('ở bậc nào, linh căn nào cũng có chuyện để kể', () => {
  for (const stage of STAGES) {
    for (const root of ROOTS) {
      const me = { stage, root, stones: 10, age: 20, lifespan: stage.lifespan, technique: stage.level ? {} : undefined, natal: undefined } as unknown as Cultivator;
      for (const f of FOLK) {
        const topics = f.talk(me);
        expect(topics.length, f.name).toBeGreaterThan(0);
        for (const lines of topics) for (const line of lines) expect(line && !/undefined|NaN/.test(line), `${f.name}: ${line}`).toBe(true);
        expect(topics.every((t) => t.length > 0)).toBe(true);
      }
    }
  }
});

test('đi dạo hết vòng rồi quay lại, có người hỏi thì đứng, hỏi xong đi tiếp', () => {
  const design = FOLK.find((f) => f.name === 'Bé Na')!;
  const folk = new Folk(design, { x: 1000, y: 1000 }, navigator);
  const seen = new Set<string>();
  for (let t = 0; t < 90; t += 0.1) {
    folk.update(0.1, false);
    seen.add(`${folk.who.x - 1000},${folk.who.y - 1000}`);
  }
  for (const stop of [design.at, ...design.stroll!]) expect(seen.has(stop.join())).toBe(true);

  while (!folk.who.destination) folk.update(0.1, false);
  folk.update(0.5, false);
  const { x, y } = folk.who;
  for (let t = 0; t < 10; t += 0.1) folk.update(0.1, true);
  expect([folk.who.x, folk.who.y]).toEqual([x, y]);
  for (let t = 0; t < 4; t += 0.1) folk.update(0.1, false);
  expect(Math.hypot(folk.who.x - x, folk.who.y - y)).toBeGreaterThan(5);
});

test('chỉ những người ở gần mới cử động', () => {
  const town = new Townsfolk(map.sites, navigator);
  town.update(1, site('thien-do'), undefined);
  expect(town.near.length).toBeGreaterThan(5);
  expect(town.near.every((f) => f.design.site === 'thien-do')).toBe(true);
});

test('ai có tên cũng có hình riêng, mọi dáng cùng cỡ', () => {
  const names = [ELDER.name, AUCTIONEER.name, TAMER.name, REGISTRAR, ...MERCHANTS.map((m) => m.name), ...FOLK.map((f) => f.name)];
  expect(new Set(names).size).toBe(names.length);
  expect(Object.keys(PEOPLE).sort()).toEqual([...names].sort());
  const looks = new Set<string>();
  for (const name of names) {
    const s = spriteOf(name);
    for (const rows of [s.idle, ...s.walk, s.sit, s.guard, ...s.strike]) {
      expect(rows.length, name).toBe(s.idle.length);
      expect(rows.every((row) => row.length === s.idle[0].length && [...row].every((c) => c === '.' || s.colors[c])), name).toBe(true);
    }
    looks.add(s.idle.map((row) => [...row].map((c) => s.colors[c] ?? '.').join()).join('/'));
  }
  expect(looks.size).toBe(names.length);
  // Khách trong Lạc Chuỳ Lâu cũng phải có hình.
  for (const r of RIVALS) expect(r.look ? roverSprite(r.look, r.robe!) : spriteOf(r.name)).toBeDefined();
});
