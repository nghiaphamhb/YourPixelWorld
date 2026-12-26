/** Bảng thần thức: tu vi, lượng thần thức còn lại, nút giữ để tập trung. */
import type { Stage } from '../sim/cultivation.ts';
import { MAX_ENERGY, type SpiritSense } from '../sim/spiritSense.ts';
import { element } from './hud.ts';

export class SensePanel {
  readonly button = element<HTMLButtonElement>('#focus');
  private readonly stage = element('#stage');
  private readonly energy = element<HTMLMeterElement>('#energy');

  update(sense: SpiritSense): void {
    this.energy.value = Math.round((sense.energy / MAX_ENERGY) * 100);
    // Không tắt hẳn nút, để bấm vào còn biết vì sao không dùng được.
    this.button.setAttribute('aria-disabled', String(sense.blocked !== undefined));
    this.button.setAttribute('aria-pressed', String(sense.focusing));
  }

  showStage(stage: Stage): void {
    this.stage.textContent = stage.name;
  }

  /** Chỉ dùng ở bản dev: thay tên tu vi bằng ô chọn để thử từng mức. */
  allowPicking(stages: Stage[], current: string, onPick: (id: string) => void): void {
    const select = document.createElement('select');
    select.setAttribute('aria-label', 'Tu vi (chỉ có ở bản dev)');
    select.append(...stages.map((s) => new Option(s.name, s.id)));
    select.value = current;
    select.addEventListener('change', () => {
      onPick(select.value);
      select.blur();
    });
    this.stage.replaceChildren(select);
  }
}
