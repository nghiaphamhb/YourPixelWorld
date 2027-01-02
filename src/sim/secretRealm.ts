/**
 * Bí cảnh: cứ hai mươi năm cửa mở một lần ở gần người chơi, dẫn tới một hòn đảo linh khí dày gấp ba linh địa.
 * Trên đảo có ba linh nhãn, mỗi nơi một đàn yêu thú giữ. Hạ hết thì ngồi được ở đó cho tới khi linh nhãn cạn.
 * Hết giờ là bị đẩy ra. Lần nào đã bước vào thì coi như đã dùng, kể cả khi tải lại trang.
 */
import { DETAIL } from '../world/map.ts';
import { isleOf, onIsle } from '../world/isle.ts';
import { Beast } from './beast.ts';
import { realmOf, STAGES } from './cultivation.ts';
import type { Cultivator } from './cultivator.ts';
import type { ItemId } from './items.ts';
import type { Point } from './navigator.ts';
import { RAIDERS, raider } from './vigil.ts';

/** Từ Luyện Khí tầng này thì cửa mới mở lần đầu, rồi cách chừng này năm. */
export const REALM_LEVEL = 4;
export const REALM_YEARS = 20;
/** Mỗi chuyến dài chừng này giây; còn ít hơn WARNING thì nhắc. */
export const TRIP_SECONDS = 300;
const WARNING = 30;
/** Linh khí ở linh nhãn đang mở, và ngồi được bao nhiêu giây thì cạn. */
export const EYE_QI = 12;
export const EYE_SECONDS = 40;
/** Ngồi trong vòng này quanh linh nhãn thì hưởng được. */
export const EYE_REACH = 46;
/** Đi xa cửa quá chừng này thì nó tan, rồi hiện lại gần chỗ mới. */
const GATE_LEASH = 1600;
/** Yêu thú giữ linh nhãn nằm cách tâm chừng này, lại gần SIGHT mới đánh. */
const RING = 62;
const SIGHT = 165;
const CORPSE_SECONDS = 2;

/** Ba đàn, từ dễ tới khó: con nhẹ, con nặng, con nặng đầu đàn. */
type Guard = 'light' | 'heavy' | 'chief';
const GUARDS: Guard[][] = [['light', 'light'], ['light', 'light', 'heavy'], ['light', 'light', 'chief']];
/** Từ Kim Đan thì mỗi đàn thêm một con nhẹ. */
const CROWDED = 2;
/** Đầu đàn đã to khoẻ sẵn, bớt lại chừng này cho khỏi quá sức. */
const CHIEF_HITS = 0.8;

/** Hưởng trọn cả ba linh nhãn thì được thêm một viên, theo cảnh giới. */
export const REALM_PILLS: readonly ItemId[] = ['foundation-pill', 'core-pill', 'life-pill', 'life-pill'];

export interface Eye extends Point {
  /** Còn yêu thú giữ; đang mở; đã cạn. */
  state: 'guarded' | 'open' | 'dry';
  /** Số giây linh khí còn lại. */
  left: number;
  beasts: Beast[];
}

export interface Trip {
  /** Số giây còn lại. */
  left: number;
  eyes: Eye[];
}

/** opened: một linh nhãn vừa hết yêu thú; dried: vừa cạn; finished: cạn cả ba; fading: sắp hết giờ; expelled: hết giờ, bị đẩy ra; perished: ngã xuống bên trong. */
export type RealmEvent = 'opened' | 'dried' | 'finished' | 'fading' | 'expelled' | 'perished';

const apart = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

export class SecretRealm {
  readonly isle = isleOf(DETAIL);
  /** Năm mà cửa mở lần tới, theo đồng hồ thế gian (`Peers.clock`); null là chưa từng vào. */
  next: number | null;
  /** Cửa đang mở ở ngoài, chờ người chơi bước vào. */
  gate: Point | undefined;
  trip: Trip | undefined;
  private readonly canStand: (x: number, y: number) => boolean;
  private readonly counted = new WeakSet<Beast>();

  constructor(canStand: (x: number, y: number) => boolean, next: number | null = null) {
    this.canStand = canStand;
    this.next = next;
  }

  /** Đã tới lúc mở cửa cho người này. Hết đường tu thì cửa không mở nữa. */
  isDue(me: Cultivator, year: number): boolean {
    return !this.trip && !me.peaked && me.stage.level >= REALM_LEVEL && (this.next === null || year >= this.next);
  }

  get beasts(): Beast[] {
    return this.trip?.eyes.flatMap((e) => e.beasts) ?? [];
  }

  /** Linh nhãn nên tới tiếp: cái đang mở, không thì cái dễ nhất còn lại. */
  get target(): Eye | undefined {
    const eyes = this.trip?.eyes;
    return eyes?.find((e) => e.state === 'open') ?? eyes?.find((e) => e.state === 'guarded');
  }

