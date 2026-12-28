/** Ma Uyên Cự Viên: đấm trước mặt, nứt đất phun lửa, ném đá, dậm đất cho vòng lửa lan ra. Nhảy qua được vòng lửa cuối thì nó hụt hơi. */
import { apart, Boss, FOLLOW_THROUGH, type Phase } from './boss.ts';
import type { Foe, Landing, Omen } from './combat.ts';
import type { Point } from './navigator.ts';

type Move = 'smash' | 'fissure' | 'stomp' | 'rocks' | 'erupt';

/** Bài đánh của từng giai đoạn, lặp lại từ đầu khi hết, để người chơi học được. */
const PATTERNS: Move[][] = [
  ['smash', 'stomp', 'fissure', 'smash', 'rocks', 'stomp'],
  ['fissure', 'stomp', 'smash', 'rocks', 'smash', 'stomp'],
];
/** Số giây báo trước của từng đòn. */
const WINDUP: Record<Move, number> = { smash: 0.9, fissure: 1.05, stomp: 1.2, rocks: 0.8, erupt: 1.8 };
/** Nghỉ sau từng đòn, theo giai đoạn. */
const REST: Record<Move, Phase> = { smash: [1.3, 0.9], fissure: [1.2, 1], stomp: [2.2, 1.8], rocks: [1.8, 1.8], erupt: [2, 2] };
/** Sát thương so với một cú đấm. */
const POWER = { smash: 1, fissure: 1.1, stomp: 1.2, wave: 0.8, rocks: 0.7, erupt: 1.4 };

const SMASH_AHEAD = 44;
const SMASH_RADIUS = 36;
/** Đuổi mãi không tới gần được thì đổi đòn. */
const CHASE_SECONDS = 3;

const FISSURE_LENGTH = 230;
const FISSURE_WIDTH = 14;
/** Còn chừng này giây thì chốt hướng nứt, đủ để bước ra khỏi đường. */
const FISSURE_LOCK = 0.6;

const STOMP_RADIUS = 56;
const ERUPT_RADIUS = 94;
/** Vòng lửa lan nhanh gấp đôi người đi bộ, nên phải nhảy chứ chạy không thoát. */
const WAVE_SPEED = 120;
const WAVE_REACH = 280;

/** Đấm, nứt đất, dậm liền mấy lần theo giai đoạn. */
const COMBO: Partial<Record<Move, Phase>> = { smash: [1, 2], fissure: [1, 2], stomp: [2, 3] };
/**
 * Giữa hai lần liền nhau: thu tay về, rồi lấy đà lại. Hai cú dậm phải cách nhau hơn 0,9 giây,
 * vì một cú nhảy kể cả lúc nghỉ chân mất chừng đó.
 */
const RECOIL = 0.25;
const AGAIN: Partial<Record<Move, number>> = { smash: 0.65, fissure: 0.85, stomp: 1 };
/** Dậm cả chuỗi mà không trúng ai thì hụt hơi. */
const WINDED = 2.4;

const ROCKS = [4, 6];
const ROCK_EVERY = 0.45;
const ROCK_SPAN = 1.15;
const ROCK_RADIUS = 27;
const ROCK_SPREAD = 56;
/** Lúc nổi giận thì đợi vòng lửa lan qua rồi đá mới rơi. */
const ROCK_LATE = 1.4;

export class ApeKing extends Boss<Move> {
  /** Còn mấy lần nữa trong chuỗi đang đánh. */
  private combo = 0;
  /** Đã đuổi theo để đấm bao lâu. */
  private chased = 0;
  private aimed: Point = { x: 0, y: 0 };
  /** Còn mấy tảng đá chưa ném. */
  private rocks = 0;
  private rockWait = 0;
  private thrown = 0;
  /** Cú dậm hay vòng lửa vừa chạm người trong lượt này, để biết đỡ hay né được. */
  private shaking = false;
  /** Người đã dính đòn trong chuỗi dậm này. */
  private scathed = false;

  protected get aim(): Omen | undefined {
    const { x, y } = this.aimed;
    if (this.move === 'smash') return { kind: 'ring', x, y, radius: SMASH_RADIUS };
    if (this.move === 'fissure') return { kind: 'lane', x: this.x, y: this.y, dx: x - this.x, dy: y - this.y, width: FISSURE_WIDTH };
    if (this.move === 'stomp' || this.move === 'erupt') return { kind: 'ring', x: this.x, y: this.y, radius: this.move === 'stomp' ? STOMP_RADIUS : ERUPT_RADIUS };
    return undefined;
  }

  override onLanding(landing: Landing): void {
    if (!this.shaking) return;
    this.shaking = false;
    if (landing !== 'dodged') this.scathed = true;
    else if (!this.combo && !this.scathed && this.mood === 'fight') this.dazed = WINDED;
  }

  protected rouse(): void {
    // Gầm lên rồi dậm một cú, để người lỡ bước còn kịp lui, và thấy vòng lửa lan ra thế nào.
    this.signs.push({ kind: 'howl', x: this.x, y: this.y });
    this.combo = 0;
    this.scathed = false;
    this.begin('stomp', 1.6);
  }

