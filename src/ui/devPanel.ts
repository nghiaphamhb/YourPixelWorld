/** Nút Dev ở cuối bảng nhân vật, chỉ có ở bản dev: chỉnh tu vi, linh thạch, đan dược, nguyên liệu bản mệnh để thử nhanh. */
import { BEAST_SOULS } from '../sim/beastSouls.ts';
import { STAGES, type Stage } from '../sim/cultivation.ts';
import type { Cultivator } from '../sim/cultivator.ts';
import { ITEMS } from '../sim/items.ts';
import { RECIPES } from '../sim/alchemy.ts';
import { FORGE, TREASURES } from '../sim/treasures.ts';
import { element } from './hud.ts';

const MOST = 999_999;

interface Field {
  input: HTMLInputElement;
  read(me: Cultivator): number;
}

export class DevPanel {
  private readonly me: Cultivator;
  private readonly box = document.createElement('div');
  private readonly stage = document.createElement('select');
  private readonly fields: Field[] = [];

  constructor(me: Cultivator, onStage: (stage: Stage) => void) {
    this.me = me;
    const toggle = document.createElement('button');
    toggle.id = 'dev-open';
    toggle.textContent = 'Dev';
    toggle.setAttribute('aria-expanded', 'false');
    toggle.setAttribute('aria-controls', 'dev');
    toggle.addEventListener('click', () => {
      this.box.hidden = !this.box.hidden;
      toggle.setAttribute('aria-expanded', String(!this.box.hidden));
      this.update();
      if (!this.box.hidden) this.box.scrollIntoView({ block: 'nearest' });
    });

    this.box.id = 'dev';
    this.box.hidden = true;
    this.stage.id = 'pick-stage';
    this.stage.append(...STAGES.map((s) => new Option(s.name, s.id)));
    this.stage.addEventListener('change', () => {
      onStage(STAGES.find((s) => s.id === this.stage.value)!);
      this.stage.blur();
      this.update();
    });
    this.addRow('Tu vi', this.stage);
    this.addNumber('Tu vi trong tầng', () => me.progress, (v) => (me.progress = Math.min(v, me.stage.need)));
    this.addNumber('Linh thạch', () => me.stones, (v) => (me.stones = v));
    const pills = new Set<string>([...RECIPES.map((r) => r.pill), ...FORGE.needs.map((n) => n.item), ...TREASURES.map((t) => t.id), ...BEAST_SOULS.map((s) => s.id)]);
    for (const { id, name } of ITEMS) {
      if (pills.has(id)) this.addNumber(name, () => me.bag[id] ?? 0, (v) => (me.bag[id] = v));
    }
    element('#sheet').append(toggle, this.box);
  }

  /** Ô đang gõ dở thì để yên. */
  update(): void {
    if (this.box.hidden) return;
    const { activeElement } = document;
    if (this.stage !== activeElement && this.stage.value !== this.me.stage.id) this.stage.value = this.me.stage.id;
    for (const { input, read } of this.fields) {
      const value = String(Math.floor(read(this.me)));
      if (input !== activeElement && input.value !== value) input.value = value;
    }
  }

  private addNumber(label: string, read: Field['read'], write: (value: number) => void): void {
    const input = document.createElement('input');
    input.type = 'number';
    input.min = '0';
    input.max = String(MOST);
    // Ghi ngay khi gõ; ô trống hay số âm thì tính là 0.
    input.addEventListener('input', () => write(Math.min(MOST, Math.max(0, Math.floor(input.valueAsNumber || 0)))));
    input.addEventListener('focus', () => input.select());
    input.addEventListener('blur', () => this.update());
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === 'Escape') input.blur();
    });
    this.fields.push({ input, read });
    this.addRow(label, input);
  }

  private addRow(label: string, control: HTMLElement): void {
    const row = document.createElement('label');
    row.append(label, control);
    this.box.append(row);
  }
}
