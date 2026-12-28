/**
 * Khoá một mục tiêu: quay mặt về nó, và bước tới vừa tầm kiếm khi được lệnh.
 * Chỉ lo chỗ đứng và hướng; đỡ, né và lúc ra đòn vẫn là việc của người chơi.
 */
import type { Target } from './combat.ts';
import type { Cultivator } from './cultivator.ts';
import type { Point } from './navigator.ts';
import { VISIBLE } from './spiritSense.ts';

/** Tầm với của kiếm về phía trước, và lệch lên xuống tối đa mà vẫn trúng. */
export const REACH = 24;
export const SWEEP = 10;
/** Bấm đánh khi chưa khoá ai thì tự khoá kẻ gần nhất trong tầm này. */
export const SEIZE_RANGE = 80;
/** Bước vào sâu hơn tầm kiếm chừng này, để nó nhích đi một chút vẫn trúng. */
const MARGIN = 6;
/** Mục tiêu dời quá chừng này thì tìm đường lại, nhưng không dày hơn chừng này giây một lần. */
const DRIFT = 4;
const REPLAN_SECONDS = 0.15;

interface Chase {
  /** Bên đang nhắm đứng: -1 là bên trái mục tiêu. */
  side: number;
  /** Đã thử cả hai bên mà mục tiêu vẫn chưa dời đi. */
  tried: boolean;
  /** Chỗ mục tiêu đứng lúc tìm đường, và nơi đường đó dẫn tới. */
  seenAt: Point;
  end: Point;
  wait: number;
  /** Việc phải làm khi tới nơi; trả về false nếu chưa làm được, lát nữa thử lại. */
  strike?: () => boolean;
}

const apart = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

export class TargetLock {
  private held: Target | undefined;
  private chase: Chase | undefined;
  /** Đã quyết ra tay với kẻ đang khoá dù nó không gây sự. */
  private sworn = false;
  private readonly me: Cultivator;
  private readonly targetsNow: () => Target[];

  constructor(me: Cultivator, targetsNow: () => Target[]) {
    this.me = me;
    this.targetsNow = targetsNow;
  }

  get target(): Target | undefined {
    return this.held;
  }

  /** Đang tự bước tới mục tiêu. */
  get chasing(): boolean {
    return this.chase !== undefined;
  }

  hold(target: Target): void {
    if (this.held !== target) {
      this.chase = undefined;
      this.sworn = false;
    }
    this.held = target;
  }

  release(): void {
    this.held = this.chase = undefined;
    this.sworn = false;
  }

  /** Đòn của người chơi có được trúng t không. */
  harms(t: Target): boolean {
    return !t.peaceful || (this.sworn && t === this.held);
  }

  /** Sắp đánh người không gây sự đang khoá: có kẻ địch ở gần thì đổi sang nó, không thì trả về người đó để hỏi lại. Lần sau thì cứ đánh. */
  confirm(): Target | undefined {
    const { held } = this;
    if (!held || this.harms(held)) return undefined;
    const foe = this.nearestFoe();
    if (foe) {
      this.hold(foe);
      return undefined;
    }
    this.sworn = true;
    return held;
  }

  private nearestFoe(): Target | undefined {
    const { body } = this.me;
    return this.targetsNow()
      .filter((t) => !t.down && !t.hidden && !t.peaceful && apart(t, body) <= SEIZE_RANGE && this.sees(t))
      .sort((a, b) => Number(!!a.ward) - Number(!!b.ward) || apart(a, body) - apart(b, body))[0];
  }

  /** Khoá kẻ gần nhất đang nhìn thấy, kẻ có trận che thì xếp sau; giữ nguyên nếu đã khoá. */
  seize(): Target | undefined {
    if (this.held) return this.held;
    const nearest = this.nearestFoe();
    if (nearest) this.hold(nearest);
    return nearest;
  }

  /** Mục tiêu có trong tầm kiếm không, nếu quay mặt về nó. */
  inReach(margin = 0): boolean {
    const { held } = this;
    const { body } = this.me;
    return !!held && Math.abs(held.x - body.x) <= REACH + held.girth - margin && Math.abs(held.y - body.y) <= SWEEP - margin;
  }

  face(): void {
    const { held } = this;
    if (held && held.x !== this.me.body.x) this.me.body.facingLeft = held.x < this.me.body.x;
  }

  /** Vừa tầm thì ra đòn ngay, chưa thì bước tới rồi ra đòn. Không có strike thì chỉ tới đứng cạnh. */
  engage(strike?: () => boolean): void {
    const { held, me } = this;
    if (!held || me.dead || me.flying || me.guarding || me.spirit) return;
    if (this.inReach(strike ? 0 : MARGIN)) {
      this.chase = undefined;
      if (!strike) me.halt();
      this.face();
      strike?.();
    } else if (this.chase) {
      this.chase.strike = strike ?? this.chase.strike;
    } else {
      this.plan(me.body.x < held.x ? -1 : 1, false, strike);
    }
  }

  update(seconds: number): void {
    const { held, me } = this;
    if (!held) return;
    const { body } = me;
    // Đang quét thần thức thì vùng nhìn hẹp lại một phía, không vì thế mà mất dấu.
    if (held.down || me.dead || me.spirit || !this.targetsNow().includes(held) || (!me.sense.focusing && !this.sees(held))) return this.release();
    this.pursue(seconds, held);
    if (!body.destination && !body.dashing && !body.lying && !me.meditating && !me.sense.focusing) this.face();
  }

  private pursue(seconds: number, held: Target): void {
    const { chase, me } = this;
    if (!chase) return;
    const { body } = me;
    // Người chơi vừa ra lệnh khác: đi chỗ khác, dừng lại, đỡ, lướt.
    if (me.flying || me.guarding || body.dashing || apart(body.destination ?? body, chase.end) > 1) {
      this.chase = undefined;
      return;
    }
    if (this.inReach(MARGIN)) {
      if (body.destination) me.halt();
      chase.end = { x: body.x, y: body.y };
      this.face();
      if (!chase.strike || chase.strike()) this.chase = undefined;
      return;
    }
    chase.wait -= seconds;
    const moved = apart(held, chase.seenAt) > DRIFT;
    if (moved && chase.wait <= 0) this.plan(body.x < held.x ? -1 : 1, false, chase.strike);
    else if (!moved && !body.destination) {
      // Tới nơi mà vẫn chưa vừa tầm là bên này bị chặn; thử bên kia một lần rồi thôi.
      if (chase.tried) this.chase = undefined;
      else this.plan(-chase.side, true, chase.strike);
    }
  }

  private plan(side: number, tried: boolean, strike: Chase['strike']): void {
    const held = this.held!;
    // Sâu hơn MARGIN một chút để tới nơi là chắc chắn vừa tầm.
    const end = this.me.walkTo({ x: held.x + side * (REACH + held.girth - MARGIN - 2), y: held.y });
    this.chase = { side, tried, seenAt: { x: held.x, y: held.y }, end: { x: end.x, y: end.y }, wait: REPLAN_SECONDS, strike };
  }

  private sees(t: Point): boolean {
    const { body, sense } = this.me;
    return sense.clarityAt(t.x - body.x, t.y - body.y) > VISIBLE;
  }
}
