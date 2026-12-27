/**
 * Boss: nằm một chỗ cố định, đánh theo bài, đòn nào cũng báo vùng trúng trên mặt đất.
 * Còn nửa máu thì sang giai đoạn hai. Người ra khỏi vòng đấu thì nó về chỗ và hồi đầy máu.
 */
import { Beast } from './beast.ts';
import { BOSS_RESPAWN_DAYS, BOSSES, type BossDesign, type Trophies } from './bosses.ts';
import type { Blow, Effect, Foe, Landing, Omen, Target, Zone } from './combat.ts';
import type { Point } from './navigator.ts';
import { SPECIES } from './species.ts';

type Mood = 'sleep' | 'fight' | 'windup' | 'dash' | 'return';
type Move = 'bite' | 'charge' | 'howl' | 'moon' | 'nova';

/** Bài đánh của từng giai đoạn, lặp lại từ đầu khi hết, để người chơi học được. */
const PATTERNS: Move[][] = [
  ['bite', 'charge', 'bite', 'howl', 'bite', 'bite', 'charge'],
  ['moon', 'charge', 'bite', 'howl', 'bite', 'bite'],
];
/** Số giây báo trước của từng đòn. */
const WINDUP: Record<Move, number> = { bite: 0.85, charge: 1.1, howl: 1.5, moon: 0.7, nova: 1.7 };
/** Nghỉ sau từng đòn, theo giai đoạn. */
const REST: Record<Move, [number, number]> = { bite: [1.3, 0.9], charge: [0.6, 0.6], howl: [0.8, 0.6], moon: [2, 2], nova: [1.2, 1.2] };
/** Sát thương so với một cú cắn. */
const POWER = { bite: 1, charge: 1.1, moon: 0.6, nova: 1.4 };

const BITE_AHEAD = 40;
const BITE_RADIUS = 34;
/** Giai đoạn hai cắn thêm nhát nữa, báo trước ngắn hơn. */
const SECOND_BITE = 0.6;
/** Đuổi mãi không tới gần được thì đổi đòn. */
const CHASE_SECONDS = 3;
const CHARGE_LENGTH = 230;
const CHARGE_SPEED = 320;
const CHARGE_WIDTH = 18;
/** Lao liền mấy lần theo giai đoạn; từ lần thứ hai báo trước ngắn hơn. */
const CHARGES = [1, 3];
const NEXT_CHARGE = 0.95;
/** Còn chừng này giây thì chốt hướng lao, đủ để bước ra khỏi đường. */
const CHARGE_LOCK = 0.75;
/** Lao hụt thì choáng; đâm vào vật cứng thì choáng lâu hơn. */
const MISS_DAZE = 1.8;
const CRASH_DAZE = 2.6;
const PACK = [2, 3];
const PACK_RING = 90;
const SHARDS = 6;
const SHARD_EVERY = 0.5;
const SHARD_SPAN = 1;
const SHARD_RADIUS = 26;
const NOVA_RADIUS = 80;
const ENRAGED_PACE = 1.15;
/** Vấp dây leo thì vùng ra sau chừng này phần thời gian thường. */
const BIND_SHARE = 0.35;
/** Mất dấu người chừng này giây thì bỏ cuộc. */
const PATIENCE = 1.5;
const HEALING = 0.25;
const ALARM_SECONDS = 0.9;
const FOLLOW_THROUGH = 0.35;

const apart = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

/** Một chỗ có nằm trong vùng trúng đòn không. */
export function covers(omen: Omen, p: Point): boolean {
  if (omen.kind === 'ring') return Math.hypot(p.x - omen.x, (p.y - omen.y) / 0.8) <= omen.radius;
  const length = Math.hypot(omen.dx, omen.dy) || 1;
  const [ux, uy] = [omen.dx / length, omen.dy / length];
  const along = (p.x - omen.x) * ux + (p.y - omen.y) * uy;
  return along >= 0 && along <= length && Math.abs((p.y - omen.y) * ux - (p.x - omen.x) * uy) <= omen.width;
}

export class Boss implements Target {
  readonly design: BossDesign;
  readonly name: string;
  readonly maxHealth: number;
  readonly girth: number;
  readonly height: number;
  readonly lethal = true;
  readonly mighty = true;
  readonly lair: Point;
  x: number;
  y: number;
  health: number;
  facingLeft = false;
  moving = false;
  travelled = 0;
  alarm = 0;
  bound = 0;
  dazed = 0;
  fallen = 0;
  /** Đã báo là bị hạ. */
  counted = false;
  /** Đã sang giai đoạn hai. */
  enraged = false;
  signs: Effect[] = [];
  /** Sói gọi tới; không rơi đồ, tan đi khi boss gục hay bỏ cuộc. */
  pack: Beast[] = [];

