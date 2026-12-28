/** Bảng đột phá: xem cơ hội và cái giá, rồi xung quan ba lần đúng lúc. */
import { breakFactors, gateRule, MAX_ODDS, totalOdds, type GateKind, type Trial } from '../sim/breakthrough.ts';
import type { BreakFailure, Cultivator } from '../sim/cultivator.ts';
import { STROKES } from '../sim/gauge.ts';
import { itemById } from '../sim/items.ts';
import { element, showGauge } from './hud.ts';

const TITLES: Record<GateKind, string> = { minor: 'Phá bình cảnh', major: 'Đột phá Trúc Cơ', core: 'Kết Kim Đan', soul: 'Kết Nguyên Anh' };
const LOSSES: Record<GateKind, string> = {
  minor: 'Thất bại: lùi một tầng, tu vi về 0, mất nửa khí huyết.',
  major: 'Thất bại: lùi một tầng, tu vi về 0, chỉ còn 10% khí huyết, già đi 3 tuổi.',
  core: 'Thất bại: lùi một tầng, tu vi về 0, chỉ còn 10% khí huyết, già đi 10 tuổi.',
  soul: 'Thất bại: lùi một tầng, tu vi về 0, chỉ còn 10% khí huyết, già đi 30 tuổi.',
};
const BLOCKS: Record<BreakFailure, string> = {
  'no-gate': 'Tu vi chưa đầy',
  weak: 'Khí huyết phải từ 80% trở lên',
  natal: 'Pháp bảo bản mệnh phải đạt cấp 3',
  busy: 'Đang bận việc khác',
};

export interface BreakEvents {
  onStart(usePill: boolean): void;
  onPush(): void;
  /** Đóng bảng giữa chừng là thất bại. */
  onAbandon(): void;
}

export class BreakPanel {
  private readonly panel = element('#breakthrough');
  private readonly title = element('#breakthrough h2');
  private readonly plan = element('#break-plan');
  private readonly factors = element('#break-plan dl');
  private readonly pill = element<HTMLInputElement>('#break-pill');
  private readonly pillLabel = element('#break-plan label span');
  private readonly loss = element('#break-loss');
  private readonly startButton = element<HTMLButtonElement>('#break-start');
  private readonly run = element('#break-run');
  private readonly status = element('#break-run p');
  private readonly gauge = element('#break-run .gauge');
  private readonly pushButton = element<HTMLButtonElement>('#break-push');
  private readonly events: BreakEvents;
  private running = false;
  private shown = '';

  constructor(events: BreakEvents) {
    this.events = events;
    this.startButton.addEventListener('click', () => events.onStart(this.pill.checked && !this.pill.disabled));
    this.pushButton.addEventListener('click', () => events.onPush());
    element('#breakthrough-close').addEventListener('click', () => this.toggle(false));
  }

  /** Mép trên của bảng trên màn hình; bảng đang đóng thì coi như ở rất thấp. */
  get top(): number {
    return this.panel.hidden ? Infinity : this.panel.getBoundingClientRect().top;
  }

  toggle(open = this.panel.hidden): void {
    if (!open && this.running) {
      this.events.onAbandon();
      // Không thì lần mở sau bảng tưởng vừa đột phá xong và tự đóng.
      this.showRunning(false);
    }
    this.panel.hidden = !open;
  }

  update(me: Cultivator): void {
    if (this.panel.hidden) return;
    const { trial, gate } = me;
    if (this.running !== (trial !== undefined)) {
      this.showRunning(trial !== undefined);
      if (this.running) this.pushButton.focus({ preventScroll: true });
      else {
        // Thành hay bại thì cũng xong, trả lại bản đồ.
        this.pushButton.blur();
        this.panel.hidden = true;
        return;
      }
    }
    if (trial) this.showTrial(trial);
    else if (gate) this.showPlan(me, gate);
    else this.panel.hidden = true;
  }

  private showRunning(running: boolean): void {
    this.running = running;
    this.plan.hidden = running;
    this.run.hidden = !running;
  }

  private showPlan(me: Cultivator, gate: GateKind): void {
    const { pill, pillOdds, hit } = gateRule(gate, me.stage);
    const held = me.bag[pill] ?? 0;
    const factors = breakFactors(me, gate, held > 0 && this.pill.checked);
    const total = totalOdds(factors);
    const { breakBlock } = me;
    const key = JSON.stringify([me.stage.id, gate, held, factors, breakBlock]);
    if (key === this.shown) return;
    this.shown = key;
    this.title.textContent = TITLES[gate];
    this.pill.disabled = this.pill.hidden = !held;
    this.pillLabel.textContent = held ? `Dùng ${itemById(pill).name} (có ${held} viên, +${pillOdds}%)` : `Chưa có ${itemById(pill).name} (+${pillOdds}%)`;
    const line = (label: string, value: string) => {
      const dt = document.createElement('dt');
      const dd = document.createElement('dd');
      dt.textContent = label;
      dd.textContent = value;
      return [dt, dd];
    };
    this.factors.replaceChildren(
      ...factors.flatMap((f) => line(f.label, `+${f.percent}%`)),
      ...line(`Xung quan đúng lúc, tối đa ${STROKES} lần`, `+${hit}% mỗi lần`),
      ...line('Cơ hội thành công', `${total}% đến ${Math.min(MAX_ODDS, total + hit * STROKES)}%`),
    );
    this.loss.textContent = LOSSES[gate];
    this.startButton.disabled = breakBlock !== undefined;
    this.startButton.textContent = breakBlock ? BLOCKS[breakBlock] : 'Bắt đầu đột phá';
  }

  private showTrial(trial: Trial): void {
    const charging = trial.charge > 0;
    const text = `Quan ${Math.min(STROKES, trial.strokes.length + 1)}/${STROKES}, cơ hội ${trial.odds}%. ${charging ? 'Đang vận khí…' : 'Xung quan!'}`;
    if (this.status.textContent !== text) this.status.textContent = text;
    if (this.pushButton.disabled !== charging) {
      this.pushButton.disabled = charging;
      if (!charging) this.pushButton.focus({ preventScroll: true });
    }
    this.gauge.classList.toggle('idle', charging);
    showGauge(this.gauge, trial);
  }
}
