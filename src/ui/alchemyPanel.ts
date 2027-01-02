/** Bảng luyện đan: chọn đan phương, rồi thêm lửa đúng lúc. Kim Đan thì luyện cả pháp bảo bản mệnh ở đây. */
import { RECIPES, type Recipe } from '../sim/alchemy.ts';
import { elementById, ELEMENTS, MERGE_COUNT, SOUL_GRADES, soulId, TOP_SOUL } from '../sim/beastSouls.ts';
import type { BrewFailure, Cultivator, ForgeFailure } from '../sim/cultivator.ts';
import { STROKES, type Gauge } from '../sim/gauge.ts';
import { itemById, type ItemId, type TreasureId } from '../sim/items.ts';
import { CORE_LEVEL } from '../sim/skills.ts';
import { FORGE, TREASURES } from '../sim/treasures.ts';
import { BurningFurnace, coldFurnace } from './furnace.ts';
import { element, showGauge } from './hud.ts';
import { itemIcon } from './itemIcon.ts';

const BLOCKS: Record<BrewFailure, string> = {
  mortal: 'Phải vào Luyện Khí mới nhóm được lò đan',
  ingredients: 'Thiếu nguyên liệu',
  mana: 'Không đủ linh lực',
  flying: 'Đáp xuống đất rồi mới luyện đan được',
};

const FORGE_BLOCKS: Record<ForgeFailure, string> = {
  level: 'Phải kết Kim Đan mới luyện được',
  rank: 'Cảnh giới chưa đủ để cầm món này',
  owned: 'Bản mệnh chỉ dung luyện được vào món bậc cao hơn',
  base: 'Chưa có món này để làm phôi',
  ingredients: 'Thiếu nguyên liệu',
  mana: 'Không đủ linh lực',
  weak: 'Khí huyết phải từ 80% trở lên',
  flying: 'Đáp xuống đất rồi mới luyện được',
};

interface Row {
  row: HTMLElement;
  counts: { item: ItemId; count: number; box: HTMLElement; text: HTMLElement }[];
  button: HTMLButtonElement;
}

export interface AlchemyEvents {
  onForge(base: TreasureId): void;
  onStart(recipe: Recipe): void;
  /** Ghép ba viên thú hồn này thành một viên cấp cao hơn. */
  onMerge(soul: ItemId): void;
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
  private readonly rows: { recipe: Recipe; row: Row }[];
  private readonly natal = element('#natal');
  private readonly natalIntro = element('#natal > p');
  private readonly natalRows: { base: TreasureId; row: Row }[];
  private readonly merge = element('#merge');
  private readonly merges: { id: ItemId; button: HTMLButtonElement; count: HTMLElement }[];
  private readonly cold = element('#furnace-cold');
  private readonly fire = new BurningFurnace();
  private brewing = false;
  private hits = 0;

  constructor(events: AlchemyEvents) {
    this.events = events;
    this.natalRows = TREASURES.map(({ id, natalStrike }) => ({
      base: id,
      row: this.addRow(this.natal, id, `Đòn ${natalStrike.name}: ${natalStrike.description}`, FORGE.needs, `${FORGE.mana} linh lực, ${FORGE.health * 100}% khí huyết, ${FORGE.years} năm tuổi thọ`, () => events.onForge(id)),
    }));
    this.rows = RECIPES.map((recipe) => ({
      recipe,
      row: this.addRow(this.list, recipe.pill, itemById(recipe.pill).description, recipe.needs, `${recipe.mana} linh lực`, () => events.onStart(recipe)),
    }));
    this.merges = ELEMENTS.flatMap((e) =>
      SOUL_GRADES.filter((g) => g < TOP_SOUL).map((grade) => {
        const id = soulId(e.id, grade);
        const button = document.createElement('button');
        const count = document.createElement('b');
        button.append(itemIcon(id), `${elementById(e.id).name} ${grade} → ${grade + 1}`, count);
        button.setAttribute('aria-label', `Ghép ${itemById(id).name}`);
        button.addEventListener('click', (event) => {
          if (event.detail) button.blur();
          events.onMerge(id);
        });
        return { id, button, count };
      }),
    );
    element('#merges').append(...this.merges.map((m) => m.button));
    this.cold.prepend(coldFurnace());
    const stage = document.createElement('div');
    stage.className = 'stage';
    stage.append(this.fire.canvas);
    this.gauge.before(stage);
    this.stokeButton.addEventListener('click', () => events.onStoke());
    element('#alchemy-close').addEventListener('click', () => this.toggle(false));
  }