  private mood: Mood = 'sleep';
  private move: Move = 'howl';
  private timer = 0;
  private span = 1;
  private rest = 0;
  private striking = 0;
  /** Đang tới đòn thứ mấy trong bài. */
  private turn = 0;
  /** Còn mấy lần nữa trong chuỗi cắn hay chuỗi lao. */
  private combo = 0;
  /** Đã đuổi theo để cắn bao lâu. */
  private chased = 0;
  private lost = 0;
  private called = 0;
  private aimed: Point = { x: 0, y: 0 };
  private dash: { dx: number; dy: number; left: number; struck: boolean; landed: boolean; lane: Omen } | undefined;
  /** Mảnh trăng đang rơi, và còn mấy mảnh chưa rơi. */
  private falling: Zone[] = [];
  private shards = 0;
  private shardWait = 0;
  private readonly canStand: (x: number, y: number) => boolean;

  constructor(design: BossDesign, lair: Point, canStand: (x: number, y: number) => boolean) {
    this.design = design;
    this.name = design.name;
    this.maxHealth = this.health = design.health;
    this.girth = design.girth;
    this.height = design.height;
    this.lair = lair;
    this.canStand = canStand;
    this.x = lair.x;
    this.y = lair.y;
  }

  get down(): boolean {
    return this.health <= 0;
  }

  get threat(): number {
    return this.mood === 'windup' ? this.timer / this.span : 0;
  }

  /** Đang giao đấu. */
  get hostile(): boolean {
    return !this.down && this.mood !== 'sleep' && this.mood !== 'return';
  }

  /** Đang nằm ngủ ở chỗ của mình. */
  get asleep(): boolean {
    return this.mood === 'sleep';
  }

  get lunging(): boolean {
    return this.dash !== undefined || this.striking > 0;
  }

  /** Mọi vùng sắp trúng đòn. */
  get zones(): readonly Zone[] {
    const own = this.zone;
    return own ? [own, ...this.falling] : this.falling;
  }

  /** Vùng của đòn đang lấy đà, hoặc đường đang lao. */
  private get zone(): Zone | undefined {
    if (this.dash) return { omen: this.dash.lane, left: 0 };
    if (this.mood !== 'windup') return undefined;
    const omen = this.reachOf();
    return omen && { omen, left: this.threat };
  }

  private reachOf(): Omen | undefined {
    const { x, y } = this.aimed;
    if (this.move === 'bite') return { kind: 'ring', x, y, radius: BITE_RADIUS };
    if (this.move === 'nova') return { kind: 'ring', x: this.x, y: this.y, radius: NOVA_RADIUS };
    if (this.move === 'charge') return { kind: 'lane', x: this.x, y: this.y, dx: x - this.x, dy: y - this.y, width: CHARGE_WIDTH };
    return undefined;
  }

  private get phase(): 0 | 1 {
    return this.enraged ? 1 : 0;
  }

  private get speed(): number {
    return this.design.speed * (this.enraged ? ENRAGED_PACE : 1);
  }

  hurt(amount: number): number {
    if (this.down) return 0;
    this.health = Math.max(0, this.health - amount);
    if (this.down) {
      this.halt();
      this.signs.push({ kind: 'blast', x: this.x, y: this.y });
    } else if (this.mood === 'sleep') this.wake();
    return amount;
  }

  /** Dây leo chỉ giữ chân được một lúc ngắn, và không ngăn nó ra đòn. */
  bind(seconds: number): void {
    this.bound = Math.max(this.bound, seconds * BIND_SHARE);
  }

  onLanding(landing: Landing): void {
    if (this.dash) this.dash.landed = landing !== 'dodged';
  }

