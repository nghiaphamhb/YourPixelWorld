/**
 * Động phủ riêng: ba cửa động bỏ hoang ngoài hoang dã, mỗi người chỉ nhận một. Trước cửa có tụ linh trận để ngồi thiền,
 * bốn luống đất trồng linh thảo, và một viên đá truyền tống. Ở trong phạm vi đó thì yêu thú và người truy sát không thấy chủ nhà.
 * Chỗ đặt và bố cục ở `SPOTS.abode`, `ABODE` trong `src/world/scenery.ts`.
 */
import { DETAIL } from '../world/map.ts';
import { ABODE, SPOTS } from '../world/scenery.ts';
import type { Cultivator } from './cultivator.ts';
import { itemById, type HerbId } from './items.ts';
import type { Point } from './navigator.ts';
import { CORE_LEVEL, FOUNDATION_LEVEL, SOUL_LEVEL } from './skills.ts';
import { ABODE_STATION, type Station } from './waystations.ts';

export interface Plot {
  herb: HerbId;
  /** Ngày tuổi của chủ nhà lúc trồng. */
  since: number;
}

/** Động phủ đang có; đây cũng là phần cần lưu. */
export interface Abode {
  id: string;
  /** Bậc của tụ linh trận, từ 1. */
  level: number;
  plots: (Plot | null)[];
}

export interface AbodeSite extends Point {
  id: string;
}

/** Mã là toạ độ thiết kế và nằm trong bản lưu: dời một động phủ là người chơi mất nhà. */
export const ABODES: AbodeSite[] = SPOTS.abode.map(([cx, cy]) => ({ id: `${cx},${cy}`, x: cx * DETAIL, y: cy * DETAIL }));

export const CLAIM_PRICE = 500;
/** Dọn sang động khác: trận kỳ mang theo được, cây đang trồng thì không. */
export const MOVE_PRICE = 200;
/** Tụ linh trận từng bậc. Linh địa là 4. */
export const GATHERING = [
  { qi: 4, price: 0, level: FOUNDATION_LEVEL },
  { qi: 4.8, price: 800, level: CORE_LEVEL },
  { qi: 5.6, price: 2000, level: SOUL_LEVEL },
] as const;
/** Trồng một cây thì mấy năm sau hái được mấy cây. */
export const CROPS: Record<HerbId, { years: number; count: number }> = {
  'blood-herb': { years: 2, count: 5 },
  'qi-flower': { years: 3, count: 4 },
  'night-flower': { years: 3, count: 4 },
  'ice-lotus': { years: 8, count: 2 },
};
const DAYS_PER_YEAR = 365;
/** Phạm vi trong nhà, lệch so với chỗ đặt. */
const YARD = { left: -140, right: 140, top: -90, bottom: 110 };
const ARRAY_RADIUS = [56, 48] as const;

export const siteOf = (abode: Abode): AbodeSite => ABODES.find((s) => s.id === abode.id)!;
const within = (s: Point, p: Point) => p.x >= s.x + YARD.left && p.x <= s.x + YARD.right && p.y >= s.y + YARD.top && p.y <= s.y + YARD.bottom;
/** Chỗ này nằm trong khuôn viên động phủ nào, của mình hay bỏ hoang. */
export const abodeAt = (p: Point): AbodeSite | undefined => ABODES.find((s) => within(s, p));
export const isInside = (abode: Abode | undefined, p: Point): boolean => abode !== undefined && within(siteOf(abode), p);

/** Linh khí do tụ linh trận của mình gom lại ở chỗ này; 0 là không đứng trong trận. */
export function gatheredQi(abode: Abode | undefined, p: Point): number {
  if (!abode) return 0;
  const { x, y } = siteOf(abode);
  const [a, b] = [(p.x - x - ABODE.array[0]) / ARRAY_RADIUS[0], (p.y - y - ABODE.array[1]) / ARRAY_RADIUS[1]];
  return a * a + b * b <= 1 ? GATHERING[abode.level - 1].qi : 0;
}

export const stationOf = (abode: Abode): Station => {
  const { x, y } = siteOf(abode);
  return { id: ABODE_STATION, name: 'Động phủ của bạn', x: x + ABODE.stone[0], y: y + ABODE.stone[1] };
};

/** level: chưa Trúc Cơ; poor: thiếu linh thạch; owned: đang là nhà mình. */
export type AbodeFailure = 'level' | 'poor' | 'owned';

export const priceOf = (me: Cultivator): number => (me.abode ? MOVE_PRICE : CLAIM_PRICE);

export function claimBlock(me: Cultivator, site: AbodeSite): AbodeFailure | undefined {
  if (me.abode?.id === site.id) return 'owned';
  if (me.stage.level < GATHERING[0].level) return 'level';
  return me.stones < priceOf(me) ? 'poor' : undefined;
}

export function claim(me: Cultivator, site: AbodeSite): boolean {
  if (me.dead || claimBlock(me, site)) return false;
  me.stones -= priceOf(me);
  me.abode = { id: site.id, level: me.abode?.level ?? 1, plots: ABODE.beds.map(() => null) };
  return true;
}

/** Bậc trận kế tiếp; undefined là đã cao nhất. */
export const nextArray = (abode: Abode): (typeof GATHERING)[number] | undefined => GATHERING[abode.level];

export function upgradeBlock(me: Cultivator): 'level' | 'poor' | 'top' | undefined {
  const next = me.abode && nextArray(me.abode);
  if (!next) return 'top';
  return me.stage.level < next.level ? 'level' : me.stones < next.price ? 'poor' : undefined;
}

export function upgrade(me: Cultivator): boolean {
  if (me.dead || upgradeBlock(me)) return false;
  me.stones -= nextArray(me.abode!)!.price;
  me.abode!.level++;
  return true;
}

/** Cây đã lớn được mấy phần, từ 0 tới 1. */
export const growthOf = (plot: Plot, ageDays: number): number => Math.max(0, Math.min(1, (ageDays - plot.since) / (CROPS[plot.herb].years * DAYS_PER_YEAR)));

export function plant(me: Cultivator, bed: number, herb: HerbId): boolean {
  const plots = me.abode?.plots;
  if (me.dead || !plots || !(bed in plots) || plots[bed] || !me.bag[herb]) return false;
  me.take(herb, -1);
  plots[bed] = { herb, since: me.ageDays };
  return true;
}

/** Hái luống đã chín. */
export function reapBed(me: Cultivator, bed: number): { herb: HerbId; count: number } | undefined {
  const plot = me.abode?.plots[bed];
  if (me.dead || !plot || growthOf(plot, me.ageDays) < 1) return undefined;
  const { count } = CROPS[plot.herb];
  me.take(plot.herb, count);
  me.abode!.plots[bed] = null;
  return { herb: plot.herb, count };
}

/** Đoạt xá thì tuổi lùi lại: cây đang lớn không vì thế mà phải đợi thêm mấy chục năm. */
export function shiftPlots(abode: Abode | undefined, days: number): void {
  for (const plot of abode?.plots ?? []) if (plot) plot.since += days;
}

export function isAbode(abode: Abode | null | undefined): boolean {
  if (abode === null) return true;
  return abode !== undefined && ABODES.some((s) => s.id === abode.id) && Number.isInteger(abode.level) && abode.level >= 1 && abode.level <= GATHERING.length
    && Array.isArray(abode.plots) && abode.plots.length === ABODE.beds.length
    && abode.plots.every((p) => p === null || (p.herb in CROPS && Boolean(itemById(p.herb)) && Number.isFinite(p.since)));
}
