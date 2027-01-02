/** Bảng chọn dùng chung: một câu dẫn, vài dòng mỗi dòng một nút. Dùng cho người giữ sách, trạm truyền tống, động phủ, luận bàn; bảng linh thú cùng khuôn nhưng có chỗ riêng trong cột thẻ. */
import type { Cultivator } from '../sim/cultivator.ts';
import type { Point } from '../sim/navigator.ts';
import { element } from './hud.ts';

export interface Choice {
  icon?: () => HTMLElement;
  title: string;
  text: string;
  /** Chữ trên nút; bỏ trống là dòng này chỉ để đọc. */
  action?: string;
  /** Vì sao chưa chọn được; có thì nút mờ đi. */
  block?: string;
  /** Dòng đang được dùng. */
  held?: boolean;
  pick?(): void;
}

export interface Menu {
  title: string;
  words: string;
  note?: string;
  rows: Choice[];
}

export class ChoicePanel {
  private readonly me: Cultivator;
  private readonly panel: HTMLElement;
  private readonly title: HTMLElement;
  private readonly words: HTMLElement;
  private readonly note: HTMLElement;
  private readonly list: HTMLElement;
  private menu: (() => Menu) | undefined;
  private at: Point | undefined;
  private reach = 0;
  private health = 0;
  private shown = '';

  constructor(me: Cultivator, id = 'choice') {
    this.me = me;
    this.panel = element(`#${id}`);
    this.title = element(`#${id}-title`);
    this.words = element(`#${id}-words`);
    this.note = element(`#${id}-note`);
    this.list = element(`#${id}-list`);
    element(`#${id}-close`).addEventListener('click', () => this.close());
  }

  get open(): boolean {
    return this.menu !== undefined;
  }

  /** menu được hỏi lại mỗi lần cập nhật, nên số liệu trong bảng luôn mới. at là chỗ phải đứng gần; bỏ trống là đứng đâu cũng được. */
  show(menu: () => Menu, at?: Point, reach = 60): void {
    this.menu = menu;
    this.at = at;
    this.reach = reach;
    this.health = this.me.health;
    this.shown = '';
    this.draw();
    this.panel.hidden = false;
    this.panel.scrollTop = 0;
  }

  close(): void {
    this.menu = undefined;
    this.panel.hidden = true;
  }

  /** Đi xa hoặc bị đánh thì tự đóng, kẻo bảng che mất kẻ địch. */
  update(): void {
    const { me, at } = this;
    if (!this.menu) return;
    if (me.dead || me.health < this.health || (at && Math.hypot(at.x - me.body.x, at.y - me.body.y) > this.reach)) return this.close();
    this.health = me.health;
    this.draw();
  }

  private draw(): void {
    const { title, words, note = '', rows } = this.menu!();
    const key = JSON.stringify([title, words, note, rows.map((r) => [r.title, r.text, r.action, r.block, r.held])]);
    if (key === this.shown) return;
    this.shown = key;
    this.title.textContent = title;
    this.words.textContent = words;
    this.note.textContent = note;
    // Vẽ lại là mất nút đang chọn bằng bàn phím, nên trả con trỏ về đúng dòng.
    const at = [...this.list.querySelectorAll('button')].indexOf(document.activeElement as HTMLButtonElement);
    this.list.replaceChildren(...rows.map((r) => this.row(r)));
    if (at >= 0) this.list.querySelectorAll('button')[at]?.focus();
  }

  private row({ icon, title, text, action, block, held, pick }: Choice): HTMLElement {
    const row = document.createElement('div');
    if (held) row.className = 'held';
    const line = document.createElement('p');
    line.append(Object.assign(document.createElement('b'), { textContent: `${title}:` }), ` ${text}`, ...(block ? [Object.assign(document.createElement('span'), { textContent: ` ${block}` })] : []));
    row.append(...(icon ? [icon()] : []), line);
    if (action) {
      const button = Object.assign(document.createElement('button'), { type: 'button', textContent: action, disabled: block !== undefined });
      button.ariaLabel = `${action}: ${title}`;
      button.addEventListener('click', () => pick?.());
      row.append(button);
    } else if (held) row.append(Object.assign(document.createElement('i'), { textContent: '✓', title: 'Đang dùng' }));
    return row;
  }
}
