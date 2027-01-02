/**
 * Tu sĩ trên đường lớn quanh người chơi: cứ một lúc lại có người đi tới từ ngoài tầm nhìn, đi xa rồi thì thôi.
 * Khác với tổ yêu thú, họ đến rồi đi nên không cố định theo bản đồ và không lưu lại.
 */
import type { Point } from './navigator.ts';
import { Rover, type Terrain } from './rover.ts';
import { HUNTED_FROM, meetRover, MOST_SIN, type RoverDesign, type RoverKind } from './rovers.ts';

/** Các điểm trên đường cách nhau chừng này. */
const STEP = 64;
/** Đoạn đường ngắn hơn chừng này điểm thì bỏ. */
const LEAST_POINTS = 6;
const MOST = 7;
/** Hiện ra ở ngoài tầm nhìn, trong dải rộng BAND; ra xa thêm FADE nữa thì cất đi. */
const UNSEEN = 460;
const BAND = 420;
const FADE = 350;
/** Số giây giữa hai người: ít nhất, và thêm tối đa bao nhiêu. */
const WAIT = [5, 8] as const;
/** Hai kiếp tu cách nhau ít nhất chừng này giây. */
const ROBBER_WAIT = 150;
/** Người truy sát đầu tiên tới sau chừng này giây kể từ khi đủ sát nghiệp; những người sau cách nhau từ dài tới ngắn, sát nghiệp càng nặng càng ngắn. */
const FIRST_HUNT = 45;
const HUNT_WAIT = [240, 90] as const;
/** Chưa tìm được chỗ cho họ xuất hiện thì thử lại sau chừng này giây. */
const HUNT_RETRY = 10;
/** Đồng đạo mang thù: lần đầu tìm tới sau chừng này giây, những lần sau cách nhau từng này. */
const FIRST_REVENGE = 75;
const REVENGE_WAIT = 300;
const GUARDS = 2;
/** Quanh nơi có người ở chừng này thì không ai gây sự. */
export const CALM_RADIUS = 520;
/** Không đi qua chỗ nằm của boss. */
const DEN_BERTH = 480;
const CORPSE_SECONDS = 2;
/** Phần số người gặp ở linh địa, nếu quanh đây có. */
const SITTERS = 0.35;
/** Phần tán tu là đồng đạo của người chơi. */
export const PEER_SHARE = 0.25;

/** Chọn một đồng đạo cho đi ngang, trừ những người đang ở quanh đây. */
export type Passerby = (rank: number, present: ReadonlySet<number>, random: () => number) => RoverDesign | undefined;

/** Đồng đạo mang thù nào nay đủ sức tìm tới, trừ những người đang ở quanh đây. */
export type Avenger = (rank: number, present: ReadonlySet<number>) => RoverDesign | undefined;

export interface RoadLand extends Omit<Terrain, 'isCalm'> {
  /** Mỗi con đường là một dãy điểm. */
  routes: readonly (readonly Point[])[];
  havens: readonly (Point & { reach?: number })[];
  dens?: readonly Point[];
  biomeAt(x: number, y: number): { key: string } | undefined;
}

const apart = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

/** Chia đường thành các điểm cách đều, cắt bỏ khúc không đi được hoặc sát chỗ nằm của boss. */
export function walkways({ routes, costAt, dens = [] }: Pick<RoadLand, 'routes' | 'costAt' | 'dens'>): Point[][] {
  const pieces: Point[][] = [];
  for (const route of routes) {
    let piece: Point[] = [];
    let skipped = 0;
    const cut = () => {
      if (piece.length >= LEAST_POINTS) pieces.push(piece);
      piece = [];
    };
    let carry = 0;
    for (let i = 1; i < route.length; i++) {
      const [a, b] = [route[i - 1], route[i]];
      const length = apart(a, b);
      for (; carry < length; carry += STEP) {
        const p = { x: a.x + ((b.x - a.x) * carry) / length, y: a.y + ((b.y - a.y) * carry) / length };
        if (dens.some((d) => apart(d, p) < DEN_BERTH)) cut();
        else if (costAt(p.x, p.y) > 0) {
          piece.push(p);
          skipped = 0;
          // Vướng một căn nhà thì đi vòng được; vướng dài hơn thế là biển.
        } else if (++skipped > 2) cut();
      }
      carry -= length;
    }
    cut();
  }
  return pieces;
}

