/**
 * Việc tông môn giao: tuần sơn, hộ tống đồng môn tới linh mạch, giữ linh mạch. Ở đây chỉ có việc đang làm.
 * Nhận việc, cống hiến được bao nhiêu và mỗi năm mấy lần thì ở `sects.ts`.
 */
import type { Point } from './navigator.ts';
import { Pillar } from './pillar.ts';
import type { Rover } from './rover.ts';
import { LINES, roverHealth, type RoverDesign } from './rovers.ts';
import type { DutyKind } from './sects.ts';

/** left: bỏ đi quá lâu; fallen: đồng môn gục, hoặc trụ linh mạch vỡ. */
export type DutyEnd = 'done' | 'left' | 'fallen';

export const DUTY_NAMES: Record<DutyKind, string> = { patrol: 'Tuần sơn', escort: 'Hộ tống đồng môn', vein: 'Giữ linh mạch' };

export interface DutyLand {
  /** Cổng sơn môn và linh mạch của tông. */
  gate: Point;
  vein: Point;
  canStand(x: number, y: number): boolean;
  /** Đi bộ từ cổng tới đó được không. */
  isReachable(p: Point): boolean;
  isCalm(p: Point): boolean;
  bring(design: RoverDesign, at: Point): Rover;
  /** Một giáo đồ, và một đồng môn, hợp sức với người chơi lúc này. */
  foe(): RoverDesign;
  mate(): RoverDesign;
}

/** Tuần sơn: số nơi phải tới, cách cổng bao xa, tới gần chừng này thì thám tử hiện ra, và tới sát chừng này là xong một nơi. */
const POSTS = 3;
const POST_RING = [560, 920] as const;
const APPEAR = 380;
const REACHED = 70;
/** Thám tử thấy người trong tầm này thì ra tay. */
const SPY_SIGHT = 240;
/** Hộ tống: bị chặn khi đi được chừng này phần đường. */
const AMBUSHES = [0.4, 0.78];
const WAIT_GAP = 170;
/** Kẻ tới theo toán thì đánh người chơi nhẹ tay hơn, vì hay vây hai ba kẻ. */
const BITE: Record<DutyKind, number> = { patrol: 0.85, escort: 0.75, vein: 0.5 };
/** Giữ linh mạch: mỗi đợt bao nhiêu kẻ, nghỉ bao lâu giữa hai đợt. */
const WAVES = [2, 2, 3];
const WAVE_REST = 4;
const WAVE_LIMIT = 40;
const FROM = [210, 290] as const;
/** Xa quá chừng này trong từng này giây thì coi như bỏ việc. */
const LEASH = 620;
const LEFT_SECONDS = 10;

const apart = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

export class Duty {
  readonly kind: DutyKind;
  ending: DutyEnd | undefined;
  readonly foes: Rover[] = [];
  readonly mates: Rover[] = [];
  /** Trụ trấn linh mạch, khi phải giữ. */
  pillar: Pillar | undefined;
  /** Những nơi còn phải tới, nơi đầu là nơi đang tới. */
  readonly goals: Point[];

  private readonly land: DutyLand;
  private readonly random: () => number;
  private readonly total: number;
  /** Đang đánh nhau ở chỗ cần tới. */
  private fighting = false;
  private step = 0;
  private timer = 0;
  private away = 0;
  private readonly length: number;

  constructor(kind: DutyKind, land: DutyLand, random: () => number) {
    this.kind = kind;
    this.land = land;
    this.random = random;
    this.length = apart(land.gate, land.vein);
    this.goals = kind === 'patrol' ? this.choosePosts() : [land.vein];
    this.total = this.goals.length;
    if (kind === 'escort') {
      const mate = land.bring(land.mate(), land.gate);
      mate.led = { to: undefined };
      mate.say(LINES.errand);
      this.mates.push(mate);
    }
  }

  /** Chỗ mũi tên chỉ tới. */
  get mark(): Point | undefined {
    if (this.ending) return undefined;
    return this.kind === 'escort' && this.mates[0] ? this.mates[0] : this.goals[0];
  }

