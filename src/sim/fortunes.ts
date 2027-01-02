/**
 * Cơ duyên ngoài hoang dã: hang động, phế tích, bia cổ, cổ thụ và mộ cổ trong scenery.ts, mỗi chỗ một lần cho mỗi nhân vật.
 * Chỗ càng xa làng khởi đầu thì hạng càng cao, không đổi theo sức người chơi. Con canh hang ở keepers.ts.
 */
import type { Building } from '../world/layoutParts.ts';
import { DETAIL } from '../world/map.ts';
import { hash2 } from '../world/noise.ts';
import { sceneAt, SPOTS, type SceneKind } from '../world/scenery.ts';
import { realmOf } from './cultivation.ts';
import type { Cultivator } from './cultivator.ts';
import { itemById, type ItemId } from './items.ts';
import { whereabouts } from './legacy.ts';
import type { Point } from './navigator.ts';

export type FortuneKind = 'cave' | 'ruin' | 'stele' | 'tree' | 'grave';
export type FortuneRank = 1 | 2 | 3;

/** Một chỗ có cơ duyên. (x, y) là giữa chân vật chính của cảnh: cửa hang, tấm bia, gốc cây, ngôi mộ. */
export interface Place extends Point {
  /** Mã theo toạ độ trên bản thiết kế, có trong bản lưu: dời cảnh đi là thành chỗ mới. */
  id: string;
  kind: FortuneKind;
  rank: FortuneRank;
  building: Building;
}

/** Sổ cơ duyên của một nhân vật, nằm trọn trong bản lưu. */
export interface Ledger {
  /** Chỗ đã hưởng, và ngày hưởng. */
  done: Record<string, number>;
  /** Phế tích vừa động vào cấm chế, và ngày động: ghi ngay lúc bắt đầu, để tải lại trang không thử lại được. */
  tried: Record<string, number>;
  /** Tin đồn về những chỗ chưa thấy, mới nhất đứng đầu; at là năm theo đồng hồ của đồng đạo. */
  told: { id: string; at: number }[];
  /** Người dưới mộ đang phù hộ cho lần đột phá tới. */
  blessed: boolean;
}

export const newLedger = (): Ledger => ({ done: {}, tried: {}, told: [], blessed: false });

/** Xa làng hơn chừng này pixel (700 mét, 2.000 mét) thì lên hạng hai, hạng ba. */
const FAR = [5600, 16000];
const DAYS_PER_YEAR = 365;

export const FORTUNE_STONES: Record<FortuneRank, number> = { 1: 50, 2: 150, 3: 400 };
/** Cấm chế ở phế tích: trúng ít nhất mấy lần trong ba, hỏng thì mất phần khí huyết tối đa này, và mấy năm sau mới thử lại được. */
export const SEAL = { need: 2, wound: 0.3, years: 1 };
const SEALED: Record<FortuneRank, { item: ItemId; count: number }> = { 1: { item: 'gate-pill', count: 2 }, 2: { item: 'core-pill', count: 1 }, 3: { item: 'ice-lotus', count: 3 } };
/** Tham ngộ bia cổ: ngồi yên mấy giây, và mỗi tấm thêm mấy phần trăm cho mọi lần đột phá sau này. */
export const STELE = { seconds: 20, odds: 2 };
/** Linh quả cho chừng này phần tu vi cần của tầng đang tu. */
export const FRUIT_SHARE = 0.5;
/** Viếng mộ cổ thì bớt sát nghiệp, lần đột phá tới dễ hơn; đào thì thêm sát nghiệp. */
export const HONOUR = { sin: 5, odds: 5 };
export const ROBBERY = { sin: 10 };
const BURIED: Record<FortuneRank, { item: ItemId; count: number }> = { 1: { item: 'gate-pill', count: 1 }, 2: { item: 'life-pill', count: 1 }, 3: { item: 'life-pill', count: 1 } };

/** Mỗi năm có chừng này phần nghe được một tin, và nhớ nhiều nhất mấy tin. */
const GOSSIP = 0.25;
const MOST_TOLD = 3;

