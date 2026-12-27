/** Cọc gỗ xoay để tập võ: ăn đủ đòn thì tay cọc quay lại đánh, có báo trước để kịp đỡ. */
import type { Blow, Foe, Target } from './combat.ts';
import type { Point } from './navigator.ts';

const HEALTH = 60;
/** Cứ chừng này đòn thì đánh trả một lần. */
const HITS_PER_SWING = 3;
const WINDUP_SECONDS = 0.8;
const SWING_DAMAGE = 12;
const SWING_RANGE = 32;
/** Bao lâu không bị đánh thì tự hồi, và gục bao lâu thì dựng dậy. */
const REST_SECONDS = 4;
const DOWN_SECONDS = 4;

export class TrainingDummy implements Target {
  readonly name = 'Cọc gỗ tập võ';
  readonly lethal = false;
  readonly girth = 0;
  readonly height = 17;
  readonly alarm = 0;
  readonly bound = 0;
  readonly maxHealth = HEALTH;
  readonly x: number;
  readonly y: number;
  health = HEALTH;
  /** Số giây còn lại trước khi tay cọc quật; 0 là không vung. */
  windup = 0;

  private hits = 0;
  private sinceHit = 0;

  constructor(at: Point) {
    this.x = at.x;
    this.y = at.y;
  }

  get down(): boolean {
    return this.health <= 0;
  }

  get threat(): number {
    return this.windup / WINDUP_SECONDS;
  }

  hurt(amount: number): number {
    if (this.down) return 0;
    this.health = Math.max(0, this.health - amount);
    this.sinceHit = 0;
    if (this.down) this.windup = 0;
    else if (!this.windup && ++this.hits >= HITS_PER_SWING) {
      this.hits = 0;
      this.windup = WINDUP_SECONDS;
    }
    return amount;
  }

  update(seconds: number, foe: Foe): Blow | undefined {
    this.sinceHit += seconds;
    if (this.sinceHit >= (this.down ? DOWN_SECONDS : REST_SECONDS)) {
      this.health = HEALTH;
      this.hits = 0;
    }
    if (!this.windup) return undefined;
    this.windup = Math.max(0, this.windup - seconds);
    return !this.windup && Math.hypot(foe.x - this.x, foe.y - this.y) <= SWING_RANGE ? { damage: SWING_DAMAGE } : undefined;
  }
}
