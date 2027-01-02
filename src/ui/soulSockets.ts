/** Phần khảm thú hồn của một pháp bảo, nằm trong túi đồ: một hàng ổ theo ngũ hành, chọn một ổ thì khảm, tháo hay cho nó làm chủ. */
import { activeElements, CYCLE, describeSoul, elementById, ELEMENTS, HEAVENLY_SOUL, nativeElement, SOUL_GRADES, soulId, type ElementId } from '../sim/beastSouls.ts';
import type { Cultivator } from '../sim/cultivator.ts';
import type { TreasureId } from '../sim/items.ts';
import { element } from './hud.ts';
import { itemIcon } from './itemIcon.ts';

export interface SocketEvents {
  onInlay(into: TreasureId, soul: ReturnType<typeof soulId>): void;
  onPry(from: TreasureId, id: ElementId): void;
  onLead(of: TreasureId, id: ElementId): void;
}

const percent = (v: number) => `${Math.round(v * 100)}%`;

export class SoulSockets {
  private readonly box = element('#bag-souls');
  private readonly head = element('#bag-souls-head');
  private readonly note = element('#bag-souls-note');
  private readonly cells: { id: ElementId; button: HTMLButtonElement; label: HTMLElement }[];
  private readonly inlayButton: HTMLButtonElement;
  private readonly leadButton: HTMLButtonElement;
  private readonly pryButton: HTMLButtonElement;
  private picked: ElementId = 'kim';
  private treasure: TreasureId | undefined;
  private best: ReturnType<typeof soulId> | undefined;

  constructor(events: SocketEvents, onPick: () => void) {
    this.cells = ELEMENTS.map(({ id }) => {
      const button = document.createElement('button');
      const label = document.createElement('span');
      button.className = 'socket';
      button.append(itemIcon(soulId(id, 1)), label);
      button.addEventListener('click', (e) => {
        this.picked = id;
        if (e.detail) button.blur();
        onPick();
      });
      return { id, button, label };
    });
    element('#bag-sockets').append(...this.cells.map((c) => c.button));
    const action = (run: (treasure: TreasureId) => void) => {
      const button = document.createElement('button');
      button.addEventListener('click', (e) => {
        if (e.detail) button.blur();
        if (this.treasure) run(this.treasure);
      });
      return button;
    };
    this.inlayButton = action((t) => this.best && events.onInlay(t, this.best));
    this.leadButton = action((t) => events.onLead(t, this.picked));
    this.pryButton = action((t) => events.onPry(t, this.picked));
    this.leadButton.textContent = 'Cho làm chủ';
    this.pryButton.textContent = 'Tháo';
    element('#bag-souls-actions').append(this.inlayButton, this.leadButton, this.pryButton);
  }

  /** Không xem pháp bảo thì cất đi. */
  show(me: Cultivator, treasure: TreasureId | undefined): void {
    this.treasure = treasure;
    this.box.hidden = !treasure;
    if (!treasure) return;
    const native = nativeElement(me.root);
    const slots = me.soulSlots;
    const { souls, lead } = me.settings[treasure] ?? { souls: {} };
    const active = activeElements({ souls, lead }, slots);
    const count = Object.keys(souls).length;
    if (native) this.picked = native;
    const full = active.length === ELEMENTS.length;
    this.head.textContent = !slots
      ? 'Thú hồn: Trúc Cơ mới khảm được.'
      : full
        ? `Ngũ Hành Luân Chuyển: sức đánh +${percent(CYCLE.attack)}, sát thương phải chịu −${percent(CYCLE.armor)}.`
        : `Thú hồn ${count}/${slots}${me.treasure?.id === treasure ? '' : ', cầm món này mới có tác dụng'}.`;
    for (const { id, button, label } of this.cells) {
      const grade = souls[id];
      button.hidden = !slots || (native !== undefined && id !== native);
      button.setAttribute('aria-pressed', String(id === this.picked));
      button.classList.toggle('empty', !grade);
      button.classList.toggle('ready', !grade && SOUL_GRADES.some((g) => me.bag[soulId(id, g)]));
      button.classList.toggle('lead', !native && id === active[0]);
      label.textContent = `${elementById(id).name}${grade ? ` ${grade}` : ''}`;
      button.setAttribute('aria-label', `Hệ ${elementById(id).name}, ${grade ? `đã khảm cấp ${grade}${id === active[0] ? ', đang làm chủ' : ''}` : button.classList.contains('ready') ? 'còn trống, trong túi có viên để khảm' : 'còn trống'}`);
    }
    this.showPicked(me, treasure, souls[this.picked], active);
    for (const el of [this.note, this.inlayButton.parentElement!]) el.hidden = !slots;
  }

  private showPicked(me: Cultivator, treasure: TreasureId, grade: 1 | 2 | 3 | undefined, active: ElementId[]): void {
    const { picked } = this;
    const { name, beats } = elementById(picked);
    const times = me.root.heavenly ? HEAVENLY_SOUL : 1;
    this.best = [...SOUL_GRADES].reverse().map((g) => soulId(picked, g)).find((id) => me.bag[id]);
    const bestGrade = this.best && SOUL_GRADES.find((g) => soulId(picked, g) === this.best);
    const block = this.best ? me.inlayBlock(treasure, this.best) : 'none';
    const idle = grade && !active.includes(picked) ? ' Thừa chỗ nên chưa có tác dụng.' : '';
    this.note.textContent = grade
      ? `${name} cấp ${grade}: ${describeSoul(picked, grade, times)}.${idle} ${me.root.heavenly || active[0] === picked ? 'Đòn' : 'Cho làm chủ thì đòn'} mang hệ ${name}, khắc hệ ${elementById(beats).name}.`
      : this.best
        ? `${name} cấp ${bestGrade} trong túi: ${describeSoul(picked, bestGrade!, times)}.${block === 'full' ? ' Hết chỗ khảm, tháo bớt một viên đã.' : ''}`
        : `Chưa có thú hồn hệ ${name}. Hạ yêu thú hệ ${name} để nhặt.`;
    this.inlayButton.hidden = !this.best || block === 'better';
    this.inlayButton.textContent = `Khảm cấp ${bestGrade}`;
    this.inlayButton.disabled = block !== undefined;
    this.leadButton.hidden = !grade || me.root.heavenly || active[0] === picked;
    this.pryButton.hidden = !grade;
  }
}
