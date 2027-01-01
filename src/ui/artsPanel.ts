/** Bảng kỹ năng công pháp: mọi kỹ năng đã biết, và chọn kỹ năng nào nằm ở phím 1, 2, 3. */
import type { Cultivator } from '../sim/cultivator.ts';
import { ART_SLOTS, GRADE_REALMS, lockReason, SKILLS } from '../sim/skills.ts';
import type { Art, ArtId } from '../sim/techniques.ts';
import { element } from './hud.ts';
import { ICONS, pixelCanvas } from './skillIcons.ts';

const KEYS = ART_SLOTS.map((id) => SKILLS.find((s) => s.id === id)!.key);

export class ArtsPanel {
  private readonly me: Cultivator;
  private readonly panel = element('#arts');
  private readonly onAssign: (slot: number, id: ArtId) => void;

  /** onAssign tự báo nếu chưa đổi được; bảng vẽ lại sau mỗi lần bấm. */
  constructor(me: Cultivator, onAssign: (slot: number, id: ArtId) => void) {
    this.me = me;
    this.onAssign = onAssign;
    element('#arts-close').addEventListener('click', () => this.close());
  }

  show(): void {
    this.draw();
    this.panel.hidden = false;
  }

  close(): void {
    this.panel.hidden = true;
  }

  private draw(): void {
    element('#arts-list').replaceChildren(...this.me.arts.map((art) => this.row(art)));
  }

  private row(art: Art): HTMLElement {
    const { me } = this;
    const at = me.loadout.indexOf(art);
    const row = document.createElement('div');
    const text = document.createElement('p');
    const grade = me.gradeOf(art.id);
    const source = grade ? me.scriptures.find((s) => s.grade === grade)!.name : me.technique!.name;
    const locked = at >= 0 ? lockReason(ART_SLOTS[at], me) : grade && me.stage.level < art.level ? `Phải đạt ${GRADE_REALMS[grade]} mới vận nổi` : undefined;
    text.append(Object.assign(document.createElement('b'), { textContent: art.name }), ` (${source}) ${art.description} `, Object.assign(document.createElement('span'), { textContent: `${art.mana} linh lực${art.sense ? `, ${art.sense} thần thức` : ''}, hồi ${art.cooldown} giây.${locked ? ` ${locked}.` : ''}` }));
    const keys = document.createElement('div');
    keys.className = 'keys';
    keys.role = 'group';
    keys.ariaLabel = `Phím của ${art.name}`;
    KEYS.forEach((key, slot) => {
      const button = Object.assign(document.createElement('button'), { type: 'button', textContent: key });
      button.ariaPressed = String(slot === at);
      button.ariaLabel = `Gắn ${art.name} vào phím ${key}`;
      button.addEventListener('click', () => {
        if (slot === at) return;
        this.onAssign(slot, art.id);
        this.draw();
        // Vẽ lại là mất nút vừa bấm, trả con trỏ bàn phím về đúng chỗ.
        element('#arts-list').querySelectorAll<HTMLButtonElement>('.keys button')[me.arts.indexOf(art) * KEYS.length + slot]?.focus();
      });
      keys.append(button);
    });
    row.append(pixelCanvas(ICONS[art.id].rows, ICONS[art.id].colors), text, keys);
    return row;
  }
}
