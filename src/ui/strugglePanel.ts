/** Bảng nhỏ lúc đoạt xá một kẻ mạnh hơn: nó chống cự, phải bấm đúng lúc. */
import type { Cultivator } from '../sim/cultivator.ts';
import { SEIZE_SLIP } from '../sim/soul.ts';
import { element, showGauge } from './hud.ts';

export class StrugglePanel {
  private readonly panel = element('#struggle');
  private readonly title = element('#struggle b');
  private readonly gauge = element('#struggle .gauge');
  private readonly button = element<HTMLButtonElement>('#struggle-push');

  constructor(onPush: () => void) {
    this.button.addEventListener('click', onPush);
    element('#struggle small').textContent = `Bấm trượt mất ${SEIZE_SLIP} giây. Nhấp chỗ khác để bỏ, bay đi tìm người khác.`;
  }

  update({ prey, resistance, escapeLeft }: Cultivator): void {
    if (this.panel.hidden !== !resistance) {
      this.panel.hidden = !resistance;
      if (resistance) this.button.focus({ preventScroll: true });
      else this.button.blur();
    }
    if (!prey || !resistance) return;
    const text = `${prey.name} đang chống cự, còn ${Math.max(0, Math.ceil(escapeLeft))} giây`;
    if (this.title.textContent !== text) this.title.textContent = text;
    showGauge(this.gauge, resistance);
  }
}
