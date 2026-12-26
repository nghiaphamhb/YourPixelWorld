/**
 * Đánh nhau thời gian thực: mỗi lần ấn là một nhát chém ra trước mặt, trúng hay hụt tuỳ chỗ đứng.
 * Không có nhắm mục tiêu; Hoả Đạn cũng bay thẳng và có thể trượt. Gồm cả chín kỹ năng công pháp và ba đòn pháp bảo.
 * Không biết gì về hình ảnh; phần vẽ đọc `effects` sau mỗi lần cập nhật.
 */
import type { Cultivator } from './cultivator.ts';
import type { Point } from './navigator.ts';
import type { ArtId } from './techniques.ts';
import type { StrikeId } from './treasures.ts';
import { lockReason, moveOf, type SkillId } from './skills.ts';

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
  /** Bị xô đi một quãng, và choáng chừng daze giây. */
  shove?(dx: number, dy: number, daze: number): void;
  /** Phần tự hoạt động: đuổi, đánh, hồi phục. Trả về đòn vừa giáng xuống người chơi. */
  update(seconds: number, foe: Foe): Blow | undefined;
}

export type Effect =
  | { kind: 'slash'; x: number; y: number; left: boolean }
  | { kind: 'hit' | 'hurt' | 'blocked' | 'heal'; x: number; y: number; amount: number }
  | { kind: 'gust'; x: number; y: number; dx: number; dy: number }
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

/** Phi kiếm đang bay của Ngự Kiếm. */
export interface Blade extends Point {
  dx: number;
  dy: number;
  /** Còn bay ra được bao xa; hết thì quay về. */
  left: number;
  damage: number;
  /** Những thứ đã trúng ở lượt này. */
  struck: Set<Target>;
}

/** Hồ lô đang mở miệng của Thu Yêu. */
export interface Gourd extends Point {
  facingLeft: boolean;
  left: number;
  damage: number;
}

/** Bóng giả của Thế Thân. */
export interface Decoy extends Point {
  facingLeft: boolean;
  left: number;
}

export type ArtSlot = Extract<SkillId, 'art1' | 'art2' | 'art3' | 'strike'>;
export type ArtFailure = 'locked' | 'cooldown' | 'mana' | 'full-health' | 'no-room' | 'no-target' | 'not-hidden' | 'flying';

/** Tầm với của kiếm về phía trước, và lệch lên xuống tối đa mà vẫn trúng. */
const REACH = 24;
const SWEEP = 10;
/** Đứng chồng lên mục tiêu, hơi quá về sau lưng chừng này, vẫn tính là trước mặt. */
const OVERLAP = 4;
/** Lưỡi kiếm chém tới sau chừng này giây kể từ lúc ấn, rồi phải chờ mới chém tiếp được. */
const STRIKE_DELAY = 0.12;
const ATTACK_SECONDS = 0.5;
/** Tay cao hơn chân chừng này: chỗ pháp thuật bay ra. */
const HAND = 7;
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
const BLADE_RANGE = 170;
const BLADE_SPEED = 330;
const BLADE_RADIUS = 8;
const BLADE_POWER = 2.2;
export const GUST_RANGE = 110;
/** Nửa góc của luồng gió, tính bằng cos: chừng 45 độ. */
const GUST_SPREAD = 0.7;
const GUST_POWER = 1.8;
const GUST_PUSH = 80;
const GUST_DAZE = 0.9;
export const GOURD_RANGE = 110;
export const GOURD_SECONDS = 3;
const GOURD_PULL = 90;
/** Mỗi nhịp nửa giây gây một lần sát thương. */
const GOURD_BEAT = 0.5;
const GOURD_POWER = 0.6;
const SPARED_HEALTH = 0.1;

const apart = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

export class Combat {
  readonly bolts: Bolt[] = [];
  /** Những gì vừa xảy ra; nơi vẽ lấy ra rồi xoá. */
  effects: Effect[] = [];
  /** Số giây còn phải chờ của từng kỹ năng công pháp và đòn pháp bảo. */
  readonly cooldowns: Record<ArtSlot, number> = { art1: 0, art2: 0, art3: 0, strike: 0 };
  /** Số giây Viêm Giáp còn cháy. */
  flames = 0;
  decoy: Decoy | undefined;
  blade: Blade | undefined;
  gourd: Gourd | undefined;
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