  /** Đất trên đảo: lúc cửa đóng thì linh khí khoá kín, linh nhãn đang mở thì dày gấp ba linh địa. */
  enrich<G extends { qi: number }>(ground: G | undefined, x: number, y: number): G | undefined {
    if (!ground || !onIsle(this.isle, x, y)) return ground;
    if (!this.trip) return { ...ground, qi: 0 };
    return this.trip.eyes.some((e) => e.state === 'open' && apart(e, { x, y }) <= EYE_REACH) ? { ...ground, qi: EYE_QI } : ground;
  }

  /** Cửa mở ở at. */
  open(at: Point): void {
    this.gate = at;
  }

  /** Cửa tan khi người chơi đã đi quá xa; lần này chưa mất. */
  fade(me: Point): void {
    if (this.gate && apart(this.gate, me) > GATE_LEASH) this.gate = undefined;
  }

  /** Bước qua cửa. Từ lúc này lần mở cửa coi như đã dùng. */
  enter(me: Cultivator, year: number, random: () => number): boolean {
    const { gate, isle } = this;
    if (!gate || this.trip || !me.cross(isle.entry, { x: me.body.x, y: me.body.y })) return false;
    this.next = year + REALM_YEARS;
    this.gate = undefined;
    const rank = STAGES.indexOf(me.stage);
    this.trip = { left: TRIP_SECONDS, eyes: isle.eyes.map((at, i) => ({ ...at, state: 'guarded', left: EYE_SECONDS, beasts: this.muster(at, i, rank, random) })) };
    return true;
  }

  /** Rời đi, hoặc bị đẩy ra; về đúng chỗ đã bước vào. */
  leave(me: Cultivator): boolean {
    if (!this.trip || !me.outside || !me.cross(me.outside)) return false;
    this.trip = undefined;
    return true;
  }

  /** Một bước. Trả về chuyện vừa xảy ra và số yêu thú vừa hạ được. */
  update(seconds: number, me: Cultivator): { events: RealmEvent[]; felled: number } {
    const { trip } = this;
    const events: RealmEvent[] = [];
    if (!trip) return { events, felled: 0 };
    // Chết trong đảo thì thân xác đã trôi ra ngoài cửa.
    if (!me.outside) {
      this.trip = undefined;
      return { events: ['perished'], felled: 0 };
    }
    let felled = 0;
    for (const eye of trip.eyes) {
      for (const b of eye.beasts) if (b.down && !this.counted.has(b)) {
        this.counted.add(b);
        felled++;
      }
      if (eye.state === 'guarded' && eye.beasts.every((b) => b.down)) {
        eye.state = 'open';
        events.push('opened');
      }
      eye.beasts = eye.beasts.filter((b) => !b.down || b.fallen <= CORPSE_SECONDS);
      if (eye.state === 'open' && me.meditating && apart(eye, me.body) <= EYE_REACH) {
        eye.left = Math.max(0, eye.left - seconds);
        if (!eye.left) {
          eye.state = 'dry';
          me.stopMeditating();
          events.push(trip.eyes.every((e) => e.state === 'dry') ? 'finished' : 'dried');
        }
      }
    }
    const before = trip.left;
    trip.left = Math.max(0, trip.left - seconds);
    if (before > WARNING && trip.left <= WARNING) events.push('fading');
    // Đang xung quan dở thì đợi xong đã, kẻo thành ra đột phá hỏng.
    if (!trip.left && !me.trial && this.leave(me)) events.push('expelled');
    return { events, felled };
  }

  /** Người hay nguyên anh bay tới từ ngoài thì bị màn sương chặn ở mép; trả về true nếu vừa chặn. */
  repel(who: Point): boolean {
    const { centre, veil } = this.isle;
    if (this.trip || !onIsle(this.isle, who.x, who.y)) return false;
    const away = apart(who, centre) || 1;
    who.x = centre.x + ((who.x - centre.x || 1) / away) * (veil + 2);
    who.y = centre.y + ((who.y - centre.y) / away) * (veil + 2);
    return true;
  }

  /** Đàn yêu thú giữ một linh nhãn, sức theo bậc người chơi. */
  private muster(at: Point, index: number, rank: number, random: () => number): Beast[] {
    const realm = realmOf(STAGES[rank]);
    const pack: Guard[] = [...GUARDS[index], ...(realm >= CROWDED ? (['light'] as const) : [])];
    return pack.map((guard, i) => {
      const pool = RAIDERS[realm][guard === 'light' ? 'light' : 'heavy'];
      const pick = pool[Math.floor(random() * pool.length)];
      const chief = guard === 'chief';
      const species = { ...raider(chief ? { ...pick, hits: pick.hits * CHIEF_HITS } : pick, rank), sight: SIGHT };
      const angle = ((i + 0.5) / pack.length) * Math.PI * 2;
      const spot = { x: Math.round(at.x + Math.cos(angle) * RING), y: Math.round(at.y + Math.sin(angle) * RING * 0.7) };
      return new Beast(species, `bc${index}${i}`, spot, 0, this.canStand, chief);
    });
  }
}