  update(seconds: number, foe: Foe): Blow | undefined {
    this.moving = false;
    if (this.down) {
      this.fallen += seconds;
      return undefined;
    }
    this.alarm = Math.max(0, this.alarm - seconds);
    this.bound = Math.max(0, this.bound - seconds);
    this.striking = Math.max(0, this.striking - seconds);
    this.pack = this.pack.filter((wolf) => wolf.fallen < 2);

    const seen = foe.lure ? 1 : foe.aloft ? 0 : foe.stealth;
    const prey: Point = foe.lure ?? foe;
    if (this.mood === 'sleep') {
      if (apart(this, prey) <= this.design.sight * seen) this.wake();
      return undefined;
    }
    if (this.mood === 'return') {
      this.goHome(seconds);
      return undefined;
    }
    this.lost = seen ? 0 : this.lost + seconds;
    if (this.lost > PATIENCE || apart(foe, this.lair) > this.design.arena) {
      this.halt();
      this.mood = 'return';
      return undefined;
    }

    // Mảnh trăng rơi theo nhịp riêng, kể cả khi nó đang choáng hay ra đòn khác.
    let damage = this.dropShards(seconds, foe);
    if (this.dazed > 0) this.dazed = Math.max(0, this.dazed - seconds);
    else damage += this.act(seconds, foe, prey);
    return damage ? { damage } : undefined;
  }

  /** Trả về sát thương vừa gây ra. */
  private act(seconds: number, foe: Foe, prey: Point): number {
    switch (this.mood) {
      case 'dash':
        return this.rush(seconds, foe);
      case 'windup':
        this.timer -= seconds;
        if (this.move === 'charge' && this.timer > CHARGE_LOCK) this.aimCharge(prey);
        return this.timer > 0 ? 0 : this.release(foe, prey);
      default:
        this.rest -= seconds;
        this.hunt(seconds, prey);
        return 0;
    }
  }

  /** Chọn đòn kế tiếp trong bài; cắn thì phải tới gần đã. */
  private hunt(seconds: number, prey: Point): void {
    if (!this.enraged && this.health <= this.maxHealth / 2) return this.prepare('nova', prey);
    const pattern = PATTERNS[this.phase];
    const next = pattern[this.turn % pattern.length];
    const side = this.x < prey.x ? -1 : 1;
    const spot = { x: prey.x + side * BITE_AHEAD, y: prey.y };
    const near = apart(this, spot) < 8;
    // Lúc nghỉ vẫn lừ lừ bước tới, nhưng chậm.
    if (!near) this.stepTo(spot, this.speed * (this.rest > 0 ? 0.5 : 1) * seconds);
    this.facingLeft = prey.x < this.x;
    if (this.rest > 0) return;
    if (next === 'howl' && this.pack.filter((w) => !w.down).length > 1) {
      this.turn++;
      return;
    }
    if (next === 'bite' && !near) {
      this.chased += seconds;
      if (this.chased < CHASE_SECONDS) return;
      this.turn++;
      this.chased = 0;
      return;
    }
    this.chased = 0;
    this.turn++;
    this.combo = next === 'charge' ? CHARGES[this.phase] - 1 : next === 'bite' ? this.phase : 0;
    this.prepare(next, prey);
  }

  private prepare(move: Move, prey: Point, seconds = WINDUP[move]): void {
    this.mood = 'windup';
    this.move = move;
    this.timer = this.span = seconds;
    this.facingLeft = prey.x < this.x;
    if (move === 'charge') this.aimCharge(prey);
    // Cắn vào ngay trước mõm, không ngắm theo người.
    else this.aimed = { x: this.x + (this.facingLeft ? -BITE_AHEAD : BITE_AHEAD), y: this.y };
  }

  private aimCharge(prey: Point): void {
    const away = apart(this, prey) || 1;
    this.aimed = { x: this.x + ((prey.x - this.x) / away) * CHARGE_LENGTH, y: this.y + ((prey.y - this.y) / away) * CHARGE_LENGTH };
    this.facingLeft = prey.x < this.x;
  }

  /** Hết quãng lấy đà: đòn tới. */
  private release(foe: Foe, prey: Point): number {
    const { move } = this;
    const omen = this.reachOf();
    this.mood = 'fight';
    this.rest = REST[move][this.phase];
    this.striking = FOLLOW_THROUGH;
    switch (move) {
      case 'charge': {
        const length = apart(this, this.aimed) || 1;
        this.mood = 'dash';
        this.dash = { dx: (this.aimed.x - this.x) / length, dy: (this.aimed.y - this.y) / length, left: length, struck: false, landed: false, lane: omen! };
        return 0;
      }
      case 'howl':
        this.striking = 0;
        this.signs.push({ kind: 'howl', x: this.x, y: this.y });
        this.callPack(prey);
        return 0;
      case 'moon':
        this.striking = 0;
        this.signs.push({ kind: 'howl', x: this.x, y: this.y });
        this.shards = SHARDS;
        this.shardWait = 0;
        return 0;
      case 'nova':
        this.enraged = true;
        this.turn = 0;
        this.signs.push({ kind: 'nova', x: this.x, y: this.y });
        return this.catches(omen, foe) ? this.design.damage * POWER.nova : 0;
      case 'bite':
        if (this.combo) {
          this.combo--;
          this.prepare('bite', prey, SECOND_BITE);
          this.striking = 0;
        }
        return this.catches(omen, foe) ? this.design.damage * POWER.bite : 0;
    }
  }

