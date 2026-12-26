/** Bảng hướng dẫn: mô tả các cơ chế của game. Thêm hay đổi cơ chế thì sửa GUIDE theo. */
import { element } from './hud.ts';

interface GuideEntry {
  title: string;
  text: string;
  /** Đã chốt trong thiết kế nhưng chưa làm trong game. */
  planned?: boolean;
}

const GUIDE: { heading: string; entries: GuideEntry[] }[] = [
  {
    heading: 'Bắt đầu',
    entries: [
      { title: 'Gặp Lão Khương', text: 'Bạn khởi đầu là phàm nhân. Nhấp vào ông lão có dấu "!" trong làng để nhận cuốn sách, rồi chọn một trong ba công pháp. Chọn rồi không đổi được.' },
      { title: 'Dẫn khí nhập thể', text: 'Học công pháp xong, bấm ô Dẫn khí và ngồi yên chừng 20 giây là vào Luyện Khí tầng 1.' },
    ],
  },
  {
    heading: 'Tu luyện',
    entries: [
      { title: 'Tốc độ tu luyện', text: 'Linh khí nơi ngồi × linh căn × ngộ tính × công pháp. Linh địa dồi dào gấp 4 lần đồng cỏ; mỗi công pháp lại hợp một loại đất riêng.' },
      { title: 'Cảnh giới', text: 'Phàm nhân, rồi Luyện Khí 10 tầng: sơ kỳ 1–3, trung kỳ 4–6, hậu kỳ 7–9, tầng 10 là đại viên mãn. Lên tầng thì khí huyết, linh lực, sức đánh và thần thức đều tăng.' },
      { title: 'Thọ nguyên', text: 'Khi thiền, mỗi giây là 5 ngày. Hết thọ nguyên hoặc hết khí huyết là chết, phải chơi lại từ đầu.' },
      { title: 'Đột phá Trúc Cơ', text: 'Đại viên mãn rồi phải đột phá mới lên được.', planned: true },
      { title: 'Nguyên Anh', text: 'Có thể xuất khiếu và cướp xác. Cướp xác chỉ được một lần duy nhất.', planned: true },
      { title: 'Hoá Thần', text: 'Có thể lĩnh ngộ đại đạo.', planned: true },
    ],
  },
  {
    heading: 'Thần thức',
    entries: [
      { title: 'Tầm nhìn', text: 'Chỉ thấy được trong phạm vi thần thức; tu vi và thần hồn càng cao càng xa. Bản đồ nhỏ nhớ những nơi đã đi qua.' },
      { title: 'Thu hẹp', text: 'Thiền định và liễm tức làm thần thức hẹp lại, nên hãy chọn chỗ an toàn để ngồi.' },
      { title: 'Tập trung', text: 'Mở khi đạt Trúc Cơ: dồn thần thức thành hình cánh quạt, nhìn rất xa về một phía.' },
    ],
  },
  {
    heading: 'Chiến đấu',
    entries: [
      { title: 'Đánh', text: 'Mỗi lần ấn là một nhát chém ra trước mặt. Phải đứng gần và quay mặt đúng phía thì mới trúng, không thì hụt. Có thể tập với cọc gỗ trong làng.' },
      { title: 'Phòng thủ', text: 'Vòng đỏ khép lại là sắp bị đánh. Giữ phòng thủ thì chỉ chịu 30% sát thương.' },
      { title: 'Nhảy', text: 'Nhảy đúng lúc vòng đỏ khép hết thì né được hoàn toàn. Đang đi vẫn nhảy được, nhưng chạm đất phải nghỉ một chút.' },
      { title: 'Hồi phục', text: 'Khí huyết tự hồi chậm, thiền định thì hồi nhanh hơn nhiều.' },
    ],
  },
  {
    heading: 'Phím tắt',
    entries: [
      { title: 'Kỹ năng', text: 'Q đánh, giữ W phòng thủ, giữ E tập trung thần thức, Space nhảy, 1 thiền định, 2 liễm tức, 3 kỹ năng công pháp (Hoả Đạn, Phong Bộ hướng theo con trỏ; bấm nút thì hướng ra trước mặt).' },
      { title: 'Khác', text: 'C mở bảng nhân vật, Escape đóng bảng, cuộn chuột hoặc + − để phóng to thu nhỏ, phím mũi tên để dời khung nhìn.' },
    ],
  },
  {
    heading: 'Lưu game',
    entries: [{ title: 'Tự lưu', text: 'Game tự lưu mỗi 5 giây vào trình duyệt này. Đổi máy hoặc xoá dữ liệu trình duyệt là mất.' }],
  },
];

export class Guide {
  private readonly button = element<HTMLButtonElement>('#guide-open');
  private readonly panel = element('#guide');

  constructor() {
    for (const { heading, entries } of GUIDE) {
      const title = document.createElement('h3');
      title.textContent = heading;
      const list = document.createElement('dl');
      for (const entry of entries) list.append(...this.describe(entry));
      this.panel.append(title, list);
    }
    this.button.addEventListener('click', (e) => {
      this.toggle();
      // Bấm bằng chuột xong thì trả phím Space về cho bản đồ.
      if (e.detail) this.button.blur();
    });
    element('#guide-close').addEventListener('click', () => this.toggle(false));
  }

  toggle(open = this.panel.hidden): void {
    this.panel.hidden = !open;
    this.button.setAttribute('aria-expanded', String(open));
  }

  private describe({ title, text, planned }: GuideEntry): HTMLElement[] {
    const dt = document.createElement('dt');
    dt.textContent = title;
    if (planned) {
      const tag = document.createElement('small');
      tag.textContent = 'Sắp có';
      dt.append(' ', tag);
    }
    const dd = document.createElement('dd');
    dd.textContent = text;
    return [dt, dd];
  }
}
