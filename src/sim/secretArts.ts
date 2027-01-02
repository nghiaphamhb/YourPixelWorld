/**
 * Mười hai kỹ năng của bốn bộ công pháp đặc biệt. Tách khỏi combat.ts cho đỡ dài; sát thương, tầm với và cách làm chậm vẫn mượn của nó.
 * Không biết gì về hình ảnh: phần vẽ đọc các trạng thái ở đây và `effects` của Combat.
 */
import type { ArtFailure, Effect, Target } from './combat.ts';
import type { Cultivator } from './cultivator.ts';
import type { Point } from './navigator.ts';
import type { TargetLock } from './targetLock.ts';
import type { ArtId } from './techniques.ts';

const IDS = ['sword-wave', 'sword-step', 'sword-ring', 'frost-bolt', 'ice-shell', 'deep-freeze', 'earth-spike', 'stone-skin', 'earthquake', 'soul-fire', 'soul-drain', 'mist-form'] as const satisfies ArtId[];
export type SecretId = (typeof IDS)[number];
export const isSecret = (id: string): id is SecretId => (IDS as readonly string[]).includes(id);

/** Những gì mượn của Combat. */
export interface Arena {
  readonly me: Cultivator;
  readonly lock: TargetLock;
  emit(...effects: Effect[]): void;
  within(range: number, from?: Point): Target[];
  inRing(centre: Point, radius: number): Target[];
  /** Trả về sát thương đã gây ra. */
  strike(target: Target, damage: number): number;
  /** Lạnh thấu xương: mọi cử động của nó chỉ còn nhanh bằng pace. */
  chill(target: Target, pace: number, seconds: number): void;
}

/** Kiếm khí hay mũi tên băng đang bay. */
export interface Wave extends Point {
  kind: 'blade' | 'frost' | 'ghost';
  dx: number;
  dy: number;
  left: number;
  damage: number;
  struck: Set<Target>;
  /** Ma trơi thì tự tìm kẻ này. */
  prey?: Target;
}
/** Vòng kiếm quanh người. */
export interface SwordRing {
  left: number;
  age: number;
  wait: number;
}
/** Giáp băng: còn đỡ được bao nhiêu sát thương. */
export interface IceShell {
  left: number;
  pool: number;
  most: number;
  age: number;
}
/** Ma trơi bám trên một kẻ địch. */
export interface Haunt {
  left: number;
  wait: number;
  damage: number;
}
/** Sợi hồn đang rút từ một kẻ địch về người. */
export interface Tether {
  prey: Target;
  left: number;
  wait: number;
}

const HAND = 7;
const WAVE_RANGE = 210;
const WAVE_SPEED = 300;
/** Kiếm khí là một vầng trăng khuyết nên trúng cả hai bên đường bay. */
const WAVE_RADIUS = 15;
const WAVE_POWER = 1.7;
const STEP_LENGTH = 130;
const STEP_AHEAD = 110;
const STEP_WIDTH = 15;
const STEP_POWER = 2.2;
/** Đâm xuyên qua kẻ đang khoá rồi mới dừng. */
const STEP_BEYOND = 34;
export const RING_SECONDS = 8;
export const RING_RANGE = 52;
const RING_BEAT = 0.7;
const RING_POWER = 0.55;
const RING_MOST = 3;
const FROST_RANGE = 240;
const FROST_SPEED = 260;
const FROST_RADIUS = 9;
const FROST_POWER = 1.6;
const FROST_PACE = 0.5;
const FROST_SECONDS = 4;
/** Boss thì chỉ chậm nhẹ. */
const MIGHTY_PACE = 0.8;
export const SHELL_SECONDS = 10;
const SHELL_SHARE = 0.3;
const SHELL_NOVA = 70;
const SHELL_POWER = 1.2;
const FREEZE_RANGE = 76;
const FREEZE_POWER = 2;
const FREEZE_SECONDS = 2.5;
const SPIKE_COUNT = 4;
const SPIKE_GAP = 26;
const SPIKE_BEAT = 0.1;
const SPIKE_RADIUS = 17;
const SPIKE_POWER = 2.4;
const SPIKE_DAZE = 0.5;
export const SKIN_SECONDS = 8;
const SKIN_SHARE = 0.6;
const QUAKE_RANGE = 88;
const QUAKE_POWER = 2.6;
const QUAKE_PUSH = 24;
const QUAKE_DAZE = 1.2;
const GHOST_RANGE = 320;
const GHOST_SEEK = 200;
const GHOST_SPEED = 190;
const GHOST_TURN = 7;
const GHOST_POWER = 0.6;
const HAUNT_SECONDS = 6;
const HAUNT_POWER = 0.45;
export const TETHER_RANGE = 160;
/** Xa hơn tầm nối chừng này thì sợi hồn đứt. */
const TETHER_SLACK = 50;
const TETHER_SECONDS = 3;
const TETHER_BEAT = 0.5;
const TETHER_POWER = 0.55;
const TETHER_HEAL = 0.6;
const MIST_SECONDS = 3;

