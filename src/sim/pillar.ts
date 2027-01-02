/**
 * Thứ đứng yên một chỗ mà đánh vỡ được: trụ trận của Trấn Thành Thạch Khôi, yêu đan của Vạn Thú Yêu Hoàng, và trụ của hai phe trong đại chiến tông môn.
 * Dùng vào việc gì là do con boss hoặc `battle.ts` lo.
 */
import type { Target } from './combat.ts';
import type { Point } from './navigator.ts';

const LOOKS = {
  pillar: { name: 'Trụ trận', height: 40 }, pearl: { name: 'Yêu đan', height: 34 },
  'sect-pillar': { name: 'Trụ hộ sơn', height: 40 }, 'cult-pillar': { name: 'Trụ huyết trận', height: 40 },
};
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
  /** Trụ của phe mình thì người chơi không đánh. */
  readonly peaceful: boolean;

  constructor({ x, y }: Point, health: number, kind: PillarKind = 'pillar') {
    this.kind = kind;
    this.peaceful = kind === 'sect-pillar';
    this.name = LOOKS[kind].name;
    this.height = LOOKS[kind].height;
    this.x = x;
    this.y = y;
    this.maxHealth = this.health = health;
  }

  get down(): boolean {
    return this.health <= 0;
  }

  get hostile(): boolean {
    return !this.peaceful;
  }

  get lunging(): boolean {
    return this.charge > 0;
  }

  /** Trụ trong đại chiến bền gấp mấy lần một người khi bị người trong trận đánh. */
  sturdy = 3;

  /** Trúng đòn của người trong trận. */
  wound(share: number): void {
    this.health = Math.max(0, this.health - (this.maxHealth * share) / this.sturdy);
    this.charge = 0.15;
  }

  hurt(amount: number): number {
    if (this.down || this.peaceful) return 0;
    this.health = Math.max(0, this.health - amount);
    return amount;
  }

  update(seconds: number): undefined {
    if (this.down) this.fallen += seconds;
    else this.charge = Math.max(0, this.charge - seconds);
  }
}
