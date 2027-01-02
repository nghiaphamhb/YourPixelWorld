import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { expect, test } from 'vitest';
import { NPC_NAMES } from '../server/src/npcs.ts';
import { PEOPLE, roverSprite } from '../src/render/people.ts';
import { Character } from '../src/sim/character.ts';
import { realmOf, STAGES } from '../src/sim/cultivation.ts';
import { Cultivator } from '../src/sim/cultivator.ts';
import { Exploration } from '../src/sim/exploration.ts';
import { itemById } from '../src/sim/items.ts';
import { Navigator } from '../src/sim/navigator.ts';
import { POOR_ROOT } from '../src/sim/origins.ts';
import { describeRumour, isPeersRecord, linesOf, PEER_COUNT, PEER_LOOKS, PEER_NAMES, Peers, SPITE, type Peer } from '../src/sim/peers.ts';
import { Roads } from '../src/sim/roads.ts';
import { Rover } from '../src/sim/rover.ts';
import { LINES, meetRover, ROVER_LOOKS, ROVER_ROBES } from '../src/sim/rovers.ts';
import { readSave, writeSave } from '../src/sim/saveGame.ts';
import { SpiritSense } from '../src/sim/spiritSense.ts';
import { WorldMap } from '../src/world/map.ts';
import { hash2 } from '../src/world/noise.ts';

const START = 16;
const days = (years: number) => (START + years) * 365;
const young = (hero = 'thu') => new Peers(hero, days(0));
const dice = (seed: number) => {
  let n = 0;
  return () => hash2(seed, n++, 77);
};
const flat = new Navigator(4000, 3200, () => 1);
const top = (peers: Peers) => Math.max(...peers.living.map((p) => p.rank));

test('cùng mã nhân vật thì cùng số phận, chạy từng năm hay chạy một mạch cũng vậy; mã khác thì người khác', () => {
  const slow = young();
  for (let y = 0.25; y <= 90; y += 0.25) slow.pass(days(y));
  const fast = young();
  fast.pass(days(90));
  expect(slow.record()).toEqual(fast.record());
  expect(young('khac').living.map((p) => p.name)).not.toEqual(young().living.map((p) => p.name));
});

test('lưu giữa chừng rồi đọc lại thì đi tiếp y như không lưu', () => {
  const straight = young();
  straight.pass(days(40));
  straight.meet(straight.living[3].id, 15);
  const again = new Peers('thu', days(40), JSON.parse(JSON.stringify(straight.record())));
  straight.pass(days(200));
  again.pass(days(200));
  expect(again.record()).toEqual(straight.record());
  expect(isPeersRecord(JSON.parse(JSON.stringify(again.record())))).toBe(true);
});

test('lúc nào cũng đủ người, không ai trùng tên hay trùng mã, không ai quá thọ nguyên', () => {
  for (const hero of ['a', 'b', 'c', 'cu']) {
    const peers = young(hero);
    for (let y = 1; y <= 400; y++) {
      peers.pass(days(y));
      expect(peers.living).toHaveLength(PEER_COUNT);
      expect(new Set(peers.living.map((p) => p.name)).size).toBe(PEER_COUNT);
      expect(new Set(peers.living.map((p) => p.id)).size).toBe(PEER_COUNT);
      for (const p of peers.living) expect(p.age < STAGES[p.rank].lifespan && p.rank >= 1 && p.peak >= p.rank && p.progress >= 0).toBe(true);
    }
  }
});

test('người chơi chăm ngồi ở linh địa thì dẫn trước, ngồi lì ở đồng cỏ thì bị vượt; về sau mới có Nguyên Anh', () => {
  const worlds = Array.from({ length: 80 }, (_, i) => young(`van-${i}`));
  const middle = (year: number) => {
    for (const p of worlds) p.pass(days(year));
    return worlds.map(top).sort((a, b) => a - b)[40];
  };
  // Tạp linh căn ngồi linh địa: năm 17 đầy Luyện Khí, năm 45 đầy Trúc Cơ; ở đồng cỏ thì năm 68 mới đầy Luyện Khí.
  expect(middle(17)).toBeLessThanOrEqual(11);
  expect(middle(45)).toBeLessThan(20);
  expect(middle(68)).toBeGreaterThan(12);
  const last = middle(160);
  expect(last).toBeGreaterThan(24);
  const counts = [0, 1, 2, 3].map((r) => worlds.reduce((sum, p) => sum + p.living.filter((x) => realmOf(STAGES[x.rank]) === r).length, 0) / worlds.length);
  expect(counts[2]).toBeGreaterThan(2);
  expect(counts[3]).toBeGreaterThan(0.1);
  expect(counts[3]).toBeLessThan(3);
});

