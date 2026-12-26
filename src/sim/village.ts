/** Người và đồ vật ở Làng Thanh Thạch lúc mở đầu. Vị trí tính lệch so với tâm làng. */
import type { Cultivator } from './cultivator.ts';

export const ELDER = { name: 'Lão Khương', dx: -22, dy: -50 };
export const DUMMY = { dx: 44, dy: 44 };

export const BOOK_STORY = [
  'Cháu lại đây. Lão già rồi, có chuyện này không nói ra thì mang theo xuống mồ mất.',
  'Hồi còn trẻ, lão cứu một người bị thương nằm bên suối. Vết thương của người ấy tự liền lại, rồi người ấy đạp kiếm bay đi.',
  'Người ấy để lại cuốn sách này, bảo rằng tu luyện theo nó thì có thể thành tiên. Lão không có linh căn, đọc cả đời không hiểu nổi một chữ.',
  'Lão thấy cháu có linh căn, tuy kém. Sách có ba thiên, nhưng chữ viết bằng linh lực: đọc một thiên thì hai thiên kia tan mất. Nghĩ cho kỹ rồi hẵng chọn.',
];

/** Lời ông lão khi đã trao sách, đổi theo bước tiếp theo của người chơi. */
export function elderAdvice(me: Cultivator): string {
  if (!me.stage.level) return 'Cứ theo sách mà ngồi xuống, dẫn khí vào người. Xong bước ấy là cháu khác bọn lão rồi.';
  if (me.stage.level < 4) return 'Linh khí trong làng loãng lắm. Nghe nói phía đông nam, quanh Vân Ẩn Tông, linh khí dồi dào hơn nhiều. Mà đi thì cẩn thận: ra khỏi làng là có sói, trên núi còn có gấu. Cái lò đan nhỏ người ấy để lại, cháu cầm luôn đi: gần làng nhiều Chỉ Huyết Thảo, luyện lấy vài viên phòng thân.';
  if (me.stage.level < 10) return 'Cháu khác hẳn ngày trước rồi. Người ấy từng bảo: hết mỗi kỳ là gặp bình cảnh, cứ ngồi mãi không qua được. Phải ra ngoài va chạm, tìm nơi linh khí dày, rồi hẵng xung quan.';
  if (me.stage.level === 10) return 'Trong lò đan có khắc một phương thuốc, chữ là Trúc Cơ Đan. Thiếu nó thì mười phần chết chín. Huyền Băng Liên chỉ mọc trên núi cao, cháu nhớ cẩn thận gấu.';
  return 'Cháu… cháu thành tiên nhân thật rồi. Lão sống tới giờ, thấy được ngày này là mãn nguyện.';
}
