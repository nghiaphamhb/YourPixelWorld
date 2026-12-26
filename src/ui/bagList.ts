/** Phần túi đồ trong bảng nhân vật. */
import type { Cultivator } from '../sim/cultivator.ts';
import { ITEMS, type ItemId } from '../sim/items.ts';
import { element } from './hud.ts';

export class BagList {
  private readonly box = element('#bag');
  private readonly onRefine: (id: ItemId) => void;
  private shown = '';

  constructor(onRefine: (id: ItemId) => void) {
    this.onRefine = onRefine;
  }

  update(me: Cultivator): void {
    const key = JSON.stringify(me.bag);
    if (key === this.shown) return;
    this.shown = key;
    const held = ITEMS.filter((i) => me.bag[i.id]);
    if (!held.length) {
      this.box.textContent = 'Chưa có gì. Hạ yêu thú sẽ nhặt được yêu đan và da thú.';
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
        if (item.cultivation) {
          const button = document.createElement('button');
          button.textContent = 'Luyện hoá';
          button.addEventListener('click', () => this.onRefine(item.id));
          row.append(button);
        }
        return row;
      }),
    );
  }
}