export class Roads {
  /** Những người đang ở quanh đây. */
  readonly rovers: Rover[] = [];
  private readonly land: RoadLand;
  private readonly terrain: Terrain;
  private readonly paths: Point[][];
  private readonly random: () => number;
  private readonly passerby: Passerby | undefined;
  private readonly avenger: Avenger | undefined;
  private wait: number;
  private robberWait = 0;
  private huntWait = FIRST_HUNT;
  private revengeWait = FIRST_REVENGE;

  constructor(land: RoadLand, random: () => number, passerby?: Passerby, avenger?: Avenger) {
    this.land = land;
    this.passerby = passerby;
    this.avenger = avenger;
    this.random = random;
    this.paths = walkways(land);
    this.terrain = { navigator: land.navigator, costAt: land.costAt, isCalm: (p) => this.isCalm(p) };
    this.wait = 1 + random() * 3;
  }

  /** Mã những đồng đạo đang ở quanh đây. */
  get peers(): Set<number> {
    return new Set(this.rovers.flatMap((r) => r.design.peer?.id ?? []));
  }

  isCalm(p: Point): boolean {
    return this.land.havens.some((h) => apart(h, p) < Math.max(CALM_RADIUS, h.reach ?? 0));
  }

  /** Thêm bớt người theo chỗ đứng; trả về những người vừa bị hạ. Hành động của từng người do Combat gọi. */
  update(seconds: number, eyes: readonly Point[], rank: number, reach = 0, sin = 0, stealth = 1): Rover[] {
    const { rovers } = this;
    const away = (p: Point) => Math.min(...eyes.map((e) => apart(e, p)));
    const inner = Math.max(UNSEEN, reach + 60);
    const felled = rovers.filter((r) => r.down && !r.counted);
    for (const r of felled) r.counted = true;
    for (let i = rovers.length - 1; i >= 0; i--) {
      const far = away(rovers[i]);
      if (rovers[i].fallen > CORPSE_SECONDS || (rovers[i].retired && !rovers[i].hostile && far > inner) || far > inner + BAND + FADE) rovers.splice(i, 1);
    }
    // Sát nghiệp nặng thì kiếp tu ngửi thấy mà tìm tới, dày gấp ba; giấu khí tức thì không ai ngửi thấy.
    const guilt = stealth < 1 ? 0 : Math.min(1, sin / MOST_SIN);
    this.robberWait = Math.max(0, this.robberWait - seconds * (1 + 2 * guilt));
    if (stealth >= 1) {
      this.hunt(seconds, eyes[0], rank, inner, away, sin);
      this.avenge(seconds, eyes[0], rank, inner, away);
    }
    this.wait -= seconds;
    if (this.wait <= 0) {
      this.wait = WAIT[0] + this.random() * WAIT[1];
      if (rovers.length < MOST) this.arrive(eyes[0], rank, inner, away, guilt);
    }
    return felled;
  }

  /** Cho một hạng người cụ thể đứng ở một chỗ; để thử và để đo. */
  place(kind: RoverKind, rank: number, path: readonly Point[], at = 0, way: 1 | -1 = 1, sin = 0): Rover {
    return this.bring(meetRover(kind, rank, this.random, sin), path, at, way);
  }

  /** Cho đúng người này đứng ở một chỗ. */
  bring(design: RoverDesign, path: readonly Point[], at = 0, way: 1 | -1 = 1): Rover {
    const rover = new Rover(design, path, at, way, this.terrain, this.random);
    this.rovers.push(rover);
    return rover;
  }

  /** Một tán tu đi ngang, có khi là đồng đạo. */
  private placeDrifter(rank: number, path: readonly Point[], at = 0, way: 1 | -1 = 1): void {
    const peer = this.passerby && this.random() < PEER_SHARE ? this.passerby(rank, this.peers, this.random) : undefined;
    if (peer) this.bring(peer, path, at, way);
    else this.place('drifter', rank, path, at, way);
  }

  /** Thương nhân đi cùng hộ vệ. */
  placeCaravan(rank: number, path: readonly Point[], at = 0, way: 1 | -1 = 1): Rover {
    const merchant = this.place('merchant', rank, path, at, way);
    merchant.hire(Array.from({ length: GUARDS }, () => this.place('guard', rank, path, at, way)));
    return merchant;
  }

