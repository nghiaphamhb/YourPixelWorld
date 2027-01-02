import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { describe, expect, test } from 'vitest';
import { Character } from '../src/sim/character.ts';
import { Combat } from '../src/sim/combat.ts';
import { stageById, STAGES } from '../src/sim/cultivation.ts';
import { Cultivator } from '../src/sim/cultivator.ts';
import { Exploration } from '../src/sim/exploration.ts';
import { itemById } from '../src/sim/items.ts';
import { Navigator } from '../src/sim/navigator.ts';
import { POOR_ROOT } from '../src/sim/origins.ts';
import { readSave, writeSave } from '../src/sim/saveGame.ts';
import { EYE_QI, EYE_SECONDS, REALM_PILLS, REALM_YEARS, SecretRealm, TRIP_SECONDS, type RealmEvent } from '../src/sim/secretRealm.ts';
import { SpiritSense } from '../src/sim/spiritSense.ts';
import { TECHNIQUES } from '../src/sim/techniques.ts';
import { ISLE, onIsle } from '../src/world/isle.ts';
import { DETAIL, WorldMap } from '../src/world/map.ts';
import { hash2 } from '../src/world/noise.ts';

const STEP = 1 / 30;
const file = (name: string) => readFileSync(new URL(`../public/map/${name}`, import.meta.url));
const map = new WorldMap(JSON.parse(file('map.json').toString()), inflateSync(file('biomes.bin')));
const home = map.sites.find((s) => s.id === 'lang-thanh-thach')!;
const open = new Navigator(map.width, map.height, () => 1);
const dice = (seed: number) => {
  let n = 0;
  return () => hash2(seed, n++, 91);
};

function visitor(stage = 'luyen-khi-4', canStand = (x: number, y: number) => map.moveCostAt(x, y) > 0) {
  const body = new Character({ x: home.x, y: home.y }, open, (x, y) => (canStand(x, y) ? 1 : 0));
  const realm = new SecretRealm(canStand);
  const identity = { name: 'Thử', origin: 'Làng', age: 20, root: POOR_ROOT, stats: { bone: 10, wit: 10, soul: 10, agility: 10 } };
  const me = new Cultivator(identity, stageById(stage), body, new SpiritSense(stageById(stage)), (x, y) => realm.enrich(map.biomeAt(x, y), x, y));
  me.learn(TECHNIQUES[0]);
  me.health = me.maxHealth;
  const gate = { x: home.x + 40, y: home.y + 10 };
  const events: RealmEvent[] = [];
  const run = (seconds: number) => {
    for (let t = 0; t < seconds; t += STEP) {
      me.update(STEP);
      events.push(...realm.update(STEP, me).events);
    }
  };
  const enter = (year = 0) => {
    realm.open(gate);
    return realm.enter(me, year, dice(1));
  };
  const clear = (index: number) => {
    for (const b of realm.trip!.eyes[index].beasts) b.hurt(1e9);
  };
  const sitAt = (index: number) => {
    Object.assign(body, { x: realm.trip!.eyes[index].x, y: realm.trip!.eyes[index].y });
    return me.meditate();
  };
  return { me, body, realm, run, enter, events, clear, sitAt };
}

describe('đảo bí cảnh trên bản đồ', () => {
  const { isle } = new SecretRealm(() => true);

  test('cửa và ba linh nhãn đứng trên đất linh, đi bộ tới nhau được; không đường nào nối với đất liền', () => {
    const navigator = new Navigator(map.width, map.height, (x, y, size) => map.areaCost(x, y, size));
    for (const p of [isle.entry, ...isle.eyes]) {
      expect(map.biomeAt(p.x, p.y)?.key).toBe('spirit-land');
      for (let a = 0; a < 12; a++) for (const r of [40, 90]) expect(map.moveCostAt(p.x + Math.cos(a) * r, p.y + Math.sin(a) * r), `${p.x},${p.y}`).toBeGreaterThan(0);
      const { end } = navigator.findRoute(isle.entry, p);
      expect(Math.hypot(end.x - p.x, end.y - p.y)).toBeLessThan(8);
    }
    expect(navigator.joined(home, isle.entry)).toBe(false);
  });

  test('màn sương bao trọn đảo, trong đó không có địa danh hay đất nào khác, và không chạm mép bản đồ', () => {
    for (const s of map.sites) expect(onIsle(isle, s.x, s.y), s.name).toBe(false);
    const { centre, veil } = isle;
    for (let a = 0; a < 360; a++) {
      const [x, y] = [centre.x + Math.cos(a) * veil, centre.y + Math.sin(a) * veil];
      expect(map.biomeAt(x, y)?.moveCost).toBe(0);
    }
    for (let y = ISLE.y - 62; y <= ISLE.y + 62; y++) for (let x = ISLE.x - 62; x <= ISLE.x + 62; x++) {
      if (x < ISLE.x - 50 || x > ISLE.x + 50 || Math.abs(y - ISLE.y) > 45) expect(map.biomeAt(x * DETAIL, y * DETAIL)?.level, `${x},${y}`).toBe(0);
    }
  });
});

