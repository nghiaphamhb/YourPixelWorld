/** Bảng đọc bia mộ của đời trước, và chọn một trong ba di vật. */
import { elementById, type ElementId } from '../sim/beastSouls.ts';
import type { Cultivator } from '../sim/cultivator.ts';
import { itemById, type ItemId } from '../sim/items.ts';
import { describeLore, epitaph, holds, type Keepsake, type Tomb } from '../sim/legacy.ts';
import { GRADE_LEVELS, GRADE_REALMS } from '../sim/skills.ts';
import { treasureById } from '../sim/treasures.ts';
import { element } from './hud.ts';
import { itemIcon, stoneIcon } from './itemIcon.ts';
import { pixelCanvas } from './skillIcons.ts';

/** Cuộn giấy ghi tâm đắc. */
const scroll = () =>
  pixelCanvas(['.wwwwwwwww.', 'wbbbbbbbbbw', '.ppppppppp.', '.pkkpkkkpp.', '.ppppppppp.', '.pkkkpkkpp.', '.ppppppppp.', '.pkkpkkppr.', '.pppppppprr', 'wbbbbbbbbbw', '.wwwwwwwww.'], { w: '#c9a25a', b: '#7a5526', p: '#efe2bd', k: '#6b5a44', r: '#c8412f' });

const NAMES: Record<Keepsake, string> = { treasure: 'Pháp bảo', pills: 'Hòm đan', lore: 'Tâm đắc' };
const GIVEN: Record<Keepsake, string> = { treasure: 'pháp bảo', pills: 'hòm đan', lore: 'tâm đắc' };

export class LegacyPanel {
  private readonly me: Cultivator;
  private readonly panel = element('#legacy');
  private readonly onTake: (tomb: Tomb, what: Keepsake) => void;
  /** Ngôi mộ đang đọc. */
  tomb: Tomb | undefined;
  /** Khí huyết ở lần xem trước, để biết vừa bị đánh. */
  private health = 0;

  constructor(me: Cultivator, onTake: (tomb: Tomb, what: Keepsake) => void) {
    this.me = me;
    this.onTake = onTake;
    element('#legacy-close').addEventListener('click', () => this.close());
  }

  show(tomb: Tomb): void {
    this.tomb = tomb;
    this.health = this.me.health;
    this.draw(tomb);
    this.panel.hidden = false;
  }

  close(): void {
    this.tomb = undefined;
    this.panel.hidden = true;
  }

  /** Đi xa mộ, hoặc bị đánh thì tự đóng, kẻo bảng che mất kẻ địch. */
  update(reach: number): void {
    const { tomb, me } = this;
    if (!tomb) return;
    if (me.dead || me.health < this.health || Math.hypot(tomb.x - me.body.x, tomb.y - me.body.y) > reach) this.close();
    this.health = me.health;
  }

  private draw(tomb: Tomb): void {
    element('#legacy h2').textContent = `Mộ ${tomb.name}`;
    element('#legacy-words').textContent = epitaph(tomb);
    const stones = tomb.stones ? `${tomb.stones.toLocaleString('vi')} linh thạch` : undefined;
    const note = element('#legacy-note');
    note.textContent = tomb.taken
      ? `Di vật đã nhận: ${GIVEN[tomb.taken]}. Trong mộ không còn gì nữa.`
      : `${stones ? `Nhận ${stones}, và chọn một di vật.` : 'Chọn một di vật.'} Chọn rồi không đổi được.`;
    if (!tomb.taken && stones) note.prepend(stoneIcon());
    element('#legacy-list').replaceChildren(...(tomb.taken ? [] : [
      this.row(tomb, 'treasure', tomb.treasure ? itemIcon(tomb.treasure.id) : undefined, this.describeTreasure(tomb)),
      this.row(tomb, 'pills', Object.keys(tomb.pills).length ? itemIcon(Object.keys(tomb.pills)[0] as ItemId) : undefined, Object.entries(tomb.pills).map(([id, count]) => `${count} ${itemById(id).name}`).join(', ') || 'Người này không để lại viên đan nào.'),
      this.row(tomb, 'lore', scroll(), describeLore(tomb, this.me)),
    ]));
  }

  private describeTreasure({ treasure }: Tomb): string {
    if (!treasure) return 'Người này không cầm pháp bảo nào.';
    const souls = Object.entries(treasure.setting?.souls ?? {}).map(([id, grade]) => `${elementById(id as ElementId).name} cấp ${grade}`);
    const { grade } = treasureById(treasure.id);
    return `${itemById(treasure.id).name}${souls.length ? `, khảm thú hồn ${souls.join(', ')}` : ''}. ${this.me.stage.level < GRADE_LEVELS[grade] ? `Phải đạt ${GRADE_REALMS[grade]} mới dùng được.` : ''}`;
  }

  private row(tomb: Tomb, what: Keepsake, icon: HTMLCanvasElement | undefined, text: string): HTMLElement {
    const row = document.createElement('div');
    const line = document.createElement('p');
    line.append(Object.assign(document.createElement('b'), { textContent: `${NAMES[what]}:` }), ` ${text}`);
    const button = Object.assign(document.createElement('button'), { type: 'button', textContent: 'Nhận', disabled: !holds(tomb, what) });
    button.ariaLabel = `Nhận ${GIVEN[what]}`;
    button.addEventListener('click', () => {
      this.onTake(tomb, what);
      if (this.tomb === tomb) this.draw(tomb);
    });
    row.append(icon ?? Object.assign(document.createElement('i'), { className: 'pixels' }), line, button);
    return row;
  }
}
