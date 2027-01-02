/**
 * Truyền thừa: nhân vật chết để lại một ngôi mộ, đời sau tìm tới thì nhận linh thạch và chọn một di vật.
 * Mộ sống qua nhiều đời nhân vật nên nơi cất nó đứng riêng với bản lưu, xem storage/heirlooms.ts.
 */
import type { Segment } from '../world/map.ts';
import { ELEMENTS, SOUL_GRADES, type Setting } from './beastSouls.ts';
import { DEN_CLEAR } from './bosses.ts';
import { LORE, STAGES, stageById } from './cultivation.ts';
import type { Cultivator } from './cultivator.ts';
import { isTonic, itemById, type BreakPillId, type ItemId, type PillId, type TreasureId } from './items.ts';
import { PAYS } from './market.ts';
import type { Navigator, Point } from './navigator.ts';
import { isTreasure } from './treasures.ts';

/** Phần linh thạch còn lại trong mộ, và số viên đan trong hòm. */
const STONE_SHARE = 0.3;
const CHEST_PILLS = 3;
/** Bản đồ giữ nhiều nhất chừng này ngôi mộ; thêm ngôi nữa thì ngôi cũ nhất mất. */
export const MOST_TOMBS = 3;

const BREAK_PILLS: ItemId[] = ['gate-pill', 'foundation-pill', 'core-pill', 'soul-pill'] satisfies BreakPillId[];
const isPill = (id: ItemId): id is PillId => isTonic(id) || BREAK_PILLS.includes(id);

/** Di vật chọn được: pháp bảo đang cầm, hòm đan, hoặc tâm đắc tu luyện. */
export type Keepsake = 'treasure' | 'pills' | 'lore';
const KEEPSAKES: Keepsake[] = ['treasure', 'pills', 'lore'];

export interface Tomb extends Point {
  /** Mã riêng của người nằm dưới mộ. */
  hero: string;
  name: string;
  /** Bậc lúc chết, và bậc cao nhất từng đạt trong đời. */
  stage: string;
  summit: string;
  age: number;
  /** Chết dưới tay ai; null là hết thọ nguyên. */
  foe: string | null;
  stones: number;
  treasure: { id: TreasureId; setting: Setting | null } | null;
  pills: Partial<Record<PillId, number>>;
  /** Di vật đời sau đã chọn; null là chưa ai nhận. */
  taken: Keepsake | null;
}

/** Ba viên đan quý nhất trong túi, tính theo giá phường thị trả. */
function finestPills({ bag }: Cultivator): Tomb['pills'] {
  const held = (Object.keys(bag) as ItemId[]).filter((id) => isPill(id) && bag[id]).sort((a, b) => (PAYS[b] ?? 0) - (PAYS[a] ?? 0)) as PillId[];
  const chest: Tomb['pills'] = {};
  let room = CHEST_PILLS;
  for (const id of held) {
    const count = Math.min(room, bag[id]!);
    if (count) chest[id] = count;
    room -= count;
  }
  return chest;
}

/** Ngôi mộ của người vừa chết, nằm ở at. foe là kẻ vừa hạ người đó. */
export function bury(me: Cultivator, foe: string | undefined, at: Point): Tomb {
  const setting = me.treasure && me.settings[me.treasure.id];
  return {
    hero: me.hero,
    name: me.name,
    stage: me.stage.id,
    summit: me.summit.id,
    age: Math.floor(me.age),
    foe: me.age >= me.lifespan ? null : (foe ?? 'yêu thú'),
    x: at.x,
    y: at.y,
    stones: Math.floor(me.stones * STONE_SHARE),
    treasure: me.treasure ? { id: me.treasure.id, setting: setting && Object.keys(setting.souls).length ? structuredClone(setting) : null } : null,
    pills: finestPills(me),
    taken: null,
  };
}

/** Gộp hai danh sách mộ, ngôi mới nằm sau. Cùng một người thì bản đã nhận di vật thắng, để không nhận được hai lần. */
export function gather(older: readonly Tomb[], newer: readonly Tomb[]): Tomb[] {
  const all = new Map<string, Tomb>();
  for (const tomb of [...older, ...newer]) {
    const known = all.get(tomb.hero);
    all.delete(tomb.hero);
    all.set(tomb.hero, known?.taken && !tomb.taken ? known : tomb);
  }
  return [...all.values()].slice(-MOST_TOMBS);
}

