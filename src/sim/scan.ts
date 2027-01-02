/** Quét thần thức: sóng đi tới đâu thì đánh dấu yêu thú, tu sĩ, linh thảo tới đó, và làm lộ kẻ đang ẩn. */
import type { Target } from './combat.ts';
import { realmOf, STAGES } from './cultivation.ts';
import type { Cultivator } from './cultivator.ts';
import type { Point } from './navigator.ts';
import { CORE_LEVEL } from './skills.ts';
import { MARK_SECONDS } from './spiritSense.ts';

/** Hơn kém từ chừng này bậc trở lên mới gọi là mạnh hay yếu hơn mình. */
const GAP = 3;

export type MarkKind = 'weak' | 'even' | 'strong' | 'herb';

export interface Mark {
  kind: MarkKind;
  /** Số giây còn giữ dấu. */
  left: number;
}

export class Scan {
  readonly marks = new Map<Point, Mark>();
  /** Những thứ làn sóng này đã quét qua. */
  private readonly reached = new Set<Point>();
  private wave = 0;

  /** Gọi sau khi sóng đã lan thêm một bước. targets và herbs là mọi thứ đang có mặt quanh đây, lairs là những hang còn con canh. */
  update(seconds: number, me: Cultivator, targets: readonly Target[], herbs: readonly Point[], lairs: readonly (Point & { rank: number })[] = []): void {
    const { sense, eye } = me;
    if (this.marks.size) {
      const present = new Set<Point>([...targets.filter((t) => !t.down), ...herbs, ...lairs]);
      for (const [thing, mark] of this.marks) {
        mark.left -= seconds;
        if (mark.left <= 0 || !present.has(thing)) this.marks.delete(thing);
      }
    }
    if (sense.waves !== this.wave) {
      this.wave = sense.waves;
      this.reached.clear();
    }
    if (!sense.waving) return;
    const { front } = sense;
    const sweeps = (p: Point) => {
      if (this.reached.has(p) || Math.hypot(p.x - eye.x, p.y - eye.y) > front) return false;
      this.reached.add(p);
      return true;
    };
    const mine = STAGES.indexOf(me.stage);
    const judge = (rank: number): MarkKind => (rank - mine >= GAP ? 'strong' : rank - mine <= -GAP ? 'weak' : 'even');
    for (const t of targets) {
      // Cọc gỗ, trụ trận không có bậc thì không để lại dấu.
      if (t.rank === undefined || t.down || !sweeps(t)) continue;
      t.exposed?.(me.stage.level >= CORE_LEVEL && t.rank < STAGES.length && realmOf(STAGES[t.rank]) < realmOf(me.stage));
      if (t.down) continue;
      this.marks.set(t, { kind: judge(t.rank), left: MARK_SECONDS });
    }
    for (const l of lairs) if (sweeps(l)) this.marks.set(l, { kind: judge(l.rank), left: MARK_SECONDS });
    for (const h of herbs) if (sweeps(h)) this.marks.set(h, { kind: 'herb', left: MARK_SECONDS });
  }
}
