/**
 * Khung chung của mọi boss: nằm một chỗ cố định, đánh theo bài, đòn nào cũng báo vùng trúng trên mặt đất.
 * Còn nửa máu thì sang giai đoạn hai; riêng con cuối có ba giai đoạn. Người ra khỏi vòng đấu thì nó về chỗ và hồi đầy máu.
 * Mỗi con một lớp riêng viết bài đánh của nó (`wolfKing.ts`, `toadKing.ts`, `apeKing.ts`, `stoneKing.ts`, `voidBeast.ts`, `beastEmperor.ts`).
 */
import type { Beast } from './beast.ts';
import type { ElementId } from './beastSouls.ts';
import type { BossDesign } from './bosses.ts';
import type { Blow, Effect, Foe, Landing, Omen, Pool, Target, Zone } from './combat.ts';
import { stageById, STAGES } from './cultivation.ts';
import type { Point } from './navigator.ts';
import type { Pillar } from './pillar.ts';

/** act là đang làm dở đòn: lao, bay lên. */
type Mood = 'sleep' | 'fight' | 'windup' | 'act' | 'return';
/** Một số cho từng giai đoạn. */
export type Phase = [number, number];

const ENRAGED_PACE = 1.15;
/** Vấp dây leo thì vùng ra sau chừng này phần thời gian thường. */
const BIND_SHARE = 0.35;
/** Mất dấu người chừng này giây thì bỏ cuộc. */
const PATIENCE = 1.5;
const HEALING = 0.25;
const ALARM_SECONDS = 0.9;
/** Dáng ra đòn giữ lại chừng này giây. */
export const FOLLOW_THROUGH = 0.35;
/** Đứng trong vũng độc thì cứ chừng này giây lại dính một lần. */
const POOL_BEAT = 0.5;
const POOL_POWER = 0.15;
const POOL_VENOM = 2;
/** Chân chạm vào khe nứt trong chừng này thì lọt qua khe kia. */
const RIFT_RADIUS = 12;
/** Viền của vòng lửa dày chừng này. */
const WAVE_WIDTH = 14;

export const apart = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

/** Một chỗ có nằm trong vùng trúng đòn không. */
export function covers(omen: Omen, p: Point): boolean {
  if (omen.kind !== 'lane') {
    const away = Math.hypot(p.x - omen.x, (p.y - omen.y) / 0.8);
    return away <= omen.radius && (omen.kind === 'ring' || away >= omen.radius - omen.width);
  }
  const length = Math.hypot(omen.dx, omen.dy) || 1;
  const [ux, uy] = [omen.dx / length, omen.dy / length];
  const along = (p.x - omen.x) * ux + (p.y - omen.y) * uy;
  return along >= 0 && along <= length && Math.abs((p.y - omen.y) * ux - (p.x - omen.x) * uy) <= omen.width;
}

/** Thứ sắp giáng xuống một chỗ, và nó đánh mạnh tới đâu so với một đòn thường. */
interface Falling extends Zone {
  span: number;
  power: number;
  /** Trụ bắn ra nó; trụ vỡ trước thì thôi. */
  from?: Pillar;
}

/** Khe nứt hư không, còn mở left giây; bước vào thì ra ở khe cùng cặp. */
export interface Rift extends Point {
  left: number;
  /** Cặp thứ mấy, để tô cùng màu. */
  pair: number;
  twin?: Rift;
}

/** Vòng lửa đang lan ra trên mặt đất; mỗi vòng chỉ chạm người một lần, đúng lúc mép ngoài quét tới. */
interface Wave extends Zone {
  omen: Extract<Omen, { kind: 'wave' }>;
  reach: number;
  speed: number;
  power: number;
  passed: boolean;
}

export abstract class Boss<Move extends string = string> implements Target {
  readonly design: BossDesign;
  readonly name: string;
  readonly maxHealth: number;
  readonly girth: number;
  readonly height: number;
  readonly lethal = true;
  readonly mighty = true;
  readonly rank: number;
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
  /** Lũ gọi tới; không rơi đồ, tan đi khi boss gục hay bỏ cuộc. */
  pack: Beast[] = [];
  /** Trụ trận dựng quanh bãi; vỡ rồi thì còn nằm lại một lúc. */
  pillars: Pillar[] = [];
  /** Khe nứt đang mở trên sân. */
  rifts: Rift[] = [];
  /** Vũng độc còn đọng trên đất. */
  pools: Pool[] = [];
  /** Chân cách đất bao nhiêu pixel, và cao nhất tới đâu. */
  lift = 0;
  readonly headroom: number = 0;

  protected mood: Mood = 'sleep';
  protected move!: Move;
  protected timer = 0;
  private span = 1;
  protected rest = 0;
  protected striking = 0;
  /** Đang tới đòn thứ mấy trong bài. */
  protected turn = 0;
  private lost = 0;
  private falling: Falling[] = [];
  private waves: Wave[] = [];
  private soak = 0;
  /** Người đang đứng trên một khe nứt; phải bước ra rồi vào lại mới lọt qua lần nữa. */
  private crossing = false;
  protected readonly canStand: (x: number, y: number) => boolean;