/** Mộ còn thứ này để nhận không. */
export const holds = (tomb: Tomb, what: Keepsake): boolean =>
  !tomb.taken && (what === 'lore' || (what === 'treasure' ? tomb.treasure !== null : Object.keys(tomb.pills).length > 0));

/** Tâm đắc trong mộ có giúp được gì cho người này không: phải từ bậc cao hơn, và hơn cả tâm đắc đã có. */
export function teaches(tomb: Tomb, me: Cultivator): boolean {
  const at = STAGES.indexOf(stageById(tomb.summit));
  return at > STAGES.indexOf(me.stage) && at > (me.lore ? STAGES.indexOf(me.lore) : 0);
}

/** Nhận linh thạch và di vật đã chọn; mỗi ngôi mộ một lần. */
export function inherit(me: Cultivator, tomb: Tomb, what: Keepsake): boolean {
  if (me.dead || !holds(tomb, what)) return false;
  if (what === 'treasure') me.receive(tomb.treasure!.id, tomb.treasure!.setting ?? undefined);
  else if (what === 'pills') for (const [id, count] of Object.entries(tomb.pills)) me.take(id as PillId, count);
  else if (teaches(tomb, me)) me.lore = stageById(tomb.summit);
  me.stones += tomb.stones;
  tomb.taken = what;
  return true;
}

/** Những gì cần biết về mặt đất để chọn chỗ đắp mộ. home là nơi nhân vật sau bắt đầu. */
export interface Graveyard {
  canStand(x: number, y: number): boolean;
  isPaved(x: number, y: number): boolean;
  biomeAt(x: number, y: number): { key: string } | undefined;
  roads: Segment[];
  havens: { x: number; y: number; reach: number }[];
  dens: Point[];
  home: Point;
  navigator: Pick<Navigator, 'joined' | 'nearestGround'>;
}

/** Dò chỗ đắp mộ: mỗi bước, và xa nhất mấy bước. */
const STEP = 32;
const SEARCH = 700;
/** Mộ cách đường, cách nơi có người, và cách ngôi mộ khác ít nhất chừng này. */
const ROAD_CLEAR = 60;
const HAVEN_CLEAR = 420;
const TOMB_CLEAR = 90;

const apart = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
function roadDistance({ ax, ay, bx, by }: Segment, { x, y }: Point): number {
  const [dx, dy] = [bx - ax, by - ay];
  const k = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(x - ax - k * dx, y - ay - k * dy);
}

/** Đắp mộ ở đây được không: đất trống đủ rộng, không trên đường, trong thành, chỗ nằm của boss hay đè lên mộ khác, và đi bộ tới được. */
function fits(p: Point, ground: Point, land: Graveyard, others: readonly Point[]): boolean {
  for (const dx of [0, -28, 28]) for (const dy of [0, -12, 12]) {
    const [x, y] = [p.x + dx, p.y + dy];
    if (!land.canStand(x, y) || land.biomeAt(x, y)?.key === 'river' || land.isPaved(x, y)) return false;
  }
  return !land.havens.some((h) => apart(h, p) < Math.max(HAVEN_CLEAR, h.reach + 40))
    && !land.dens.some((d) => apart(d, p) < DEN_CLEAR)
    && !others.some((o) => apart(o, p) < TOMB_CLEAR)
    && !land.roads.some((r) => roadDistance(r, p) < ROAD_CLEAR)
    // Chết trên đảo thì mộ ở lại đảo, đời sau phải bay tới.
    && (land.navigator.joined(land.home, p) || land.navigator.joined(ground, p));
}

/** Chỗ đắp mộ gần nơi ngã xuống nhất, dò theo từng vòng vuông lớn dần. */
export function graveSite(died: Point, land: Graveyard, others: readonly Point[] = []): Point {
  const from = { x: Math.round(died.x), y: Math.round(died.y) };
  const ground = land.navigator.nearestGround(from);
  let best: Point | undefined;
  for (let ring = 0; ring <= SEARCH && (!best || ring * STEP < apart(best, from)); ring++) {
    for (let i = -ring; i <= ring; i++) {
      for (const [a, b] of [[i, -ring], [i, ring], [-ring, i], [ring, i]]) {
        const p = { x: from.x + a * STEP, y: from.y + b * STEP };
        if ((!best || apart(p, from) < apart(best, from)) && fits(p, ground, land, others)) best = p;
      }
    }
  }
  return best ?? from;
}

