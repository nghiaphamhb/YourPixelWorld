/** Uy áp: dồn thần thức đè một kẻ. Kém mình thì quỵ, ngang sức thì nặng chân, hơn mình thì dội ngược lại. */
import { realmOf, STAGES } from './cultivation.ts';

/** Hơn kém từ chừng này bậc thì mới gọi là hơn hẳn; cùng mốc với màu dấu của sóng thần thức. */
export const RANK_GAP = 3;
/** Với tới chừng này pixel, tức 30 mét. */
export const PRESS_RANGE = 240;
/** Quỵ xuống chừng này giây; kém cả một cảnh giới thì lâu hơn. */
const KNEEL_SECONDS = 3;
const KNEEL_REALM_SECONDS = 5;
/** Kẻ ngang sức và boss không quỵ, chỉ đi đứng và ra đòn chậm lại. */
const WEIGH_SECONDS = 6;
const WEIGH_PACE = 0.55;
const WEIGH_PACE_MIGHTY = 0.8;
/** Đè kẻ hơn hẳn mình thì mất chừng này phần khí huyết tối đa, nhưng luôn chừa lại BACKLASH_SPARES. */
export const BACKLASH = 0.12;
export const BACKLASH_SPARES = 0.1;

export interface PressMove {
  id: 'press';
  name: string;
  description: string;
  mana: number;
  cooldown: number;
  /** Thần thức phải trả. */
  sense: number;
}

export const PRESS: PressMove = {
  id: 'press', name: 'Uy áp', mana: 0, cooldown: 18, sense: 30,
  description: 'Dồn thần thức đè kẻ đang khoá, xa tối đa 30 mét. Kém mình từ ba tầng trở lên thì quỵ xuống 3 giây, kém cả một cảnh giới thì 5 giây. Ngang sức thì chậm đi gần một nửa trong 6 giây. Hơn mình từ ba tầng thì phản phệ, mất 12% khí huyết. Boss không quỵ, chỉ chậm lại đôi chút.',
};

export type Pressure = { kind: 'kneel'; seconds: number } | { kind: 'weigh'; seconds: number; pace: number } | { kind: 'backlash' };

/** Người ở bậc mine đè kẻ ở bậc theirs thì ra sao; cả hai là thứ tự trong STAGES, cao nhân thì vô cực. */
export function pressureOn(mine: number, theirs: number, mighty: boolean): Pressure {
  if (theirs - mine >= RANK_GAP) return { kind: 'backlash' };
  if (mighty) return { kind: 'weigh', seconds: WEIGH_SECONDS, pace: WEIGH_PACE_MIGHTY };
  if (mine - theirs < RANK_GAP) return { kind: 'weigh', seconds: WEIGH_SECONDS, pace: WEIGH_PACE };
  const lower = realmOf(STAGES[theirs]) < realmOf(STAGES[mine]);
  return { kind: 'kneel', seconds: lower ? KNEEL_REALM_SECONDS : KNEEL_SECONDS };
}