test('mỗi năm nhiều nhất một tin, tin về người quen được ưu tiên, và chỉ giữ vài tin gần nhất', () => {
  const peers = young();
  for (const p of peers.living) peers.meet(p.id, 10);
  for (let y = 1; y <= 150; y++) {
    const fresh = peers.pass(days(y));
    expect(fresh.length).toBeLessThanOrEqual(1);
    if (fresh.length) expect(peers.rumours[0]).toEqual(fresh[0]);
  }
  expect(peers.rumours.length).toBe(5);
  for (const r of peers.rumours) expect(describeRumour(r)).toContain(r.name);
});

test('người lạ Trúc Cơ chỉ thành tin lúc còn hiếm; người quen thì có, và mình biết bậc mới của họ', () => {
  const strangers = young();
  expect(strangers.pass(days(60)).some((r) => r.what === 'major')).toBe(true);
  while (strangers.living.filter((p) => p.rank > 10).length <= 8) strangers.pass(days(strangers.clock + 1));
  expect(strangers.pass(days(strangers.clock + 1)).some((r) => r.what === 'major')).toBe(false);
  const peers = young();
  for (const p of peers.living) peers.meet(p.id, 10);
  let heard: Peer | undefined;
  for (let y = 1; y <= 120 && !heard; y++) {
    const [r] = peers.pass(days(y));
    if (r?.what === 'major') heard = peers.living.find((p) => p.name === r.name);
  }
  expect(heard?.known).toEqual({ rank: heard!.rank, at: peers.clock, heard: true });
});

test('chỉ biết điều đã thấy: chưa gặp thì không có trong mục Người quen, hơn mình nhiều thì không nhìn thấu', () => {
  const peers = young();
  peers.pass(days(80));
  expect([peers.acquaintances, peers.departed]).toEqual([[], []]);
  const strong = peers.living.reduce((a, b) => (b.rank > a.rank ? b : a));
  peers.meet(strong.id, 1);
  expect(peers.acquaintances.map((p) => [p.id, p.known.rank])).toEqual([[strong.id, null]]);
  peers.meet(strong.id, strong.rank);
  expect(peers.byId(strong.id)?.known?.rank).toBe(strong.rank);
});

test('giết một đồng đạo thì người đó mất hẳn; quen thì vào danh sách đã khuất, lạ thì không', () => {
  const peers = young();
  const [friend, stranger] = peers.living;
  peers.meet(friend.id, 5);
  for (const { id } of [friend, stranger, friend]) peers.slay(id);
  expect([peers.byId(friend.id), peers.byId(stranger.id)]).toEqual([undefined, undefined]);
  expect(peers.departed.map((d) => [d.id, d.ending])).toEqual([[friend.id, 'slain']]);
  expect(peers.living).toHaveLength(PEER_COUNT);
});

test('người đang ở quanh đây vẫn tu luyện nhưng chưa chết vội', () => {
  const peers = young();
  const present = new Set(peers.living.map((p) => p.id));
  peers.pass(days(150), present);
  expect(peers.living.map((p) => p.id)).toEqual([...present]);
  peers.pass(days(151));
  expect(peers.living.some((p) => !present.has(p.id))).toBe(true);
});

test('đoạt xá làm tuổi nhỏ lại thì năm tháng của người khác vẫn đi tới', () => {
  const peers = young();
  peers.pass(days(150));
  const { clock } = peers;
  peers.pass(days(60));
  expect(peers.clock).toBe(clock);
  peers.pass(days(61));
  expect(peers.clock).toBe(clock + 1);
});