  /** Chọn đòn kế tiếp trong bài; đấm thì phải tới gần đã. */
  protected hunt(seconds: number, prey: Point): void {
    if (!this.enraged && this.health <= this.maxHealth / 2) {
      this.combo = 0;
      return this.prepare('erupt', prey);
    }
    if (this.combo) {
      // Tay còn cắm dưới đất nên đứng yên.
      if (this.rest > 0) return;
      this.combo--;
      return this.prepare(this.move, prey, AGAIN[this.move]);
    }
    const spot = { x: prey.x + (this.x < prey.x ? -SMASH_AHEAD : SMASH_AHEAD), y: prey.y };
    const near = apart(this, spot) < 8;
    if (!near) this.stepTo(spot, this.speed * (this.rest > 0 ? 0.5 : 1) * seconds);
    this.facingLeft = prey.x < this.x;
    if (this.rest > 0) return;
    const pattern = PATTERNS[this.phase];
    const next = pattern[this.turn % pattern.length];
    if (next === 'smash' && !near) {
      this.chased += seconds;
      if (this.chased < CHASE_SECONDS) return;
      this.turn++;
      this.chased = 0;
      return;
    }
    this.chased = 0;
    this.turn++;
    this.combo = (COMBO[next]?.[this.phase] ?? 1) - 1;
    this.scathed = false;
    this.prepare(next, prey);
  }

  private prepare(move: Move, prey: Point, seconds = WINDUP[move]): void {
    this.begin(move, seconds);
    this.facingLeft = prey.x < this.x;
    if (move === 'fissure') this.aimFissure(prey);
    // Đấm xuống ngay trước mặt, không ngắm theo người.
    else this.aimed = { x: this.x + (this.facingLeft ? -SMASH_AHEAD : SMASH_AHEAD), y: this.y };
  }

  protected override follow(prey: Point): void {
    if (this.move === 'fissure' && this.timer > FISSURE_LOCK) this.aimFissure(prey);
  }

  private aimFissure(prey: Point): void {
    const away = apart(this, prey) || 1;
    this.aimed = { x: this.x + ((prey.x - this.x) / away) * FISSURE_LENGTH, y: this.y + ((prey.y - this.y) / away) * FISSURE_LENGTH };
    this.facingLeft = prey.x < this.x;
  }

  /** Hết quãng lấy đà: đòn tới. */
  protected release(foe: Foe): number {
    const { move, aim } = this;
    this.mood = 'fight';
    this.rest = this.combo ? RECOIL : REST[move][this.phase];
    this.striking = FOLLOW_THROUGH;
    const hit = this.catches(aim, foe);
    switch (move) {
      case 'smash':
        this.signs.push({ kind: 'quake', ...this.aimed, reach: SMASH_RADIUS });
        break;
      case 'fissure':
        this.signs.push({ kind: 'fissure', x: this.x, y: this.y, dx: this.aimed.x - this.x, dy: this.aimed.y - this.y });
        break;
      case 'rocks':
        this.rocks = ROCKS[this.phase];
        this.rockWait = 0;
        return 0;
      case 'erupt':
        this.enraged = true;
        this.turn = 0;
        this.rest = REST.erupt[1];
        this.rocks = ROCKS[1];
        this.rockWait = ROCK_LATE;
        this.pound(ERUPT_RADIUS, hit);
        break;
      case 'stomp':
        this.shaking = hit;
        this.pound(STOMP_RADIUS, hit);
        break;
    }
    return hit ? this.design.damage * POWER[move] : 0;
  }

  /** Nắm đấm nện xuống: đất nổ quanh chân, rồi vòng lửa lan ra. Người đứng ngoài chỗ nổ có chừng một phần ba giây để nhảy. */
  private pound(radius: number, inside: boolean): void {
    this.signs.push({ kind: 'quake', x: this.x, y: this.y, reach: radius, matter: 'fire' });
    this.send(WAVE_REACH, WAVE_SPEED, POWER.wave, inside);
  }

  protected act(): number {
    this.mood = 'fight';
    return 0;
  }

  protected override sweepOver(): void {
    this.shaking = true;
  }

  /** Ném từng tảng: tảng lẻ nhắm đúng chỗ người đứng, tảng chẵn rơi quanh đó. */
  protected override tick(seconds: number, prey: Point): void {
    this.shaking = false;
    if (!this.rocks) return;
    this.rockWait -= seconds;
    if (this.rockWait > 0) return;
    this.rocks--;
    this.rockWait += ROCK_EVERY;
    const far = this.thrown % 2 ? ROCK_SPREAD : 0;
    const angle = this.thrown++ * 2.4;
    this.drop('rock', { x: prey.x + Math.cos(angle) * far, y: prey.y + Math.sin(angle) * far * 0.8 }, ROCK_RADIUS, ROCK_SPAN, POWER.rocks);
  }

  protected override touchDown(at: Point): void {
    this.signs.push({ kind: 'quake', x: at.x, y: at.y, reach: ROCK_RADIUS, matter: 'fire' });
  }

  protected override halt(): void {
    super.halt();
    this.combo = this.chased = this.rocks = 0;
    this.shaking = this.scathed = false;
  }
}
