/**
 * Hộ pháp: một đồng đạo độ kiếp ở gần người chơi, động tĩnh kéo yêu thú tới từng đợt nhắm vào họ.
 * Ở đây chỉ có trận hộ pháp: chỗ ngồi, các đợt, lúc nào xong. Ai độ kiếp, qua hay hỏng, mang ơn hay ghi thù do `Peers` quyết định.
 */
import type { Beast } from './beast.ts';
import type { GreatGate } from './breakthrough.ts';
import type { Navigator, Point } from './navigator.ts';
import { approaches, Pack, type Weight } from './pack.ts';
import type { Rover } from './rover.ts';
import { LINES } from './rovers.ts';

/** Ngồi cách người chơi chừng này pixel: ngoài tầm nhìn nhưng đi bộ tới kịp. */
const AWAY = [480, 880] as const;
/** Đường đi vòng quá chừng này lần đường thẳng thì coi như không tới kịp. */
const DETOUR = 1.5;
/** Không ngồi gần chỗ nằm của boss. */
const DEN_BERTH = 800;
/** Chờ người chơi chừng này giây; tới gần hơn HAIL thì bắt đầu. */
export const WAIT_SECONDS = 45;
const HAIL = 320;
/** Người chơi thấy mặt được rồi thì họ mới lên tiếng nhờ. */
const TALK = 200;
/** Bỏ đi xa quá chừng này trong từng này giây thì coi như mặc kệ. */
const LEFT = 560;
const LEFT_SECONDS = 4;
/** Vận khí trước đợt đầu, mỗi đợt dài nhất chừng này giây, và nghỉ giữa hai đợt. */
const CHARGE = 4;
const WAVE_SECONDS = 13;
const PAUSE = 2;
/** Ít hơn chừng này hướng yêu thú chạy tới được thì không ngồi. */
const LEAST_DIRECTIONS = 4;

const WAVES: Weight[][] = [['light', 'light'], ['light', 'heavy'], ['light', 'light', 'heavy']];
export const WAVE_COUNT = WAVES.length;

const apart = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

export interface Ground {
  navigator: Pick<Navigator, 'findRoute'>;
  canStand(x: number, y: number): boolean;
  isCalm(p: Point): boolean;
  dens: readonly Point[];
  /** Ngồi đó thì có bị tán cây che mất không. */
  isHidden?(x: number, y: number): boolean;
}

/** Tìm chỗ cho một người ngồi độ kiếp gần người chơi; không có chỗ nào hợp thì thôi, lúc khác tìm lại. */
export function findSeat(me: Point, { navigator, canStand, isCalm, dens, isHidden }: Ground, random: () => number): Point | undefined {
  for (let i = 0; i < 24; i++) {
    const angle = random() * Math.PI * 2;
    const far = AWAY[0] + random() * (AWAY[1] - AWAY[0]);
    const seat = { x: Math.round(me.x + Math.cos(angle) * far), y: Math.round(me.y + Math.sin(angle) * far) };
    if (!canStand(seat.x, seat.y) || isCalm(seat) || dens.some((d) => apart(d, seat) < DEN_BERTH)) continue;
    if (isHidden?.(seat.x, seat.y) || approaches(seat, canStand).length < LEAST_DIRECTIONS) continue;
    const { points, end } = navigator.findRoute(me, seat);
    const length = points.reduce((sum, p, j) => sum + (j ? apart(points[j - 1], p) : 0), 0);
    if (apart(end, seat) < 8 && length <= far * DETOUR) return seat;
  }
  return undefined;
}

/** watched: xong cả ba đợt; broken: yêu thú đánh gãy; betrayed: người chơi ra tay; ignored: người chơi không tới, hoặc bỏ đi. */
export type VigilEnd = 'watched' | 'broken' | 'betrayed' | 'ignored';

export class Vigil {
  readonly rover: Rover;
  readonly kind: GreatGate;
  readonly seat: Point;
  /** Đã xung quan mấy lần, để vẽ sét. */
  readonly strokes: number[] = [];
  /** Mấy đợt đã giữ trọn. */
  kept = 0;
  /** Có giá trị khi đã xong. */
  ending: VigilEnd | undefined;
  /** Người chơi đã tới và trận đã bắt đầu. */
  started = false;

  private asked = false;
  private clock = 0;
  private wave = 0;
  /** Số giây còn lại của quãng nghỉ, hoặc của đợt đang đánh. */
  private timer = CHARGE;
  private fighting = false;
  private away = 0;
  private readonly pack: Pack;

  /** rank là bậc người chơi lúc bắt đầu. */
  constructor(rover: Rover, kind: GreatGate, rank: number, canStand: Ground['canStand'], random: () => number) {
    this.rover = rover;
    this.kind = kind;
    this.pack = new Pack(rover, rank, canStand, random);
    this.seat = { x: rover.x, y: rover.y };
    rover.rapt = true;
  }

  get beasts(): Beast[] {
    return this.pack.beasts;
  }

  /** Số giây còn chờ người chơi; 0 là thôi chờ. */
  get patience(): number {
    return this.started ? 0 : Math.max(0, WAIT_SECONDS - this.clock);
  }

  /** Đang ngồi vận khí hay xung quan. */
  get going(): boolean {
    return this.ending === undefined;
  }

  /** Một bước; me là người chơi, present là còn đứng đó mà giúp được. Trả về những con vừa bị hạ. */
  update(seconds: number, me: Point, present: boolean): Beast[] {
    const felled = this.pack.sweep(this.going);
    if (!this.going) return felled;
    this.clock += seconds;
    const { rover } = this;
    if (rover.disturbed || rover.down) {
      this.finish('betrayed');
      return felled;
    }
    const distance = present ? apart(me, this.seat) : Infinity;
    if (!this.started) {
      if (distance <= HAIL) this.started = true;
      else if (this.clock >= WAIT_SECONDS) this.finish('ignored');
      return felled;
    }
    if (!this.asked && distance <= TALK) {
      this.asked = true;
      rover.say(rover.design.peer?.grudging ? LINES.wary : LINES.plead);
    }
    this.away = distance > LEFT ? this.away + seconds : 0;
    if (this.away > LEFT_SECONDS) {
      this.finish('ignored');
      return felled;
    }
    this.timer -= seconds;
    if (!this.fighting) {
      if (this.timer <= 0) this.summon();
      return felled;
    }
    if (this.pack.maul()) {
      this.finish('broken');
      return felled;
    }
    const { cleared } = this.pack;
    if (!cleared && this.timer > 0) return felled;
    if (cleared) this.kept++;
    this.strokes.push(this.clock);
    this.wave++;
    this.fighting = false;
    this.timer = PAUSE;
    if (this.wave >= WAVE_COUNT) this.finish('watched');
    return felled;
  }

  /** Xong: yêu thú bỏ chạy tản ra. */
  private finish(ending: VigilEnd): void {
    this.ending = ending;
    this.pack.scatter();
  }

  /** Một đợt yêu thú kéo tới. */
  private summon(): void {
    this.pack.summon(WAVES[this.wave], this.seat, `hp${this.wave}`);
    this.timer = WAVE_SECONDS;
    this.fighting = true;
  }
}