export const FORTUNE_NAMES: Record<FortuneKind, string> = { cave: 'Hang động', ruin: 'Phế tích', stele: 'Bia cổ', tree: 'Cổ thụ', grave: 'Mộ cổ' };

const KINDS: Partial<Record<SceneKind, { kind: FortuneKind; heart: Building['kind'] }>> = {
  cavern: { kind: 'cave', heart: 'cavern' },
  ruin: { kind: 'ruin', heart: 'turtle' },
  'sand-ruin': { kind: 'ruin', heart: 'turtle' },
  stele: { kind: 'stele', heart: 'turtle' },
  'ancient-tree': { kind: 'tree', heart: 'ancient-tree' },
  tomb: { kind: 'grave', heart: 'tomb' },
};

const apart = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

/** Mọi chỗ có cơ duyên trên bản đồ; home là làng khởi đầu. */
export function placesOf(home: Point): Place[] {
  return Object.entries(KINDS).flatMap(([scene, { kind, heart }]) =>
    SPOTS[scene as SceneKind].map(([cx, cy]) => {
      const building = sceneAt(scene as SceneKind, cx * DETAIL, cy * DETAIL).buildings.find((b) => b.kind === heart)!;
      const away = apart(home, { x: cx * DETAIL, y: cy * DETAIL });
      return { id: `${scene}:${cx},${cy}`, kind, rank: away < FAR[0] ? 1 : away < FAR[1] ? 2 : 3, x: building.x, y: building.y, building };
    }),
  );
}

/** Số bia cổ đã tham ngộ. */
export const stelesRead = ({ done }: Ledger): number => Object.keys(done).filter((id) => id.startsWith('stele:')).length;

/** Còn mấy ngày nữa mới động lại được vào cấm chế. Đoạt xá thì tuổi có thể nhỏ đi, lúc đó coi như đã qua. */
export function sealWait({ tried }: Ledger, id: string, day: number): number {
  const at = tried[id];
  return at === undefined || day < at ? 0 : Math.max(0, at + SEAL.years * DAYS_PER_YEAR - day);
}

export type Deed = 'enter' | 'unseal' | 'ponder' | 'eat' | 'honour' | 'rob';
/** Ở mỗi loại chỗ làm được việc gì. */
export const DEEDS: Record<FortuneKind, Deed[]> = { cave: ['enter'], ruin: ['unseal'], stele: ['ponder'], tree: ['eat'], grave: ['honour', 'rob'] };

/** mortal là chưa vào Luyện Khí, full là tu vi đang đầy, shut là cấm chế chưa yên lại. */
export type DeedFailure = 'done' | 'dead' | 'flying' | 'busy' | 'mortal' | 'full' | 'shut';

/** Vì sao chưa làm được việc này ở đây; undefined nếu được. */
export function deedBlock(me: Cultivator, place: Place, deed: Deed): DeedFailure | undefined {
  if (place.id in me.fortunes.done) return 'done';
  if (me.dead) return 'dead';
  if (me.flying) return 'flying';
  if (me.occupied) return 'busy';
  if ((deed === 'ponder' || deed === 'eat') && !me.stage.level) return 'mortal';
  if (deed === 'eat' && (me.gate || me.peaked)) return 'full';
  return deed === 'unseal' && sealWait(me.fortunes, place.id, me.ageDays) > 0 ? 'shut' : undefined;
}

/** Những gì vừa nhận được, để báo cho người chơi. */
export interface Spoils {
  stones: number;
  items: { item: ItemId; count: number }[];
  cultivation?: number;
  /** Sát nghiệp thêm vào, hoặc bớt đi nếu âm. */
  sin?: number;
}

type Gift = { item: ItemId; count: number };
/** Vật phẩm nhận được khi làm việc này; soul là thú hồn của con canh hang. */
export const giftsOf = ({ rank }: Place, deed: Deed, soul?: ItemId): Gift[] => (deed === 'unseal' ? [SEALED[rank]] : deed === 'rob' ? [BURIED[rank]] : deed === 'enter' && soul ? [{ item: soul, count: 1 }] : []);

