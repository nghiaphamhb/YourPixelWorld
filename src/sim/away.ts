/** Ngồi thiền khi người chơi không nhìn màn hình: trình duyệt thôi vẽ, nên phải tự đẩy thời gian bằng đồng hồ thật. */
import type { Cultivator } from './cultivator.ts';

/** Bước lớn nhất game nhận mỗi lần cập nhật, tính bằng giây. */
export const LONGEST_STEP = 0.25;
/** Tab ẩn lâu chỉ được gọi mỗi phút một lần; quãng dài hơn mức này là máy đã ngủ, phần dư không tính. */
const LONGEST_GAP = 120;
/** Còn ít hơn chừng này năm thọ nguyên thì không tự ngồi tiếp, để không ai chết già lúc vắng mặt. */
const LEAST_YEARS = 1;

/** Vắng mặt thì chỉ việc ngồi thiền là trôi tiếp, và dừng ngay khi có yêu thú phát hiện ra. */
export const canSitAway = (me: Cultivator, hunted: boolean) => me.meditating && !hunted && me.lifespan - me.age > LEAST_YEARS;

/** Chạy bù quãng vừa trôi qua, từng bước một; trả về số giây đã chạy. */
export function sitAway(me: Cultivator, seconds: number, hunted: () => boolean, step: (seconds: number) => void): number {
  const total = Math.min(seconds, LONGEST_GAP);
  let spent = 0;
  while (spent < total && canSitAway(me, hunted())) {
    const next = Math.min(LONGEST_STEP, total - spent);
    step(next);
    spent += next;
  }
  return spent;
}
