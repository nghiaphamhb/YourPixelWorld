/** Khung hội thoại: chân dung, tên, từng câu một. */
import { portraitRows, type CharacterSprite } from '../render/characterSprites.ts';
import { element } from './hud.ts';
import { pixelCanvas } from './skillIcons.ts';

export class Dialogue {
  private readonly panel = element('#dialogue');
  private readonly line = element('#dialogue p');
  private readonly next = element<HTMLButtonElement>('#dialogue-next');
  private lines: string[] = [];
  private finish: (() => void) | undefined;
  private ending = '';

  constructor() {
    this.next.addEventListener('click', () => this.advance());
    element('#dialogue-close').addEventListener('click', () => this.close());
  }

  get open(): boolean {
    return !this.panel.hidden;
  }

  /** Nói hết các câu thì gọi onFinish; đóng giữa chừng thì không. ending là chữ trên nút ở câu cuối. */
  play(name: string, sprite: CharacterSprite, lines: string[], onFinish?: () => void, ending = onFinish ? 'Mở sách' : 'Tạm biệt'): void {
    element('#dialogue h2').textContent = name;
    const colors = Object.fromEntries(Object.entries(sprite.colors).map(([k, v]) => [k, `#${v}`]));
    element('#dialogue .portrait').replaceChildren(pixelCanvas(portraitRows(sprite, 24), colors));
    this.lines = [...lines];
    this.finish = onFinish;
    this.ending = ending;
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
    this.next.textContent = this.lines.length ? 'Nghe tiếp' : this.ending;
  }
}