/** Ghi vào sổ và trao quà, mỗi chỗ một lần. soul là thú hồn của con canh hang. */
export function grant(me: Cultivator, place: Place, deed: Deed, soul?: ItemId): Spoils | undefined {
  if (place.id in me.fortunes.done) return undefined;
  me.fortunes.done[place.id] = me.ageDays;
  const stones = deed === 'enter' || deed === 'unseal' || deed === 'rob' ? FORTUNE_STONES[place.rank] : 0;
  const spoils: Spoils = { stones, items: giftsOf(place, deed, soul) };
  me.stones += stones;
  for (const { item, count } of spoils.items) me.take(item, count);
  if (deed === 'eat') spoils.cultivation = me.ripen(FRUIT_SHARE);
  const before = me.sin;
  if (deed === 'honour') {
    me.sin = Math.max(0, me.sin - HONOUR.sin);
    me.fortunes.blessed = true;
  } else if (deed === 'rob') me.defile(ROBBERY.sin);
  if (me.sin !== before) spoils.sin = me.sin - before;
  return spoils;
}

export const describeGifts = (stones: number, items: Gift[]): string => [stones && `${stones} linh thạch`, ...items.map(({ item, count }) => `${count} ${itemById(item).name}`)].filter(Boolean).join(' và ');

/** Sang một năm mới, có khi nghe được tin về một chỗ chưa thấy, vừa sức hoặc hơn sức một bậc. Trả về chỗ vừa nghe. */
export function hearOf(me: Cultivator, places: readonly Place[], year: number, isSeen: (place: Place) => boolean): Place | undefined {
  const { done, told } = me.fortunes;
  const byId = new Map(places.map((p) => [p.id, p]));
  // Tin nào đã tìm ra thì thôi không nhắc.
  me.fortunes.told = told.filter(({ id }) => byId.has(id) && !(id in done) && !isSeen(byId.get(id)!));
  if (me.fortunes.told.length >= MOST_TOLD) return undefined;
  // Lấy theo mã nhân vật và năm, để tải lại trang không đổi được tin.
  const seed = [...me.hero].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) | 0, 7);
  if (hash2(seed, year, 61) >= GOSSIP) return undefined;
  const heard = new Set(me.fortunes.told.map((t) => t.id));
  const hidden = places.filter((p) => !(p.id in done) && !heard.has(p.id) && !isSeen(p) && p.rank <= Math.max(0, realmOf(me.stage)) + 1);
  if (!hidden.length) return undefined;
  const place = hidden[Math.floor(hash2(seed, year, 62) * hidden.length)];
  me.fortunes.told.unshift({ id: place.id, at: year });
  return place;
}

const HEARSAY: Record<FortuneKind, string> = {
  cave: 'có một cái hang, đêm đêm vọng ra tiếng gầm',
  ruin: 'có một khu phế tích, cấm chế người xưa để lại vẫn còn sáng',
  stele: 'có một tấm bia cổ, chữ trên bia ẩn chứa đạo lý đột phá',
  tree: 'có một gốc cổ thụ đang kết linh quả',
  grave: 'có một ngôi mộ cổ không ai nhận',
};
/** Câu tin đồn, chỉ nói hướng và tên vùng lớn. */
export function describeHearsay(place: Place, home: Point & { name: string }, regions: readonly (Point & { name: string })[]): string {
  const { wind, region } = whereabouts(home, place, regions);
  return `phía ${wind} ${home.name}, trong vùng ${region}, ${HEARSAY[place.kind]}`;
}

/** Sổ đọc từ bản lưu có lành lặn không. Chỗ không còn trên bản đồ thì bỏ qua, không coi là hỏng. */
export function isLedger(ledger: Ledger | null | undefined): ledger is Ledger {
  const isDays = (record: unknown) => typeof record === 'object' && record !== null && !Array.isArray(record) && Object.values(record).every(Number.isFinite);
  return !!ledger && isDays(ledger.done) && isDays(ledger.tried) && typeof ledger.blessed === 'boolean' && Array.isArray(ledger.told) && ledger.told.every((t) => typeof t?.id === 'string' && Number.isFinite(t.at));
}
