/** Huyết Nguyệt Lang Vương: cắn, lao thẳng, tru gọi sói; nổi giận thì lao ba lần liền và gọi mảnh trăng rơi. */
import { Beast } from './beast.ts';
import { apart, Boss, FOLLOW_THROUGH, type Phase } from './boss.ts';
import type { Foe, Landing, Omen } from './combat.ts';
import type { Point } from './navigator.ts';
import { SPECIES } from './species.ts';

type Move = 'bite' | 'charge' | 'howl' | 'moon' | 'nova';

/** Bài đánh của từng giai đoạn, lặp lại từ đầu khi hết, để người chơi học được. */
const PATTERNS: Move[][] = [
  ['bite', 'charge', 'bite', 'howl', 'bite', 'bite', 'charge'],
  ['moon', 'charge', 'bite', 'howl', 'bite', 'bite'],
];
/** Số giây báo trước của từng đòn. */
const WINDUP: Record<Move, number> = { bite: 0.85, charge: 1.1, howl: 1.5, moon: 0.7, nova: 1.7 };
/** Nghỉ sau từng đòn, theo giai đoạn. */
const REST: Record<Move, Phase> = { bite: [1.3, 0.9], charge: [0.6, 0.6], howl: [0.8, 0.6], moon: [2, 2], nova: [1.2, 1.2] };
/** Sát thương so với một cú cắn. */
const POWER = { bite: 1, charge: 1.1, moon: 0.6, nova: 1.4 };

const BITE_AHEAD = 40;
const BITE_RADIUS = 34;
/** Giai đoạn hai cắn thêm nhát nữa, báo trước ngắn hơn. */
const SECOND_BITE = 0.6;
/** Đuổi mãi không tới gần được thì đổi đòn. */
const CHASE_SECONDS = 3;
const CHARGE_LENGTH = 230;
const CHARGE_SPEED = 320;
const CHARGE_WIDTH = 18;
/** Lao liền mấy lần theo giai đoạn; từ lần thứ hai báo trước ngắn hơn. */
const CHARGES = [1, 3];
const NEXT_CHARGE = 0.95;
/** Còn chừng này giây thì chốt hướng lao, đủ để bước ra khỏi đường. */
const CHARGE_LOCK = 0.75;
/** Lao hụt thì choáng; đâm vào vật cứng thì choáng lâu hơn. */
const MISS_DAZE = 1.8;
const CRASH_DAZE = 2.6;
const PACK = [2, 3];
const PACK_RING = 90;
const SHARDS = 6;
const SHARD_EVERY = 0.5;
const SHARD_SPAN = 1;
const SHARD_RADIUS = 26;
const NOVA_RADIUS = 80;

export class WolfKing extends Boss<Move> {
  /** Còn mấy lần nữa trong chuỗi cắn hay chuỗi lao. */
  private combo = 0;
  /** Đã đuổi theo để cắn bao lâu. */
  private chased = 0;
  private called = 0;
  private aimed: Point = { x: 0, y: 0 };
  private dash: { dx: number; dy: number; left: number; struck: boolean; landed: boolean; lane: Omen } | undefined;
  /** Còn mấy mảnh trăng chưa rơi. */
  private shards = 0;
  private shardWait = 0;

  override get lunging(): boolean {
    return this.dash !== undefined || super.lunging;
  }

  override onLanding(landing: Landing): void {
    if (this.dash) this.dash.landed = landing !== 'dodged';
  }

  protected get aim(): Omen | undefined {
    if (this.dash) return this.dash.lane;
    const { x, y } = this.aimed;
    if (this.move === 'bite') return { kind: 'ring', x, y, radius: BITE_RADIUS };
    if (this.move === 'nova') return { kind: 'ring', x: this.x, y: this.y, radius: NOVA_RADIUS };
    if (this.move === 'charge') return { kind: 'lane', x: this.x, y: this.y, dx: x - this.x, dy: y - this.y, width: CHARGE_WIDTH };
    return undefined;
  }

  /** Chọn đòn kế tiếp trong bài; cắn thì phải tới gần đã. */
  protected hunt(seconds: number, prey: Point): void {
    if (!this.enraged && this.health <= this.maxHealth / 2) return this.prepare('nova', prey);
    const pattern = PATTERNS[this.phase];
    const next = pattern[this.turn % pattern.length];
    const side = this.x < prey.x ? -1 : 1;
    const spot = { x: prey.x + side * BITE_AHEAD, y: prey.y };
    const near = apart(this, spot) < 8;
    // Lúc nghỉ vẫn lừ lừ bước tới, nhưng chậm.
    if (!near) this.stepTo(spot, this.speed * (this.rest > 0 ? 0.5 : 1) * seconds);
    this.facingLeft = prey.x < this.x;
    if (this.rest > 0) return;
    if (next === 'howl' && this.pack.filter((w) => !w.down).length > 1) {
      this.turn++;
      return;
    }
    if (next === 'bite' && !near) {
      this.chased += seconds;
      if (this.chased < CHASE_SECONDS) return;
      this.turn++;
      this.chased = 0;
      return;
    }
    this.chased = 0;
    this.turn++;
    this.combo = next === 'charge' ? CHARGES[this.phase] - 1 : next === 'bite' ? this.phase : 0;
    this.prepare(next, prey);
  }

