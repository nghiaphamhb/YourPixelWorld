/**
 * Trấn Thành Thạch Khôi: dựng trụ trận quanh bãi, còn trụ nào đứng thì không đòn nào làm nó sứt mẻ.
 * Phá hết trụ thì nó khựng lại rồi đánh tay không một lúc, tới khi dựng được trận mới. Cú nện của chính nó cũng làm nứt trụ.
 */
import { apart, Boss, covers, FOLLOW_THROUGH, type Phase } from './boss.ts';
import type { Foe, Omen } from './combat.ts';
import type { Point } from './navigator.ts';
import { Pillar } from './pillar.ts';

type Move = 'smash' | 'quake' | 'spikes' | 'raise';

/** Bài đánh của từng giai đoạn, lặp lại từ đầu khi hết. Dựng trận thì xen vào khi tới lúc. */
const PATTERNS: Move[][] = [
  ['smash', 'spikes', 'smash', 'quake'],
  ['spikes', 'smash', 'quake', 'smash'],
];
/** Số giây báo trước của từng đòn. */
const WINDUP: Record<Move, number> = { smash: 0.95, quake: 1.25, spikes: 0.6, raise: 1.7 };
/** Nghỉ sau từng đòn, theo giai đoạn. */
const REST: Record<Move, Phase> = { smash: [1.5, 1.1], quake: [2, 1.7], spikes: [2, 1.8], raise: [1.5, 1.3] };
/** Sát thương so với một cú đấm. */
const POWER = { smash: 1, quake: 1.2, raise: 1.2, spikes: 0.9, beam: 0.7 };

const SMASH_AHEAD = 44;
const SMASH_RADIUS = 38;
const QUAKE_RADIUS = 86;
const RAISE_RADIUS = 78;
/** Đuổi mãi không tới gần được thì đổi đòn. */
const CHASE_SECONDS = 3.5;
/** Đấm liền mấy cú, và lấy đà lại bao lâu. */
const COMBO: Phase = [1, 2];
const RECOIL = 0.3;
const AGAIN = 0.7;

/** Cột đá trồi lên thành hàng về phía người, lần lượt từ gần tới xa; nổi giận thì xoè ra ba hàng. */
const SPIKES = 6;
const SPIKE_FIRST = 56;
const SPIKE_GAP = 34;
const SPIKE_RADIUS = 17;
const SPIKE_SPAN = 0.8;
const SPIKE_LAG = 0.14;
const SPIKE_FAN: number[][] = [[0], [-0.62, 0, 0.62]];

/** Trụ trận: bao nhiêu cái, đứng cách chỗ nằm bao xa, chịu được chừng này phần khí huyết của boss. */
const PILLARS: Phase = [3, 4];
const PILLAR_FAR = 120;
const PILLAR_HEALTH = 0.09;
/** Cú nện của boss trúng trụ thì trụ mất chừng này phần. */
const SELF_CRACK = 0.4;
/** Vỡ trận thì khựng lại, rồi chừng này giây sau mới dựng trận mới được. */
const STUNNED = 3.5;
const OPEN_SECONDS: Phase = [20, 18];

/** Tia từ trụ: cứ bao lâu một lượt, mỗi lượt mấy trụ bắn. Báo rồi thì không đổi hướng nữa. */
const BEAM_EVERY: Phase = [3.8, 3.4];
const BEAMS: Phase = [1, 2];
const BEAM_FIRST = 2.2;
const BEAM_SPAN = 1.15;
const BEAM_LENGTH = 300;
const BEAM_WIDTH = 10;

export class StoneKing extends Boss<Move> {
  /** Còn mấy cú đấm nữa trong chuỗi. */
  private combo = 0;
  private chased = 0;
  private aimed: Point = { x: 0, y: 0 };
  /** Đang có trận che; trụ cuối vừa vỡ thì mới tắt. */
  private warded = false;
  /** Còn bao lâu nữa thì dựng được trận mới. */
  private open = 0;
  private raised = 0;
  private beamWait = 0;
  private beamTurn = 0;

