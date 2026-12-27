/** Khung hội thoại: chân dung, tên, từng câu một. */
import type { CharacterSprite } from '../render/characterSprites.ts';
import { element } from './hud.ts';
import { pixelCanvas } from './skillIcons.ts';

export class Dialogue {
  private readonly panel = element('#dialogue');
  private readonly line = element('#dialogue p');
  private readonly next = element<HTMLButtonElement>('#dialogue-next');
  private lines: string[] = [];
  private finish: (() => void) | undefined;

  constructor() {
    this.next.addEventListener('click', () => this.advance());
    element('#dialogue-close').addEventListener('click', () => this.close());
  }

  get open(): boolean {
    return !this.panel.hidden;
  }

  /** Nói hết các câu thì gọi onFinish; đóng giữa chừng thì không. */
  play(name: string, sprite: CharacterSprite, lines: string[], onFinish?: () => void): void {
    element('#dialogue h2').textContent = name;
    const colors = Object.fromEntries(Object.entries(sprite.colors).map(([k, v]) => [k, `#${v}`]));
    // Trẻ con thấp hơn, chân dung bắt đầu từ đỉnh đầu.
    const top = Math.max(0, sprite.idle.findIndex((row) => /[^.]/.test(row)) - 1);
    element('#dialogue .portrait').replaceChildren(pixelCanvas(sprite.idle.slice(top, top + 10), colors));
    this.lines = [...lines];
    this.finish = onFinish;
    this.panel.hidden = false;
    this.advance();
    this.next.focus();
  }

  close(): void {
    this.panel.hidden = true;
  }

  private advance(): void {
    const line = this.lines.shift();
    if (line === undefined) {
      this.close();
      this.finish?.();
      return;
    }
    this.line.textContent = line;
    this.next.textContent = this.lines.length ? 'Nghe tiếp' : this.finish ? 'Mở sách' : 'Tạm biệt';
  }
}