  /** Đủ sát nghiệp thì có người lần theo, đi đâu cũng tìm tới, trừ khi đang ở nơi yên ổn hoặc giấu khí tức. Mỗi lúc chỉ một người. */
  private hunt(seconds: number, prey: Point, rank: number, inner: number, away: (p: Point) => number, sin: number): void {
    if (sin < HUNTED_FROM) {
      this.huntWait = FIRST_HUNT;
      return;
    }
    if (this.isCalm(prey) || this.rovers.some((r) => r.tracking)) return;
    this.huntWait -= seconds;
    if (this.huntWait > 0) return;
    const spot = this.findTrailhead(prey, inner, away);
    this.huntWait = spot ? HUNT_WAIT[0] + (HUNT_WAIT[1] - HUNT_WAIT[0]) * Math.min(1, sin / MOST_SIN) : HUNT_RETRY;
    if (spot) this.place('hunter', rank, [spot], 0, 1, sin);
  }

  /** Đồng đạo mang thù nay mạnh hơn thì lần theo như người truy sát, và cũng chỉ một người một lúc. */
  private avenge(seconds: number, prey: Point, rank: number, inner: number, away: (p: Point) => number): void {
    if (this.isCalm(prey) || this.rovers.some((r) => r.tracking)) return;
    this.revengeWait -= seconds;
    if (this.revengeWait > 0) return;
    this.revengeWait = HUNT_RETRY;
    const design = this.avenger?.(rank, this.peers);
    const spot = design && this.findTrailhead(prey, inner, away);
    if (!spot) return;
    this.revengeWait = REVENGE_WAIT;
    this.bring(design, [spot]);
  }

  /** Một chỗ ngoài tầm nhìn mà từ đó đi bộ tới được chỗ người chơi. */
  private findTrailhead(prey: Point, inner: number, away: (p: Point) => number): Point | undefined {
    const { land, random } = this;
    for (let i = 0; i < 8; i++) {
      const angle = random() * Math.PI * 2;
      const far = inner + random() * BAND;
      const p = { x: prey.x + Math.cos(angle) * far, y: prey.y + Math.sin(angle) * far };
      if (land.costAt(p.x, p.y) <= 0 || away(p) < inner || this.isCalm(p) || land.dens?.some((d) => apart(d, p) < DEN_BERTH)) continue;
      if (apart(land.navigator.findRoute(p, prey).end, prey) < 40) return p;
    }
    return undefined;
  }

  private arrive(eye: Point, rank: number, inner: number, away: (p: Point) => number, guilt: number): void {
    const { random } = this;
    const fits = (p: Point) => away(p) >= inner && away(p) <= inner + BAND;
    const seat = random() < SITTERS ? this.findSeat(eye, inner, fits) : undefined;
    if (seat) {
      if (random() < 0.08) this.place('elder', rank, [seat]);
      else this.placeDrifter(rank, [seat]);
      return;
    }
    const spots = this.paths.flatMap((path) => path.flatMap((p, at) => (fits(p) ? [{ path, at }] : [])));
    if (!spots.length) return;
    const { path, at } = spots[Math.floor(random() * spots.length)];
    // Phần lớn đi về phía người chơi, để còn gặp nhau.
    const nearer = apart(path[Math.min(path.length - 1, at + 2)], eye) < apart(path[Math.max(0, at - 2)], eye) ? 1 : -1;
    const way = random() < 0.85 ? nearer : nearer === 1 ? -1 : 1;
    const roll = random();
    if (roll > 0.92 && this.rovers.length + GUARDS < MOST) {
      this.placeCaravan(rank, path, at, way);
      return;
    }
    const kind = roll < 0.03 ? 'elder' : roll < 0.38 + 0.3 * guilt && !this.robberWait ? 'robber' : 'drifter';
    if (kind === 'robber') this.robberWait = ROBBER_WAIT;
    if (kind === 'drifter') this.placeDrifter(rank, path, at, way);
    else this.place(kind, rank, path, at, way);
  }

  /** Một chỗ ngồi thiền ở linh địa, ngoài khuôn viên các tông môn. */
  private findSeat(eye: Point, inner: number, fits: (p: Point) => boolean): Point | undefined {
    const { land, random } = this;
    for (let i = 0; i < 16; i++) {
      const angle = random() * Math.PI * 2;
      const far = inner + random() * BAND;
      const p = { x: eye.x + Math.cos(angle) * far, y: eye.y + Math.sin(angle) * far };
      const free = !land.havens.some((h) => apart(h, p) < Math.max(200, h.reach ?? 0)) && !land.dens?.some((d) => apart(d, p) < DEN_BERTH);
      if (free && fits(p) && land.costAt(p.x, p.y) > 0 && land.biomeAt(p.x, p.y)?.key === 'spirit-land') return p;
    }
    return undefined;
  }
}