test('cửa mở từ Luyện Khí tầng 4, rồi hai mươi năm một lần; hết đường tu thì thôi', () => {
  expect(visitor('luyen-khi-3').realm.isDue(visitor('luyen-khi-3').me, 50)).toBe(false);
  const { me, realm, enter } = visitor();
  expect(realm.isDue(me, 0)).toBe(true);
  expect(enter(7)).toBe(true);
  expect(realm.isDue(me, 100)).toBe(false);
  realm.leave(me);
  expect(realm.isDue(me, 7 + REALM_YEARS - 1)).toBe(false);
  expect(realm.isDue(me, 7 + REALM_YEARS)).toBe(true);
  const last = visitor(STAGES.at(-1)!.id);
  last.me.progress = last.me.stage.need;
  expect(last.me.peaked).toBe(true);
  expect(last.realm.isDue(last.me, 0)).toBe(false);
});

test('đi xa cửa thì nó tan nhưng lượt này chưa mất', () => {
  const { me, body, realm } = visitor();
  realm.open({ x: body.x + 100, y: body.y });
  realm.fade(body);
  expect(realm.gate).toBeDefined();
  body.x += 3000;
  realm.fade(body);
  expect(realm.gate).toBeUndefined();
  expect(realm.isDue(me, 0)).toBe(true);
});

test('linh nhãn: còn yêu thú thì chưa dùng được, hạ hết thì linh khí gấp ba linh địa, ngồi bốn mươi giây là cạn', () => {
  const { me, realm, run, enter, events, clear, sitAt } = visitor();
  enter();
  const [eye] = realm.trip!.eyes;
  Object.assign(me.body, { x: eye.x, y: eye.y });
  expect(me.qi).toBe(map.biomeAt(eye.x, eye.y)!.qi);
  clear(0);
  run(STEP);
  expect(events).toEqual(['opened']);
  expect(me.qi).toBe(EYE_QI);
  me.body.x += 80;
  expect(me.qi).toBeLessThan(EYE_QI);
  // Đứng không thì chưa hao, ngồi mới hao.
  run(3);
  expect(eye.left).toBe(EYE_SECONDS);
  expect(sitAt(0)).toBe(true);
  run(EYE_SECONDS / 2);
  expect(eye.state).toBe('open');
  // Đứng lên rồi ngồi lại thì hao tiếp từ chỗ cũ; đổi bậc để khỏi vướng bình cảnh.
  me.setStage(stageById('luyen-khi-7'));
  sitAt(0);
  run(EYE_SECONDS);
  expect(eye.state).toBe('dry');
  expect(events).toEqual(['opened', 'dried']);
  expect(me.meditating).toBe(false);
  expect(me.qi).toBeLessThan(EYE_QI);
});

test('cạn cả ba thì báo một lần; cảnh giới nào cũng có một viên đan thưởng', () => {
  const { realm, run, enter, events, clear, sitAt, me } = visitor('truc-co-1');
  enter();
  for (const i of [0, 1, 2]) {
    clear(i);
    run(STEP);
    me.setStage(stageById('truc-co-1'));
    sitAt(i);
    run(EYE_SECONDS + 1);
  }
  expect(events.filter((e) => e === 'finished')).toHaveLength(1);
  expect(realm.target).toBeUndefined();
  expect(REALM_PILLS).toHaveLength(4);
  for (const id of REALM_PILLS) expect(itemById(id)).toBeDefined();
});

test('đàn sau đông và dữ hơn đàn trước, không rơi gì, và không với tới linh nhãn bên cạnh', () => {
  for (const stage of ['luyen-khi-4', 'truc-co-5', 'kim-dan-5', 'nguyen-anh-5']) {
    const { realm, enter } = visitor(stage);
    enter();
    const packs = realm.trip!.eyes.map((e) => e.beasts);
    const might = packs.map((p) => p.reduce((sum, b) => sum + b.maxHealth * b.species.damage * (b.chief ? 1.35 : 1), 0));
    expect(might[1], stage).toBeGreaterThan(might[0]);
    expect(packs[2].some((b) => b.chief)).toBe(true);
    for (const b of packs.flat()) {
      expect(b.species.loot).toEqual([]);
      for (const other of realm.trip!.eyes) if (!other.beasts.includes(b)) expect(Math.hypot(other.x - b.x, other.y - b.y)).toBeGreaterThan(b.species.sight + 60);
    }
  }
});

