/**
 * Đánh nhau thời gian thực: mỗi lần ấn là một nhát chém ra trước mặt, trúng hay hụt tuỳ chỗ đứng.
 * Không có nhắm mục tiêu; Hoả Đạn cũng bay thẳng và có thể trượt. Gồm cả chín kỹ năng công pháp.
 * Không biết gì về hình ảnh; phần vẽ đọc `effects` sau mỗi lần cập nhật.
 */
import type { Cultivator } from './cultivator.ts';
import type { Point } from './navigator.ts';
import type { ArtId } from './techniques.ts';
import { artOf, lockReason, type SkillId } from './skills.ts';

/** Một đòn giáng xuống người chơi; venom là số giây trúng độc kèm theo. */
export interface Blow {
  damage: number;
  venom?: number;
}

/** Người chơi trong mắt kẻ địch. */
export interface Foe extends Point {
  /** Bị nhận ra ở bao nhiêu phần tầm nhìn; 0 là không thấy. */
  stealth: number;
  /** Bóng giả đang thu hút kẻ địch. */
  lure?: Point;
}

/** Thứ có thể bị đánh. (x, y) là chân. */
export interface Target extends Point {
  readonly name: string;
  readonly health: number;
  readonly maxHealth: number;
  /** Có thể đánh chết người không; nếu không thì luôn chừa lại một ít khí huyết. */
  readonly lethal: boolean;
  /** Đã gục, không đánh được nữa. */
  readonly down: boolean;
  /** Nửa bề ngang thân, cộng vào tầm với khi tính trúng đòn; và chiều cao. */
  readonly girth: number;
  readonly height: number;
  /** Sắp ra đòn: phần thời gian báo trước còn lại, từ 1 về 0; 0 là không. */
  readonly threat: number;
  /** Lớn hơn 0 khi vừa phát hiện ra người, và khi đang bị trói chân. */
  readonly alarm: number;
  readonly bound: number;
  hurt(amount: number): void;
  bind?(seconds: number): void;
  /** Phần tự hoạt động: đuổi, đánh, hồi phục. Trả về đòn vừa giáng xuống người chơi. */
  update(seconds: number, foe: Foe): Blow | undefined;
}

export type Effect =
  | { kind: 'slash'; x: number; y: number; left: boolean }
  | { kind: 'hit' | 'hurt' | 'blocked' | 'heal'; x: number; y: number; amount: number }
  | { kind: 'note'; x: number; y: number; text: string }
  | { kind: 'burst' | 'blast' | 'ascend' | 'vines' | 'dust' | 'dodged'; x: number; y: number };

export interface Bolt extends Point {
  /** Hướng bay, dài 1. */
  dx: number;
  dy: number;
  /** Còn bay được bao xa. */
  left: number;
  damage: number;
}

/** Bóng giả của Thế Thân. */
export interface Decoy extends Point {
  facingLeft: boolean;
  left: number;
}

export type ArtSlot = Extract<SkillId, 'art1' | 'art2' | 'art3'>;
export type ArtFailure = 'locked' | 'cooldown' | 'mana' | 'full-health' | 'no-room' | 'no-target' | 'not-hidden' | 'flying';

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
const BIND_RANGE = 96;
const BIND_SECONDS = 4;
const FEIGN_SECONDS = 8;
const FLAMES_SECONDS = 8;
const BLAST_RANGE = 64;
const BLAST_POWER = 3;
const DECOY_SECONDS = 5;
const AMBUSH_POWER = 3;
/** Chân cách đất từ chừng này pixel thì đòn quét qua bên dưới. */
const DODGE_LIFT = 5;
const DASH_LENGTH = 72;
const SPARED_HEALTH = 0.1;

const apart = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

export class Combat {
  readonly bolts: Bolt[] = [];
  /** Những gì vừa xảy ra; nơi vẽ lấy ra rồi xoá. */
  effects: Effect[] = [];
  /** Số giây còn phải chờ của từng kỹ năng công pháp. */
  readonly cooldowns: Record<ArtSlot, number> = { art1: 0, art2: 0, art3: 0 };
  /** Số giây Viêm Giáp còn cháy. */
  flames = 0;
  decoy: Decoy | undefined;
  /** Kẻ vừa đánh trúng người chơi gần đây nhất. */
  lastFoe: string | undefined;

  private readonly me: Cultivator;
  private readonly targetsNow: () => Target[];
  private recovery = 0;
  /** Nhát chém đang vung mạnh gấp mấy lần đòn thường. */
  private power = 1;
  /** Số giây nữa thì nhát chém đang vung chạm tới; undefined là không vung. */
  private landing: number | undefined;

  /** targetsNow trả về mọi thứ đánh được lúc này; yêu thú đến rồi đi nên phải hỏi lại mỗi lần. */
  constructor(me: Cultivator, targetsNow: () => Target[]) {
    this.me = me;
    this.targetsNow = targetsNow;
  }

  get targets(): Target[] {
    return this.targetsNow();
  }

  /** Vung kiếm về phía đang quay mặt. Trả về false nếu chưa vung được. */
  attack(power = 1): boolean {
    const { me } = this;
    if (this.recovery > 0 || me.body.dashing || !me.swing()) return false;
    this.recovery = ATTACK_SECONDS;
    this.power = power;
    this.landing = STRIKE_DELAY;
    this.effects.push({ kind: 'slash', x: me.body.x, y: me.body.y, left: me.body.facingLeft });
    return true;
  }

