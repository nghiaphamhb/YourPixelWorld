/** Bình cảnh và đột phá: những gì cộng vào cơ hội thành công, và một lần xung quan đang diễn ra. */
import type { Cultivator } from './cultivator.ts';
import { Gauge } from './gauge.ts';
import { itemById, type BreakPillId } from './items.ts';

/** minor là bình cảnh ở tầng 3, 6, 9, major là từ Luyện Khí lên Trúc Cơ, core là kết Kim Đan, soul là kết anh. */
export type GateKind = 'minor' | 'major' | 'core' | 'soul';

interface GateRule {
  /** Phần trăm có sẵn. */
  base: number;
  /** Linh khí khá và dồi dào. */
  fairQi: number;
  richQi: number;
  /** Mỗi yêu thú hay kiếp tu đã hạ, và tối đa. */
  battle: number;
  battleMax: number;
  /** Mỗi lần thất bại trước đó, và tối đa. */
  insight: number;
  insightMax: number;
  pill: BreakPillId;
  pillOdds: number;
  /** Mỗi lần xung quan đúng lúc. */
  hit: number;
  /** Số giây vận khí trước mỗi lần xung quan. */
  charge: number;
  /** Động tĩnh: yêu thú nhận ra từ xa gấp mấy lần bình thường. */
  loudness: number;
  /** Thất bại thì mất: phần khí huyết tối đa, phần tu vi của tầng, số năm tuổi thọ. */
  wound: number;
  progressLoss: number;
  years: number;
}

export const GATES: Record<GateKind, GateRule> = {
  minor: { base: 40, fairQi: 8, richQi: 15, battle: 4, battleMax: 20, insight: 10, insightMax: 30, pill: 'gate-pill', pillOdds: 25, hit: 6, charge: 3, loudness: 2, wound: 0.5, progressLoss: 0.3, years: 0 },
  major: { base: 5, fairQi: 5, richQi: 10, battle: 3, battleMax: 15, insight: 10, insightMax: 30, pill: 'foundation-pill', pillOdds: 45, hit: 5, charge: 6, loudness: 4, wound: 0.9, progressLoss: 0, years: 3 },
  core: { base: 3, fairQi: 5, richQi: 10, battle: 3, battleMax: 15, insight: 10, insightMax: 30, pill: 'core-pill', pillOdds: 40, hit: 5, charge: 7, loudness: 5, wound: 0.9, progressLoss: 0, years: 10 },
  soul: { base: 2, fairQi: 5, richQi: 10, battle: 3, battleMax: 15, insight: 10, insightMax: 30, pill: 'soul-pill', pillOdds: 40, hit: 5, charge: 8, loudness: 6, wound: 0.9, progressLoss: 0, years: 30 },
};
export const MAX_ODDS = 95;
/** Phải còn ít nhất chừng này khí huyết mới dám đột phá. */
export const BREAK_HEALTH = 0.8;

export interface Factor {
  label: string;
  percent: number;
}

/** Từng phần của cơ hội thành công, chưa tính các lần xung quan. */
export function breakFactors(me: Cultivator, kind: GateKind, usePill: boolean): Factor[] {
  const rule = GATES[kind];
  const rich = me.qi >= 3;
  return [
    { label: 'Tích luỹ bản thân', percent: rule.base },
    ...(me.root.odds ? [{ label: 'Tạp linh căn, hệ nào cũng cảm ứng được', percent: me.root.odds }] : []),
    { label: `Linh khí ở đây ${rich ? 'dồi dào' : me.qi >= 1.5 ? 'khá' : 'loãng'}`, percent: rich ? rule.richQi : me.qi >= 1.5 ? rule.fairQi : 0 },
    { label: `Thực chiến, đã hạ ${me.battles} kẻ địch`, percent: Math.min(rule.battleMax, me.battles * rule.battle) },
    { label: `Cảm ngộ sau ${me.failures} lần thất bại`, percent: Math.min(rule.insightMax, me.failures * rule.insight) },
    { label: itemById(rule.pill).name, percent: usePill ? rule.pillOdds : 0 },
  ];
}

export const totalOdds = (factors: Factor[]) => Math.min(MAX_ODDS, factors.reduce((sum, f) => sum + f.percent, 0));

export class Trial extends Gauge {
  readonly kind: GateKind;
  /** Đang vận khí, còn chừng này giây mới xung quan được. */
  charge: number;

  private readonly startOdds: number;

  constructor(kind: GateKind, startOdds: number, wit: number, random: () => number) {
    super(wit, random);
    this.kind = kind;
    this.startOdds = startOdds;
    this.charge = GATES[kind].charge;
  }

  /** Cơ hội thành công lúc này, tính cả những lần xung quan đã trúng. */
  get odds(): number {
    return Math.min(MAX_ODDS, this.startOdds + this.hits * GATES[this.kind].hit);
  }

  override update(seconds: number): void {
    if (this.charge > 0) this.charge = Math.max(0, this.charge - seconds);
    else super.update(seconds);
  }

  override press(): void {
    if (this.charge > 0) return;
    super.press();
    if (!this.done) this.charge = GATES[this.kind].charge;
  }
}