const apart = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

export class SecretArts {
  readonly waves: Wave[] = [];
  ring: SwordRing | undefined;
  shell: IceShell | undefined;
  /** Số giây Thạch Phu còn lại. */
  skin = 0;
  readonly haunts = new Map<Target, Haunt>();
  tether: Tether | undefined;
  /** Đang đâm xuyên: những kẻ đã trúng. */
  private lunge: { struck: Set<Target>; damage: number } | undefined;
  private spikes: (Point & { wait: number })[] = [];
  private spiked = new Set<Target>();
  private readonly arena: Arena;

  constructor(arena: Arena) {
    this.arena = arena;
  }

  get busy(): boolean {
    return this.waves.length > 0 || this.spikes.length > 0 || this.haunts.size > 0 || [this.ring, this.shell, this.tether].some((s) => s !== undefined) || this.skin > 0 || this.arena.me.misty;
  }

  /** Kỹ năng nào đang có tác dụng, để sáng ô trên thanh kỹ năng. */
  isRunning(id: string): boolean {
    return (id === 'sword-ring' && !!this.ring) || (id === 'ice-shell' && !!this.shell) || (id === 'stone-skin' && this.skin > 0) || (id === 'soul-drain' && !!this.tether) || (id === 'mist-form' && this.arena.me.misty);
  }

  /** Phần sát thương còn phải chịu. */
  get armour(): number {
    return this.skin > 0 ? SKIN_SHARE : 1;
  }

  /** chest là chỗ ngắm giữa thân, foot là chỗ ngắm dưới chân, đều để trống nếu không chỉ đâu. */
  perform(id: SecretId, chest: Point | undefined, foot: Point | undefined, forward: number): ArtFailure | undefined {
    const { arena } = this;
    const { me, lock } = arena;
    const { body } = me;
    const here = { x: body.x, y: body.y };
    const hand = { x: body.x, y: body.y - HAND };
    const aim = (from: Point, to: Point | undefined): [number, number] => {
      const away = to ? apart(from, to) : 0;
      return to && away ? [(to.x - from.x) / away, (to.y - from.y) / away] : [forward, 0];
    };
    switch (id) {
      case 'sword-wave': {
        const [dx, dy] = aim(hand, chest);
        me.cast(dx || forward);
        this.waves.push({ kind: 'blade', ...hand, dx, dy, left: WAVE_RANGE, damage: me.attackPower * WAVE_POWER, struck: new Set() });
        return undefined;
      }
      case 'sword-step': {
        const prey = lock.target;
        const [dx, dy] = aim(here, foot);
        const length = prey ? Math.min(STEP_LENGTH, apart(here, prey) + STEP_BEYOND) : STEP_AHEAD;
        if (!me.dash({ x: here.x + dx * length, y: here.y + dy * length }, length)) return 'no-room';
        me.cast(dx || forward);
        this.lunge = { struck: new Set(), damage: me.attackPower * STEP_POWER };
        arena.emit({ kind: 'dust', ...here });
        return undefined;
      }
      case 'sword-ring':
        me.cast(forward);
        this.ring = { left: RING_SECONDS, age: 0, wait: RING_BEAT / 2 };
        return undefined;
      case 'frost-bolt': {
        const [dx, dy] = aim(hand, chest);
        me.cast(dx || forward);
        this.waves.push({ kind: 'frost', ...hand, dx, dy, left: FROST_RANGE, damage: me.attackPower * FROST_POWER, struck: new Set() });
        return undefined;
      }
      case 'ice-shell': {
        me.cast(forward);
        const most = me.maxHealth * SHELL_SHARE;
        this.shell = { left: SHELL_SECONDS, pool: most, most, age: 0 };
        return undefined;
      }
      case 'deep-freeze':
        me.cast(forward);
        arena.emit({ kind: 'frost-nova', ...here, reach: FREEZE_RANGE });
        for (const t of arena.inRing(here, FREEZE_RANGE)) {
          arena.strike(t, me.attackPower * FREEZE_POWER);
          if (t.down) continue;
          if (!t.mighty) t.shove?.(0, 0, FREEZE_SECONDS);
          arena.chill(t, t.mighty ? MIGHTY_PACE : FROST_PACE, FREEZE_SECONDS + 1.5);
        }
        return undefined;
      case 'earth-spike': {
        const [dx, dy] = aim(here, foot);
        me.cast(dx || forward);
        this.spiked = new Set();
        this.spikes = Array.from({ length: SPIKE_COUNT }, (_, i) => ({ x: here.x + dx * SPIKE_GAP * (i + 1), y: here.y + dy * SPIKE_GAP * (i + 1), wait: SPIKE_BEAT * (i + 1) }));
        return undefined;
      }
      case 'stone-skin':
        me.cast(forward);
        this.skin = SKIN_SECONDS;
        arena.emit({ kind: 'quake', ...here, reach: 22 });
        return undefined;
      case 'earthquake':
        me.cast(forward);
        arena.emit({ kind: 'quake', ...here, reach: QUAKE_RANGE }, { kind: 'quake', ...here, reach: QUAKE_RANGE * 0.55 });
        for (const t of arena.inRing(here, QUAKE_RANGE)) {
          const away = apart(t, here) || 1;
          arena.strike(t, me.attackPower * QUAKE_POWER);
          t.shove?.(((t.x - here.x) / away) * QUAKE_PUSH, ((t.y - here.y) / away) * QUAKE_PUSH, QUAKE_DAZE);
        }
        return undefined;
      case 'soul-fire': {
        const near = arena.within(GHOST_SEEK);
        const prey = near.find((t) => t === lock.target) ?? near.sort((a, b) => apart(a, here) - apart(b, here))[0];
        const [dx, dy] = aim(hand, chest ?? prey);
        me.cast(dx || forward);
        this.waves.push({ kind: 'ghost', ...hand, dx, dy, left: GHOST_RANGE, damage: me.attackPower * GHOST_POWER, struck: new Set(), prey });
        return undefined;
      }
      case 'soul-drain': {
        const near = arena.within(TETHER_RANGE);
        const prey = near.find((t) => t === lock.target) ?? near.sort((a, b) => apart(a, here) - apart(b, here))[0];
        if (!prey) return 'no-target';
        me.cast(prey.x - here.x || forward);
        this.tether = { prey, left: TETHER_SECONDS, wait: TETHER_BEAT };
        return undefined;
      }
      case 'mist-form':
        me.cast(forward);
        me.dissolve(MIST_SECONDS);
        this.tether = undefined;
        arena.emit({ kind: 'blink', ...here });
        return undefined;
    }
  }

