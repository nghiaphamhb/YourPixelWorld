/** Phần túi đồ trong bảng nhân vật. */
import type { Cultivator } from '../sim/cultivator.ts';
import { isTonic, ITEMS, type ItemId } from '../sim/items.ts';
import { isTreasure, natalLevel, treasureById } from '../sim/treasures.ts';
import { element } from './hud.ts';

export class BagList {
  private readonly box = element('#bag');
  private readonly purse = element('#stones');
  private readonly onUse: (id: ItemId) => void;
  private shown = '';

  constructor(onUse: (id: ItemId) => void) {
    this.onUse = onUse;
  }

  update(me: Cultivator): void {
    const key = JSON.stringify([me.bag, me.stones, me.treasure?.id, me.flying, me.natal && [me.natal.id, natalLevel(me.natal)]]);
    if (key === this.shown) return;
    this.shown = key;
    this.purse.textContent = `Linh thạch: ${me.stones}`;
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
        let description = item.description;
        if (me.natal?.id === item.id) {
          name.textContent = `${item.name}, bản mệnh cấp ${natalLevel(me.natal)}`;
          const { natalStrike } = treasureById(item.id);
          description = `Đòn bản mệnh ${natalStrike.name}: ${natalStrike.description}`;
        }
        text.append(name, document.createElement('br'), description);
        row.append(text);
        if (item.cultivation || isTonic(item.id) || isTreasure(item.id)) {
          const using = item.id === me.treasure?.id;
          const button = document.createElement('button');
          button.textContent = item.cultivation ? 'Luyện hoá' : isTonic(item.id) ? 'Uống' : using ? 'Đang dùng' : 'Dùng';
          button.disabled = using || (isTreasure(item.id) && me.flying);
          button.setAttribute('aria-label', `${button.textContent} ${item.name}`);
          button.addEventListener('click', () => this.onUse(item.id));
          row.append(button);
        }
        return row;
      }),
    );
  }
}
