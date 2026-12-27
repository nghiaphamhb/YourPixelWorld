/** Một con yêu thú: lảng vảng quanh tổ, thấy người thì đuổi, ra đòn có báo trước, bỏ cuộc thì về tổ. */
import type { Blow, Foe, Target } from './combat.ts';
import type { Point } from './navigator.ts';
import type { Species } from './species.ts';
import { hash2 } from '../world/noise.ts';

type Mood = 'roam' | 'chase' | 'windup' | 'flee' | 'return';

/** Đuổi xa tổ quá chừng này thì thôi. */
const LEASH = 420;
/** Người ra xa quá mấy lần tầm nhìn thì mất dấu. */
const LOSE_FACTOR = 2;
const ROAM_RADIUS = 60;
const ROAM_PACE = 0.35;
const FLEE_SECONDS = 5;
const FLEE_HEALTH = 0.25;
/** Lúc chạy trốn thì đã bị thương nên chậm hơn người. */
const FLEE_PACE = 0.72;
const RETURN_SECONDS = 12;
const RETURN_HEALING = 0.15;
/** Lệch hàng dọc không quá chừng này thì mới ra đòn, để người chơi cũng với tới nó. */
const LEVEL = 6;
/** Đòn vẫn trúng nếu người chỉ lùi thêm chừng này. */
const LUNGE = 6;
const ALARM_SECONDS = 0.9;

const apart = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

export class Beast implements Target {
  readonly species: Species;
  /** Mã của tổ, để nhớ con nào đã bị hạ. */
  readonly key: string;
  readonly lethal = true;
  x: number;
  y: number;
  health: number;
  facingLeft = false;
  moving = false;
  travelled = 0;
  /** Số giây còn hiện dấu vừa phát hiện ra người. */
  alarm = 0;
  /** Số giây còn bị trói chân. */
  bound = 0;
  /** Số giây còn choáng vì bị xô hay bị hút: không đi, không đánh được. */
  private dazed = 0;
  /** Số giây đã nằm xuống. */
  fallen = 0;

  private mood: Mood = 'roam';
  /** Số giây còn lại của việc đang làm. */
  private timer = 0;
  private rest = 0;
  private turns = 0;
  private hasFled = false;
  private goal: Point;
  private readonly lair: Point;
  /** Đi đôi thì mỗi con giữ một bên: -1 là bên trái người, 1 là bên phải, 0 là bên nào gần. */
  private readonly side: number;
  private readonly canStand: (x: number, y: number) => boolean;

  constructor(species: Species, key: string, lair: Point, side: number, canStand: (x: number, y: number) => boolean) {
    this.species = species;
    this.key = key;
    this.lair = lair;
    this.side = side;
    this.canStand = canStand;
    this.x = lair.x;
    this.y = lair.y;
    this.goal = lair;
    this.health = species.health;
  }

  get name(): string {
    return this.species.name;
  }

  get maxHealth(): number {
    return this.species.health;
  }

  get girth(): number {
    return this.species.girth;
  }

  get height(): number {
    return this.species.height;
  }

  get down(): boolean {
    return this.health <= 0;
  }

  /** Phần thời gian báo trước còn lại, từ 1 về 0; 0 là không ra đòn. */
  get threat(): number {
    return this.mood === 'windup' ? this.timer / this.species.windup : 0;
  }

  /** Đang bám theo hoặc đánh người. */
  get hostile(): boolean {
    return !this.down && (this.mood === 'chase' || this.mood === 'windup');
  }

  hurt(amount: number): void {
    if (this.down) return;
    this.health = Math.max(0, this.health - amount);
    if (this.down) {
      this.mood = 'roam';
      this.moving = false;
      return;
    }
    if (this.species.timid && !this.hasFled && this.health < this.maxHealth * FLEE_HEALTH) {
      this.hasFled = true;
      this.mood = 'flee';
      this.timer = FLEE_SECONDS;
    } else if (this.mood === 'roam' || this.mood === 'return') {
      this.startChase();
    }
  }

  bind(seconds: number): void {
    this.bound = Math.max(this.bound, seconds);
  }

  shove(dx: number, dy: number, daze: number): void {
    if (this.down) return;
    this.dazed = Math.max(this.dazed, daze);
    if (this.mood === 'windup') this.mood = 'chase';
    const steps = Math.ceil(Math.hypot(dx, dy) / 3);
    for (let i = 0; i < steps; i++) if (!this.slide(dx / steps, dy / steps)) return;
  }

