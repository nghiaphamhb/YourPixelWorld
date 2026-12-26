/**
 * Đánh nhau thời gian thực: mỗi lần ấn là một nhát chém ra trước mặt, trúng hay hụt tuỳ chỗ đứng.
 * Không có nhắm mục tiêu; Hoả Đạn cũng bay thẳng và có thể trượt.
 * Không biết gì về hình ảnh; phần vẽ đọc `effects` sau mỗi lần cập nhật.
 */
import type { Cultivator } from './cultivator.ts';
import type { Point } from './navigator.ts';
import { lockReason } from './skills.ts';

/** Thứ có thể bị đánh. (x, y) là chân. */
export interface Target extends Point {
  readonly name: string;
  readonly health: number;
  readonly maxHealth: number;
  /** Có thể đánh chết người không; nếu không thì luôn chừa lại một ít khí huyết. */
  readonly lethal: boolean;
  /** Đã gục, không đánh được nữa. */
  readonly down: boolean;
  hurt(amount: number): void;
  /** Phần tự hoạt động: đánh trả, hồi phục. Trả về sát thương vừa giáng xuống người chơi. */
  update(seconds: number, foe: Point): number;
}

export type Effect =
  | { kind: 'slash'; x: number; y: number; left: boolean }
  | { kind: 'hit' | 'hurt' | 'blocked' | 'heal'; x: number; y: number; amount: number }
  | { kind: 'burst' | 'dust' | 'dodged'; x: number; y: number };

export interface Bolt extends Point {
  /** Hướng bay, dài 1. */
  dx: number;
  dy: number;
  /** Còn bay được bao xa. */
  left: number;
  damage: number;
}

export type ArtFailure = 'locked' | 'cooldown' | 'mana' | 'full-health' | 'no-room';

/** Tầm với của kiếm về phía trước, và lệch lên xuống tối đa mà vẫn trúng. */
const REACH = 24;
const SWEEP = 10;
/** Đứng chồng lên mục tiêu, hơi quá về sau lưng chừng này, vẫn tính là trước mặt. */
const OVERLAP = 4;
/** Lưỡi kiếm chém tới sau chừng này giây kể từ lúc ấn, rồi phải chờ mới chém tiếp được. */
const STRIKE_DELAY = 0.12;
const ATTACK_SECONDS = 0.5;
const BOLT_RANGE = 240;
const BOLT_RADIUS = 9;
const BOLT_SPEED = 280;
const BOLT_POWER = 2.2;
const HEAL_SHARE = 0.35;
/** Chân cách đất từ chừng này pixel thì đòn quét qua bên dưới. */
const DODGE_LIFT = 5;
const DASH_LENGTH = 72;
const SPARED_HEALTH = 0.1;

const apart = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

export class Combat {
  readonly targets: Target[];
  readonly bolts: Bolt[] = [];
  /** Những gì vừa xảy ra; nơi vẽ lấy ra rồi xoá. */
  effects: Effect[] = [];
  /** Số giây còn phải chờ của kỹ năng công pháp. */
  cooldown = 0;

  private readonly me: Cultivator;
  private recovery = 0;
  /** Số giây nữa thì nhát chém đang vung chạm tới; undefined là không vung. */
  private landing: number | undefined;

  constructor(me: Cultivator, targets: Target[]) {
    this.me = me;
    this.targets = targets;
  }

  /** Vung kiếm về phía đang quay mặt. Trả về false nếu chưa vung được. */
  attack(): boolean {
    const { me } = this;
    if (this.recovery > 0 || me.body.dashing || !me.swing()) return false;
    this.recovery = ATTACK_SECONDS;
    this.landing = STRIKE_DELAY;
    this.effects.push({ kind: 'slash', x: me.body.x, y: me.body.y, left: me.body.facingLeft });
    return true;
  }