test('tên và dáng: có hình, không trùng người trong làng, tông môn, Thiên Khung Bảng hay tán tu khác', () => {
  for (const look of PEER_LOOKS) {
    expect(ROVER_LOOKS).toContain(look);
    for (let robe = 0; robe < ROVER_ROBES; robe++) roverSprite(look, robe);
  }
  expect(new Set(PEER_NAMES).size).toBe(PEER_NAMES.length);
  const drifters = Array.from({ length: 2000 }, (_, i) => meetRover('drifter', 10, dice(i)).name);
  const others = new Set([...Object.keys(PEOPLE), ...NPC_NAMES, ...drifters]);
  expect(PEER_NAMES.filter((n) => others.has(n))).toEqual([]);
});

test('lời nói theo hoàn cảnh: xưng tên lần đầu, gặp lại thì nhớ, và biết mình đã lên cảnh giới', () => {
  const peer: Peer = { id: 0, name: 'Nông Vĩnh An', look: 'hiker', robe: 0, talent: 1, age: 30, rank: 12, peak: 12, progress: 0 };
  const says = (change: Partial<Peer>, mine = 5, clock = 10) => linesOf({ ...peer, ...change }, mine, clock).join(' ');
  expect(says({})).toContain('Tại hạ Nông Vĩnh An');
  expect(says({ known: { rank: 12, at: 2, heard: false } })).toContain('8 năm');
  expect(says({ known: { rank: 5, at: 2, heard: false } })).toContain('ta mới Luyện Khí');
  // Nghe đồn thì không phải là đã gặp.
  expect(says({ known: { rank: 5, at: 2, heard: true } })).not.toMatch(/8 năm|ta mới Luyện Khí/);
  expect(says({ known: { rank: 12, at: 2, heard: false } }, 22)).toContain('theo không kịp');
  expect(says({ peak: 13 })).toContain('đột phá hỏng');
  expect(says({ age: 195 })).toContain('Thọ nguyên');
  for (let rank = 1; rank < STAGES.length; rank++) expect(linesOf({ ...peer, rank, peak: rank }, 0, 0).length).toBeGreaterThan(1);
});

test('nói chuyện thì chào một lần rồi kể chuyện, và báo là đã gặp; lên tầng trước mặt thì khoẻ hơn', () => {
  const peers = young();
  const design = peers.passerby(5, new Set(), dice(4))!;
  const rover = new Rover(design, [{ x: 1000, y: 1000 }], 0, 1, { navigator: flat, costAt: () => 1, isCalm: () => false }, dice(2));
  const said = Array.from({ length: 12 }, () => {
    rover.tell();
    return rover.speech!.text;
  });
  expect(said[0]).toContain(design.name);
  expect(said.filter((s) => s === said[0])).toHaveLength(1);
  expect(rover.greeted).toBe(true);
  rover.health = rover.maxHealth / 2;
  const before = rover.maxHealth;
  rover.grow(design.rank + 3);
  expect(rover.maxHealth).toBeGreaterThan(before);
  expect(rover.vigor).toBeCloseTo(0.5);
});

test('đi trên đường thì gặp đồng đạo, không ai hiện ra hai lần cùng lúc, và sức đúng bậc của họ', () => {
  const file = (name: string) => readFileSync(new URL(`../public/map/${name}`, import.meta.url));
  const map = new WorldMap(JSON.parse(file('map.json').toString()), inflateSync(file('biomes.bin')));
  const navigator = new Navigator(map.width, map.height, (x, y, size) => map.areaCost(x, y, size));
  const peers = young();
  peers.pass(days(60));
  const roads = new Roads({ navigator, costAt: (x, y) => map.moveCostAt(x, y), biomeAt: (x, y) => map.biomeAt(x, y), routes: map.routes, havens: map.havens }, dice(9), (rank, present, random) => peers.passerby(rank, present, random));
  const route = map.routes.reduce((a, b) => (b.length > a.length ? b : a));
  const seen = new Set<number>();
  let all = 0;
  for (let i = 0; i < 400; i++) {
    const before = new Set(roads.rovers);
    roads.update(14, [route[Math.floor(i / 4) % route.length]], 12);
    const here = roads.rovers.flatMap((r) => r.design.peer?.id ?? []);
    expect(new Set(here).size).toBe(here.length);
    for (const r of roads.rovers) {
      if (before.has(r)) continue;
      all++;
      if (!r.design.peer) continue;
      seen.add(r.design.peer.id);
      expect(r.design.rank).toBe(peers.byId(r.design.peer.id)!.rank);
    }
  }
  expect(all).toBeGreaterThan(40);
  expect(seen.size).toBeGreaterThan(5);
});

