/**
 * Hư Không Thú: chui vào hư không rồi hiện ra đúng chỗ người đứng, mắt phóng tia, và làm hư không sụp xuống cả một vòng rộng, chỉ sát thân nó là yên.
 * Nó xé từng cặp khe nứt trên sân: người bước vào khe này thì ra ở khe kia, nhưng khe sắp khép thì nổ. Hiện ra hụt cả lượt thì nó choáng.
 */
import { apart, Boss, FOLLOW_THROUGH, type Phase, type Rift } from './boss.ts';
import type { Foe, Landing, Omen, Zone } from './combat.ts';
import type { Point } from './navigator.ts';

type Move = 'lash' | 'vanish' | 'gaze' | 'tear' | 'collapse' | 'burst';

/** Bài đánh của từng giai đoạn, lặp lại từ đầu khi hết, để người chơi học được. */
const PATTERNS: Move[][] = [
  ['lash', 'vanish', 'tear', 'gaze', 'lash', 'collapse'],
  ['vanish', 'tear', 'collapse', 'lash', 'gaze'],
];
/** Số giây báo trước của từng đòn. Biến mất thì chưa đánh ai, lúc hiện ra mới có vùng báo riêng. */
const WINDUP: Record<Move, number> = { lash: 0.9, vanish: 0.5, gaze: 1.15, tear: 0.9, collapse: 1.7, burst: 1.8 };
/** Nghỉ sau từng đòn, theo giai đoạn. */
const REST: Record<Move, Phase> = { lash: [1.4, 1], vanish: [1.4, 1.2], gaze: [1.7, 1.4], tear: [1, 0.8], collapse: [2, 1.7], burst: [2, 2] };
/** Sát thương so với một cú quật. */
const POWER = { lash: 1, emerge: 1.1, gaze: 0.9, collapse: 1.3, burst: 1.4, rift: 0.9 };

const LASH_AHEAD = 42;
const LASH_RADIUS = 36;
/** Đuổi mãi không tới gần được thì đổi đòn. */
const CHASE_SECONDS = 3;

/** Mỗi lượt biến mất mấy lần, mỗi lần mất bao lâu mới hiện ra; chỗ hiện ra chốt ngay lúc biến mất. */
const JUMPS: Phase = [1, 3];
const GONE_SECONDS: Phase = [1.05, 0.95];
const EMERGE_RADIUS = 42;
const BEHIND = 2;
/** Hiện ra rồi thì chừng này giây sau mới biến mất lần nữa. */
const BETWEEN = 0.3;
/** Hiện ra hụt cả lượt thì choáng. */
const LOST = 2.6;

const GAZE_LENGTH = 290;
const GAZE_WIDTH = 12;
/** Còn chừng này giây thì chốt hướng tia. */
const GAZE_LOCK = 0.65;
const GAZE_FAN: number[][] = [[0], [-0.55, 0, 0.55]];

/** Hư không sụp: từ mép trong tới mép ngoài đều trúng, sát thân nó thì không. */
const COLLAPSE_RADIUS = 190;
const COLLAPSE_EYE = 64;
const BURST_RADIUS = 96;

/** Khe nứt: mấy cặp, mở bao lâu, khép lại thì nổ trong vòng này và báo trước chừng này giây. */
const PAIRS: Phase = [1, 2];
const RIFT_SECONDS: Phase = [11, 12];
const RIFT_WARN = 1.4;
const RIFT_BLAST = 44;
/** Khe gần mở cách người chừng này, khe xa ở phía bên kia sân. */
const RIFT_NEAR = 74;
const RIFT_FAR = 130;

export class VoidBeast extends Boss<Move> {
  private chased = 0;
  private aimed: Point = { x: 0, y: 0 };
  /** Đang ở trong hư không, còn bao nhiêu giây thì hiện ra. */
  private gone = 0;
  /** Còn mấy lần biến mất nữa trong lượt này. */
  private jumps = 0;
  /** Vừa hiện ra trúng chỗ người, chờ xem người có đỡ hay né được. */
  private judged = false;
  /** Người đã dính đòn trong lượt biến mất này. */
  private scathed = false;
  private torn = 0;
  /** Khe đã báo nổ. */
  private readonly closing = new Set<Rift>();

  /** Ở trong hư không thì không ai đánh tới. */
  override get hidden(): boolean {
    return this.gone > 0;
  }

