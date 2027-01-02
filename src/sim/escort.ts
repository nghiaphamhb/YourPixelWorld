/**
 * Hộ tống: đi cùng một thương nhân dọc đường lớn, dọc đường bị chặn hai lần: một đàn yêu thú nhắm vào người đó, rồi một kiếp tu nhắm vào người chơi. Đường dài thì thêm một đàn nữa.
 * Ở đây chỉ có chuyến đi. Nhận việc và tiền công ở `bounties.ts`.
 */
import type { Beast } from './beast.ts';
import { STAGES } from './cultivation.ts';
import type { Point } from './navigator.ts';
import { approaches, Pack } from './pack.ts';
import { walkways, type RoadLand } from './roads.ts';
import type { Rover } from './rover.ts';
import { LINES, meetRover, type RoverDesign } from './rovers.ts';

/** Mỗi lần dẫn tới trước chừng này điểm của đường. */
const LEG = 4;
const ARRIVED = 14;
/** Đứng mãi một chỗ chừng này giây thì bỏ qua điểm đang đi tới. */
const STUCK_SECONDS = 3;
/** Người chơi cách quá chừng này thì thương nhân đứng lại chờ; xa quá LEASH trong LEFT_SECONDS thì coi như bỏ việc. */
const WAIT_GAP = 170;
export const LEASH = 420;
export const LEFT_SECONDS = 8;
/** Bị chặn khi đã đi được chừng này phần đường, ở ngoài nơi yên ổn, và người chơi đang ở gần hơn NEAR. */
type Ambush = { at: number; by: 'beasts' | 'robber' };
const AMBUSHES: readonly Ambush[] = [{ at: 0.3, by: 'beasts' }, { at: 0.62, by: 'robber' }];
/** Đường dài hơn chừng này pixel thì bị chặn thêm một lần. */
const LONG_ROAD = 5000;
const LONG_AMBUSHES: readonly Ambush[] = [{ at: 0.2, by: 'beasts' }, { at: 0.48, by: 'robber' }, { at: 0.74, by: 'beasts' }];
const NEAR = 260;
const LEAST_DIRECTIONS = 3;
/** Đầu đường lớn cách chỗ nhận việc quá chừng này thì phải đi bộ ra đó. */
const GATE_GAP = 400;
/** Kiếp tu nhảy ra cách người chơi chừng này, và hơn người chơi mấy bậc. */
const POUNCE = 120;
const ROBBER_RANKS = 1;

/** delivered: tới nơi; mauled: yêu thú cắn tới cạn khí huyết; robbed: kiếp tu cướp mất hàng; left: người chơi bỏ đi; betrayed: người chơi ra tay với thương nhân. */
export type EscortEnd = 'delivered' | 'mauled' | 'robbed' | 'left' | 'betrayed';

const apart = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

/** Các điểm trên con đường nối hai nơi, xếp từ from tới to. */
export function trailBetween({ routes, costAt }: Pick<RoadLand, 'routes' | 'costAt'>, from: Point, to: Point): Point[] {
  const gap = (route: readonly Point[], a: Point, b: Point) => apart(route[0], a) + apart(route.at(-1)!, b);
  const best = (route: readonly Point[]) => Math.min(gap(route, from, to), gap(route, to, from));
  const route = routes.reduce((a, b) => (best(b) < best(a) ? b : a));
  const trail = walkways({ routes: [route], costAt }).flat();
  return gap(route, from, to) <= gap(route, to, from) ? trail : trail.reverse();
}

/** Đường đi trọn vẹn giữa hai nơi. Cổng thành xa đường lớn thì thêm khúc đi bộ từ board, chỗ nhận việc, ra tới đường. */
export function journeyFrom(land: Pick<RoadLand, 'routes' | 'costAt' | 'navigator'>, from: Point, to: Point, board: Point): Point[] {
  const trail = trailBetween(land, from, to);
  if (apart(trail[0], from) < GATE_GAP) return trail;
  const { points } = land.navigator.findRoute(board, trail[0]);
  return [...walkways({ routes: [[board, ...points]], costAt: land.costAt }).flat(), ...trail];
}

export const lengthOf = (trail: readonly Point[]): number => trail.reduce((sum, p, i) => sum + (i ? apart(trail[i - 1], p) : 0), 0);

export interface EscortGround {
  canStand(x: number, y: number): boolean;
  isCalm(p: Point): boolean;
  /** Cho một người đứng ở một chỗ trên đường. */
  bring(design: RoverDesign, path: readonly Point[]): Rover;
}

export class Escort {
  readonly rover: Rover;
  /** Bậc người chơi lúc nhận việc. */
  readonly rank: number;
  /** Có giá trị khi đã xong. */
  ending: EscortEnd | undefined;
  /** Kiếp tu đang chặn đường. */
  robber: Rover | undefined;

  private readonly pack: Pack;
  private readonly trail: readonly Point[];
  private readonly ground: EscortGround;
  private readonly random: () => number;
  private at = 0;
  private readonly plan: readonly Ambush[];
  private ambushes = 0;
  private beset = false;
  private away = 0;
  private still = 0;
  private before: Point;

