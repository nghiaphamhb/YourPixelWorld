/** Bảng nhỏ khi bị kiếp tu chặn đường, hoặc đồng đạo mang thù tìm tới: ai chặn, đòi bao nhiêu, còn bao lâu để quyết. */
import type { Cultivator } from '../sim/cultivator.ts';
import type { Rover } from '../sim/rover.ts';
import { element } from './hud.ts';

export class TollPanel {
  private readonly panel = element('#toll');
  private readonly title = element('#toll b');
  private readonly note = element('#toll small');
  private readonly pay = element<HTMLButtonElement>('#toll-pay');
  private readonly clock = element('#toll .meter');

  constructor(onPay: () => void) {
    this.pay.addEventListener('click', onPay);
  }

  /** escorting là đang hộ tống: chạy hay giấu mình thì nó cướp thương nhân, nên đừng gợi ý. */
  update(me: Cultivator, robber: Rover | undefined, escorting: boolean): void {
    const avenger = robber?.design.kind === 'avenger';
    this.panel.hidden = !robber;
    if (!robber) return;
    const toll = robber.toll(me.stones);
    const write = (to: HTMLElement, text: string) => {
      if (to.textContent !== text) to.textContent = text;
    };
    write(this.title, avenger ? `${robber.title}, tới trả thù` : robber.title);
    this.pay.hidden = toll === undefined;
    if (toll !== undefined) write(this.pay, `${avenger ? 'Đền' : 'Nộp'} ${toll} linh thạch (G)`);
    write(this.note, toll === undefined ? (escorting ? 'Bạn không có linh thạch để nộp, chỉ còn cách đánh.' : 'Bạn không có linh thạch để nộp: đánh, chạy, hoặc giấu khí tức.') : avenger ? 'Đền thì xoá thù. Đánh cho chạy mà không giết thì cũng vậy.' : robber.patience ? (escorting ? 'Hoặc đánh. Chạy hay giấu khí tức thì nó cướp thương nhân.' : 'Hoặc đánh, chạy, giấu khí tức.') : 'Nó ra tay rồi, nhưng vẫn chịu nhận linh thạch chừng nào bạn chưa đánh trả.');
    this.clock.style.setProperty('--fill', `${robber.patience * 100}%`);
  }
}