  protected get aim(): Omen | undefined {
    const { x, y, move } = this;
    if (this.gone) return { kind: 'ring', ...this.aimed, radius: EMERGE_RADIUS };
    if (move === 'lash') return { kind: 'ring', ...this.aimed, radius: LASH_RADIUS };
    if (move === 'burst') return { kind: 'ring', x, y, radius: BURST_RADIUS };
    if (move === 'collapse') return { kind: 'band', x, y, radius: COLLAPSE_RADIUS, width: COLLAPSE_RADIUS - COLLAPSE_EYE };
    return undefined;
  }

  protected override get wait(): number {
    return this.gone ? this.gone / GONE_SECONDS[this.phase] : super.wait;
  }

  override get zones(): readonly Zone[] {
    if (this.mood !== 'windup' || this.move !== 'gaze') return super.zones;
    return [...this.gazes.map((omen) => ({ omen, left: this.wait })), ...super.zones];
  }

  private get gazes(): Extract<Omen, { kind: 'lane' }>[] {
    const { x, y } = this;
    const heading = Math.atan2(this.aimed.y - y, this.aimed.x - x);
    return GAZE_FAN[this.phase].map((turn) => ({ kind: 'lane', x, y, dx: Math.cos(heading + turn) * GAZE_LENGTH, dy: Math.sin(heading + turn) * GAZE_LENGTH, width: GAZE_WIDTH }));
  }

  override onLanding(landing: Landing): void {
    if (!this.judged) return;
    this.judged = false;
    if (landing !== 'dodged') this.scathed = true;
    else this.stagger();
  }

  protected rouse(): void {
    this.signs.push({ kind: 'howl', x: this.x, y: this.y });
    this.jumps = 0;
    // Xé khe nứt trước, để người lỡ bước còn kịp lui.
    this.begin('tear', 1.5);
  }

  protected hunt(seconds: number, prey: Point): void {
    if (this.jumps) {
      if (this.rest <= 0) this.slip(prey);
      return;
    }
    if (!this.enraged && this.health <= this.maxHealth / 2) return this.prepare('burst', prey);
    const spot = { x: prey.x + (this.x < prey.x ? -LASH_AHEAD : LASH_AHEAD), y: prey.y };
    const near = apart(this, spot) < 8;
    if (!near) this.stepTo(spot, this.speed * (this.rest > 0 ? 0.5 : 1) * seconds);
    this.facingLeft = prey.x < this.x;
    if (this.rest > 0) return;
    const pattern = PATTERNS[this.phase];
    const next = pattern[this.turn % pattern.length];
    // Khe cũ còn mở thì chưa xé thêm.
    if (next === 'tear' && this.rifts.length) {
      this.turn++;
      return;
    }
    if (next === 'lash' && !near) {
      this.chased += seconds;
      if (this.chased < CHASE_SECONDS) return;
      this.turn++;
      this.chased = 0;
      return;
    }
    this.chased = 0;
    this.turn++;
    this.prepare(next, prey);
  }

  private prepare(move: Move, prey: Point): void {
    this.begin(move, WINDUP[move]);
    this.facingLeft = prey.x < this.x;
    // Quật ngay trước mặt, không ngắm theo người.
    this.aimed = move === 'gaze' ? { x: prey.x, y: prey.y } : { x: this.x + (this.facingLeft ? -LASH_AHEAD : LASH_AHEAD), y: this.y };
  }

  protected override follow(prey: Point): void {
    if (this.move !== 'gaze' || this.timer <= GAZE_LOCK) return;
    this.aimed = { x: prey.x, y: prey.y };
    this.facingLeft = prey.x < this.x;
  }

  protected release(foe: Foe, prey: Point): number {
    const { move, aim, gazes, x, y } = this;
    this.mood = 'fight';
    this.rest = REST[move][this.phase];
    this.striking = FOLLOW_THROUGH;
    switch (move) {
      case 'vanish':
        this.jumps = JUMPS[this.phase];
        this.scathed = false;
        this.slip(prey);
        return 0;
      case 'tear':
        this.striking = 0;
        this.tear(prey);
        return 0;
      case 'gaze':
        for (const { dx, dy } of gazes) this.signs.push({ kind: 'gaze', x, y, dx, dy });
        return gazes.some((omen) => this.catches(omen, foe)) ? this.design.damage * POWER.gaze : 0;
      case 'collapse':
        this.signs.push({ kind: 'collapse', x, y, reach: COLLAPSE_RADIUS, hollow: COLLAPSE_EYE });
        break;
      case 'burst':
        this.enraged = true;
        this.turn = 0;
        this.signs.push({ kind: 'collapse', x, y, reach: BURST_RADIUS, hollow: 0 });
        break;
      case 'lash':
        this.signs.push({ kind: 'rend', ...this.aimed });
        break;
    }
    return this.catches(aim, foe) ? this.design.damage * POWER[move] : 0;
  }

