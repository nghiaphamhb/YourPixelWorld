/**
 * Hộ pháp: một đồng đạo độ kiếp ở gần người chơi, động tĩnh kéo yêu thú tới từng đợt nhắm vào họ.
 * Ở đây chỉ có trận hộ pháp: chỗ ngồi, các đợt, lúc nào xong. Ai độ kiếp, qua hay hỏng, mang ơn hay ghi thù do `Peers` quyết định.
 */
import { Beast } from './beast.ts';
import type { GreatGate } from './breakthrough.ts';
import { realmOf, STAGES } from './cultivation.ts';
import type { Navigator, Point } from './navigator.ts';
import type { Rover } from './rover.ts';
import { LINES, roverDamage, roverHealth } from './rovers.ts';
import { SPECIES, type Species, type SpeciesId } from './species.ts';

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
/** Yêu thú hiện ra ở vòng này quanh người độ kiếp, từ những hướng chạy thẳng tới được. */
const RING = 210;
const DIRECTIONS = 12;
const LEAST_DIRECTIONS = 4;
/** Mỗi giây lấy đà và nghỉ của một con bằng chừng này phần khí huyết của người độ kiếp, nên con đánh chậm thì cắn nặng. */
const BITE = 0.025;
const SIGHT = 340;
const LEAST_SPEED = 62;
const CORPSE_SECONDS = 2;

/** Con nào kéo tới theo cảnh giới người chơi: nhẹ hay nặng, chịu được mấy nhát thường, đánh người chơi đau bằng mấy phần một tu sĩ cùng bậc. */
interface Raider {
  id: SpeciesId;
  hits: number;
  harm: number;
}
export const RAIDERS: { light: Raider[]; heavy: Raider[] }[] = [
  { light: [{ id: 'wolf', hits: 3, harm: 0.4 }, { id: 'bat', hits: 2.5, harm: 0.3 }], heavy: [{ id: 'boar', hits: 4.5, harm: 0.6 }] },
  { light: [{ id: 'bat', hits: 2.5, harm: 0.3 }, { id: 'boar', hits: 3.5, harm: 0.5 }], heavy: [{ id: 'bear', hits: 5, harm: 0.8 }] },
  { light: [{ id: 'leopard', hits: 3.5, harm: 0.4 }, { id: 'bear', hits: 4, harm: 0.6 }], heavy: [{ id: 'fiend', hits: 6, harm: 0.8 }] },
  { light: [{ id: 'leopard', hits: 3.5, harm: 0.4 }, { id: 'fiend', hits: 4, harm: 0.6 }], heavy: [{ id: 'wyrm', hits: 6.5, harm: 0.8 }] },
];
const WAVES: (keyof (typeof RAIDERS)[number])[][] = [['light', 'light'], ['light', 'heavy'], ['light', 'light', 'heavy']];
export const WAVE_COUNT = WAVES.length;
/** Từ Kim Đan thì người chơi có nhiều kỹ năng và pháp bảo, mỗi đợt thêm một con nhẹ. */
const CROWDED = 2;

const apart = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

export interface Ground {
  navigator: Pick<Navigator, 'findRoute'>;
  canStand(x: number, y: number): boolean;
  isCalm(p: Point): boolean;
  dens: readonly Point[];
  /** Ngồi đó thì có bị tán cây che mất không. */
  isHidden?(x: number, y: number): boolean;
}

/** Yêu thú bị thiên tượng làm cho phát cuồng: cùng hình dáng, cách đánh, nhưng sức thì theo bậc người chơi, và không rơi gì. */
export function raider({ id, hits, harm }: Raider, rank: number): Species {
  const species = SPECIES.find((s) => s.id === id)!;
  const like = { kind: 'drifter', rank, level: STAGES[rank].level } as const;
  const blow = roverHealth({ ...like, name: '', look: '', robe: 0 }) / 11;
  return {
    ...species,
    stage: STAGES[Math.max(1, rank - 1)].id,
    health: Math.round(blow * hits),
    damage: Math.round(roverDamage({ ...like, name: '', look: '', robe: 0 }) * harm),
    venom: undefined,
    speed: Math.max(LEAST_SPEED, species.speed),
    sight: SIGHT,
    timid: false,
    loot: [],
  };
}

