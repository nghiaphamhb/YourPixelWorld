/** NPC trên Thiên Khung Bảng: lấp cho bảng khỏi trống, mạnh dần theo ngày thật. Không lưu ở đâu, ai hỏi cũng ra cùng một kết quả. */
import { STAGES } from '../../src/sim/cultivation.ts';

/** Ngày bảng mở; NPC bắt đầu tu luyện từ đây. */
const OPENED = Date.UTC(2026, 11, 29);
const DAY = 86_400_000;
/** Bậc cao nhất một NPC đạt được, để hạng nhất luôn là của người chơi nào chịu tu. */
const HIGHEST = STAGES.findIndex((s) => s.id === 'nguyen-anh-8');

/** Xếp từ người sẽ mạnh nhất. Tên do game tự đặt, không lấy từ truyện nào. */
export const NPC_NAMES = [
  'Tạ Hàn Châu', 'Lục Vân Tịch', 'Thẩm Quy Nhạn', 'Cố Tố Tâm', 'Mạc Kinh Lôi', 'Ôn Nhược Thuỷ', 'Sở Thanh Đăng', 'Bùi Khinh Chu', 'Diệp Sơ Hàn', 'Tiêu Viễn Sầm',
  'Giang Vọng Thư', 'Hứa Đạm Nguyệt', 'Kỷ Tùng Âm', 'Phó Tàng Phong', 'Nhan Thu Bạch', 'Trình Bất Ngôn', 'Đỗ Nhàn Vân', 'Từ Ngọc Khê', 'La Tĩnh Hải', 'Vệ Chiêu Lâm',
  'Quý Hoài Cẩn', 'Tống Ẩn Trúc', 'Nghiêm Phục Ba', 'Đàm Nhất Trần', 'Khương Tự Lai', 'Liễu Tầm Mai', 'Tần Dưỡng Hạc', 'Chu Đình Viễn', 'Hà Tri Thu', 'Lương Bán Hạ',
  'Uông Thính Vũ', 'Phùng Đoạn Thạch', 'Đào Tiểu Mãn', 'Thạch Đại Chuỳ', 'Viên Sơ Tuyết', 'Nguỵ Thiết Y', 'Tôn Tam Nguyên', 'Lý Thập Nhất', 'Trương Nhị Cẩu', 'Vương Tiểu Ngưu',
];

export function npcsAt(now: number) {
  const days = Math.max(0, (now - OPENED) / DAY);
  return NPC_NAMES.map((name, i) => {
    const goal = Math.round(HIGHEST - (i * (HIGHEST - 3)) / (NPC_NAMES.length - 1));
    // Mỗi người còn cách đích từ 2 tới 8 tầng, và lên một tầng trong 6 tới 14 ngày.
    const start = Math.max(1, goal - 2 - ((i * 5) % 7));
    const climbed = Math.min(goal, start + days / (6 + ((i * 7) % 9)));
    const { id, level, need } = STAGES[Math.floor(climbed)];
    return { name, stage: id, level, progress: (climbed % 1) * need, age: 60 + i, carved_at: OPENED };
  });
}
