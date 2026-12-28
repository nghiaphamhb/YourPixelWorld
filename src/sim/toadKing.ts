/** Bách Độc Thiềm Vương: phóng lưỡi kéo người, nhảy đè, dậm đất, phun độc. Vũng độc đọng lại nên chỗ đứng hẹp dần. */
import { apart, Boss, FOLLOW_THROUGH, type Phase } from './boss.ts';
import type { Blow, Foe, Landing, Omen } from './combat.ts';
import type { Point } from './navigator.ts';

type Move = 'tongue' | 'leap' | 'slam' | 'spit' | 'burst';

/** Bài đánh của từng giai đoạn, lặp lại từ đầu khi hết, để người chơi học được. */
const PATTERNS: Move[][] = [
  ['tongue', 'leap', 'spit', 'slam', 'leap', 'spit'],
  ['leap', 'spit', 'tongue', 'slam', 'spit'],
];
/** Số giây báo trước của từng đòn; nhảy thì còn thêm quãng bay. */
const WINDUP: Record<Move, number> = { tongue: 0.9, leap: 0.7, slam: 1, spit: 0.8, burst: 1.8 };
/** Nghỉ sau từng đòn, theo giai đoạn. */
const REST: Record<Move, Phase> = { tongue: [1.3, 1], leap: [0.8, 0.8], slam: [1.5, 1.2], spit: [2, 1.8], burst: [1.4, 1.4] };
/** Sát thương so với một cú phóng lưỡi. */
const POWER = { tongue: 1, leap: 1.3, slam: 1.2, spit: 0.6, burst: 1.4 };

const TONGUE_LENGTH = 170;
const TONGUE_WIDTH = 12;
/** Còn chừng này giây thì chốt hướng lưỡi. */
const TONGUE_LOCK = 0.6;
/** Lưỡi cuốn người lại, cách nó chừng này. */
const TONGUE_GAP = 46;
/** Kéo được người tới thì dậm luôn. */
const FOLLOW_UP = 0.85;

const LEAP_LENGTH = 220;
const LEAP_SECONDS = 0.95;
const LEAP_HEIGHT = 80;
const LEAP_RADIUS = 42;
/** Nhảy liền mấy cú theo giai đoạn; từ cú thứ hai lấy đà ngắn hơn. */
const LEAPS = [1, 3];
const NEXT_LEAP = 0.35;
/** Đè hụt thì choáng. */
const MISS_DAZE = 2.2;

const SLAM_RADIUS = 66;
/** Người ở xa hơn chừng này thì khỏi dậm. */
const SLAM_NEAR = 95;
const BURST_RADIUS = 92;

const GLOBS = [4, 6];
const GLOB_EVERY = 0.3;
const GLOB_SPAN = 1.15;
const GLOB_RADIUS = 27;
const GLOB_SPREAD = 62;

/** Vũng độc: đọng bao lâu và nhiều nhất mấy vũng, theo giai đoạn. */
const POOL_SECONDS = [13, 20];
const POOL_MOST = [7, 13];
const LEAP_POOL = 30;
/** Lúc nổi giận, độc bắn ra quanh nó thành một vòng. */
const BURST_POOLS = 7;
const BURST_RING = 135;

/** Lại gần tới đây thì thôi bước. */
const NEAR = 60;

export class ToadKing extends Boss<Move> {
  override readonly headroom = LEAP_HEIGHT;
  /** Còn mấy cú nhảy nữa trong chuỗi. */
  private combo = 0;
  private aimed: Point = { x: 0, y: 0 };
  private flight: { from: Point; to: Point; left: number } | undefined;
  /** Còn mấy bãi độc chưa phun ra. */
  private globs = 0;
  private globWait = 0;
  private spat = 0;
  /** Đòn vừa chạm người trong lượt này, để biết đỡ hay né được đòn nào. */
  private touching: Move | undefined;
  private caught = false;

  protected get aim(): Omen | undefined {
    const { x, y } = this.aimed;
    if (this.move === 'tongue') return { kind: 'lane', x: this.x, y: this.y, dx: x - this.x, dy: y - this.y, width: TONGUE_WIDTH };
    if (this.move === 'leap') return { kind: 'ring', x, y, radius: LEAP_RADIUS };
    if (this.move === 'slam' || this.move === 'burst') return { kind: 'ring', x: this.x, y: this.y, radius: this.move === 'slam' ? SLAM_RADIUS : BURST_RADIUS };
    return undefined;
  }

  protected override get wait(): number {
    // Vùng đáp khép dần suốt cả lúc lấy đà lẫn lúc bay.
    if (this.move !== 'leap') return this.threat;
    const whole = WINDUP.leap + LEAP_SECONDS;
    return this.flight ? this.flight.left / whole : (this.timer + LEAP_SECONDS) / whole;
  }

  override onLanding(landing: Landing): void {
    if (this.touching === 'tongue') this.caught = landing === 'hit';
    if (this.touching === 'leap' && landing === 'dodged' && !this.combo) this.dazed = MISS_DAZE;
    this.touching = undefined;
  }

  protected rouse(): void {
    // Ộp một tiếng rồi phun độc, để người lỡ bước còn kịp lui.
    this.signs.push({ kind: 'howl', x: this.x, y: this.y });
    this.begin('spit', 1.5);
  }

