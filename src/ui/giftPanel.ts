/** Bảng nhỏ khi đồng đạo đang đứng trò chuyện: họ cần viên đan gì, và có chịu luận bàn không. */
import type { Cultivator } from '../sim/cultivator.ts';
import { itemById, type BreakPillId } from '../sim/items.ts';
import type { Rover } from '../sim/rover.ts';
import { element } from './hud.ts';

export class GiftPanel {
  private readonly panel = element('#gift');
  private readonly title = element('#gift b');
  private readonly note = element('#gift small');
  private readonly give = element<HTMLButtonElement>('#gift-give');
  private readonly spar = element<HTMLButtonElement>('#gift-spar');

  constructor(onGive: () => void, onSpar: () => void) {
    this.give.addEventListener('click', onGive);
    this.spar.addEventListener('click', onSpar);
  }

  /** needy là người đang đứng nói chuyện và viên đan người đó cần; sparer là người chịu luận bàn. */
  update(me: Cultivator, needy: { rover: Rover; pill: BreakPillId } | undefined, sparer: Rover | undefined): void {
    this.panel.hidden = !needy && !sparer;
    if (this.panel.hidden) return;
    const write = (to: HTMLElement, text: string) => {
      if (to.textContent !== text) to.textContent = text;
    };
    const count = needy ? (me.bag[needy.pill] ?? 0) : 0;
    this.give.hidden = !count;
    this.spar.hidden = !sparer;
    write(this.title, needy ? `${needy.rover.name} cần ${itemById(needy.pill).name}` : `${sparer!.name} đang đứng nói chuyện`);
    write(this.give, 'Tặng một viên (G)');
    write(this.note, [needy && (count ? `Bạn có ${count} viên. Cho rồi không lấy lại được.` : 'Bạn không có viên nào.'), sparer && 'Luận bàn thì không ai chết, mỗi năm một trận.'].filter(Boolean).join(' '));
  }
}