test('bản lưu giữ đồng đạo; bản 20 chưa có thì tạo rồi chạy bù tới tuổi hiện tại; hỏng thì báo lỗi', () => {
  const stage = STAGES[12];
  const body = new Character({ x: 1000, y: 1000 }, flat, () => 1);
  const me = new Cultivator({ hero: 'thu', name: 'Thử', origin: 'Làng', age: 90, root: POOR_ROOT, stats: { bone: 10, wit: 10, soul: 10, agility: 10 } }, stage, body, new SpiritSense(stage), () => ({ key: 'grassland', qi: 1 }));
  const peers = new Peers('thu', me.ageDays);
  peers.meet(peers.living[0].id, 12);
  peers.slay(peers.living[0].id);
  peers.meet(peers.living[1].id, 12);
  const good = JSON.parse(writeSave(me, new Exploration(4000, 3200), { slain: {}, picked: {}, trade: { year: 0, bought: {} }, peers: peers.record() }));
  expect(readSave(JSON.stringify(good)).peers).toEqual(JSON.parse(JSON.stringify(peers.record())));
  expect(JSON.stringify(good.peers).length).toBeLessThan(8000);
  const old = readSave(JSON.stringify({ ...good, version: 20, peers: undefined }));
  expect([old.version, old.peers]).toEqual([31, null]);
  const caught = new Peers('thu', old.ageDays, old.peers);
  expect([caught.clock, caught.rumours]).toEqual([90 - START, []]);
  const { living } = good.peers;
  for (const bad of [undefined, 5, { ...good.peers, clock: null }, { ...good.peers, living: undefined }, { ...good.peers, living: [{ ...living[0], rank: 99 }] }, { ...good.peers, living: [{ ...living[0], look: 'la' }] }]) {
    expect(() => readSave(JSON.stringify({ ...good, peers: bad }))).toThrow();
  }
});

/** Người đầu tiên đang cần đan, chạy năm tới khi có. */
function needy(peers: Peers, great = false): Peer {
  for (;;) {
    const found = peers.living.find((p) => peers.wants(p.id) && (peers.wants(p.id) !== 'gate-pill') === great);
    if (found) return found;
    peers.pass(days(peers.clock + 1));
  }
}

test('tặng đúng viên đan đang cần thì mang ơn; dùng xong mới trả, mỗi viên trả một lần; lưu giữa chừng vẫn còn', () => {
  for (const great of [false, true]) {
    let peers = young();
    const { id } = needy(peers, great);
    const pill = peers.wants(id)!;
    expect(peers.linesFor(id, 5).join(' ')).toContain(itemById(pill).name);
    expect(peers.gift(id, 5)).toBe(LINES.thanked);
    expect([peers.byId(id)!.bond?.kind, peers.byId(id)!.known !== undefined]).toEqual(['favour', true]);
    // Đang giữ một viên thì không cần nữa, và chưa dùng thì chưa trả.
    expect([peers.wants(id), peers.gift(id, 5), peers.repay(id)]).toEqual([undefined, undefined, undefined]);
    expect(isPeersRecord(JSON.parse(JSON.stringify(peers.record())))).toBe(true);
    peers = new Peers('thu', days(peers.clock), JSON.parse(JSON.stringify(peers.record())));
    while (!peers.byId(id)!.bond?.used) peers.pass(days(peers.clock + 1), new Set([id]));
    const thanks = peers.repay(id)!;
    expect(thanks.stones).toBeGreaterThan(great ? 200 : 30);
    expect([peers.byId(id)!.bond?.kind, peers.repay(id)]).toEqual(['repaid', undefined]);
  }
  const bad = young().record();
  bad.living[0].bond = { kind: 'favour', at: Number.NaN };
  expect(isPeersRecord(bad)).toBe(false);
});

