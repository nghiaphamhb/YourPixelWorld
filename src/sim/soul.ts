/** Nguyên anh: xuất khiếu đi do thám, thoát xác khi bị giết, và thuấn di. Khoảng cách tính bằng pixel thế giới. */

/** Tốc độ bay của nguyên anh; đi bộ là 60. */
export const SOUL_SPEED = 300;
/** Xuất khiếu thì chỉ đi được trong chừng này quanh thân xác. */
export const SOUL_RANGE = 2400;
/** Thần thức mỗi giây, và mức tối thiểu để rời xác. */
export const SOUL_DRAIN = 3;
export const SOUL_ENERGY = 25;

/** Thoát xác: phải tới linh địa trong chừng này giây. */
export const ESCAPE_SECONDS = 14;
/** Thoát xác thì bay gấp đôi lúc đi do thám, vì linh địa ở xa. */
export const ESCAPE_SPEED = 600;
/** Đất có linh khí từ mức này thì dựng lại được thân xác. */
export const HAVEN_QI = 3;
/** Dựng lại thân xác thì tu vi lùi về đây. */
export const REBIRTH_STAGE = 'kim-dan-8';
/** Dựng lại thân xác thì già đi chừng này năm, nhưng luôn còn ít nhất LEAST_YEARS để sống. */
export const REBIRTH_YEARS = 60;
export const LEAST_YEARS = 20;
/** Phần khí huyết của thân xác mới. */
export const REBIRTH_HEALTH = 0.3;

/** Quãng thuấn di xa nhất. */
export const BLINK_LENGTH = 320;

export interface BlinkMove {
  id: 'blink';
  name: string;
  description: string;
  mana: number;
  cooldown: number;
}

export const BLINK: BlinkMove = {
  id: 'blink', name: 'Thuấn di', mana: 60, cooldown: 12,
  description: `Biến mất rồi hiện ra cách đó tối đa ${BLINK_LENGTH / 8} mét, xuyên qua yêu thú và mọi vật cản. Hướng theo con trỏ; đang bay cũng dùng được.`,
};