  private catches(omen: Omen | undefined, foe: Foe): boolean {
    return omen !== undefined && !foe.aloft && covers(omen, foe);
  }

  /** Đang lao: chạm người thì trúng một lần. Lần lao cuối mà hụt thì choáng. */
  private rush(seconds: number, foe: Foe): number {
    const { dash } = this;
    if (!dash) {
      this.mood = 'fight';
      return 0;
    }
    let move = Math.min(dash.left, CHARGE_SPEED * seconds);
    let damage = 0;
    let crashed = false;
    while (move > 0.01 && !crashed) {
      const step = Math.min(3, move);
      move -= step;
      dash.left -= step;
      const [x, y] = [this.x + dash.dx * step, this.y + dash.dy * step];
      if (!this.canStand(x, y)) crashed = true;
      else {
        this.x = x;
        this.y = y;
        this.travelled += step;
        this.moving = true;
      }
      if (!dash.struck && apart(this, foe) <= CHARGE_WIDTH && this.catches(dash.lane, foe)) {
        dash.struck = true;
        damage = this.design.damage * POWER.charge;
      }
    }
    if (dash.left > 0.01 && !crashed) return damage;
    // Trúng ngay ở bước cuối thì chưa biết người có đỡ hay né, cứ coi như trúng.
    const missed = !dash.landed && !damage;
    this.dash = undefined;
    this.striking = FOLLOW_THROUGH;
    this.mood = 'fight';
    this.signs.push({ kind: 'dust', x: this.x, y: this.y });
    if (crashed) {
      this.combo = 0;
      this.dazed = CRASH_DAZE;
    } else if (this.combo) {
      this.combo--;
      this.prepare('charge', foe.lure ?? foe, NEXT_CHARGE);
    } else if (missed) this.dazed = MISS_DAZE;
    return damage;
  }

  /** Mảnh trăng rơi xuống đúng chỗ người đang đứng lúc nó hiện ra. */
  private dropShards(seconds: number, foe: Foe): number {
    if (this.shards) {
      this.shardWait -= seconds;
      if (this.shardWait <= 0) {
        this.shards--;
        this.shardWait += SHARD_EVERY;
        const { x, y } = foe.lure ?? foe;
        this.falling.push({ omen: { kind: 'ring', x, y, radius: SHARD_RADIUS }, left: 1, falls: true });
      }
    }
    let damage = 0;
    for (const zone of this.falling) {
      zone.left -= seconds / SHARD_SPAN;
      if (zone.left > 0) continue;
      this.signs.push({ kind: 'shard', x: zone.omen.x, y: zone.omen.y });
      if (this.catches(zone.omen, foe)) damage += this.design.damage * POWER.moon;
    }
    this.falling = this.falling.filter((zone) => zone.left > 0);
    return damage;
  }