test('có đan thì dễ qua cửa ải hơn hẳn', () => {
  const rate = (given: boolean) => {
    let [passed, all] = [0, 0];
    for (let i = 0; i < 300; i++) {
      const peers = young(`dan-${i}`);
      const peer = needy(peers);
      if (peer.peak > peer.rank) continue;
      if (given) peers.gift(peer.id, 5);
      const { rank } = peer;
      while (peer.rank === rank) peers.pass(days(peers.clock + 1), new Set([peer.id]));
      all++;
      if (peer.rank > rank) passed++;
    }
    return passed / all;
  };
  const [plain, aided] = [rate(false), rate(true)];
  expect(plain).toBeGreaterThan(0.5);
  expect(plain).toBeLessThan(0.7);
  expect(aided - plain).toBeGreaterThan(0.15);
});

test('ghi thù: chỉ hơn bậc người chơi mới tìm tới, không đi ngang như khách lạ nữa; đền hay cho đan thì hết thù', () => {
  const peers = young();
  peers.pass(days(30));
  const foe = peers.living.reduce((a, b) => (b.rank > a.rank ? b : a));
  peers.gift(foe.id, 5);
  peers.wrong(foe.id, 5);
  expect(foe.bond).toEqual({ kind: 'grudge', at: peers.clock });
  const near = new Set<number>();
  expect([peers.avenger(foe.rank, near), peers.avenger(2, near), peers.avenger(foe.rank - 1, new Set([foe.id]))]).toEqual([undefined, undefined, undefined]);
  expect(peers.avenger(foe.rank - 1, near)).toMatchObject({ kind: 'avenger', name: foe.name, rank: foe.rank, peer: { id: foe.id } });
  const strolls = (mine: number) => Array.from({ length: 300 }, (_, i) => peers.passerby(mine, near, dice(i))!.peer!.id).includes(foe.id);
  expect([strolls(foe.rank - 1), strolls(foe.rank)]).toEqual([false, true]);
  expect(peers.linesFor(foe.id, foe.rank)[0]).toContain('Ngươi còn dám');
  peers.forgive(foe.id);
  expect([foe.bond, peers.avenger(foe.rank - 1, near)]).toEqual([undefined, undefined]);
  const other = needy(peers);
  peers.wrong(other.id, 5);
  expect(peers.gift(other.id, 5)).toBe(LINES.disarmed);
  expect([other.bond?.kind, peers.repay(other.id)]).toEqual(['repaid', undefined]);
});

test('người còn nợ ơn thì dễ gặp lại hơn người quen thường', () => {
  const peers = young();
  const friend = needy(peers);
  const other = peers.living.find((p) => p !== friend)!;
  peers.gift(friend.id, 5);
  peers.meet(other.id, 5);
  const met = Array.from({ length: 2000 }, (_, i) => peers.passerby(10, new Set(), dice(i))!.peer!.id);
  const count = (id: number) => met.filter((m) => m === id).length;
  expect(count(friend.id)).toBeGreaterThan(count(other.id) * 1.8);
});

test('ôm hận thì tu nhanh hơn trong hai mươi năm đầu, rồi trở lại như thường', () => {
  const gained = (grudge: number | undefined) => {
    const peers = young();
    const peer = peers.living[0];
    if (grudge !== undefined) peer.bond = { kind: 'grudge', at: grudge };
    Object.assign(peer, { rank: 13, peak: 13, progress: 0 });
    peers.pass(days(1));
    expect(peer.rank).toBe(13);
    return peer.progress;
  };
  expect(gained(0) / gained(undefined)).toBeCloseTo(SPITE.speed);
  expect(gained(-SPITE.years)).toBe(gained(undefined));
});
