/** Bảng luyện đan: chọn đan phương, rồi thêm lửa đúng lúc. Kim Đan thì luyện cả pháp bảo bản mệnh ở đây. */
import { RECIPES, type Recipe } from '../sim/alchemy.ts';
import type { BrewFailure, Cultivator, ForgeFailure } from '../sim/cultivator.ts';
import { STROKES, type Gauge } from '../sim/gauge.ts';
import { itemById, type TreasureId } from '../sim/items.ts';
import { CORE_LEVEL } from '../sim/skills.ts';
import { FORGE, TREASURES } from '../sim/treasures.ts';
import { element, showGauge } from './hud.ts';

const BLOCKS: Record<BrewFailure, string> = {
  mortal: 'Phải vào Luyện Khí mới nhóm được lò đan',
  ingredients: 'Thiếu nguyên liệu',
  mana: 'Không đủ linh lực',
  flying: 'Đáp xuống đất rồi mới luyện đan được',
};

const FORGE_BLOCKS: Record<ForgeFailure, string> = {
  level: 'Phải kết Kim Đan mới luyện được',
  owned: 'Cả đời chỉ có một món bản mệnh',
  base: 'Chưa có món này để làm phôi',
  ingredients: 'Thiếu nguyên liệu',
  mana: 'Không đủ linh lực',
  weak: 'Khí huyết phải từ 80% trở lên',
  flying: 'Đáp xuống đất rồi mới luyện được',
};

export interface AlchemyEvents {
  onForge(base: TreasureId): void;
  onStart(recipe: Recipe): void;
  onStoke(): void;
  /** Đóng bảng giữa chừng là bỏ mẻ đang luyện. */
  onAbandon(): void;
}

export class AlchemyPanel {
  private readonly panel = element('#alchemy');
  private readonly list = element('#recipes');
  private readonly furnace = element('#furnace');
  private readonly title = element('#furnace p');
  private readonly gauge = element('#furnace .gauge');
  private readonly hint = element('#furnace small');
  private readonly stokeButton = element<HTMLButtonElement>('#stoke');
  private readonly events: AlchemyEvents;
  private readonly rows: { recipe: Recipe; needs: HTMLElement; button: HTMLButtonElement }[];
  private readonly natal = element('#natal');
  private readonly natalRows: { base: TreasureId; needs: HTMLElement; button: HTMLButtonElement }[];
  private brewing = false;

  constructor(events: AlchemyEvents) {
    this.events = events;
    this.natalRows = TREASURES.map(({ id, natalStrike }) => ({
      base: id,
      ...this.addRow(this.natal, itemById(id).name, `Đòn ${natalStrike.name}: ${natalStrike.description}`, () => events.onForge(id)),
    }));
    this.rows = RECIPES.map((recipe) => {
      const { name, description } = itemById(recipe.pill);
      return { recipe, ...this.addRow(this.list, name, description, () => events.onStart(recipe)) };
    });
    this.stokeButton.addEventListener('click', () => events.onStoke());
    element('#alchemy-close').addEventListener('click', () => this.toggle(false));
  }

  private addRow(list: HTMLElement, title: string, description: string, onClick: () => void): { needs: HTMLElement; button: HTMLButtonElement } {
    const row = document.createElement('div');
    const text = document.createElement('p');
    const name = document.createElement('b');
    const needs = document.createElement('span');
    const button = document.createElement('button');
    name.textContent = title;
    text.append(name, document.createElement('br'), description, document.createElement('br'), needs);
    button.textContent = 'Luyện';
    button.setAttribute('aria-label', `Luyện ${title}`);
    button.addEventListener('click', onClick);
    row.append(text, button);
    list.append(row);
    return { needs, button };
  }

  toggle(open = this.panel.hidden): void {
    if (!open && this.brewing) this.events.onAbandon();
    this.panel.hidden = !open;
  }

  update(me: Cultivator): void {
    if (this.panel.hidden) return;
    const { brew, forge } = me;
    const batch = brew ?? forge;
    if (this.brewing !== (batch !== undefined)) {
      this.brewing = batch !== undefined;
      this.list.hidden = this.brewing;
      this.furnace.hidden = !this.brewing;
      this.hint.textContent = `Bấm khi vạch trắng nằm trong vùng vàng. ${forge ? `Trúng ${FORGE.hits} lần là thành.` : 'Trúng mấy lần được mấy viên.'}`;
      if (this.brewing) this.stokeButton.focus({ preventScroll: true });
      else if (document.activeElement === this.stokeButton) this.stokeButton.blur();
    }
    // Chỉ hiện khi đã kết đan mà chưa có bản mệnh.
    const offered = !batch && me.stage.level >= CORE_LEVEL && !me.natal;
    if (this.natal.hidden === offered) this.natal.hidden = !offered;
    if (brew) return this.showBatch(itemById(brew.recipe.pill).name, brew);
    if (forge) return this.showBatch(`${itemById(forge.base).name} bản mệnh`, forge);
    const list = (needs: Recipe['needs'], ...rest: string[]) => [...needs.map(({ item, count }) => `${itemById(item).name} ${me.bag[item] ?? 0}/${count}`), ...rest].join(', ');
    for (const { base, needs, button } of offered ? this.natalRows : []) {
      const block = me.forgeBlock(base);
      this.showRow(needs, button, list(FORGE.needs, `${FORGE.mana} linh lực`, `${FORGE.health * 100}% khí huyết`, `${FORGE.years} năm tuổi thọ`), block && FORGE_BLOCKS[block]);
    }
    for (const { recipe, needs, button } of this.rows) {
      const block = me.brewBlock(recipe);
      this.showRow(needs, button, list(recipe.needs, `${recipe.mana} linh lực`), block && BLOCKS[block]);
    }
  }

  private showRow(needs: HTMLElement, button: HTMLButtonElement, text: string, block: string | undefined): void {
    if (needs.textContent !== text) needs.textContent = text;
    if (button.disabled !== (block !== undefined)) button.disabled = block !== undefined;
    if (button.title !== (block ?? '')) button.title = block ?? '';
  }

  private showBatch(name: string, batch: Gauge): void {
    const marks = batch.strokes.map((hit) => (hit ? 'trúng' : 'trượt'));
    const text = `${name}, lửa ${batch.strokes.length + 1}/${STROKES}${marks.length ? ` (${marks.join(', ')})` : ''}`;
    if (this.title.textContent !== text) this.title.textContent = text;
    showGauge(this.gauge, batch);
  }
}