  private addRow(list: HTMLElement, id: ItemId, description: string, needs: Recipe['needs'], rest: string, onClick: () => void): Row {
    const title = itemById(id).name;
    const row = document.createElement('div');
    const text = document.createElement('p');
    const name = document.createElement('b');
    const line = document.createElement('span');
    const button = document.createElement('button');
    name.textContent = title;
    line.className = 'needs';
    const counts = needs.map(({ item, count }) => {
      const box = document.createElement('span');
      const held = document.createElement('b');
      box.append(itemIcon(item), itemById(item).name, held);
      return { item, count, box, text: held };
    });
    line.append(...counts.map((c) => c.box), rest);
    text.append(name, document.createElement('br'), description, line);
    button.textContent = 'Luyện';
    button.setAttribute('aria-label', `Luyện ${title}`);
    button.addEventListener('click', onClick);
    row.append(itemIcon(id), text, button);
    list.append(row);
    return { row, counts, button };
  }

  get open(): boolean {
    return !this.panel.hidden;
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
      this.cold.hidden = this.brewing;
      this.furnace.hidden = !this.brewing;
      this.hits = 0;
      this.fire.calm();
      this.hint.textContent = `Bấm khi vạch trắng nằm trong vùng vàng. ${forge ? `Trúng ${FORGE.hits} lần là thành.` : 'Trúng mấy lần được mấy viên.'}`;
      if (this.brewing) this.stokeButton.focus({ preventScroll: true });
      else if (document.activeElement === this.stokeButton) this.stokeButton.blur();
    }
    // Chỉ hiện khi đã kết đan mà chưa có bản mệnh, hoặc còn món bậc cao hơn mà cảnh giới này cầm nổi để dung luyện vào.
    const offered = !batch && me.stage.level >= CORE_LEVEL && this.natalRows.some(({ base }) => me.canForge(base));
    if (this.natal.hidden === offered) this.natal.hidden = !offered;
    this.showMerges(me, batch !== undefined);
    if (brew) return this.showBatch(itemById(brew.recipe.pill).name, brew);
    if (forge) return this.showBatch(`${itemById(forge.base).name} bản mệnh`, forge);
    if (offered) {
      const intro = me.natal ? `Dung luyện. Hoà ${itemById(me.natal.id).name} bản mệnh vào một món bậc cao hơn: giữ nguyên cấp ôn dưỡng, món cũ tan mất. Trúng lửa ${FORGE.hits} trên ${STROKES} lần là thành; hỏng thì mất nguyên liệu, cả hai món đều còn.` : `Pháp bảo bản mệnh. Chọn một món làm phôi, mỗi lúc chỉ có một bản mệnh. Trúng lửa ${FORGE.hits} trên ${STROKES} lần là thành; hỏng thì mất mọi thứ, chỉ giữ được phôi.`;
      if (this.natalIntro.textContent !== intro) this.natalIntro.textContent = intro;
    }
    for (const { base, row } of offered ? this.natalRows : []) {
      const fits = me.canForge(base);
      if (row.row.hidden === fits) row.row.hidden = !fits;
      const label = me.natal ? 'Dung luyện' : 'Luyện';
      if (row.button.textContent !== label) row.button.textContent = label;
      const block = me.forgeBlock(base);
      this.showRow(me, row, block && FORGE_BLOCKS[block]);
    }
    for (const { recipe, row } of this.rows) {
      const block = me.brewBlock(recipe);
      this.showRow(me, row, block && BLOCKS[block]);
    }
  }

  /** Chỉ hiện những loại đang có trong túi. */
  private showMerges(me: Cultivator, busy: boolean): void {
    let any = false;
    for (const { id, button, count } of this.merges) {
      const held = me.bag[id] ?? 0;
      any ||= held > 0;
      if (button.hidden === held > 0) button.hidden = !held;
      const label = `${held}/${MERGE_COUNT}`;
      if (count.textContent !== label) count.textContent = label;
      const ready = me.canMerge(id);
      if (button.disabled === ready) button.disabled = !ready;
    }
    const hidden = busy || !any;
    if (this.merge.hidden !== hidden) this.merge.hidden = hidden;
  }

  private showRow(me: Cultivator, { counts, button }: Row, block: string | undefined): void {
    for (const { item, count, box, text } of counts) {
      const held = me.bag[item] ?? 0;
      const label = `${held}/${count}`;
      if (text.textContent === label) continue;
      text.textContent = label;
      box.classList.toggle('short', held < count);
    }
    if (button.disabled !== (block !== undefined)) button.disabled = block !== undefined;
    if (button.title !== (block ?? '')) button.title = block ?? '';
  }

  private showBatch(name: string, batch: Gauge): void {
    const marks = batch.strokes.map((hit) => (hit ? 'trúng' : 'trượt'));
    const text = `${name}, lửa ${batch.strokes.length + 1}/${STROKES}${marks.length ? ` (${marks.join(', ')})` : ''}`;
    if (this.title.textContent !== text) this.title.textContent = text;
    showGauge(this.gauge, batch);
    if (batch.hits > this.hits) this.fire.flare();
    this.hits = batch.hits;
    this.fire.update();
  }
}