  /** Giáp băng đỡ trước; trả về phần sát thương còn lọt qua. */
  absorb(damage: number): number {
    const { shell } = this;
    if (!shell) return damage;
    const blocked = Math.min(shell.pool, damage);
    shell.pool -= blocked;
    if (shell.pool <= 0) this.crack();
    return damage - blocked;
  }

  /** Giáp băng vỡ: mảnh băng văng ra, kẻ đứng gần bị thương và lạnh cứng. */
  private crack(): void {
    const { arena } = this;
    const { x, y } = arena.me.body;
    this.shell = undefined;
    arena.emit({ kind: 'frost-nova', x, y, reach: SHELL_NOVA });
    for (const t of arena.inRing({ x, y }, SHELL_NOVA)) {
      arena.strike(t, arena.me.attackPower * SHELL_POWER);
      if (!t.down) arena.chill(t, t.mighty ? MIGHTY_PACE : FROST_PACE, FROST_SECONDS);
    }
  }

  clear(): void {
    this.waves.length = 0;
    this.spikes = [];
    this.haunts.clear();
    this.ring = this.shell = this.tether = this.lunge = undefined;
    this.skin = 0;
  }

  update(seconds: number): void {
    this.skin = Math.max(0, this.skin - seconds);
    if (this.shell) {
      this.shell.age += seconds;
      if ((this.shell.left -= seconds) <= 0) this.shell = undefined;
    }
    this.pierce();
    this.fly(seconds);
    this.spin(seconds);
    this.erupt(seconds);
    this.burn(seconds);
    this.drain(seconds);
  }

  /** Nhất Tự Trảm: lướt qua ai thì chém người đó. */
  private pierce(): void {
    const { lunge, arena } = this;
    if (!lunge) return;
    const { body } = arena.me;
    for (const t of arena.within(STEP_WIDTH)) {
      if (lunge.struck.has(t)) continue;
      lunge.struck.add(t);
      arena.emit({ kind: 'slash', x: t.x, y: t.y, left: body.facingLeft });
      arena.strike(t, lunge.damage);
    }
    if (!body.dashing) this.lunge = undefined;
  }

