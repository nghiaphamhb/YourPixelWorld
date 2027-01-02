/** Đặt tên và chọn màu áo lúc khai tông lập phái. */
import { roverSprite, ROBES } from '../render/people.ts';
import type { Cultivator } from '../sim/cultivator.ts';
import { FOUND_PRICE, OWN_ROBES, readSectName } from '../sim/ownSect.ts';
import { OWN_ROBE } from '../sim/rovers.ts';
import { element } from './hud.ts';
import { portrait } from './sectMenus.ts';

export class FoundPanel {
  private readonly me: Cultivator;
  private readonly panel = element('#found');
  private readonly name = element<HTMLInputElement>('#found-name');
  private readonly note = element('#found-note');
  private readonly buttons: HTMLButtonElement[] = [];
  private robe: string = OWN_ROBES[0];
  private health = 0;

  constructor(me: Cultivator, onFound: (name: string, robe: string) => void) {
    this.me = me;
    element('#found-close').addEventListener('click', () => this.close());
    OWN_ROBES.forEach((id, i) => {
      const button = Object.assign(document.createElement('button'), { type: 'button' });
      button.append(portrait(roverSprite('novice', OWN_ROBE + i)), ROBES.find((r) => r.id === id)!.name);
      button.addEventListener('click', () => this.pick(id));
      this.buttons.push(button);
      element('#found-robes').append(button);
    });
    // Phím gõ tên không được lọt xuống trò chơi.
    this.panel.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return e.stopPropagation();
      this.close();
    });
    element('#found form').addEventListener('submit', (e) => {
      e.preventDefault();
      const name = readSectName(this.name.value);
      if (!name) {
        this.note.textContent = 'Tên dài từ 2 tới 24 chữ, chỉ gồm chữ, số, dấu cách.';
        this.name.focus();
        return;
      }
      this.close();
      onFound(name, this.robe);
    });
  }

  get open(): boolean {
    return !this.panel.hidden;
  }

  show(): void {
    element('#found-words').textContent = `Đại điện sẽ được dựng lại với giá ${FOUND_PRICE} linh thạch. Tên đã khắc lên cổng thì không đổi nữa.`;
    this.note.textContent = '';
    this.health = this.me.health;
    this.pick(this.robe);
    this.panel.hidden = false;
    this.name.focus();
  }

  close(): void {
    this.panel.hidden = true;
    if (this.panel.contains(document.activeElement)) (document.activeElement as HTMLElement).blur();
  }

  /** Bị đánh thì tự đóng, kẻo bảng che mất kẻ địch. */
  update(): void {
    if (this.open && (this.me.dead || this.me.health < this.health)) this.close();
  }

  private pick(robe: string): void {
    this.robe = robe;
    this.buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(OWN_ROBES[i] === robe)));
  }
}
