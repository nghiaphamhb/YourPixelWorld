/** Luận bàn với đồng đạo: đánh thật nhưng ai còn chừng SPAR_YIELD khí huyết thì hai bên thu tay. Mỗi người mỗi năm một trận. */
import { realmOf, type Stage } from './cultivation.ts';
import type { Cultivator } from './cultivator.ts';
import type { ItemId } from './items.ts';
import type { Rover } from './rover.ts';

export const SPAR_YIELD = 0.2;

/** won, lost: theo phía người chơi; off: bỏ dở, không ai được gì. */
export type SparOutcome = 'won' | 'lost' | 'off';

/** Cảm ngộ bằng chừng này phần tu vi một tầng, theo đối thủ hơn hay kém mấy bậc. */
const INSIGHT = [{ from: 3, share: 0.3 }, { from: 0, share: 0.2 }, { from: -3, share: 0.1 }, { from: -Infinity, share: 0.03 }];
const LOSS_SHARE = 0.05;
/** Thắng lần đầu thì được tặng một viên, theo cảnh giới của người thua. */
const KEEPSAKES: ItemId[] = ['qi-pill', 'gate-pill', 'life-pill', 'life-pill'];

export const insightOf = (outcome: SparOutcome, edge: number): number => (outcome === 'won' ? INSIGHT.find((i) => edge >= i.from)!.share : outcome === 'lost' && edge >= -3 ? LOSS_SHARE : 0);
export const keepsakeOf = (loser: Stage): ItemId => KEEPSAKES[Math.max(0, realmOf(loser))];

export class Bout {
  readonly rover: Rover;
  private readonly me: Cultivator;
  /** Khí huyết lúc bắt đầu; xong trận thì được chữa lại tới mức đó. */
  private readonly before: number;

  constructor(me: Cultivator, rover: Rover) {
    this.me = me;
    this.rover = rover;
    this.before = me.health;
  }

  /** Trả về kết quả đúng một lần, khi vừa xong. */
  update(): SparOutcome | undefined {
    const { me, rover } = this;
    if (!me.dead && rover.sparring && me.health <= me.maxHealth * SPAR_YIELD) rover.yield('lost');
    else if (rover.sparring && (me.dead || me.flying || me.spirit)) rover.yield('off');
    const { outcome } = rover;
    if (!outcome) return rover.sparring ? undefined : 'off';
    rover.outcome = undefined;
    if (!me.dead) me.heal(Math.max(0, this.before - me.health));
    return outcome;
  }
}
