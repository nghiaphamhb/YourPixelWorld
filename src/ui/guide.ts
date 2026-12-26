/** Bảng hướng dẫn: mô tả các cơ chế của game. Thêm cơ chế mới thì thêm một mục vào GUIDE. */
import { element } from './hud.ts';

interface GuideEntry {
  title: string;
  text: string;
  /** Đã chốt trong thiết kế nhưng chưa làm trong game. */
  planned?: boolean;
}

const GUIDE: GuideEntry[] = [
  { title: 'Tốc độ tu luyện', text: 'Linh khí nơi ngồi × linh căn × ngộ tính × công pháp.' },
  { title: 'Nguyên Anh', text: 'Có thể xuất khiếu và cướp xác. Cướp xác chỉ được một lần duy nhất.', planned: true },
  { title: 'Hoá Thần', text: 'Có thể lĩnh ngộ đại đạo.', planned: true },
];

export class Guide {
  private readonly button = element<HTMLButtonElement>('#guide-open');
  private readonly panel = element('#guide');

  constructor() {
    const list = element('#guide dl');
    for (const { title, text, planned } of GUIDE) {
      const dt = document.createElement('dt');
      dt.textContent = title;
      if (planned) {
        const tag = document.createElement('small');
        tag.textContent = 'Sắp có';
        dt.append(' ', tag);
      }
      const dd = document.createElement('dd');
      dd.textContent = text;
      list.append(dt, dd);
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
}
