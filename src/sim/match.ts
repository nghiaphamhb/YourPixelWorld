/**
 * Một trận trên lôi đài của đại hội (`tourney.ts`): còn một phần năm khí huyết là thua, ra khỏi đài quá lâu là thua,
 * hết giờ thì ai còn nhiều phần khí huyết hơn thắng. Không ai chết được.
 */
import type { Cultivator } from './cultivator.ts';
import type { Rover } from './rover.ts';
import { SPAR_YIELD } from './spar.ts';
import { inRing, type Duel } from './styles.ts';

/** Hô chừng này giây rồi mới được đánh; một trận dài nhất chừng này; ra ngoài đài được chừng này. */
export const COUNTDOWN = 3;
export const MATCH_SECONDS = 90;
export const RING_OUT = 5;

/** yield: cạn khí huyết; ring: ở ngoài đài quá lâu; time: hết giờ; quit: nhận thua. */
export interface MatchEnd {
  won: boolean;
  how: 'yield' | 'ring' | 'time' | 'quit';
}

export class Match {
  readonly rival: Rover;
  readonly duel: Duel;
  /** Còn mấy giây nữa mới bắt đầu, và còn mấy giây thì hết trận. */
  wait = COUNTDOWN;
  left = MATCH_SECONDS;
  /** Hai bên đã ở ngoài đài bao lâu. */
  readonly strayed = { me: 0, rival: 0 };
  private readonly me: Cultivator;
  private end: MatchEnd | undefined;

  constructor(me: Cultivator, rival: Rover, duel: Duel) {
    this.me = me;
    this.rival = rival;
    this.duel = duel;
  }

  get fighting(): boolean {
    return this.wait <= 0 && !this.end;
  }

  /** Người chơi còn mấy giây để quay lại đài; không ở ngoài thì undefined. */
  get recall(): number | undefined {
    return this.strayed.me > 0 ? Math.max(0, RING_OUT - this.strayed.me) : undefined;
  }

  concede(): void {
    this.finish({ won: false, how: 'quit' });
  }

  /** Trả về kết quả đúng một lần, khi vừa phân thắng bại. */
  update(seconds: number): MatchEnd | undefined {
    const { me, rival, duel } = this;
    if (this.end) return this.report();
    if (this.wait > 0) {
      this.wait -= seconds;
      if (this.wait <= 0) rival.takeStage(duel);
      return undefined;
    }
    this.left -= seconds;
    this.strayed.me = inRing(duel.ring, me.body) ? 0 : this.strayed.me + seconds;
    this.strayed.rival = inRing(duel.ring, rival) ? 0 : this.strayed.rival + seconds;
    if (me.dead || me.health <= me.maxHealth * SPAR_YIELD) this.finish({ won: false, how: 'yield' });
    else if (!rival.sparring) this.finish({ won: true, how: 'yield' });
    else if (this.strayed.me >= RING_OUT) this.finish({ won: false, how: 'ring' });
    else if (this.strayed.rival >= RING_OUT) this.finish({ won: true, how: 'ring' });
    else if (this.left <= 0) this.finish({ won: me.health / me.maxHealth >= rival.vigor, how: 'time' });
    return this.end && this.report();
  }

  private told = false;
  private report(): MatchEnd | undefined {
    if (this.told) return undefined;
    this.told = true;
    return this.end;
  }

  private finish(end: MatchEnd): void {
    this.end ??= end;
    this.rival.yield(end.won ? 'won' : 'lost');
    this.rival.outcome = undefined;
  }
}