  update(seconds: number, foe: Foe): Blow | undefined {
    this.moving = false;
    if (this.down) {
      this.fallen += seconds;
      return undefined;
    }
    this.alarm = Math.max(0, this.alarm - seconds);
    this.bound = Math.max(0, this.bound - seconds);
    this.rest = Math.max(0, this.rest - seconds);
    if (this.dazed > 0) {
      this.dazed = Math.max(0, this.dazed - seconds);
      return undefined;
    }
    const { species } = this;
    const prey: Point = foe.lure ?? foe;
    const distance = apart(this, prey);
    const stealth = foe.lure ? 1 : foe.aloft && !species.sky ? 0 : foe.stealth;

    switch (this.mood) {
      case 'roam':
        if (distance <= species.sight * stealth) this.startChase();
        else this.roam(seconds);
        return undefined;
      case 'chase':
        if (distance > species.sight * LOSE_FACTOR * stealth || apart(this, this.lair) > LEASH) {
          this.mood = 'return';
          this.timer = RETURN_SECONDS;
          return undefined;
        }
        this.approach(prey, seconds);
        return undefined;
      case 'windup':
        // Con mồi vừa giả chết thì thôi không đánh nữa.
        if (!stealth) {
          this.mood = 'return';
          this.timer = RETURN_SECONDS;
          return undefined;
        }
        this.timer -= seconds;
        if (this.timer > 0) return undefined;
        this.mood = 'chase';
        this.rest = species.rest;
        // Mồi nhử chịu đòn thay; người đã ra khỏi tầm thì đòn hụt.
        if (foe.lure || distance > species.reach + LUNGE) return undefined;
        return { damage: species.damage, venom: species.venom, sky: species.sky, frost: species.frost };
      case 'flee':
        this.timer -= seconds;
        if (this.timer <= 0) {
          this.mood = 'return';
          this.timer = RETURN_SECONDS;
        } else {
          const away = distance || 1;
          this.stepTo({ x: this.x + ((this.x - foe.x) / away) * 50, y: this.y + ((this.y - foe.y) / away) * 50 }, species.speed * FLEE_PACE * seconds);
        }
        return undefined;
      case 'return':
        this.timer -= seconds;
        this.health = Math.min(this.maxHealth, this.health + this.maxHealth * RETURN_HEALING * seconds);
        this.stepTo(this.lair, species.speed * 0.8 * seconds);
        if (this.timer <= 0 || apart(this, this.lair) < 20) {
          this.mood = 'roam';
          this.timer = 0;
          this.hasFled = false;
        }
        return undefined;
    }
  }

  private startChase(): void {
    this.mood = 'chase';
    this.alarm = ALARM_SECONDS;
  }

  /** Tới đứng ngang hàng cạnh người, đúng bên của mình, rồi lấy đà ra đòn. */
  private approach(prey: Point, seconds: number): void {
    const { species } = this;
    const nearSide = this.x < prey.x ? -1 : 1;
    const side = this.side || nearSide;
    const inReach = () => Math.abs(prey.x - this.x) <= species.reach && Math.abs(prey.y - this.y) <= LEVEL;
    if (!inReach() || side !== nearSide) this.stepTo({ x: prey.x + side * (species.reach - 5), y: prey.y }, species.speed * seconds);
    this.facingLeft = prey.x < this.x;
    // Bị vướng không sang được bên kia thì đánh từ bên này.
    if (this.rest || !inReach() || (side !== nearSide && this.moving)) return;
    this.mood = 'windup';
    this.timer = species.windup;
  }

  /** Đi vài bước quanh tổ rồi đứng nghỉ. */
  private roam(seconds: number): void {
    this.timer -= seconds;
    if (this.timer <= 0) {
      const pick = (salt: number) => hash2(Math.floor(this.lair.x), Math.floor(this.lair.y) + this.turns, salt);
      this.turns++;
      this.timer = 2 + pick(51) * 4;
      const angle = pick(52) * Math.PI * 2;
      const reach = pick(53) * ROAM_RADIUS;
      this.goal = { x: this.lair.x + Math.cos(angle) * reach, y: this.lair.y + Math.sin(angle) * reach };
    }
    if (apart(this, this.goal) > 3) this.stepTo(this.goal, this.species.speed * ROAM_PACE * seconds);
  }

  /** Dời một bước ngắn, vướng thì trượt theo một trục. Trả về false nếu kẹt hẳn. */
  private slide(dx: number, dy: number): boolean {
    const step = Math.hypot(dx, dy);
    const way = [[dx, dy], [Math.sign(dx) * step, 0], [0, Math.sign(dy) * step]].find(([sx, sy]) => (sx || sy) && this.canStand(this.x + sx, this.y + sy));
    if (!way) return false;
    this.x += way[0];
    this.y += way[1];
    return true;
  }

  /** Đi thẳng về phía to, vướng thì trượt theo một trục. */
  private stepTo(to: Point, length: number): void {
    if (this.bound) return;
    let left = Math.min(length, apart(this, to));
    while (left > 0.01) {
      const step = Math.min(left, 3);
      left -= step;
      const distance = apart(this, to);
      if (distance < 0.01) return;
      const dx = ((to.x - this.x) / distance) * step;
      const dy = ((to.y - this.y) / distance) * step;
      if (!this.slide(dx, dy)) return;
      if (Math.abs(dx) > 0.2 * step) this.facingLeft = dx < 0;
      this.travelled += step;
      this.moving = true;
    }
  }
}