  protected hunt(seconds: number, prey: Point): void {
    if (!this.enraged && this.health <= this.maxHealth / 2) return this.prepare('burst', prey);
    const distance = apart(this, prey);
    this.facingLeft = prey.x < this.x;
    if (this.caught) {
      this.caught = false;
      return this.prepare('slam', prey, FOLLOW_UP);
    }
    if (distance > NEAR) this.stepTo(prey, this.speed * (this.rest > 0 ? 0.5 : 1) * seconds);
    if (this.rest > 0) return;
    const pattern = PATTERNS[this.phase];
    const next = pattern[this.turn++ % pattern.length];
    if (next === 'slam' && distance > SLAM_NEAR) return;
    this.combo = next === 'leap' ? LEAPS[this.phase] - 1 : 0;
    // Lưỡi không với tới thì nhảy lại gần.
    this.prepare(next === 'tongue' && distance > TONGUE_LENGTH ? 'leap' : next, prey);
  }

  private prepare(move: Move, prey: Point, seconds = WINDUP[move]): void {
    this.begin(move, seconds);
    this.follow(prey);
  }

  protected override follow(prey: Point): void {
    const away = apart(this, prey) || 1;
    const toward = (length: number): Point => ({ x: this.x + ((prey.x - this.x) / away) * length, y: this.y + ((prey.y - this.y) / away) * length });
    if (this.move === 'tongue' && this.timer > TONGUE_LOCK) this.aimed = toward(TONGUE_LENGTH);
    else if (this.move === 'leap') {
      const spot = toward(Math.min(away, LEAP_LENGTH));
      this.aimed = this.canStand(spot.x, spot.y) ? spot : { x: this.x, y: this.y };
    } else return;
    this.facingLeft = prey.x < this.x;
  }

  /** Hết quãng lấy đà: đòn tới. */
  protected release(foe: Foe, prey: Point): number | Blow {
    const { move, aim } = this;
    this.mood = 'fight';
    this.rest = REST[move][this.phase];
    const hit = this.catches(aim, foe);
    const damage = this.design.damage * POWER[move];
    switch (move) {
      case 'leap':
        this.mood = 'act';
        this.flight = { from: { x: this.x, y: this.y }, to: this.aimed, left: LEAP_SECONDS };
        this.signs.push({ kind: 'dust', x: this.x, y: this.y });
        return 0;
      case 'tongue':
        this.striking = FOLLOW_THROUGH;
        this.signs.push({ kind: 'tongue', x: this.x, y: this.y, dx: this.aimed.x - this.x, dy: this.aimed.y - this.y });
        if (!hit) return 0;
        this.touching = 'tongue';
        return { damage, drag: Math.max(0, apart(this, foe) - TONGUE_GAP) };
      case 'spit':
        this.globs = GLOBS[this.phase];
        this.globWait = 0;
        return 0;
      case 'slam':
        this.signs.push({ kind: 'quake', x: this.x, y: this.y, reach: SLAM_RADIUS });
        return hit ? damage : 0;
      case 'burst':
        this.enraged = true;
        this.turn = 0;
        this.signs.push({ kind: 'quake', x: this.x, y: this.y, reach: BURST_RADIUS, matter: 'venom' });
        for (let i = 0; i < BURST_POOLS; i++) {
          const angle = (i / BURST_POOLS) * Math.PI * 2 + 0.4;
          this.glob({ x: this.x + Math.cos(angle) * BURST_RING, y: this.y + Math.sin(angle) * BURST_RING * 0.8 });
        }
        this.facingLeft = prey.x < this.x;
        return hit ? damage : 0;
    }
  }

  /** Đang trên không; chạm đất thì đè người và để lại một vũng độc. */
  protected act(seconds: number, foe: Foe): number {
    const { flight } = this;
    if (!flight) {
      this.mood = 'fight';
      return 0;
    }
    flight.left = Math.max(0, flight.left - seconds);
    const t = 1 - flight.left / LEAP_SECONDS;
    this.x = flight.from.x + (flight.to.x - flight.from.x) * t;
    this.y = flight.from.y + (flight.to.y - flight.from.y) * t;
    this.lift = LEAP_HEIGHT * 4 * t * (1 - t);
    if (flight.left > 0) return 0;
    const hit = this.catches(this.aim, foe);
    this.flight = undefined;
    this.lift = 0;
    this.mood = 'fight';
    this.signs.push({ kind: 'quake', x: this.x, y: this.y, reach: LEAP_RADIUS, matter: 'venom' });
    this.spill(this, LEAP_POOL, POOL_SECONDS[this.phase], POOL_MOST[this.phase]);
    if (this.combo) {
      this.combo--;
      this.prepare('leap', foe.lure ?? foe, NEXT_LEAP);
    } else if (!hit) this.dazed = MISS_DAZE;
    if (hit) this.touching = 'leap';
    return hit ? this.design.damage * POWER.leap : 0;
  }

  /** Phun từng bãi: bãi đầu nhắm đúng chỗ người đứng, các bãi sau rơi quanh đó. */
  protected override tick(seconds: number, prey: Point): void {
    this.touching = undefined;
    if (!this.globs) return;
    this.globWait -= seconds;
    if (this.globWait > 0) return;
    const angle = this.spat++ * 2.4;
    const far = this.globs === GLOBS[this.phase] ? 0 : GLOB_SPREAD;
    this.globs--;
    this.globWait += GLOB_EVERY;
    this.glob({ x: prey.x + Math.cos(angle) * far, y: prey.y + Math.sin(angle) * far * 0.8 });
  }

  private glob(at: Point): void {
    this.drop('venom', at, GLOB_RADIUS, GLOB_SPAN, POWER.spit);
  }

  protected override touchDown(at: Point): void {
    this.signs.push({ kind: 'splash', x: at.x, y: at.y });
    this.spill(at, GLOB_RADIUS, POOL_SECONDS[this.phase], POOL_MOST[this.phase]);
  }

  protected override halt(): void {
    super.halt();
    this.combo = this.globs = 0;
    this.flight = undefined;
    this.caught = false;
  }
}
