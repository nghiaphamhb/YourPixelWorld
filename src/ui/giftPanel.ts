/** Bảng nhỏ khi đồng đạo đang trò chuyện mà cần một viên đan: cần viên gì, mình có mấy viên. */
import type { Cultivator } from '../sim/cultivator.ts';
import { itemById, type BreakPillId } from '../sim/items.ts';
import type { Rover } from '../sim/rover.ts';
import { element } from './hud.ts';

export class GiftPanel {
  private readonly panel = element('#gift');
  private readonly title = element('#gift b');
  private readonly note = element('#gift small');
  private readonly give = element<HTMLButtonElement>('#gift-give');

  constructor(onGive: () => void) {
    this.give.addEventListener('click', onGive);
  }

  /** needy là người đang đứng nói chuyện và viên đan người đó cần. */
  update(me: Cultivator, needy: { rover: Rover; pill: BreakPillId } | undefined): void {
    this.panel.hidden = !needy;
    if (!needy) return;
    const { name } = itemById(needy.pill);
    const count = me.bag[needy.pill] ?? 0;
    const write = (to: HTMLElement, text: string) => {
      if (to.textContent !== text) to.textContent = text;
    };
    write(this.title, `${needy.rover.name} cần ${name}`);
    this.give.hidden = !count;
    write(this.give, `Tặng một viên (G)`);
    write(this.note, count ? `Bạn có ${count} viên. Cho rồi không lấy lại được.` : 'Bạn không có viên nào.');
  }
}