  private fly(seconds: number): void {
    const { arena } = this;
    for (const w of [...this.waves]) {
      const speed = w.kind === 'blade' ? WAVE_SPEED : w.kind === 'frost' ? FROST_SPEED : GHOST_SPEED;
      if (w.prey?.down || w.prey?.hidden) w.prey = undefined;
      // Chia nhỏ quãng bay để không nhảy qua mục tiêu khi khung hình chậm.
      const steps = Math.ceil((speed * seconds) / 4);
      const step = (speed * seconds) / steps;
      let spent = false;
      for (let i = 0; i < steps && !spent; i++) {
        if (w.prey) {
          const heading = Math.atan2(w.dy, w.dx);
          const turn = Math.atan2(w.prey.y - w.prey.height / 2 - w.y, w.prey.x - w.x) - heading;
          const most = (GHOST_TURN * seconds) / steps;
          const angle = heading + Math.max(-most, Math.min(most, Math.atan2(Math.sin(turn), Math.cos(turn))));
          w.dx = Math.cos(angle);
          w.dy = Math.sin(angle);
        }
        w.x += w.dx * step;
        w.y += w.dy * step;
        const radius = w.kind === 'blade' ? WAVE_RADIUS : FROST_RADIUS;
        for (const t of arena.within(radius + 30, w)) {
          if (w.struck.has(t) || apart(w, { x: t.x, y: t.y - t.height / 2 }) > radius + t.girth) continue;
          w.struck.add(t);
          arena.strike(t, w.damage);
          if (w.kind === 'blade') continue;
          if (w.kind === 'frost') {
            arena.emit({ kind: 'frost-nova', x: t.x, y: t.y - t.height / 2, reach: 16 });
            if (!t.down) arena.chill(t, t.mighty ? MIGHTY_PACE : FROST_PACE, FROST_SECONDS);
          } else if (!t.down) this.haunts.set(t, { left: HAUNT_SECONDS, wait: 1, damage: arena.me.attackPower * HAUNT_POWER });
          spent = true;
          break;
        }
      }
      w.left -= speed * seconds;
      if (spent || w.left <= 0) this.waves.splice(this.waves.indexOf(w), 1);
    }
  }

  private spin(seconds: number): void {
    const { ring, arena } = this;
    if (!ring) return;
    ring.age += seconds;
    ring.left -= seconds;
    ring.wait -= seconds;
    if (ring.wait <= 0) {
      const { body } = arena.me;
      for (const t of arena.within(RING_RANGE).sort((a, b) => apart(a, body) - apart(b, body)).slice(0, RING_MOST)) arena.strike(t, arena.me.attackPower * RING_POWER);
      ring.wait += RING_BEAT;
    }
    if (ring.left <= 0) this.ring = undefined;
  }

  private erupt(seconds: number): void {
    const { arena } = this;
    for (const s of this.spikes) {
      s.wait -= seconds;
      if (s.wait > 0) continue;
      arena.emit({ kind: 'spire', x: s.x, y: s.y });
      for (const t of arena.inRing(s, SPIKE_RADIUS)) {
        if (this.spiked.has(t)) continue;
        this.spiked.add(t);
        arena.strike(t, arena.me.attackPower * SPIKE_POWER);
        t.shove?.(0, 0, SPIKE_DAZE);
      }
    }
    this.spikes = this.spikes.filter((s) => s.wait > 0);
  }

  private burn(seconds: number): void {
    for (const [t, haunt] of this.haunts) {
      haunt.left -= seconds;
      haunt.wait -= seconds;
      if (haunt.wait <= 0 && !t.down) {
        haunt.wait += 1;
        // Ma trơi bám từ trước thì kẻ chui xuống đất cũng không thoát.
        this.arena.strike(t, haunt.damage);
      }
      if (haunt.left <= 0 || t.down) this.haunts.delete(t);
    }
  }

  private drain(seconds: number): void {
    const { tether, arena } = this;
    if (!tether) return;
    const { me } = arena;
    const { prey } = tether;
    if (prey.down || prey.hidden || me.flying || apart(prey, me.body) > TETHER_RANGE + TETHER_SLACK) {
      this.tether = undefined;
      return;
    }
    tether.left -= seconds;
    tether.wait -= seconds;
    if (tether.wait <= 0) {
      tether.wait += TETHER_BEAT;
      const dealt = arena.strike(prey, me.attackPower * TETHER_POWER);
      // Gỗ đá và ảo ảnh thì không có hồn mà rút.
      if (prey.lethal && !prey.phantom && me.heal(dealt * TETHER_HEAL) > 0) arena.emit({ kind: 'leech', x: prey.x, y: prey.y - prey.height / 2 });
    }
    if (tether.left <= 0) this.tether = undefined;
  }
}
