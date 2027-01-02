/** Cột thẻ nối năm bảng của nhân vật: túi đồ, trang bị, bảng nhân vật, kỹ năng công pháp, linh thú. Chúng nằm cùng một chỗ nên mỗi lúc chỉ mở một. */
import { element } from './hud.ts';

export type PageId = 'bag' | 'kit' | 'sheet' | 'arts' | 'pet';

export interface Page {
  id: PageId;
  name: string;
  key?: string;
  /** Chỉ gọi khi ready: linh thú chưa nuôi thì không có gì để vẽ. */
  icon(): HTMLElement;
  panel: { readonly open: boolean; toggle(open?: boolean): void };
  /** Bảng rộng che gần hết màn hình: đi nơi khác thì tự đóng. */
  wide?: boolean;
  /** Chưa dùng được thì không có thẻ. */
  ready?(): boolean;
  /** Có việc đang chờ người chơi ở bảng này, thẻ hiện chấm vàng. */
  waiting?(): boolean;
  /** Dọn chỗ trước khi mở; trả về false là lúc này không mở được. */
  prepare?(): boolean;
}

export class Folio {
  private readonly strip = element('#tabs');
  private readonly pages: { page: Page; tab: HTMLButtonElement }[];

  constructor(pages: Page[]) {
    this.pages = pages.map((page) => {
      const tab = document.createElement('button');
      tab.type = 'button';
      tab.title = page.key ? `${page.name} (phím ${page.key})` : page.name;
      tab.ariaLabel = page.name;
      tab.addEventListener('click', (e) => {
        if (e.detail) tab.blur();
        this.open(page.id);
      });
      return { page, tab };
    });
    this.strip.append(...this.pages.map((p) => p.tab));
    this.strip.hidden = true;
  }

  get current(): PageId | undefined {
    return this.pages.find(({ page }) => page.panel.open)?.page.id;
  }

  open(id: PageId): void {
    const { page } = this.pages.find((p) => p.page.id === id)!;
    if (page.panel.open || page.ready?.() === false || page.prepare?.() === false) return;
    this.close();
    // Hình có thể đã đổi từ lần mở trước; update vẽ lại cho những thẻ đang hiện.
    for (const p of this.pages) p.tab.replaceChildren();
    page.panel.toggle(true);
    this.update();
  }

  close(): void {
    for (const { page } of this.pages) if (page.panel.open) page.panel.toggle(false);
    this.update();
  }

  toggle(id: PageId): void {
    if (this.current === id) this.close();
    else this.open(id);
  }

  /** Đóng nếu đang mở bảng rộng; bảng hẹp nằm gọn một góc thì cứ để đó. */
  fold(): void {
    if (this.pages.some(({ page }) => page.wide && page.panel.open)) this.close();
  }

  /** Bảng nào cũng có nút × riêng, nên cột thẻ tự xem bảng nào còn mở. */
  update(): void {
    const { current } = this;
    if (this.strip.hidden && !current) return;
    this.strip.hidden = !current;
    for (const { page, tab } of this.pages) {
      tab.hidden = page.id !== current && page.ready?.() === false;
      if (!tab.hidden && !tab.firstChild) tab.append(page.icon());
      tab.classList.toggle('waiting', page.waiting?.() ?? false);
      if (page.id === current) tab.setAttribute('aria-current', 'page');
      else tab.removeAttribute('aria-current');
    }
  }
}