  /** Nói gọn việc đang tới đâu. */
  get words(): string {
    const foes = this.foes.filter((f) => !f.down).length;
    if (this.kind === 'patrol') return foes ? 'Có thám tử Hắc Uyên. Đánh đuổi hắn!' : `Tới nơi ${this.total - this.goals.length + 1} trong ${this.total} nơi cần xem`;
    if (this.kind === 'escort') return this.fighting ? 'Giáo đồ chặn đường. Giữ lấy đồng môn!' : 'Đi sát đồng môn tới linh mạch';
    return this.step ? `Đợt ${this.step} trong ${WAVES.length}, còn ${foes} kẻ` : 'Tới linh mạch gặp đồng môn';
  }

  /** Phần còn lại của thứ phải giữ: đồng môn hoặc trụ linh mạch. */
  get guarded(): number | undefined {
    return this.pillar ? this.pillar.health / this.pillar.maxHealth : this.kind === 'escort' ? this.mates[0]?.vigor : undefined;
  }

  update(seconds: number, me: Point & { dead: boolean }): void {
    if (this.ending) return;
    this.pillar?.update(seconds);
    this.timer -= seconds;
    if (me.dead) return this.end('left');
    if (this.kind === 'patrol') this.patrol(me);
    else if (this.kind === 'escort') this.escort(seconds, me);
    else this.hold(seconds, me);
  }

  /** Xong việc hay hỏng thì ai về chỗ nấy; gọi khi người chơi bỏ việc giữa chừng cũng được. */
  end(ending: DutyEnd): void {
    this.ending = ending;
    for (const one of [...this.foes, ...this.mates]) {
      if (!one.troop || one.down) continue;
      one.enlist(undefined);
      if (this.mates.includes(one)) one.dismiss();
    }
    if (this.kind === 'escort') {
      this.mates[0].dismiss();
      if (ending === 'done') this.mates[0].say(LINES.arrived);
    }
  }

  private patrol(me: Point): void {
    const [post] = this.goals;
    const gap = apart(me, post);
    if (!this.fighting) {
      if (gap > APPEAR) return;
      this.fighting = true;
      // Nơi cuối cùng có hai kẻ.
      for (let i = this.goals.length === 1 ? 2 : 1; i > 0; i--) {
        const spy = this.land.bring(this.land.foe(), this.near(post, 24));
        spy.enlist({ side: 'theirs', post, watch: SPY_SIGHT, might: 1, bite: BITE.patrol });
        this.foes.push(spy);
      }
      return;
    }
    // Thám tử gục, hoặc đã chạy khuất, thì còn phải tới tận nơi xem.
    if (this.foes.some((f) => !f.down && apart(f, post) < LEASH) || gap > REACHED) return;
    this.foes.length = 0;
    this.fighting = false;
    this.goals.shift();
    if (!this.goals.length) this.end('done');
  }

  private escort(seconds: number, me: Point): void {
    const [mate] = this.mates;
    if (mate.down) return this.end('fallen');
    const gap = apart(me, mate);
    if (this.strayed(seconds, gap)) return;
    if (this.fighting) {
      if (this.foes.some((f) => !f.down)) {
        this.pair();
        return;
      }
      this.fighting = false;
      mate.enlist(undefined);
      mate.say(LINES.onward);
    }
    const { vein } = this.land;
    if (apart(mate, vein) < 40) return this.end('done');
    mate.led = { to: gap > WAIT_GAP ? undefined : vein };
    const gone = 1 - apart(mate, vein) / this.length;
    if (gone < (AMBUSHES[this.step] ?? Infinity) || gap > WAIT_GAP) return;
    this.step++;
    this.fighting = true;
    this.raid(2, mate);
    mate.say(LINES.waylaid);
  }