test('hết giờ thì bị đẩy về đúng chỗ đã vào; đang xung quan dở thì đợi xong', () => {
  const { me, body, realm, run, enter, events } = visitor('luyen-khi-3');
  const from = { x: body.x, y: body.y };
  enter();
  expect(onIsle(realm.isle, body.x, body.y)).toBe(true);
  realm.trip!.left = 31;
  me.progress = me.stage.need;
  run(2);
  expect(events).toEqual(['fading']);
  expect(me.startBreak(false, dice(4))).toBe(true);
  realm.trip!.left = STEP;
  run(1);
  expect(realm.trip).toBeDefined();
  expect(me.trial).toBeDefined();
  me.stopMeditating();
  run(STEP);
  expect(events.at(-1)).toBe('expelled');
  expect({ x: body.x, y: body.y }).toEqual(from);
  expect([realm.trip, me.outside]).toEqual([undefined, undefined]);
  expect(TRIP_SECONDS).toBeGreaterThan(EYE_SECONDS * 3);
});

test('trong đảo không bay, không xuất khiếu; ra ngoài thì lại được', () => {
  const { me, realm, enter } = visitor('nguyen-anh-1');
  me.mana = me.maxMana;
  enter();
  expect([me.takeOff(), me.soulBlock]).toEqual(['veiled', 'veiled']);
  realm.leave(me);
  expect(me.soulBlock).toBeUndefined();
  expect(me.takeOff()).toBeUndefined();
});

test('chết trong đảo thì thân xác nằm ở ngoài cửa; Nguyên Anh thì nguyên anh thoát ra từ đó', () => {
  for (const [stage, fate] of [['luyen-khi-8', 'died'], ['nguyen-anh-2', 'soul-escaped']] as const) {
    const { me, body, realm, run, enter, events } = visitor(stage);
    const from = { x: body.x, y: body.y };
    enter();
    me.health = 0;
    expect(me.update(STEP).events).toContain(fate);
    expect({ x: body.x, y: body.y }).toEqual(from);
    expect(onIsle(realm.isle, me.eye.x, me.eye.y)).toBe(false);
    run(STEP);
    expect(events).toEqual(['perished']);
    expect(realm.beasts).toEqual([]);
  }
});

test('màn sương chặn người bay tới từ ngoài; cửa đóng thì trên đảo không có linh khí', () => {
  const { me, realm } = visitor('kim-dan-1');
  const { centre, veil } = realm.isle;
  const who = { x: centre.x + 100, y: centre.y - 50 };
  expect(realm.repel(who)).toBe(true);
  expect(Math.hypot(who.x - centre.x, who.y - centre.y)).toBeGreaterThan(veil);
  expect(realm.repel(who)).toBe(false);
  Object.assign(me.body, realm.isle.entry);
  expect(me.qi).toBe(0);
});

test('bay cạnh đảo rồi đáp xuống thì về đất liền, không lọt vào đảo', () => {
  const { isle } = new SecretRealm(() => true);
  const sealed = (x: number, y: number) => onIsle(isle, x, y);
  const navigator = new Navigator(map.width, map.height, (x, y, size) => map.areaCost(x, y, size), sealed);
  for (const from of [isle.centre, { x: isle.centre.x + isle.veil + 5, y: isle.centre.y }]) {
    const { ground } = new Character({ ...from }, navigator, (x, y) => map.moveCostAt(x, y));
    expect(sealed(ground.x, ground.y)).toBe(false);
    expect(map.moveCostAt(ground.x, ground.y)).toBeGreaterThan(0);
    // Xa hơn một lần thuấn di, nên cũng không nhảy từ bờ vào được.
    expect(Math.hypot(ground.x - isle.centre.x, ground.y - isle.centre.y)).toBeGreaterThan(isle.veil);
  }
});

test('đánh được đàn giữ linh nhãn như mọi yêu thú khác', () => {
  const { me, body, realm, enter, run, events } = visitor('luyen-khi-9');
  enter();
  const [eye] = realm.trip!.eyes;
  const combat = new Combat(me, () => realm.beasts);
  Object.assign(body, { x: eye.x + 150, y: eye.y });
  for (let t = 0; t < 4; t += STEP) {
    me.update(STEP);
    combat.update(STEP);
  }
  expect(eye.beasts.every((b) => b.hostile)).toBe(true);
  for (const b of eye.beasts) b.hurt(1e9);
  for (let t = 0; t < 3; t += STEP) {
    combat.update(STEP);
    run(STEP / 2);
  }
  expect(events).toContain('opened');
  expect(eye.beasts).toEqual([]);
});

test('bản lưu: đang ở trong thì ghi chỗ ngoài cửa và năm mở kế tiếp; bản 25 được mở ngay', () => {
  const { me, body, realm, enter } = visitor();
  const from = { x: body.x, y: body.y };
  enter(12);
  const write = () => writeSave(me, new Exploration(3200, 3200), { slain: {}, picked: {}, trade: { year: 0, bought: {} }, realm: realm.next });
  const save = readSave(write());
  expect([save.x, save.y, save.realm]).toEqual([from.x, from.y, 12 + REALM_YEARS]);
  const old = JSON.parse(write());
  old.version = 25;
  delete old.realm;
  expect(readSave(JSON.stringify(old)).realm).toBeNull();
  expect(() => readSave(JSON.stringify({ ...JSON.parse(write()), realm: 'mai' }))).toThrow();
});
