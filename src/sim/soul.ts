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

/** Đoạt xá: đang thoát xác thì chiếm được thân xác một tu sĩ qua đường, một lần trong đời. Dùng rồi thì lần sau bị giết là chết hẳn. */
export interface Host {
  readonly name: string;
  readonly x: number;
  readonly y: number;
  readonly down: boolean;
  /** Thứ tự trong STAGES; vô cực là cao nhân, không chiếm được. */
  readonly rank: number;
  /** Khí huyết còn lại, từ 0 tới 1. */
  readonly vigor: number;
  /** Sát nghiệp nếu giết người này; đoạt xá người vô tội thì cộng thêm SEIZE_SIN. */
  readonly sin: number;
  /** Dáng vẻ, để người chơi mang sau khi chiếm. */
  readonly look: string;
  readonly robe: string;
  /** Bị nguyên anh giữ chặt thêm chừng này giây, không cử động được. */
  seize(seconds: number): void;
  /** Hồn đã tan, thân xác thuộc về người khác. */
  vacate(): void;
}
/** Chạm vào từ chừng này là nhập được. */
export const SEIZE_REACH = 14;
/** Cộng thêm chừng này thì chiếm xác một tán tu cũng đủ bị truy sát vài năm. */
export const SEIZE_SIN = 15;
/** Kẻ mạnh hơn thì chống cự; mỗi lần bấm trượt mất chừng này giây của đồng hồ thoát xác. */
export const SEIZE_SLIP = 3;
/** Thân xác chiếm được còn ít nhất chừng này phần khí huyết. */
export const SEIZE_HEALTH = 0.3;

/** Quãng thuấn di xa nhất. */
export const BLINK_LENGTH = 480;
/** Không chỉ đâu thì chỉ lùi chừng này, để khỏi văng ra ngoài bãi của boss. */
export const BLINK_RETREAT = 320;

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
