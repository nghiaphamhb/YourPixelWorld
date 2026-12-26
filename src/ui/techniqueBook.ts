/** Cuốn sách ba thiên: xem cả ba, rồi chọn một. Chọn xong là không đổi được. */
import { TECHNIQUES, type Technique } from '../sim/techniques.ts';
import { element } from './hud.ts';

export class TechniqueBook {
  private readonly panel = element('#book');
  private readonly confirm = element('#book-confirm');
  private picked: Technique | undefined;

  constructor(onChoose: (technique: Technique) => void) {
    element('#book-pages').append(...TECHNIQUES.map((t) => this.page(t)));
    element('#book-close').addEventListener('click', () => this.close());
    element('#book-back').addEventListener('click', () => this.pick(undefined));
    element('#book-learn').addEventListener('click', () => {
      if (!this.picked) return;
      const chosen = this.picked;
      this.close();
      onChoose(chosen);
    });
  }

  show(): void {
    this.pick(undefined);
    this.panel.hidden = false;
  }

  close(): void {
    this.panel.hidden = true;
  }

  private pick(technique: Technique | undefined): void {
    this.picked = technique;
    this.confirm.hidden = !technique;
    if (!technique) return;
    element('#book-confirm p').textContent = `Đọc ${technique.name}? Hai thiên kia sẽ tan mất, không đổi lại được.`;
    this.confirm.scrollIntoView({ block: 'nearest' });
    element('#book-learn').focus();
  }

  private page(t: Technique): HTMLElement {
    const make = (tag: string, text: string, className = '') => {
      const el = document.createElement(tag);
      el.textContent = text;
      el.className = className;
      return el;
    };
    const page = document.createElement('article');
    const effects = document.createElement('ul');
    effects.append(...t.gains.map((g) => make('li', g, 'gain')), ...t.costs.map((c) => make('li', c, 'cost')));
    const read = make('button', 'Chọn thiên này');
    read.addEventListener('click', () => this.pick(t));
    page.append(
      make('h3', t.name),
      make('p', t.style, 'style'),
      effects,
      make('p', `${t.art.name}: ${t.art.description}`),
      make('p', `Sắp có: ${t.later.map((l) => `${l.name} (tầng ${l.level}), ${l.description}`).join('; ')}.`, 'later'),
      read,
    );
    return page;
  }
}
