/**
 * Ngày đêm: chỉ là ánh sáng, không ảnh hưởng luật chơi và không lưu lại.
 * Một ngày đêm ở đây dài hơn hẳn một ngày trong tuổi của nhân vật, vì trời mà đổi theo đúng lịch thì cứ nửa phút lại sáng tối.
 */

/** Số giây thật của một ngày đêm. */
export const DAY_SECONDS = 480;
/** Ngồi thiền thì trời trôi nhanh, nhưng vẫn đủ chậm để không nhấp nháy. */
export const SITTING_DAY_SECONDS = 45;

export type Light = [number, number, number];

const DAWN: Light = [0.95, 0.82, 0.8];
const DAY: Light = [1, 1, 1];
const DUSK: Light = [1, 0.78, 0.62];
const NIGHT: Light = [0.42, 0.49, 0.7];

/** Mốc trong ngày (0 là rạng đông, 1 là rạng đông hôm sau), ánh sáng, và đèn sáng tới đâu. */
const MARKS: [number, Light, number][] = [
  [0, DAWN, 0.3],
  [0.06, DAY, 0],
  [0.56, DAY, 0],
  [0.63, DUSK, 0.5],
  [0.7, NIGHT, 1],
  [0.94, NIGHT, 1],
  [1, DAWN, 0.3],
];

export class Sky {
  /** Mở game là buổi sáng. */
  time = 0.12;
  /** Màu nhân vào mặt đất. */
  light: Light = [...DAY];
  /** 0 là đèn tắt, 1 là đèn sáng hẳn. */
  lamps = 0;

  constructor() {
    this.advance(0, false);
  }

  advance(seconds: number, sitting: boolean): void {
    this.time = (this.time + seconds / (sitting ? SITTING_DAY_SECONDS : DAY_SECONDS)) % 1;
    const next = MARKS.findIndex(([at]) => at > this.time);
    const [from, a, lampA] = MARKS[next - 1];
    const [to, b, lampB] = MARKS[next];
    const t = (this.time - from) / (to - from);
    for (let i = 0; i < 3; i++) this.light[i] = a[i] + (b[i] - a[i]) * t;
    this.lamps = lampA + (lampB - lampA) * t;
  }
}
