/** Phần túi đồ trong bảng nhân vật. */
import type { Cultivator } from '../sim/cultivator.ts';
import { isTonic, ITEMS, type ItemId } from '../sim/items.ts';
import { element } from './hud.ts';

export class BagList {
  private readonly box = element('#bag');
  private readonly onUse: (id: ItemId) => void;
  private shown = '';

  constructor(onUse: (id: ItemId) => void) {
    this.onUse = onUse;
  }

  update(me: Cultivator): void {
    const key = JSON.stringify(me.bag);
    if (key === this.shown) return;
    this.shown = key;
    const held = ITEMS.filter((i) => me.bag[i.id]);
    if (!held.length) {
      this.box.textContent = 'Chưa có gì. Hái linh thảo, hoặc hạ yêu thú để nhặt yêu đan và da thú.';
      return;
    }
    this.box.replaceChildren(
      ...held.map((item) => {
        const row = document.createElement('div');
        const text = document.createElement('p');
        const name = document.createElement('b');
        name.textContent = `${item.name} × ${me.bag[item.id]}`;
        text.append(name, document.createElement('br'), item.description);
        row.append(text);
        if (item.cultivation || isTonic(item.id)) {
          const button = document.createElement('button');
          button.textContent = item.cultivation ? 'Luyện hoá' : 'Uống';
          button.setAttribute('aria-label', `${button.textContent} ${item.name}`);
          button.addEventListener('click', () => this.onUse(item.id));
          row.append(button);
        }
        return row;
      }),
    );
  }
}
