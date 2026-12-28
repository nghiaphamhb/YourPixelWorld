/** Trụ trận của Trấn Thành Thạch Khôi: đứng yên một chỗ, đánh vỡ được. Bao giờ bắn tia, bắn vào đâu là do con boss lo. */
import type { Target } from './combat.ts';
import type { Point } from './navigator.ts';

export class Pillar implements Target {
  readonly name = 'Trụ trận';
  readonly maxHealth: number;
  /** Không tự giáng đòn, và cũng không bị thu vào hồ lô. */
  readonly lethal = false;
  readonly girth = 9;
  readonly height = 40;
  readonly threat = 0;
  readonly alarm = 0;
  readonly bound = 0;
  readonly x: number;
  readonly y: number;
  health: number;
  /** Số giây còn sáng lên để bắn. */
  charge = 0;
  fallen = 0;
  // Những thứ chỉ để vẽ chung với yêu thú.
  readonly facingLeft = false;
  readonly moving = false;
  readonly travelled = 0;
  readonly hostile = true;

  constructor({ x, y }: Point, health: number) {
    this.x = x;
    this.y = y;
    this.maxHealth = this.health = health;
  }

  get down(): boolean {
    return this.health <= 0;
  }

  get lunging(): boolean {
    return this.charge > 0;
  }

  hurt(amount: number): number {
    if (this.down) return 0;
    this.health = Math.max(0, this.health - amount);
    return amount;
  }

  update(seconds: number): undefined {
    if (this.down) this.fallen += seconds;
    else this.charge = Math.max(0, this.charge - seconds);
  }
}