  private prepare(move: Move, prey: Point, seconds = WINDUP[move]): void {
    this.begin(move, seconds);
    this.facingLeft = prey.x < this.x;
    if (move === 'charge') this.aimCharge(prey);
    // Cắn vào ngay trước mõm, không ngắm theo người.
    else this.aimed = { x: this.x + (this.facingLeft ? -BITE_AHEAD : BITE_AHEAD), y: this.y };
  }

  protected override follow(prey: Point): void {
    if (this.move === 'charge' && this.timer > CHARGE_LOCK) this.aimCharge(prey);
  }

  private aimCharge(prey: Point): void {
    const away = apart(this, prey) || 1;
    this.aimed = { x: this.x + ((prey.x - this.x) / away) * CHARGE_LENGTH, y: this.y + ((prey.y - this.y) / away) * CHARGE_LENGTH };
    this.facingLeft = prey.x < this.x;
  }

  /** Hết quãng lấy đà: đòn tới. */
  protected release(foe: Foe, prey: Point): number {
    const { move, aim } = this;
    this.mood = 'fight';
    this.rest = REST[move][this.phase];
    this.striking = FOLLOW_THROUGH;
    switch (move) {
      case 'charge': {
        const length = apart(this, this.aimed) || 1;
        this.mood = 'act';
        this.dash = { dx: (this.aimed.x - this.x) / length, dy: (this.aimed.y - this.y) / length, left: length, struck: false, landed: false, lane: aim! };
        return 0;
      }
      case 'howl':
        this.striking = 0;
        this.signs.push({ kind: 'howl', x: this.x, y: this.y });
        this.callPack(prey);
        return 0;
      case 'moon':
        this.striking = 0;
        this.signs.push({ kind: 'howl', x: this.x, y: this.y });
        this.shards = SHARDS;
        this.shardWait = 0;
        return 0;
      case 'nova':
        this.enraged = true;
        this.turn = 0;
        this.signs.push({ kind: 'nova', x: this.x, y: this.y });
        return this.catches(aim, foe) ? this.design.damage * POWER.nova : 0;
      case 'bite':
        if (this.combo) {
          this.combo--;
          this.prepare('bite', prey, SECOND_BITE);
          this.striking = 0;
        }
        return this.catches(aim, foe) ? this.design.damage * POWER.bite : 0;
    }
  }

  /** Đang lao: chạm người thì trúng một lần. Lần lao cuối mà hụt thì choáng. */
  protected act(seconds: number, foe: Foe): number {
    const { dash } = this;
    if (!dash) {
      this.mood = 'fight';
      return 0;
    }
    let move = Math.min(dash.left, CHARGE_SPEED * seconds);
    let damage = 0;
    let crashed = false;
    while (move > 0.01 && !crashed) {
      const step = Math.min(3, move);
      move -= step;
      dash.left -= step;
      const [x, y] = [this.x + dash.dx * step, this.y + dash.dy * step];
      if (!this.canStand(x, y)) crashed = true;
      else {
        this.x = x;
        this.y = y;
        this.travelled += step;
        this.moving = true;
      }
      if (!dash.struck && apart(this, foe) <= CHARGE_WIDTH && this.catches(dash.lane, foe)) {
        dash.struck = true;
        damage = this.design.damage * POWER.charge;
      }
    }
    if (dash.left > 0.01 && !crashed) return damage;
    // Trúng ngay ở bước cuối thì chưa biết người có đỡ hay né, cứ coi như trúng.
    const missed = !dash.landed && !damage;
    this.dash = undefined;
    this.striking = FOLLOW_THROUGH;
    this.mood = 'fight';
    this.signs.push({ kind: 'dust', x: this.x, y: this.y });
    if (crashed) {
      this.combo = 0;
      this.dazed = CRASH_DAZE;
    } else if (this.combo) {
      this.combo--;
      this.prepare('charge', foe.lure ?? foe, NEXT_CHARGE);
    } else if (missed) this.dazed = MISS_DAZE;
    return damage;
  }

  /** Mảnh trăng rơi xuống đúng chỗ người đang đứng lúc nó hiện ra. */
  protected override tick(seconds: number, prey: Point): void {
    if (!this.shards) return;
    this.shardWait -= seconds;
    if (this.shardWait > 0) return;
    this.shards--;
    this.shardWait += SHARD_EVERY;
    this.drop('moon', prey, SHARD_RADIUS, SHARD_SPAN, POWER.moon);
  }

  protected override touchDown(at: Point): void {
    this.signs.push({ kind: 'shard', x: at.x, y: at.y });
  }

  /** Sói chạy ra từ quanh chỗ người đứng. */
  private callPack(prey: Point): void {
    const wolf = SPECIES.find((s) => s.id === 'wolf')!;
    const count = PACK[this.phase];
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + 0.6 + this.called;
      const spot = { x: prey.x + Math.cos(angle) * PACK_RING, y: prey.y + Math.sin(angle) * PACK_RING * 0.8 };
      const at = this.canStand(spot.x, spot.y) ? spot : { x: this.x, y: this.y };
      this.pack.push(new Beast(wolf, `${this.design.id}~${this.called++}`, at, i === 0 ? -1 : i === 1 ? 1 : 0, this.canStand));
      this.signs.push({ kind: 'dust', ...at });
    }
  }

  protected rouse(): void {
    // Tru một tiếng rồi mới đánh, để người lỡ bước còn kịp lui.
    this.begin('howl', WINDUP.howl);
  }

  protected override halt(): void {
    super.halt();
    this.shards = this.combo = this.chased = 0;
    this.dash = undefined;
  }
}