  constructor(design: BossDesign, lair: Point, canStand: (x: number, y: number) => boolean) {
    this.design = design;
    this.name = design.name;
    this.rank = STAGES.indexOf(stageById(design.stage));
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

  get element(): ElementId {
    return this.design.element;
  }

  /** Đang giao đấu. */
  get hostile(): boolean {
    return !this.down && this.mood !== 'sleep' && this.mood !== 'return';
  }

  /** Đang nằm ngủ ở chỗ của mình. */
  get asleep(): boolean {
    return this.mood === 'sleep';
  }

  /** Không có mặt trên sân, chẳng ai đánh tới. */
  get hidden(): boolean {
    return false;
  }

  get lunging(): boolean {
    return this.striking > 0;
  }

  /** Mọi vùng sắp trúng đòn. */
  get zones(): readonly Zone[] {
    const omen = this.mood === 'windup' || this.mood === 'act' ? this.aim : undefined;
    return [...(omen ? [{ omen, left: this.wait }] : []), ...this.falling, ...this.waves];
  }

  /** Những trụ còn đứng che cho nó; có thì không đánh nó được. */
  get ward(): readonly Point[] | undefined {
    return undefined;
  }

  /** Màu tàn lửa bốc quanh người khi đã nổi giận. */
  get aura(): readonly [string, string] | undefined {
    return this.enraged && !this.down ? this.design.aura : undefined;
  }

  /** Màu trời lúc nó nổi giận. */
  get gloom(): readonly [number, number, number] {
    return this.design.gloom;
  }

  /** Mốc máu sang giai đoạn sau, để đánh dấu trên thanh máu. */
  get turns(): readonly number[] {
    return this.design.turns ?? [1 / 2];
  }

  /** Màu lửa của vòng lửa nó cho lan ra. */
  get flame(): BossDesign['flame'] {
    return this.design.flame;
  }

  /** Còn bao nhiêu phần thời gian trước khi đòn giáng xuống. */
  protected get wait(): number {
    return this.threat;
  }

  protected get phase(): 0 | 1 {
    return this.enraged ? 1 : 0;
  }

  protected get speed(): number {
    return this.design.speed * (this.enraged ? ENRAGED_PACE : 1);
  }

  /** Vùng của đòn đang lấy đà hay đang làm dở. */
  protected abstract get aim(): Omen | undefined;
  /** Bị đánh thức: ra dấu trước rồi mới đánh. */
  protected abstract rouse(): void;
  /** Đang rảnh: bước tới, chọn đòn kế tiếp. */
  protected abstract hunt(seconds: number, prey: Point): void;
  /** Hết quãng lấy đà. Trả về sát thương vừa gây ra, hoặc cả đòn. */
  protected abstract release(foe: Foe, prey: Point): number | Blow;
  /** Làm tiếp đòn đang dở. */
  protected abstract act(seconds: number, foe: Foe): number;
  /** Lấy đà mà vẫn ngắm theo người. */
  protected follow(_prey: Point): void {}
  /** Việc chạy theo nhịp riêng, kể cả khi nó đang choáng hay ra đòn khác. */
  protected tick(_seconds: number, _prey: Point): void {}
  /** Một thứ vừa giáng xuống vùng đã báo. */
  protected touchDown(_omen: Omen): void {}
  /** Một vòng lửa vừa quét tới chỗ người; nhảy qua được hay không thì `onLanding` mới biết. */
  protected sweepOver(): void {}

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

  onLanding(_landing: Landing): void {}

  update(seconds: number, foe: Foe): Blow | undefined {
    this.moving = false;
    if (this.down) {
      this.fallen += seconds;
      return undefined;
    }
    this.alarm = Math.max(0, this.alarm - seconds);
    this.bound = Math.max(0, this.bound - seconds);
    this.striking = Math.max(0, this.striking - seconds);
    this.pack = this.pack.filter((b) => b.fallen < 2);
    this.pillars = this.pillars.filter((p) => p.fallen < 2);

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

    this.tick(seconds, prey);
    const falls = this.fall(seconds, foe) + this.spread(seconds, foe);
    const soaked = this.steep(seconds, foe);
    const warp = this.cross(seconds, foe);
    let struck: number | Blow = 0;
    if (this.dazed > 0) this.dazed = Math.max(0, this.dazed - seconds);
    else struck = this.advance(seconds, foe, prey);
    const blow: Blow = typeof struck === 'number' ? { damage: struck } : struck;
    const direct = blow.damage + falls;
    if (warp) blow.warp = warp;
    if (!soaked) return direct || warp ? { ...blow, damage: direct } : undefined;
    return { ...blow, damage: direct + this.design.damage * POOL_POWER, venom: POOL_VENOM, seeps: !direct };
  }

  private advance(seconds: number, foe: Foe, prey: Point): number | Blow {
    if (this.mood === 'act') return this.act(seconds, foe);
    if (this.mood === 'windup') {
      this.timer -= seconds;
      this.follow(prey);
      return this.timer > 0 ? 0 : this.release(foe, prey);
    }
    this.rest -= seconds;
    this.hunt(seconds, prey);
    return 0;
  }

  /** Bắt đầu lấy đà cho một đòn. */
  protected begin(move: Move, seconds: number): void {
    this.mood = 'windup';
    this.move = move;
    this.timer = this.span = seconds;
  }

  protected catches(omen: Omen | undefined, foe: Foe): boolean {
    return omen !== undefined && !foe.aloft && covers(omen, foe);
  }

  /** Cho một thứ rơi xuống sau span giây. */
  protected drop(what: NonNullable<Zone['falls']>, { x, y }: Point, radius: number, span: number, power: number): void {
    this.falling.push({ omen: { kind: 'ring', x, y, radius }, left: 1, falls: what, span, power });
  }

  /** Báo trước một vùng, span giây sau mới giáng đòn; không nói falls thì không có gì để thấy ngoài vùng đỏ. */
  protected plant(omen: Omen, span: number, power: number, from?: Pillar, falls?: Zone['falls']): void {
    this.falling.push({ omen, left: 1, span, power, from, falls });
  }

  /** Bỏ mọi vùng đã báo mà chưa giáng, và dập mọi vòng lửa. */
  protected clear(): void {
    this.falling = [];
    this.waves = [];
  }

  private fall(seconds: number, foe: Foe): number {
    let damage = 0;
    this.falling = this.falling.filter((zone) => !zone.from?.down);
    for (const zone of this.falling) {
      zone.left -= seconds / zone.span;
      if (zone.left > 0) continue;
      this.touchDown(zone.omen);
      if (this.catches(zone.omen, foe)) damage += this.design.damage * zone.power;
    }
    this.falling = this.falling.filter((zone) => zone.left > 0);
    return damage;
  }

  /** Cho một vòng lửa lan ra từ dưới chân tới hết tầm reach. passed là người đã chịu cú nện rồi, vòng này không tính với họ nữa. */
  protected send(reach: number, speed: number, power: number, passed: boolean): void {
    const { x, y } = this;
    this.waves.push({ omen: { kind: 'wave', x, y, radius: WAVE_WIDTH, width: WAVE_WIDTH }, left: 1, reach, speed, power, passed });
  }

  private spread(seconds: number, foe: Foe): number {
    let damage = 0;
    for (const wave of this.waves) {
      const step = wave.speed * seconds;
      const omen = { ...wave.omen, radius: wave.omen.radius + step };
      wave.omen = omen;
      wave.left = Math.max(0, 1 - omen.radius / wave.reach);
      // Khung hình chậm thì xét cả quãng vừa lan qua.
      if (wave.passed || !this.catches({ ...omen, width: omen.width + step }, foe)) continue;
      wave.passed = true;
      this.sweepOver();
      damage += this.design.damage * wave.power;
    }
    this.waves = this.waves.filter((wave) => wave.left > 0);
    return damage;
  }

  /** Để lại một vũng độc; nhiều quá most thì vũng cũ nhất khô đi. */
  protected spill({ x, y }: Point, radius: number, seconds: number, most: number): void {
    this.pools.push({ x, y, radius, left: seconds });
    if (this.pools.length > most) this.pools.shift();
  }

  /** Vũng độc khô dần. Trả về true nếu người vừa dính độc. */
  private steep(seconds: number, foe: Foe): boolean {
    for (const pool of this.pools) pool.left -= seconds;
    this.pools = this.pools.filter((pool) => pool.left > 0);
    this.soak = Math.max(0, this.soak - seconds);
    if (this.soak || !this.pools.some((pool) => this.catches({ kind: 'ring', ...pool }, foe))) return false;
    this.soak = POOL_BEAT;
    return true;
  }

  /** Khe nứt khép dần. Trả về chỗ người bị đưa tới nếu vừa bước vào một khe. */
  private cross(seconds: number, foe: Foe): Point | undefined {
    for (const rift of this.rifts) rift.left -= seconds;
    this.rifts = this.rifts.filter((rift) => rift.left > 0);
    const rift = this.rifts.find((r) => this.catches({ kind: 'ring', x: r.x, y: r.y, radius: RIFT_RADIUS }, foe));
    const entered = rift !== undefined && !this.crossing;
    this.crossing = rift !== undefined;
    return entered && rift.twin ? { x: rift.twin.x, y: rift.twin.y } : undefined;
  }

  private wake(): void {
    this.alarm = ALARM_SECONDS;
    this.turn = 0;
    this.rouse();
  }

  /** Dừng mọi việc đang làm; lũ gọi tới tan đi, trụ sụp, vòng lửa tắt, khe nứt khép, vũng độc khô hết. */
  protected halt(): void {
    for (const b of this.pack) if (!b.down) this.signs.push({ kind: 'dust', x: b.x, y: b.y });
    for (const p of this.pillars) if (!p.down) this.signs.push({ kind: 'dust', x: p.x, y: p.y });
    this.pack = [];
    this.pillars = [];
    this.clear();
    this.pools = [];
    this.rifts = [];
    this.crossing = false;
    this.lost = this.rest = this.dazed = this.striking = this.lift = 0;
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

  protected stepTo(to: Point, length: number): void {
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
