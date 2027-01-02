/** Bình cảnh và đột phá: những gì cộng vào cơ hội thành công, và một lần xung quan đang diễn ra. */
import { LORE, realmOf, type Stage } from './cultivation.ts';
import type { Cultivator } from './cultivator.ts';
import { HONOUR, STELE, stelesRead } from './fortunes.ts';
import { Gauge } from './gauge.ts';
import { itemById, type BreakPillId } from './items.ts';

/** minor là bình cảnh ở tầng 3, 6, 9, major là từ Luyện Khí lên Trúc Cơ, core là kết Kim Đan, soul là kết anh. */
export type GateKind = 'minor' | 'major' | 'core' | 'soul';
/** Cửa ải lên cảnh giới mới. */
export type GreatGate = Exclude<GateKind, 'minor'>;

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
  /** Thất bại thì lùi một tầng, tu vi về 0, và mất thêm: phần khí huyết tối đa, số năm tuổi thọ. */
  wound: number;
  years: number;
}

const COMMON = { fairQi: 5, richQi: 10, battle: 2, insight: 10, insightMax: 30, hit: 6 };

export const GATES: Record<GateKind, GateRule> = {
  minor: { ...COMMON, base: 22, battleMax: 12, pill: 'gate-pill', pillOdds: 25, charge: 3, loudness: 2, wound: 0.5, years: 0 },
  major: { ...COMMON, base: 0, battleMax: 10, pill: 'foundation-pill', pillOdds: 40, charge: 6, loudness: 4, wound: 0.9, years: 3 },
  core: { ...COMMON, base: 0, battleMax: 10, pill: 'core-pill', pillOdds: 35, charge: 7, loudness: 5, wound: 0.9, years: 10 },
  soul: { ...COMMON, base: 0, battleMax: 10, pill: 'soul-pill', pillOdds: 30, charge: 8, loudness: 6, wound: 0.9, years: 30 },
};
/** Bình cảnh ở cảnh giới càng cao càng khó, Phá Chướng Đan cũng càng ít tác dụng: Luyện Khí, Trúc Cơ, Kim Đan, Nguyên Anh. */
export const MINOR_REALMS: Pick<GateRule, 'base' | 'pillOdds'>[] = [
  { base: 22, pillOdds: 25 },
  { base: 19, pillOdds: 18 },
  { base: 16, pillOdds: 12 },
  { base: 13, pillOdds: 8 },
];

/** Luật của cửa ải này khi đứng ở bậc này. */
export const gateRule = (kind: GateKind, stage: Stage): GateRule => ({ ...GATES[kind], ...(kind === 'minor' && MINOR_REALMS[realmOf(stage)]) });

export const MAX_ODDS = 90;
/** Phải còn ít nhất chừng này khí huyết mới dám đột phá. */
export const BREAK_HEALTH = 0.8;

export interface Factor {
  label: string;
  percent: number;
}

/** Từng phần của cơ hội thành công, chưa tính các lần xung quan. */
export function breakFactors(me: Cultivator, kind: GateKind, usePill: boolean): Factor[] {
  const rule = gateRule(kind, me.stage);
  const rich = me.qi >= 3;
  const steles = stelesRead(me.fortunes);
  return [
    ...(rule.base ? [{ label: 'Tích luỹ bản thân', percent: rule.base }] : []),
    ...(me.root.odds ? [{ label: 'Tạp linh căn, hệ nào cũng cảm ứng được', percent: me.root.odds }] : []),
    ...(kind === 'minor' && me.guided ? [{ label: 'Tâm đắc của đời trước', percent: LORE.odds }] : []),
    ...(steles ? [{ label: `Đã tham ngộ ${steles} bia cổ`, percent: steles * STELE.odds }] : []),
    ...(me.fortunes.blessed ? [{ label: 'Người dưới mộ cổ phù hộ', percent: HONOUR.odds }] : []),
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