  /** Biến vào hư không; chỗ sẽ hiện ra là chỗ người đang đứng lúc này. */
  private slip(prey: Point): void {
    this.jumps--;
    this.mood = 'act';
    this.striking = 0;
    this.gone = GONE_SECONDS[this.phase];
    this.aimed = { x: prey.x, y: prey.y };
    this.signs.push({ kind: 'rend', x: this.x, y: this.y });
  }

  /** Đang ở trong hư không: hết giờ thì hiện ra và quật quanh mình. */
  protected act(seconds: number, foe: Foe): number {
    this.gone -= seconds;
    if (this.gone > 0) return 0;
    const { aimed } = this;
    this.gone = 0;
    this.mood = 'fight';
    this.striking = FOLLOW_THROUGH;
    // Đứng nhích ra sau một chút để không che mất người.
    if (this.canStand(aimed.x, aimed.y - BEHIND)) {
      this.x = aimed.x;
      this.y = aimed.y - BEHIND;
    }
    this.facingLeft = foe.x < this.x;
    this.rest = this.jumps ? BETWEEN : REST.vanish[this.phase];
    this.signs.push({ kind: 'rend', ...aimed });
    if (this.catches({ kind: 'ring', ...aimed, radius: EMERGE_RADIUS }, foe)) {
      this.judged = true;
      return this.design.damage * POWER.emerge;
    }
    this.stagger();
    return 0;
  }

  /** Lần hiện ra cuối cùng mà cả lượt không trúng ai thì choáng. */
  private stagger(): void {
    if (!this.jumps && !this.scathed) this.dazed = LOST;
  }

  /** Xé từng cặp khe: một khe gần người, khe kia ở phía bên kia sân. */
  private tear(prey: Point): void {
    const { lair } = this;
    for (let pair = 0; pair < PAIRS[this.phase]; pair++) {
      const angle = this.torn++ * 2.4;
      const across = Math.atan2(lair.y - prey.y, lair.x - prey.x) + (pair ? 0.9 : -0.4);
      const near = this.opening(prey, prey, prey, angle, RIFT_NEAR);
      const away = this.opening(lair, near, prey, across, RIFT_FAR);
      const left = RIFT_SECONDS[this.phase];
      const one: Rift = { ...near, left, pair };
      const other: Rift = { ...away, left, pair, twin: one };
      one.twin = other;
      this.rifts.push(one, other);
    }
  }

  /** Một chỗ đứng được quanh from, không đè lên khe khác, không mở ngay dưới chân người. */
  private opening(from: Point, other: Point, prey: Point, angle: number, far: number): Point {
    const free = (p: Point) => this.canStand(p.x, p.y) && apart(p, other) > 50 && apart(p, prey) > 50 && this.rifts.every((r) => apart(r, p) > 50);
    for (let i = 0; i < 24; i++) {
      const [turn, reach] = [angle + (i % 12) * 0.52, i < 12 ? far : far * 0.75];
      const spot = { x: Math.round(from.x + Math.cos(turn) * reach), y: Math.round(from.y + Math.sin(turn) * reach * 0.8) };
      if (free(spot)) return spot;
    }
    return { x: this.x, y: this.y };
  }

  protected override tick(): void {
    this.judged = false;
    for (const rift of this.rifts) {
      if (rift.left > RIFT_WARN || this.closing.has(rift)) continue;
      this.closing.add(rift);
      this.plant({ kind: 'ring', x: rift.x, y: rift.y, radius: RIFT_BLAST }, rift.left, POWER.rift);
    }
  }

  protected override touchDown(omen: Omen): void {
    this.signs.push({ kind: 'rend', x: omen.x, y: omen.y });
  }

  protected override halt(): void {
    super.halt();
    this.gone = this.jumps = this.chased = 0;
    this.judged = this.scathed = false;
    this.closing.clear();
  }
}