/** Dòng chữ trên bia. */
export function epitaph({ stage, age, foe }: Tomb): string {
  return `${stageById(stage).name}, hưởng thọ ${age} tuổi, ${foe === null ? 'toạ hoá khi thọ nguyên đã cạn' : `chết dưới tay ${foe}`}.`;
}

/** Tâm đắc giúp gì, viết cho người đang đọc bia. */
export function describeLore(tomb: Tomb, me: Cultivator): string {
  const { level, name } = stageById(tomb.summit);
  if (!level) return 'Người này chưa kịp nhập môn, không có tâm đắc gì để truyền lại.';
  return `Tu nhanh hơn ${LORE.speed * 100}%, bình cảnh nhỏ dễ qua hơn ${LORE.odds}%, cho tới ${name}.${teaches(tomb, me) ? '' : ' Bạn đã đi xa hơn hoặc có tâm đắc tốt hơn rồi, nhận cũng không giúp được gì.'}`;
}

/** Hướng đi từ home tới at, xa bao nhiêu pixel, và tên vùng lớn quanh đó; dùng để chỉ đường mà không lộ địa danh. */
export function whereabouts(home: Point, at: Point, regions: readonly (Point & { name: string })[]): { wind: string; away: number; region: string } {
  return {
    wind: WINDS[(Math.round((Math.atan2(at.y - home.y, at.x - home.x) / Math.PI) * 4) + 8) % 8],
    away: apart(at, home),
    region: regions.reduce((a, b) => (apart(b, at) < apart(a, at) ? b : a)).name,
  };
}

const WINDS = ['đông', 'đông nam', 'nam', 'tây nam', 'tây', 'tây bắc', 'bắc', 'đông bắc'];

/** Lão Khương kể về những ngôi mộ chưa ai nhận, ngôi mới nhất trước. Chỉ nói hướng và tên vùng lớn, không nói địa danh. */
export function tombTalk(tombs: readonly Tomb[], home: Point, regions: readonly (Point & { name: string })[]): string[] {
  return tombs.filter((t) => !t.taken).reverse().map((tomb) => {
    const { wind, away, region } = whereabouts(home, tomb, regions);
    const far = away < 1500 ? 'không xa làng ta' : away < 7000 ? 'cách đây một quãng đường dài' : 'xa lắm';
    const { level, name } = stageById(tomb.stage);
    return `Ở phía ${wind}, ${far}, trong vùng ${region}, có một ngôi mộ tu sĩ, trên bia đề tên ${tomb.name}. ${level ? `Nghe đâu người ấy tu tới ${name}, đồ đạc vẫn nằm trong mộ chờ người có duyên` : 'Nghe đâu người ấy chưa kịp nhập môn, trong mộ chắc chẳng có gì nhiều'}.`;
  });
}

const isCount = (v: unknown): v is number => Number.isInteger(v) && (v as number) >= 0;

/** Mộ đọc từ bản lưu có lành lặn không. */
export function isTomb(tomb: Tomb | null | undefined): tomb is Tomb {
  if (!tomb || typeof tomb.hero !== 'string' || typeof tomb.name !== 'string' || (tomb.foe !== null && typeof tomb.foe !== 'string')) return false;
  if (!STAGES.some((s) => s.id === tomb.stage) || !STAGES.some((s) => s.id === tomb.summit)) return false;
  if (![tomb.age, tomb.x, tomb.y].every(Number.isFinite) || !isCount(tomb.stones) || !(tomb.taken === null || KEEPSAKES.includes(tomb.taken))) return false;
  if (!tomb.pills || !Object.entries(tomb.pills).every(([id, count]) => isPill(id as ItemId) && itemById(id) && isCount(count))) return false;
  if (tomb.treasure === null) return true;
  const { id, setting } = tomb.treasure ?? {};
  if (!id || !isTreasure(id)) return false;
  if (setting === null) return true;
  const souls = setting?.souls;
  return !!souls && Object.entries(souls).every(([e, grade]) => ELEMENTS.some((x) => x.id === e) && SOUL_GRADES.includes(grade)) && (setting.lead === undefined || souls[setting.lead] !== undefined);
}

/** Đọc danh sách mộ cất ngoài bản lưu; hỏng thì coi như không có, để không chặn việc tạo nhân vật mới. */
export function readTombs(text: string | null): Tomb[] {
  try {
    const tombs: unknown = JSON.parse(text ?? '[]');
    return Array.isArray(tombs) ? tombs.filter(isTomb).slice(-MOST_TOMBS) : [];
  } catch {
    return [];
  }
}