  /** Các trụ còn đứng; còn cái nào thì trận còn che cho boss. */
  override get ward(): readonly Pillar[] | undefined {
    const standing = this.pillars.filter((p) => !p.down);
    return standing.length ? standing : undefined;
  }

  protected get aim(): Omen | undefined {
    if (this.move === 'smash') return { kind: 'ring', ...this.aimed, radius: SMASH_RADIUS };
    if (this.move === 'quake') return { kind: 'ring', x: this.x, y: this.y, radius: QUAKE_RADIUS };
    if (this.move === 'raise') return { kind: 'ring', x: this.x, y: this.y, radius: RAISE_RADIUS };
    return undefined;
  }

  override hurt(amount: number): number {
    if (!this.ward) return super.hurt(amount);
    this.signs.push({ kind: 'ward', x: this.x, y: this.y });
    return 0;
  }

  protected rouse(): void {
    this.signs.push({ kind: 'howl', x: this.x, y: this.y });
    this.combo = 0;
    this.begin('raise', WINDUP.raise);
  }

  protected hunt(seconds: number, prey: Point): void {
    if (!this.ward && (this.open <= 0 || (!this.enraged && this.health <= this.maxHealth / 2))) {
      this.combo = 0;
      return this.prepare('raise', prey);
    }
    if (this.combo) {
      // Nắm đấm còn cắm dưới cát nên đứng yên.
      if (this.rest > 0) return;
      this.combo--;
      return this.prepare('smash', prey, AGAIN);
    }
    const spot = { x: prey.x + (this.x < prey.x ? -SMASH_AHEAD : SMASH_AHEAD), y: prey.y };
    const near = apart(this, spot) < 8;
    if (!near) this.stepTo(spot, this.speed * (this.rest > 0 ? 0.5 : 1) * seconds);
    this.facingLeft = prey.x < this.x;
    if (this.rest > 0) return;
    const pattern = PATTERNS[this.phase];
    const next = pattern[this.turn % pattern.length];
    // Đấm và dậm đất thì phải tới gần đã.
    if (next !== 'spikes' && !near) {
      this.chased += seconds;
      if (this.chased < CHASE_SECONDS) return;
      this.turn++;
      this.chased = 0;
      return;
    }
    this.chased = 0;
    this.turn++;
    this.combo = next === 'smash' ? COMBO[this.phase] - 1 : 0;
    this.prepare(next, prey);
  }

  private prepare(move: Move, prey: Point, seconds = WINDUP[move]): void {
    this.begin(move, seconds);
    this.facingLeft = prey.x < this.x;
    // Đấm xuống ngay trước mặt, không ngắm theo người.
    this.aimed = { x: this.x + (this.facingLeft ? -SMASH_AHEAD : SMASH_AHEAD), y: this.y };
  }

  protected release(foe: Foe, prey: Point): number {
    const { move, aim } = this;
    this.mood = 'fight';
    this.rest = this.combo ? RECOIL : REST[move][this.phase];
    this.striking = FOLLOW_THROUGH;
    const hit = this.catches(aim, foe);
    switch (move) {
      case 'smash':
        this.signs.push({ kind: 'quake', ...this.aimed, reach: SMASH_RADIUS });
        this.crack(aim!);
        break;
      case 'quake':
        this.signs.push({ kind: 'quake', x: this.x, y: this.y, reach: QUAKE_RADIUS });
        this.crack(aim!);
        break;
      case 'spikes':
        this.plantSpikes(prey);
        return 0;
      case 'raise':
        if (this.health <= this.maxHealth / 2 && !this.enraged) {
          this.enraged = true;
          this.turn = 0;
        }
        this.signs.push({ kind: 'quake', x: this.x, y: this.y, reach: RAISE_RADIUS });
        this.raise();
        break;
    }
    return hit ? this.design.damage * POWER[move] : 0;
  }

