/**
 * Trạm truyền tống: đứng cạnh một viên đá thì trả linh thạch để tới viên khác đã từng thấy.
 * Chỗ đặt đá ở `src/world/fixtures.ts`. Đá nào đã thấy thì suy từ vùng đã khám phá, không lưu riêng.
 */
import { WAYSTONES } from '../world/fixtures.ts';
import type { Cultivator } from './cultivator.ts';
import type { Point } from './navigator.ts';

export interface Station extends Point {
  /** Mã địa danh, hoặc ABODE_STATION. */
  id: string;
  name: string;
}

/** Viên đá trước động phủ của người chơi. */
export const ABODE_STATION = 'dong-phu';

/** Phí mở trận, cộng mỗi chừng này mét thêm một linh thạch. Về động phủ của mình thì không mất gì. */
const BASE_FARE = 20;
const METRES_PER_STONE = 40;
/** Hiện ra ngay phía trước viên đá. */
const STEP_OUT = 20;

export const stationsOf = (sites: readonly (Point & { id: string; name: string })[]): Station[] =>
  sites.flatMap(({ id, name, x, y }) => (WAYSTONES[id] ? [{ id, name, x: x + WAYSTONES[id][0], y: y + WAYSTONES[id][1] }] : []));

export const landingOf = ({ x, y }: Point): Point => ({ x, y: y + STEP_OUT });

export const metresBetween = (a: Point, b: Point): number => Math.hypot(a.x - b.x, a.y - b.y) / 8;

export function fareOf(from: Station, to: Station): number {
  if (to.id === ABODE_STATION) return 0;
  return Math.round((BASE_FARE + metresBetween(from, to) / METRES_PER_STONE) / 5) * 5;
}

/** mortal: chưa có linh lực để khởi động trận; busy: đang bay, xuất khiếu hay bận tay; fighting: đang đánh nhau; poor: thiếu linh thạch. */
export type TravelFailure = 'mortal' | 'busy' | 'fighting' | 'poor';

export function travelBlock(me: Cultivator, fare: number, fighting: boolean): TravelFailure | undefined {
  if (!me.stage.level) return 'mortal';
  if (me.dead || me.flying || me.spirit || me.occupied || me.outside) return 'busy';
  if (fighting) return 'fighting';
  return me.stones < fare ? 'poor' : undefined;
}

/** Trả tiền rồi bước qua. Trả về false nếu không đi được. */
export function travel(me: Cultivator, from: Station, to: Station, fighting = false): boolean {
  const fare = fareOf(from, to);
  if (travelBlock(me, fare, fighting) || !me.cross(landingOf(to))) return false;
  me.stones -= fare;
  return true;
}