  /** Sói chạy ra từ quanh chỗ người đứng. */
  private callPack(prey: Point): void {
    const wolf = SPECIES.find((s) => s.id === 'wolf')!;
    const count = PACK[this.phase];
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + 0.6 + this.called;
      const spot = { x: prey.x + Math.cos(angle) * PACK_RING, y: prey.y + Math.sin(angle) * PACK_RING * 0.8 };
      const at = this.canStand(spot.x, spot.y) ? spot : { x: this.x, y: this.y };
      this.pack.push(new Beast(wolf, `${this.design.id}~${this.called++}`, at, i === 0 ? -1 : i === 1 ? 1 : 0, this.canStand));
      this.signs.push({ kind: 'dust', ...at });
    }
  }

  private wake(): void {
    this.alarm = ALARM_SECONDS;
    this.lost = 0;
    this.turn = 0;
    // Tru một tiếng rồi mới đánh, để người lỡ bước còn kịp lui.
    this.combo = 0;
    this.mood = 'windup';
    this.move = 'howl';
    this.timer = this.span = WINDUP.howl;
  }

  /** Dừng mọi việc đang làm; sói gọi tới tan đi. */
  private halt(): void {
    for (const wolf of this.pack) if (!wolf.down) this.signs.push({ kind: 'dust', x: wolf.x, y: wolf.y });
    this.pack = [];
    this.falling = [];
    this.shards = 0;
    this.dash = undefined;
    this.combo = this.chased = this.lost = this.rest = this.dazed = this.striking = 0;
  }

  /** Về chỗ nằm, vừa đi vừa hồi máu; xong thì coi như chưa có gì xảy ra. */
  private goHome(seconds: number): void {
    this.enraged = false;
    this.health = Math.min(this.maxHealth, this.health + this.maxHealth * HEALING * seconds);
    const before = apart(this, this.lair);
    this.stepTo(this.lair, this.design.speed * 1.5 * seconds);
    // Kẹt giữa đường thì nằm lại đó.
    if (this.health >= this.maxHealth && (apart(this, this.lair) < 4 || before - apart(this, this.lair) < 0.01)) this.mood = 'sleep';
  }

  private stepTo(to: Point, length: number): void {
    if (this.bound) return;
    let left = Math.min(length, apart(this, to));
    while (left > 0.01) {
      const step = Math.min(left, 3);
      left -= step;
      const distance = apart(this, to);
      if (distance < 0.01) return;
      const [dx, dy] = [((to.x - this.x) / distance) * step, ((to.y - this.y) / distance) * step];
      const way = [[dx, dy], [Math.sign(dx) * step, 0], [0, Math.sign(dy) * step]].find(([sx, sy]) => (sx || sy) && this.canStand(this.x + sx, this.y + sy));
      if (!way) return;
      this.x += way[0];
      this.y += way[1];
      if (Math.abs(dx) > 0.2 * step) this.facingLeft = dx < 0;
      this.travelled += step;
      this.moving = true;
    }
  }
}

/** Người chơi gần hơn chừng này thì boss có mặt; xa hơn FAR thì cất đi. */
const NEAR = 1200;
const FAR = 1500;
/** Sống lại thì không hiện ra ngay trước mặt. */
const UNSEEN = 260;
const CORPSE_SECONDS = 2;

/** Chỗ nằm của các boss trên bản đồ. */
export class Dens {
  /** Những con đang có mặt. */
  readonly bosses: Boss[] = [];
  private readonly homes: { design: BossDesign; at: Point }[];
  private readonly canStand: (x: number, y: number) => boolean;
  private readonly won: Trophies;

  /** won là sổ chiến tích của người chơi, dùng chung chứ không chép lại. */
  constructor(homes: { design: BossDesign; at: Point }[], canStand: (x: number, y: number) => boolean, won: Trophies) {
    this.homes = homes;
    this.canStand = canStand;
    this.won = won;
  }

  /** Mọi thứ đánh được: boss và sói nó gọi tới. */
  get targets(): (Boss | Beast)[] {
    return this.bosses.flatMap((b) => [b, ...b.pack]);
  }

  /** Con đang giao đấu, để hiện thanh máu. */
  get fighting(): Boss | undefined {
    return this.bosses.find((b) => b.hostile);
  }

  /** Thêm bớt theo chỗ đứng; trả về những con vừa bị hạ. */
  update(eyes: Point[], day: number, reach = 0): Boss[] {
    const near = Math.max(NEAR, reach + 100);
    const away = (p: Point) => Math.min(...eyes.map((e) => apart(e, p)));
    const felled = this.bosses.filter((b) => b.down && !b.counted);
    for (const b of felled) b.counted = true;
    for (let i = this.bosses.length - 1; i >= 0; i--) {
      const b = this.bosses[i];
      if (b.fallen > CORPSE_SECONDS || away(b) > near + FAR - NEAR) this.bosses.splice(i, 1);
    }
    for (const { design, at } of this.homes) {
      if (away(at) > near || away(at) < UNSEEN || this.bosses.some((b) => b.design === design)) continue;
      if (design.id in this.won && day - this.won[design.id] < BOSS_RESPAWN_DAYS) continue;
      this.bosses.push(new Boss(design, at, this.canStand));
    }
    return felled;
  }
}

/** Tìm chỗ nằm của từng boss theo địa danh. */
export function densOf(sites: readonly (Point & { id: string })[]): { design: BossDesign; at: Point }[] {
  return BOSSES.map((design) => {
    const site = sites.find((s) => s.id === design.site);
    if (!site) throw new Error(`Không có địa danh "${design.site}" cho ${design.name}`);
    return { design, at: { x: site.x + design.dx, y: site.y + design.dy } };
  });
}