  /** Dùng một kỹ năng công pháp. aim là nơi người chơi đang chỉ. */
  useArt(slot: ArtSlot, aim?: Point): ArtFailure | undefined {
    const { me } = this;
    const art = artOf(slot, me);
    if (!art || lockReason(slot, me) || me.dead) return 'locked';
    if (me.flying) return 'flying';
    if (this.cooldowns[slot] > 0) return 'cooldown';
    if (me.mana < art.mana) return 'mana';
    const failure = this.perform(art.id, aim);
    if (failure) return failure;
    me.mana -= art.mana;
    this.cooldowns[slot] = art.cooldown;
    return undefined;
  }

  private perform(id: ArtId, aim: Point | undefined): ArtFailure | undefined {
    const { me } = this;
    const { body } = me;
    const forward = body.facingLeft ? -1 : 1;
    const here = { x: body.x, y: body.y };
    switch (id) {
      case 'heal': {
        if (me.health >= me.maxHealth && !me.venom) return 'full-health';
        me.venom = 0;
        this.effects.push({ kind: 'heal', ...here, amount: me.heal(me.maxHealth * HEAL_SHARE) });
        return undefined;
      }
      case 'bind': {
        const caught = this.within(BIND_RANGE).filter((t) => t.bind);
        if (!caught.length) return 'no-target';
        me.cast(forward);
        for (const t of caught) {
          t.bind!(BIND_SECONDS);
          this.effects.push({ kind: 'vines', x: t.x, y: t.y });
        }
        return undefined;
      }
      case 'feign':
        me.playDead(FEIGN_SECONDS);
        return undefined;
      case 'firebolt': {
        const from = { x: body.x, y: body.y - 7 };
        const away = aim ? apart(aim, from) : 0;
        const [dx, dy] = aim && away ? [(aim.x - from.x) / away, (aim.y - from.y) / away] : [forward, 0];
        me.cast(dx);
        this.bolts.push({ ...from, dx, dy, left: BOLT_RANGE, damage: me.attackPower * BOLT_POWER });
        return undefined;
      }
      case 'flames':
        me.cast(forward);
        this.flames = FLAMES_SECONDS;
        return undefined;
      case 'blast':
        me.cast(forward);
        this.effects.push({ kind: 'blast', ...here });
        for (const t of this.within(BLAST_RANGE)) this.strike(t, me.attackPower * BLAST_POWER);
        return undefined;
      case 'dash':
        if (!me.dash(body.destination ?? aim ?? { x: body.x + forward, y: body.y }, DASH_LENGTH)) return 'no-room';
        this.effects.push({ kind: 'dust', ...here });
        return undefined;
      case 'decoy':
        me.stopMeditating();
        this.decoy = { ...here, facingLeft: body.facingLeft, left: DECOY_SECONDS };
        this.effects.push({ kind: 'dust', ...here });
        return undefined;
      case 'ambush':
        if (!me.hiding) return 'not-hidden';
        return this.attack(AMBUSH_POWER) ? undefined : 'cooldown';
    }
  }

  /** Mục tiêu còn đứng trong bán kính range quanh người chơi. */
  private within(range: number): Target[] {
    return this.targets.filter((t) => !t.down && apart(t, this.me.body) <= range + t.girth);
  }

  update(seconds: number): void {
    const { me } = this;
    for (const slot of ['art1', 'art2', 'art3'] as const) this.cooldowns[slot] = Math.max(0, this.cooldowns[slot] - seconds);
    this.flames = Math.max(0, this.flames - seconds);
    if (this.decoy && (this.decoy.left -= seconds) <= 0) this.decoy = undefined;
    this.recovery = Math.max(0, this.recovery - seconds);
    for (const t of this.targets) {
      const blow = t.update(seconds, { x: me.body.x, y: me.body.y, stealth: me.dead ? 0 : me.stealth, lure: this.decoy });
      if (blow && !me.dead) this.suffer(blow, t);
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
    if (target) this.strike(target, me.attackPower * this.power);
  }

  /** Người chơi chịu một đòn: đang trên không thì né, đang đỡ thì nhẹ đi và không trúng độc. */
  private suffer(blow: Blow, from: Target): void {
    const { me } = this;
    const here = { x: me.body.x, y: me.body.y };
    if (me.body.lift + me.body.altitude >= DODGE_LIFT) {
      this.effects.push({ kind: 'dodged', ...here });
      return;
    }
    const damage = from.lethal ? blow.damage : Math.min(blow.damage, me.health - me.maxHealth * SPARED_HEALTH);
    if (damage <= 0) return;
    const guarded = me.guarding;
    this.lastFoe = from.name;
    this.effects.push({ kind: guarded ? 'blocked' : 'hurt', ...here, amount: me.takeHit(damage) });
    if (blow.venom && !guarded) me.venom = Math.max(me.venom, blow.venom);
    if (this.flames) this.strike(from, me.attackPower);
  }

  /** Mục tiêu gần nhất ngay trước mặt, trong tầm kiếm. */
  private inFront(): Target | undefined {
    const { body } = this.me;
    const ahead = (t: Target) => (body.facingLeft ? body.x - t.x : t.x - body.x);
    return this.targets
      .filter((t) => !t.down && ahead(t) >= -OVERLAP - t.girth && ahead(t) <= REACH + t.girth && Math.abs(t.y - body.y) <= SWEEP)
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
        hit = this.targets.find((t) => !t.down && apart(b, { x: t.x, y: t.y - t.height / 2 }) <= BOLT_RADIUS + t.girth);
      }
      b.left -= distance;
      if (!hit && b.left > 0) continue;
      this.bolts.splice(this.bolts.indexOf(b), 1);
      this.effects.push({ kind: 'burst', x: b.x, y: b.y });
      if (hit) this.strike(hit, b.damage);
    }
  }
}