  /** Cú nện trúng cả trụ của chính nó. */
  private crack(omen: Omen): void {
    for (const p of this.ward ?? []) {
      if (covers(omen, p)) this.signs.push({ kind: 'hit', x: p.x, y: p.y, amount: p.hurt(p.maxHealth * SELF_CRACK), dulled: true });
    }
  }

  private plantSpikes(prey: Point): void {
    const heading = Math.atan2(prey.y - this.y, prey.x - this.x);
    for (const turn of SPIKE_FAN[this.phase]) {
      for (let i = 0; i < SPIKES; i++) {
        const far = SPIKE_FIRST + i * SPIKE_GAP;
        const [x, y] = [this.x + Math.cos(heading + turn) * far, this.y + Math.sin(heading + turn) * far];
        this.plant({ kind: 'ring', x, y, radius: SPIKE_RADIUS }, SPIKE_SPAN + i * SPIKE_LAG, POWER.spikes);
      }
    }
  }

  /** Trụ mọc quanh chỗ nằm chứ không quanh người, mỗi lần dựng thì xoay đi một góc. */
  private raise(): void {
    const count = PILLARS[this.phase];
    this.pillars = Array.from({ length: count }, (_, i) => {
      const angle = -Math.PI / 2 + ((i + (this.raised % 2) / 2) / count) * Math.PI * 2;
      const at = (far: number) => ({ x: Math.round(this.lair.x + Math.cos(angle) * far), y: Math.round(this.lair.y + Math.sin(angle) * far * 0.8) });
      // Vướng tường hay đá thì mọc gần vào trong.
      const spot = [PILLAR_FAR, PILLAR_FAR * 0.8, PILLAR_FAR * 0.6].map(at).find((p) => this.canStand(p.x, p.y)) ?? at(PILLAR_FAR * 0.4);
      this.signs.push({ kind: 'dust', ...spot });
      return new Pillar(spot, Math.round(this.maxHealth * PILLAR_HEALTH));
    });
    this.raised++;
    this.warded = true;
    this.beamWait = BEAM_FIRST;
  }

  protected act(): number {
    this.mood = 'fight';
    return 0;
  }

  protected override tick(seconds: number, prey: Point): void {
    const { ward } = this;
    if (!ward) {
      if (this.warded) this.breakWard();
      else this.open -= seconds;
      return;
    }
    this.beamWait -= seconds;
    if (this.beamWait > 0) return;
    this.beamWait += BEAM_EVERY[this.phase];
    for (let i = 0; i < Math.min(BEAMS[this.phase], ward.length); i++) this.fire(ward[this.beamTurn++ % ward.length], prey);
  }

  /** Trụ cuối vừa vỡ: đòn đang lấy đà cũng bỏ dở, đứng khựng cho người ta chém. */
  private breakWard(): void {
    this.warded = false;
    this.open = OPEN_SECONDS[this.phase];
    this.dazed = STUNNED;
    this.combo = 0;
    this.mood = 'fight';
    this.signs.push({ kind: 'note', x: this.x, y: this.y, text: 'Vỡ trận!' });
  }

  private fire(from: Pillar, prey: Point): void {
    const away = apart(from, prey);
    const [ux, uy] = away > 1 ? [(prey.x - from.x) / away, (prey.y - from.y) / away] : [0, 1];
    from.charge = BEAM_SPAN;
    this.plant({ kind: 'lane', x: from.x, y: from.y, dx: ux * BEAM_LENGTH, dy: uy * BEAM_LENGTH, width: BEAM_WIDTH }, BEAM_SPAN, POWER.beam, from);
  }

  protected override touchDown(omen: Omen): void {
    if (omen.kind === 'lane') this.signs.push({ kind: 'beam', x: omen.x, y: omen.y, dx: omen.dx, dy: omen.dy });
    else this.signs.push({ kind: 'spire', x: omen.x, y: omen.y });
  }

  protected override halt(): void {
    super.halt();
    this.combo = this.chased = this.open = this.raised = 0;
    this.warded = false;
  }
}