/** Những hướng mà yêu thú chạy thẳng tới được chỗ ngồi. */
function approaches(seat: Point, canStand: Ground['canStand']): Point[] {
  return Array.from({ length: DIRECTIONS }, (_, i) => {
    const angle = (i / DIRECTIONS) * Math.PI * 2;
    return { x: seat.x + Math.cos(angle) * RING, y: seat.y + Math.sin(angle) * RING };
  }).filter((p) => {
    for (let d = 1; d > 0.05; d -= 0.04) if (!canStand(seat.x + (p.x - seat.x) * d, seat.y + (p.y - seat.y) * d)) return false;
    return true;
  });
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
  readonly beasts: Beast[] = [];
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
  private readonly menaces = new Set<Beast>();
  /** Những con đã báo là bị hạ, còn nằm đó chờ dọn xác. */
  private readonly counted = new WeakSet<Beast>();
  private readonly rank: number;
  private readonly canStand: Ground['canStand'];
  private readonly random: () => number;

  /** rank là bậc người chơi lúc bắt đầu. */
  constructor(rover: Rover, kind: GreatGate, rank: number, canStand: Ground['canStand'], random: () => number) {
    this.rover = rover;
    this.kind = kind;
    this.rank = rank;
    this.canStand = canStand;
    this.random = random;
    this.seat = { x: rover.x, y: rover.y };
    rover.rapt = true;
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
    const felled = this.sweep();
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
    for (const beast of this.beasts) if (this.maul(beast)) return felled;
    const cleared = this.beasts.every((b) => b.down);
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
    this.menaces.clear();
    for (const beast of this.beasts) beast.scatter();
  }

  /** Dọn xác và những con đã chạy khuất. */
  private sweep(): Beast[] {
    const felled = this.beasts.filter((b) => b.down && !this.counted.has(b));
    for (const b of felled) this.counted.add(b);
    for (let i = this.beasts.length - 1; i >= 0; i--) {
      const b = this.beasts[i];
      if (b.down ? b.fallen > CORPSE_SECONDS : !this.going && b.idle) this.beasts.splice(i, 1);
      // Mất dấu người chơi thì quay lại với người đang độ kiếp.
      else if (this.going && !b.down && !b.hostile) b.rouse();
    }
    return felled;
  }

  /** Một đợt yêu thú kéo tới, mỗi con một hướng. */
  private summon(): void {
    const { rank, random, rover } = this;
    const pool = RAIDERS[realmOf(STAGES[rank])];
    const ways = approaches(this.seat, this.canStand);
    const first = Math.floor(random() * ways.length);
    const wave = [...WAVES[this.wave], ...(realmOf(STAGES[rank]) >= CROWDED ? (['light'] as const) : [])];
    wave.forEach((weight, i, all) => {
      const spot = ways[(first + Math.floor((i * ways.length) / all.length)) % ways.length] ?? this.seat;
      const choices = pool[weight];
      const species = raider(choices[Math.floor(random() * choices.length)], rank);
      const beast = new Beast(species, `hp${this.wave}${i}`, spot, 0, this.canStand);
      beast.victim = rover;
      beast.signs.push({ kind: 'dust', ...spot });
      beast.rouse();
      this.beasts.push(beast);
    });
    this.timer = WAVE_SECONDS;
    this.fighting = true;
  }

  /** Con này vừa hạ đòn xuống người độ kiếp chưa; trả về true nếu họ không trụ nổi nữa. */
  private maul(beast: Beast): boolean {
    const { menaces, rover } = this;
    if (beast.down || beast.dazed) menaces.delete(beast);
    else if (beast.threat > 0) {
      if (beast.quarry) menaces.add(beast);
    } else if (menaces.delete(beast)) {
      const { windup, rest } = beast.species;
      beast.signs.push({ kind: 'maul', x: rover.x, y: rover.y, left: beast.x > rover.x });
      if (rover.wear(BITE * (windup + rest))) {
        this.finish('broken');
        return true;
      }
    }
    return false;
  }
}
