/** Người và đồ vật ở Làng Thanh Thạch lúc mở đầu. Vị trí tính lệch so với tâm làng. */
import type { Cultivator } from './cultivator.ts';
import type { SpiritRoot } from './origins.ts';
import { CORE_LEVEL, FOUNDATION_LEVEL, SOUL_LEVEL } from './skills.ts';

export const ELDER = { name: 'Lão Khương', dx: -22, dy: -50 };
export const DUMMY = { dx: 44, dy: 44 };

export const bookStory = (root: SpiritRoot) => [
  'Cháu lại đây. Lão già rồi, có chuyện này không nói ra thì mang theo xuống mồ mất.',
  'Hồi còn trẻ, lão cứu một người bị thương nằm bên suối. Vết thương của người ấy tự liền lại, rồi người ấy đạp kiếm bay đi.',
  'Người ấy để lại cuốn sách này, bảo rằng tu luyện theo nó thì có thể thành tiên. Lão không có linh căn, đọc cả đời không hiểu nổi một chữ.',
  root.heavenly
    ? `Người ấy từng dặn: kẻ nào linh căn thuần một hệ thì gọi là Thiên linh căn, vạn người không có một. Lão nhìn cháu, đúng là hệ ${root.element} rồi.`
    : 'Lão thấy cháu có linh căn, tuy năm hệ lẫn lộn, thuộc loại kém. Nhưng có vẫn hơn không.',
  'Sách có ba thiên, nhưng chữ viết bằng linh lực: đọc một thiên thì hai thiên kia tan mất. Nghĩ cho kỹ rồi hẵng chọn.',
];

/** Lời ông lão khi đã trao sách, đổi theo bước tiếp theo của người chơi. */
export function elderAdvice(me: Cultivator): string[] {
  const { level, tier } = me.stage;
  if (!level) return ['Cứ theo sách mà ngồi xuống, dẫn khí vào người. Xong bước ấy là cháu khác bọn lão rồi.'];
  if (me.unread) return ['Đêm qua cuốn sách ấy tự phát sáng, lão thấy giữa các dòng hiện ra chữ mới. Lão nhìn chỉ thấy loá mắt, cháu mở ra xem thử đi.'];
  if (level < 4) {
    return [
      'Linh khí trong làng loãng lắm. Nghe nói phía đông nam, quanh Vân Ẩn Tông, linh khí dồi dào hơn nhiều. Mà đi thì cẩn thận: ra khỏi làng là có sói, trên núi còn có gấu.',
      'Cái lò đan nhỏ người ấy để lại, cháu cầm luôn đi: gần làng nhiều Chỉ Huyết Thảo, luyện lấy vài viên phòng thân.',
      'Săn được da thú, yêu đan thì mang tới Phường thị Bến Đá, cũng ở phía đông nam, mà đổi lấy linh thạch. Tán tu bốn phương mua bán ở đó cả.',
    ];
  }
  if (level < 10) return ['Cháu khác hẳn ngày trước rồi. Người ấy từng bảo: cứ ba tầng là gặp bình cảnh, cứ ngồi mãi không qua được. Phải ra ngoài va chạm, tìm nơi linh khí dày, rồi hẵng xung quan.'];
  if (level === 10) return ['Trong lò đan có khắc một phương thuốc, chữ là Trúc Cơ Đan. Thiếu nó thì mười phần chết chín. Huyền Băng Liên chỉ mọc trên núi cao, cháu nhớ cẩn thận gấu.'];
  if (level >= SOUL_LEVEL) return ['Lão nhìn cháu mà thấy như có hai người… Một người đứng đây, một người nhỏ xíu ngồi trong bụng.', 'Người ấy từng bảo: có Nguyên Anh rồi thì thân xác chết chưa phải là hết. Nhưng phải ở gần linh địa, xa quá là không kịp đâu.'];
  if (level >= CORE_LEVEL && tier > 3) return ['Lò đan lại hiện chữ rồi: Kết Anh Đan. Nó cần yêu đan cực phẩm của Băng Giao, thứ sống trên băng tuyết tận phía bắc.', 'Dưới phương thuốc còn một dòng nhỏ: bản mệnh chưa ôn dưỡng tới cấp 3 thì chớ kết anh.'];
  if (level >= CORE_LEVEL) return ['Cháu bay về mà chân chẳng giẫm lên thứ gì… Người ấy năm xưa còn phải đạp kiếm đấy.'];
  if (level >= FOUNDATION_LEVEL && tier > 3) return ['Trong lò đan lại hiện ra một phương thuốc nữa, chữ là Ngưng Đan Hoàn. Nó cần yêu đan thượng phẩm, mà chắc chắn có thì là Ma Viêm Thú ở Ma Uyên, tít phía tây bắc.', 'Con ấy phun lửa tím. Cháu đi thì liệu mà về.'];
  return ['Cháu… cháu thành tiên nhân thật rồi. Lão sống tới giờ, thấy được ngày này là mãn nguyện.', 'Người ấy năm xưa đạp kiếm mà bay. Nghe nói ở Bến Đá có bán pháp bảo như thế: kiếm, quạt, hồ lô, món nào cũng cưỡi gió được.'];
}