  /** Dùng một kỹ năng công pháp hay đòn pháp bảo. aim là nơi người chơi đang chỉ. */
  useArt(slot: ArtSlot, aim?: Point): ArtFailure | undefined {
    const { me } = this;
    const art = moveOf(slot, me);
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

  private perform(id: ArtId | StrikeId, aim: Point | undefined): ArtFailure | undefined {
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
        const from = { x: body.x, y: body.y - HAND };
        const [dx, dy] = this.towards(from, aim);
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
      case 'sword-flight': {
        const from = { x: body.x, y: body.y - HAND };
        const [dx, dy] = this.towards(from, aim);
        me.cast(dx);
        this.blade = { ...from, dx, dy, left: BLADE_RANGE, damage: me.attackPower * BLADE_POWER, struck: new Set() };
        return undefined;
      }
      case 'gale': {
        const [dx, dy] = this.towards(here, aim);
        me.cast(dx);
        this.effects.push({ kind: 'gust', ...here, dx, dy });
        for (const t of this.within(GUST_RANGE)) {
          const away = apart(t, here);
          // Đứng chồng lên người thì hướng nào cũng trúng.
          const [ux, uy] = away > OVERLAP ? [(t.x - here.x) / away, (t.y - here.y) / away] : [dx, dy];
          if (ux * dx + uy * dy < GUST_SPREAD) continue;
          this.strike(t, me.attackPower * GUST_POWER);
          t.shove?.(ux * GUST_PUSH, uy * GUST_PUSH, GUST_DAZE);
        }
        return undefined;
      }
      case 'devour':
        me.cast(forward);
        this.gourd = { x: body.x + forward * 18, y: body.y, facingLeft: forward < 0, left: GOURD_SECONDS, damage: me.attackPower * GOURD_POWER };
        return undefined;
    }
  }

  /** Hướng từ from tới chỗ đang chỉ, dài 1; không chỉ đâu thì ra trước mặt. */
  private towards(from: Point, aim: Point | undefined): [number, number] {
    const away = aim ? apart(aim, from) : 0;
    return aim && away ? [(aim.x - from.x) / away, (aim.y - from.y) / away] : [this.me.body.facingLeft ? -1 : 1, 0];
  }

  /** Mục tiêu còn đứng trong bán kính range quanh một chỗ, mặc định là quanh người chơi. */
  private within(range: number, from: Point = this.me.body): Target[] {
    return this.targets.filter((t) => !t.down && apart(t, from) <= range + t.girth);
  }

  update(seconds: number): void {
    const { me } = this;
    for (const slot of ['art1', 'art2', 'art3', 'strike'] as const) this.cooldowns[slot] = Math.max(0, this.cooldowns[slot] - seconds);
    this.flames = Math.max(0, this.flames - seconds);
    if (this.decoy && (this.decoy.left -= seconds) <= 0) this.decoy = undefined;
    this.recovery = Math.max(0, this.recovery - seconds);
    for (const t of this.targets) {
      const blow = t.update(seconds, { x: me.body.x, y: me.body.y, stealth: me.dead ? 0 : me.stealth, lure: this.decoy });
      if (blow && !me.dead) this.suffer(blow, t);
    }
    this.moveBolts(seconds);
    // Bay lên thì pháp bảo phải về dưới chân.
    if (me.dead || me.flying) this.blade = this.gourd = undefined;
    this.moveBlade(seconds);
    this.drawIn(seconds);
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

  /** Phi kiếm bay ra hết tầm rồi quay về tay; mỗi lượt trúng mỗi mục tiêu một lần. */
  private moveBlade(seconds: number): void {
    const { blade } = this;
    if (!blade) return;
    const hand = { x: this.me.body.x, y: this.me.body.y - HAND };
    // Chia nhỏ quãng bay như Hoả Đạn.
    const steps = Math.ceil((BLADE_SPEED * seconds) / 4);
    const step = (BLADE_SPEED * seconds) / steps;
    for (let i = 0; i < steps; i++) {
      if (blade.left <= 0) {
        const away = apart(hand, blade);
        if (away <= step) {
          this.blade = undefined;
          return;
        }
        blade.dx = (hand.x - blade.x) / away;
        blade.dy = (hand.y - blade.y) / away;
      } else if ((blade.left -= step) <= 0) blade.struck.clear();
      blade.x += blade.dx * step;
      blade.y += blade.dy * step;
      for (const t of this.targets) {
        if (t.down || blade.struck.has(t) || apart(blade, { x: t.x, y: t.y - t.height / 2 }) > BLADE_RADIUS + t.girth) continue;
        blade.struck.add(t);
        this.strike(t, blade.damage);
      }
    }
  }

  /** Hồ lô kéo mọi thứ ở gần về miệng, cứ một nhịp lại bào một ít khí huyết. */
  private drawIn(seconds: number): void {
    const { gourd } = this;
    if (!gourd) return;
    const beats = Math.ceil(gourd.left / GOURD_BEAT);
    gourd.left -= seconds;
    const beat = Math.ceil(Math.max(0, gourd.left) / GOURD_BEAT) < beats;
    for (const t of this.within(GOURD_RANGE, gourd)) {
      const away = apart(gourd, t);
      const pull = Math.min(GOURD_PULL * seconds, Math.max(0, away - 8)) / (away || 1);
      t.shove?.((gourd.x - t.x) * pull, (gourd.y - t.y) * pull, 0.2);
      if (beat) this.strike(t, gourd.damage);
    }
    if (gourd.left <= 0) this.gourd = undefined;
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
