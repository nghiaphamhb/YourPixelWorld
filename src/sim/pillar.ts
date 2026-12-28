/** Thứ của boss đứng yên một chỗ mà đánh vỡ được: trụ trận của Trấn Thành Thạch Khôi, yêu đan của Vạn Thú Yêu Hoàng. Dùng vào việc gì là do con boss lo. */
import type { Target } from './combat.ts';
import type { Point } from './navigator.ts';

const LOOKS = { pillar: { name: 'Trụ trận', height: 40 }, pearl: { name: 'Yêu đan', height: 34 } };
export type PillarKind = keyof typeof LOOKS;

export class Pillar implements Target {
  readonly kind: PillarKind;
  readonly name: string;
  readonly maxHealth: number;
  /** Không tự giáng đòn, và cũng không bị thu vào hồ lô. */
  readonly lethal = false;
  readonly girth = 9;
  readonly height: number;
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

  constructor({ x, y }: Point, health: number, kind: PillarKind = 'pillar') {
    this.kind = kind;
    this.name = LOOKS[kind].name;
    this.height = LOOKS[kind].height;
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
