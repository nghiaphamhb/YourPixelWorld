/** Bảng luyện đan: chọn đan phương, rồi thêm lửa đúng lúc. */
import { RECIPES, STOKES, type Brew, type Recipe } from '../sim/alchemy.ts';
import type { BrewFailure, Cultivator } from '../sim/cultivator.ts';
import { itemById } from '../sim/items.ts';
import { element } from './hud.ts';

const BLOCKS: Record<BrewFailure, string> = {
  mortal: 'Phải vào Luyện Khí mới nhóm được lò đan',
  ingredients: 'Thiếu nguyên liệu',
  mana: 'Không đủ linh lực',
};

export interface AlchemyEvents {
  onStart(recipe: Recipe): void;
  onStoke(): void;
  /** Đóng bảng giữa chừng là bỏ mẻ đan. */
  onAbandon(): void;
}

export class AlchemyPanel {
  private readonly panel = element('#alchemy');
  private readonly list = element('#recipes');
  private readonly furnace = element('#furnace');
  private readonly title = element('#furnace p');
  private readonly gauge = element('#gauge');
  private readonly stokeButton = element<HTMLButtonElement>('#stoke');
  private readonly events: AlchemyEvents;
  private readonly rows: { recipe: Recipe; needs: HTMLElement; button: HTMLButtonElement }[];
  private brewing = false;

  constructor(events: AlchemyEvents) {
    this.events = events;
    this.rows = RECIPES.map((recipe) => {
      const item = itemById(recipe.pill);
      const row = document.createElement('div');
      const text = document.createElement('p');
      const name = document.createElement('b');
      const needs = document.createElement('span');
      const button = document.createElement('button');
      name.textContent = item.name;
      text.append(name, document.createElement('br'), item.description, document.createElement('br'), needs);
      button.textContent = 'Luyện';
      button.setAttribute('aria-label', `Luyện ${item.name}`);
      button.addEventListener('click', () => events.onStart(recipe));
      row.append(text, button);
      this.list.append(row);
      return { recipe, needs, button };
    });
    this.stokeButton.addEventListener('click', () => events.onStoke());
    element('#alchemy-close').addEventListener('click', () => this.toggle(false));
  }

  toggle(open = this.panel.hidden): void {
    if (!open && this.brewing) this.events.onAbandon();
    this.panel.hidden = !open;
  }

  update(me: Cultivator): void {
    if (this.panel.hidden) return;
    const { brew } = me;
    if (this.brewing !== (brew !== undefined)) {
      this.brewing = brew !== undefined;
      this.list.hidden = this.brewing;
      this.furnace.hidden = !this.brewing;
      if (this.brewing) this.stokeButton.focus({ preventScroll: true });
      else if (document.activeElement === this.stokeButton) this.stokeButton.blur();
    }
    if (brew) return this.showBrew(brew);
    for (const { recipe, needs, button } of this.rows) {
      const block = me.brewBlock(recipe);
      const text = [...recipe.needs.map(({ item, count }) => `${itemById(item).name} ${me.bag[item] ?? 0}/${count}`), `${recipe.mana} linh lực`].join(', ');
      if (needs.textContent !== text) needs.textContent = text;
      if (button.disabled !== (block !== undefined)) button.disabled = block !== undefined;
      const why = block ? BLOCKS[block] : '';
      if (button.title !== why) button.title = why;
    }
  }

  private showBrew(brew: Brew): void {
    const marks = brew.strokes.map((hit) => (hit ? 'trúng' : 'trượt'));
    const text = `${itemById(brew.recipe.pill).name}, lửa ${brew.strokes.length + 1}/${STOKES}${marks.length ? ` (${marks.join(', ')})` : ''}`;
    if (this.title.textContent !== text) this.title.textContent = text;
    const { style } = this.gauge;
    style.setProperty('--zone', `${brew.zone * 100}%`);
    style.setProperty('--width', `${brew.width * 100}%`);
    style.setProperty('--heat', `${brew.heat * 100}%`);
  }
}
