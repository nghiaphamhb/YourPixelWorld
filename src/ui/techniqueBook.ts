/** Cuốn sách của tiên nhân: ba thiên mở đầu, và phần chữ ẩn hiện thêm ba thiên mỗi khi lên cảnh giới. Lần nào cũng xem cả ba rồi chọn một, không đổi được. */
import { GRADE_REALMS } from '../sim/skills.ts';
import { SCRIPTURES, TECHNIQUES, type Scripture, type Technique } from '../sim/techniques.ts';
import type { Grade } from '../sim/treasures.ts';
import { element } from './hud.ts';

interface Page {
  name: string;
  style: string;
  gains: string[];
  costs: string[];
  arts: string[];
  read(): void;
}

export class TechniqueBook {
  private readonly panel = element('#book');
  private readonly confirm = element('#book-confirm');
  private readonly onLearn: (technique: Technique) => void;
  private readonly onStudy: (scripture: Scripture) => void;
  private picked: Page | undefined;

  constructor(onLearn: (technique: Technique) => void, onStudy: (scripture: Scripture) => void) {
    this.onLearn = onLearn;
    this.onStudy = onStudy;
    element('#book-close').addEventListener('click', () => this.close());
    element('#book-back').addEventListener('click', () => this.pick(undefined));
    element('#book-learn').addEventListener('click', () => {
      if (!this.picked) return;
      const chosen = this.picked;
      this.close();
      chosen.read();
    });
  }

  /** Mở ba thiên mở đầu. */
  show(): void {
    this.open('Cuốn sách của tiên nhân', 'Ba thiên công pháp mở đầu, chỉ đọc được một. Cả ba dạy tới hết Luyện Khí, kỹ năng mở dần ở tầng 1, 4 và 7.', TECHNIQUES.map((t) => ({ ...t, arts: t.arts.map((a) => `Tầng ${a.level}, ${a.name}: ${a.description}`), read: () => this.onLearn(t) })));
  }

  /** Mở phần chữ ẩn của một cảnh giới. */
  reveal(grade: Grade): void {
    this.open(`Phần chữ ẩn: ${GRADE_REALMS[grade]}`, 'Thần thức nay đọc được thêm ba thiên, lại chỉ đọc được một. Công pháp mở đầu vẫn còn nguyên; kỹ năng mới thì gắn vào phím 1, 2 hoặc 3 thay cho một kỹ năng cũ, lúc nào không đánh nhau thì đổi lại được.', SCRIPTURES.filter((s) => s.grade === grade).map((s) => ({ ...s, arts: [`${s.art.name}: ${s.art.description}`], read: () => this.onStudy(s) })));
  }

  close(): void {
    this.panel.hidden = true;
  }

  private open(title: string, intro: string, pages: Page[]): void {
    element('#book-title').textContent = title;
    element('#book-intro').textContent = intro;
    element('#book-pages').replaceChildren(...pages.map((p) => this.page(p)));
    this.pick(undefined);
    this.panel.hidden = false;
    this.panel.scrollTop = 0;
  }

  private pick(page: Page | undefined): void {
    this.picked = page;
    this.confirm.hidden = !page;
    if (!page) return;
    element('#book-confirm p').textContent = `Đọc ${page.name}? Hai thiên kia sẽ tan mất, không đổi lại được.`;
    this.confirm.scrollIntoView({ block: 'nearest' });
    element('#book-learn').focus();
  }

  private page(p: Page): HTMLElement {
    const make = (tag: string, text: string, className = '') => {
      const el = document.createElement(tag);
      el.textContent = text;
      el.className = className;
      return el;
    };
    const page = document.createElement('article');
    const effects = document.createElement('ul');
    effects.append(...p.gains.map((g) => make('li', g, 'gain')), ...p.costs.map((c) => make('li', c, 'cost')));
    const read = make('button', 'Chọn thiên này');
    read.addEventListener('click', () => this.pick(p));
    page.append(make('h3', p.name), make('p', p.style, 'style'), effects, ...p.arts.map((a) => make('p', a, 'art')), read);
    return page;
  }
}