  /** Dùng kỹ năng tầng 1 của công pháp. aim là nơi người chơi đang chỉ. */
  useArt(aim: Point | undefined): ArtFailure | undefined {
    const { me } = this;
    const art = me.technique?.art;
    if (!art || lockReason('art1', me) || me.dead) return 'locked';
    if (this.cooldown > 0) return 'cooldown';
    if (me.mana < art.mana) return 'mana';
    const { body } = me;
    if (art.id === 'heal') {
      if (me.health >= me.maxHealth) return 'full-health';
      const amount = me.heal(me.maxHealth * HEAL_SHARE);
      this.effects.push({ kind: 'heal', x: body.x, y: body.y, amount });
    } else if (art.id === 'firebolt') {
      const from = { x: body.x, y: body.y - 7 };
      const away = aim ? apart(aim, from) : 0;
      const [dx, dy] = aim && away ? [(aim.x - from.x) / away, (aim.y - from.y) / away] : [body.facingLeft ? -1 : 1, 0];
      me.cast(dx);
      this.bolts.push({ ...from, dx, dy, left: BOLT_RANGE, damage: me.attackPower * BOLT_POWER });
    } else {
      const to = body.destination ?? aim ?? { x: body.x + (body.facingLeft ? -1 : 1), y: body.y };
      if (!me.dash(to, DASH_LENGTH)) return 'no-room';
      this.effects.push({ kind: 'dust', x: body.x, y: body.y });
    }
    me.mana -= art.mana;
    this.cooldown = art.cooldown;
    return undefined;
  }

  update(seconds: number): void {
    const { me } = this;
    this.cooldown = Math.max(0, this.cooldown - seconds);
    this.recovery = Math.max(0, this.recovery - seconds);
    for (const t of this.targets) {
      const blow = t.update(seconds, me.body);
      if (blow > 0 && me.body.lift >= DODGE_LIFT) {
        this.effects.push({ kind: 'dodged', x: me.body.x, y: me.body.y });
        continue;
      }
      const damage = t.lethal ? blow : Math.min(blow, me.health - me.maxHealth * SPARED_HEALTH);
      if (damage > 0 && !me.dead) {
        const guarded = me.guarding;
        const amount = me.takeHit(damage);
        this.effects.push({ kind: guarded ? 'blocked' : 'hurt', x: me.body.x, y: me.body.y, amount });
      }
    }
    this.moveBolts(seconds);
    if (this.landing === undefined) return;
    // Bước đi, đỡ hay lướt giữa chừng là bỏ nhát chém.
    if (me.dead || !me.body.swinging) {
      this.landing = undefined;
      return;
    }
    this.landing -= seconds;
    if (this.landing > 0) return;
    this.landing = undefined;
    const target = this.inFront();
    if (target) this.strike(target, me.attackPower);
  }

  /** Mục tiêu gần nhất ngay trước mặt, trong tầm kiếm. */
  private inFront(): Target | undefined {
    const { body } = this.me;
    const ahead = (t: Target) => (body.facingLeft ? body.x - t.x : t.x - body.x);
    return this.targets
      .filter((t) => !t.down && ahead(t) >= -OVERLAP && ahead(t) <= REACH && Math.abs(t.y - body.y) <= SWEEP)
      .sort((a, b) => apart(a, body) - apart(b, body))[0];
  }

  private strike(target: Target, damage: number): void {
    target.hurt(damage);
    this.effects.push({ kind: 'hit', x: target.x, y: target.y, amount: damage });
  }

  /** Cầu lửa trúng thứ đầu tiên chạm phải, bay hết tầm thì tắt. */
  private moveBolts(seconds: number): void {
    for (const b of [...this.bolts]) {
      const distance = Math.min(b.left, BOLT_SPEED * seconds);
      // Chia nhỏ quãng bay để không nhảy qua mục tiêu khi khung hình chậm.
      const steps = Math.ceil(distance / 4);
      let hit: Target | undefined;
      for (let i = 0; i < steps && !hit; i++) {
        b.x += (b.dx * distance) / steps;
        b.y += (b.dy * distance) / steps;
        hit = this.targets.find((t) => !t.down && apart(b, { x: t.x, y: t.y - 8 }) <= BOLT_RADIUS);
      }
      b.left -= distance;
      if (!hit && b.left > 0) continue;
      this.bolts.splice(this.bolts.indexOf(b), 1);
      this.effects.push({ kind: 'burst', x: b.x, y: b.y });
      if (hit) this.strike(hit, b.damage);
    }
  }
}