  constructor(trail: readonly Point[], rank: number, ground: EscortGround, random: () => number) {
    this.trail = trail;
    this.plan = lengthOf(trail) > LONG_ROAD ? LONG_AMBUSHES : AMBUSHES;
    this.rank = rank;
    this.ground = ground;
    this.random = random;
    this.rover = ground.bring(meetRover('merchant', rank, random), trail);
    this.rover.led = { to: undefined };
    this.rover.say(LINES.hired);
    this.before = { ...trail[0] };
    this.pack = new Pack(this.rover, rank, ground.canStand, random);
  }

  get beasts(): Beast[] {
    return this.pack.beasts;
  }

  get going(): boolean {
    return this.ending === undefined;
  }

  /** Đã đi được mấy phần đường. */
  get progress(): number {
    return this.at / (this.trail.length - 1);
  }

  /** Đang bị yêu thú hay kiếp tu chặn. */
  get ambushed(): 'beasts' | 'robber' | undefined {
    return this.beset ? 'beasts' : this.robber ? 'robber' : undefined;
  }

  /** Người chơi đang ở quá xa; còn mấy giây để quay lại. */
  get slack(): number | undefined {
    return this.away > 0 ? Math.max(0, LEFT_SECONDS - this.away) : undefined;
  }

  /** Người chơi bỏ việc giữa đường. */
  abandon(): void {
    if (this.going) this.finish('left');
  }

  /** Một bước; present là người chơi còn đứng đó mà giúp được. Trả về những con vừa bị hạ. */
  update(seconds: number, me: Point, present: boolean): Beast[] {
    const felled = this.pack.sweep(this.going);
    if (!this.going) return felled;
    const { rover, robber } = this;
    const distance = present ? apart(me, rover) : Infinity;
    if (!rover.peaceful) this.finish('betrayed');
    else if (!present) this.finish('left');
    else if ((this.away = distance > LEASH ? this.away + seconds : 0) > LEFT_SECONDS) this.finish('left');
    else if (this.beset) {
      if (this.pack.maul()) this.finish('mauled');
      else if (this.pack.cleared) this.resume();
    } else if (robber) {
      if (robber.down || robber.paid) this.resume();
      // Mất dấu người chơi thì nó quay sang vét sạch gánh hàng.
      else if (robber.peaceful) this.finish('robbed');
    } else this.lead(seconds, me, distance);
    return felled;
  }

  /** Dẫn đi từng chặng; tới chỗ hợp thì có kẻ chặn đường. */
  private lead(seconds: number, me: Point, distance: number): void {
    const { rover, trail, ground } = this;
    const last = trail.length - 1;
    const next = Math.min(last, this.at + LEG);
    if (distance > WAIT_GAP) {
      if (rover.led!.to) rover.say(LINES.lagging);
      rover.led!.to = undefined;
      return;
    }
    rover.led!.to = trail[next];
    this.still = apart(rover, this.before) < 2 ? this.still + seconds : 0;
    if (!this.still) this.before = { x: rover.x, y: rover.y };
    if (apart(rover, trail[next]) < ARRIVED || this.still > STUCK_SECONDS) {
      this.at = next;
      this.still = 0;
      if (next === last) return this.finish('delivered');
    }
    const ambush = this.plan[this.ambushes];
    if (!ambush || this.progress < ambush.at || distance > NEAR || ground.isCalm(rover) || ground.isCalm(me)) return;
    if (ambush.by === 'beasts') {
      if (approaches(rover, ground.canStand).length < LEAST_DIRECTIONS) return;
      this.pack.summon(['light', 'heavy'], rover, 'ht');
      this.beset = true;
      rover.say(LINES.beset);
    } else if (!this.pounce(me)) return;
    this.ambushes++;
    rover.led!.to = undefined;
  }

  private pounce(me: Point): boolean {
    const { ground, random, rank } = this;
    const first = Math.floor(random() * 12);
    const spot = Array.from({ length: 12 }, (_, i) => {
      const angle = ((first + i) / 12) * Math.PI * 2;
      return { x: me.x + Math.cos(angle) * POUNCE, y: me.y + Math.sin(angle) * POUNCE };
    }).find((p) => [1, 0.75, 0.5, 0.25].every((k) => ground.canStand(me.x + (p.x - me.x) * k, me.y + (p.y - me.y) * k)));
    if (!spot) return false;
    const stronger = Math.min(STAGES.length - 1, rank + ROBBER_RANKS);
    this.robber = ground.bring({ ...meetRover('robber', rank, random), rank: stronger, level: STAGES[stronger].level }, [spot]);
    this.robber.signs.push({ kind: 'dust', ...spot });
    this.robber.waylay();
    this.rover.say(LINES.waylaid);
    return true;
  }

  private resume(): void {
    this.beset = false;
    this.robber = undefined;
    this.rover.say(LINES.onward);
  }

  private finish(ending: EscortEnd): void {
    const { rover } = this;
    this.ending = ending;
    this.beset = false;
    this.robber = undefined;
    this.pack.scatter();
    // Bị đánh thì cứ để người đó chạy.
    if (ending === 'betrayed') rover.led = undefined;
    else {
      rover.dismiss();
      rover.say(ending === 'delivered' ? LINES.delivered : LINES.ruined);
    }
  }
}