  private hold(seconds: number, me: Point): void {
    const { vein } = this.land;
    const gap = apart(me, vein);
    if (!this.pillar) {
      if (gap > LEASH) return;
      this.pillar = new Pillar(vein, roverHealth(this.land.foe()), 'sect-pillar');
      for (const dx of [-46, 46]) {
        const mate = this.land.bring(this.land.mate(), this.near({ x: vein.x + dx, y: vein.y + 20 }, 6));
        mate.enlist({ side: 'ours', post: { x: mate.x, y: mate.y }, might: 0.8 });
        this.mates.push(mate);
      }
    }
    if (this.pillar.down) return this.end('fallen');
    if (this.step && this.strayed(seconds, gap)) return;
    if (!this.step && gap > 130) return;
    const alive = this.foes.filter((f) => !f.down);
    if (alive.length && this.fighting) this.timer = Math.max(this.timer, WAVE_REST);
    if (alive.length && this.waited < WAVE_LIMIT) {
      this.waited += seconds;
      this.pair();
      return;
    }
    if (this.step >= WAVES.length) {
      if (!alive.length) this.end('done');
      else this.pair();
      return;
    }
    if (this.timer > 0) return;
    this.waited = 0;
    this.fighting = true;
    this.raid(WAVES[this.step++], vein);
  }
  private waited = 0;

  private strayed(seconds: number, gap: number): boolean {
    this.away = gap > LEASH ? this.away + seconds : 0;
    if (this.away <= LEFT_SECONDS) return false;
    this.end('left');
    return true;
  }

  /** Một toán giáo đồ từ xung quanh kéo tới. */
  private raid(count: number, around: Point): void {
    const turn = this.random() * Math.PI * 2;
    for (let i = 0; i < count; i++) {
      const at = this.ring(around, turn + (i * Math.PI * 2) / count);
      const foe = this.land.bring(this.land.foe(), at);
      foe.enlist({ side: 'theirs', might: 0.9, bite: BITE[this.kind] });
      if (!i) foe.say(LINES.curse);
      this.foes.push(foe);
    }
    this.pair();
  }

  /** Ai đánh ai: kẻ đầu toán nhắm vào thứ phải giữ, những kẻ khác nhắm người chơi; đồng môn đánh kẻ gần mình nhất. */
  private pair(): void {
    const foes = this.foes.filter((f) => !f.down);
    const mates = this.mates.filter((m) => !m.down);
    const prize = this.pillar ?? mates[0];
    foes.forEach((f, i) => f.troop && (f.troop.rival = i % 2 === 0 ? prize : undefined));
    for (const m of mates) {
      if (!m.troop) m.enlist({ side: 'ours', might: 0.8 });
      const foe = foes.reduce<Rover | undefined>((a, b) => (!a || apart(b, m) < apart(a, m) ? b : a), undefined);
      if (!m.troop!.rival || m.troop!.rival.down) m.troop!.rival = foe;
    }
  }

  private ring(around: Point, angle: number): Point {
    for (let i = 0; i < 12; i++) {
      const far = FROM[0] + this.random() * (FROM[1] - FROM[0]);
      const p = { x: around.x + Math.cos(angle + i * 0.7) * far, y: around.y + Math.sin(angle + i * 0.7) * far };
      if (this.land.canStand(p.x, p.y) && this.land.isReachable(p)) return p;
    }
    return { x: around.x, y: around.y };
  }

  private near(p: Point, spread: number): Point {
    for (let i = 0; i < 10; i++) {
      const q = { x: p.x + (this.random() - 0.5) * 2 * spread, y: p.y + (this.random() - 0.5) * 2 * spread };
      if (this.land.canStand(q.x, q.y)) return q;
    }
    return p;
  }

  /** Ba nơi quanh sơn môn, ngoài chỗ yên ổn, đi bộ tới được. */
  private choosePosts(): Point[] {
    const { gate, canStand, isReachable, isCalm, vein } = this.land;
    const posts: Point[] = [];
    const turn = this.random() * Math.PI * 2;
    for (let i = 0; i < 60 && posts.length < POSTS; i++) {
      const angle = turn + (posts.length * Math.PI * 2) / POSTS + (this.random() - 0.5) * 1.6;
      const far = POST_RING[0] + this.random() * (POST_RING[1] - POST_RING[0]) + i * 6;
      const p = { x: Math.round(gate.x + Math.cos(angle) * far), y: Math.round(gate.y + Math.sin(angle) * far) };
      if (canStand(p.x, p.y) && !isCalm(p) && posts.every((q) => apart(p, q) > 260) && isReachable(p)) posts.push(p);
    }
    // Sơn môn hẻo lánh quá thì ít nhất cũng còn linh mạch để xem.
    return posts.length ? posts : [vein];
  }
}
