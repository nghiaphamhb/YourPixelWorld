/** Cái chuông ở góc trên bên phải: số thông báo chưa đọc, và bảng các bản cập nhật của game. */
import { fetchNews, readSeen, rememberSeen, unreadOf, type News } from '../storage/news.ts';
import { element } from './hud.ts';
import { pixelCanvas } from './skillIcons.ts';

const BELL = {
  colors: { a: '#f0c060', b: '#a87832', w: '#fff3c4', k: '#5c3e1a' },
  rows: ['.....aa.....', '....abba....', '...aaaaab...', '..awaaaabb..', '..awaaaabb..', '..awaaaabb..', '..awaaaabb..', '.aawaaaabbb.', 'aaaaaaaabbbb', 'kkkkkkkkkkkk', '....abbb....', '.....bb.....'],
};
/** Cứ chừng này mili giây hỏi lại một lần xem có bản cập nhật mới không. */
const CHECK_MS = 10 * 60 * 1000;

export interface NewsEvents {
  /** Để đóng các bảng nằm cùng chỗ. */
  beforeOpen(): void;
  /** Có bản cập nhật vừa đăng trong lúc đang chơi. */
  onFresh(title: string): void;
  onReload(): void;
}

export class NewsPanel {
  private readonly opener = element<HTMLButtonElement>('#news-open');
  private readonly badge = element('#news-open b');
  private readonly panel = element('#news');
  private readonly list = element('#news-list');
  private readonly status = element('#news [role=status]');
  private readonly update = element('#news-update');
  private readonly events: NewsEvents;
  private news: News[] = [];
  private seen = readSeen();
  /** Tin mới nhất lúc mở game; sau đó có tin mới hơn thì trang đang chạy bản cũ. */
  private running: string | undefined;
  private checkedAt = 0;
  /** Người vừa tạo nhân vật trên máy chưa từng chơi: tin cũ không phải là mới với họ. */
  private readonly newcomer: boolean;

  constructor(newcomer: boolean, events: NewsEvents) {
    this.newcomer = newcomer && !this.seen;
    this.events = events;
    this.opener.prepend(pixelCanvas(BELL.rows, BELL.colors));
    this.opener.addEventListener('click', (e) => {
      if (this.panel.hidden) events.beforeOpen();
      this.toggle();
      // Bấm bằng chuột xong thì trả phím Space về cho bản đồ.
      if (e.detail) this.opener.blur();
    });
    element('#news-close').addEventListener('click', () => this.toggle(false));
    element('#news-reload').addEventListener('click', () => events.onReload());
    this.refresh();
    void this.check();
    setInterval(() => void this.check(), CHECK_MS);
    // Tab bị ẩn thì đồng hồ của trình duyệt chạy thưa, nên quay lại là hỏi luôn.
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && Date.now() - this.checkedAt > CHECK_MS) void this.check();
    });
  }

  toggle(open = this.panel.hidden): void {
    this.panel.hidden = !open;
    this.opener.setAttribute('aria-expanded', String(open));
    if (!open) return;
    this.show();
    if (!this.news.length) void this.check();
  }

  private async check(): Promise<void> {
    this.checkedAt = Date.now();
    const news = await fetchNews();
    if (!news?.length) {
      if (!this.news.length) this.status.textContent = 'Chưa tải được thông báo, hãy thử lại sau';
      return;
    }
    const [latest] = news;
    const known = this.news[0]?.id;
    this.news = news;
    this.running ??= latest.id;
    this.status.textContent = '';
    if (this.newcomer && !this.seen) this.remember();
    if (known && known !== latest.id) this.events.onFresh(latest.title);
    if (this.panel.hidden) this.refresh();
    else this.show();
  }

  /** Vẽ danh sách rồi coi như đã đọc hết. */
  private show(): void {
    const unread = new Set(unreadOf(this.news, this.seen));
    this.update.hidden = this.news[0]?.id === this.running;
    this.list.replaceChildren(...this.news.map((n) => this.article(n, unread.has(n))));
    this.remember();
    this.refresh();
  }

  private remember(): void {
    const [latest] = this.news;
    if (!latest || latest.id === this.seen) return;
    this.seen = latest.id;
    rememberSeen(latest.id);
  }

  private refresh(): void {
    const { length } = unreadOf(this.news, this.seen);
    this.badge.hidden = !length;
    this.badge.textContent = length > 9 ? '9+' : String(length);
    this.opener.ariaLabel = length ? `Thông báo, ${length} chưa đọc` : 'Thông báo';
  }

  private article({ date, title, lines }: News, unread: boolean): HTMLElement {
    const article = document.createElement('article');
    const heading = document.createElement('h3');
    heading.textContent = title;
    if (unread) heading.append(Object.assign(document.createElement('small'), { textContent: 'Mới' }));
    const day = document.createElement('time');
    day.dateTime = date;
    day.textContent = date.split('-').reverse().join('/');
    const list = document.createElement('ul');
    list.append(...lines.map((text) => Object.assign(document.createElement('li'), { textContent: text })));
    article.append(heading, day, list);
    return article;
  }
}
