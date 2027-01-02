/** Phần khảm thú hồn của một pháp bảo, nằm trong túi đồ: một hàng ổ theo ngũ hành, chọn một ổ thì khảm, tháo hay cho nó làm chủ. Bảng trang bị dùng chung phần đọc một ổ. */
import { activeElements, CYCLE, describeSoul, elementById, ELEMENTS, HEAVENLY_SOUL, nativeElement, SOUL_GRADES, soulId, type ElementId, type SoulGrade } from '../sim/beastSouls.ts';
import type { Cultivator } from '../sim/cultivator.ts';
import type { TreasureId } from '../sim/items.ts';
import { element } from './hud.ts';
import { itemIcon } from './itemIcon.ts';

export interface SocketEvents {
  onInlay(into: TreasureId, soul: ReturnType<typeof soulId>): void;
  onPry(from: TreasureId, id: ElementId): void;
  onLead(of: TreasureId, id: ElementId): void;
}

export interface Socket {
  /** Cấp của viên đang khảm. */
  grade: SoulGrade | undefined;
  /** Viên tốt nhất cùng hệ trong túi, nếu nó hơn viên đang khảm. */
  better: { id: ReturnType<typeof soulId>; grade: SoulGrade } | undefined;
  /** Có viên trong túi mà hết chỗ khảm. */
  full: boolean;
  /** Viên này đang quyết định hệ của đòn đánh. */
  lead: boolean;
  /** Đổi chủ cho viên này được. */
  leadable: boolean;
  note: string;
}

/** Ổ hệ này của một pháp bảo đang ra sao, và làm gì được với nó. */
export function readSocket(me: Cultivator, treasure: TreasureId, id: ElementId): Socket {
  const { name, beats } = elementById(id);
  const setting = me.settings[treasure] ?? { souls: {} };
  const grade = setting.souls[id];
  const active = activeElements(setting, me.soulSlots);
  const times = me.root.heavenly ? HEAVENLY_SOUL : 1;
  const top = [...SOUL_GRADES].reverse().find((g) => me.bag[soulId(id, g)]);
  const best = top && { id: soulId(id, top), grade: top };
  const block = best && me.inlayBlock(treasure, best.id);
  const full = block === 'full';
  const lead = me.root.heavenly || active[0] === id;
  const idle = grade && !active.includes(id) ? ' Thừa chỗ nên chưa có tác dụng.' : '';
  return {
    grade,
    better: block === 'better' ? undefined : best,
    full,
    lead: grade !== undefined && lead,
    leadable: grade !== undefined && !lead,
    note: grade
      ? `${name} cấp ${grade}: ${describeSoul(id, grade, times)}.${idle} ${lead ? 'Đòn' : 'Cho làm chủ thì đòn'} mang hệ ${name}, khắc hệ ${elementById(beats).name}.`
      : best
        ? `${name} cấp ${best.grade} trong túi: ${describeSoul(id, best.grade, times)}.${full ? ' Hết chỗ khảm, tháo bớt một viên đã.' : ''}`
        : `Chưa có thú hồn hệ ${name}. Hạ yêu thú hệ ${name} để nhặt.`,
  };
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
    this.showPicked(readSocket(me, treasure, this.picked));
    for (const el of [this.note, this.inlayButton.parentElement!]) el.hidden = !slots;
  }

  private showPicked({ grade, better, full, leadable, note }: Socket): void {
    this.best = better?.id;
    this.note.textContent = note;
    this.inlayButton.hidden = !better;
    this.inlayButton.textContent = `Khảm cấp ${better?.grade}`;
    this.inlayButton.disabled = full;
    this.leadButton.hidden = !leadable;
    this.pryButton.hidden = !grade;
  }
}
