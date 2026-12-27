/** Màn hình tạo nhân vật, che hết trò chơi cho tới khi chọn xong. */
import { heroSprite, LOOKS, ROBES, type HeroLook, type Robe } from '../render/people.ts';
import type { Stats } from '../sim/cultivation.ts';
import { BACKGROUNDS, POOR_ROOT, ROOTS, START_STATS, STAT_MAX, STAT_MIN, STAT_TOTAL, sumOf, type Background, type SpiritRoot } from '../sim/origins.ts';
import { element } from './hud.ts';
import { pixelCanvas } from './skillIcons.ts';

export interface Choices {
  name: string;
  root: SpiritRoot;
  stats: Stats;
  background: Background;
  look: HeroLook;
  robe: Robe;
}

/** Tác dụng của từng chỉ số, viết theo công thức trong Cultivator. */
const STATS: { key: keyof Stats; name: string; effect: (v: number) => string }[] = [
  { key: 'bone', name: 'Căn cốt', effect: (v) => `Khí huyết +${v * 4}` },
  { key: 'wit', name: 'Ngộ tính', effect: (v) => `Tốc độ tu luyện ${v * 10}%, luyện đan và đột phá dễ canh hơn` },
  { key: 'soul', name: 'Thần hồn', effect: (v) => `Tầm thần thức ${v * 10}%` },
  { key: 'agility', name: 'Thân pháp', effect: (v) => `Tốc độ đi ${v * 10}%` },
];

export class CreationPanel {
  private readonly screen = element('#creation');
  private readonly nameInput = element<HTMLInputElement>('#creation-name');
  private readonly start = element<HTMLButtonElement>('#creation-start');
  private readonly stats: Stats = { ...START_STATS };
  private root = POOR_ROOT;
  private background = BACKGROUNDS[0];
  private look = LOOKS[0];
  private robe = ROBES[0];

  /** Chờ người chơi chọn xong rồi gỡ màn hình này đi. */
  choose(): Promise<Choices> {
    this.pickable('#creation-roots', ROOTS, (r) => [r.element, r.heavenly ? 'Thiên linh căn' : 'Tạp linh căn'], (r) => (this.root = r), () => this.root);
    this.pickable('#creation-backgrounds', BACKGROUNDS, (b) => [b.name, b.gain], (b) => (this.background = b), () => this.background);
    this.pickable('#creation-looks', LOOKS, (l) => [l.name], (l) => (this.look = l), () => this.look);
    this.pickable('#creation-robes', ROBES, (r) => [r.name], (r) => (this.robe = r), () => this.robe);
    this.buildStats();
    this.refresh();
    this.screen.hidden = false;
    // Phím bấm ở đây không được lọt xuống trò chơi.
    this.screen.addEventListener('keydown', (e) => e.stopPropagation());
    return new Promise((resolve) => {
      element('#creation form').addEventListener('submit', (e) => {
        e.preventDefault();
        const { root, stats, background, look, robe } = this;
        if (sumOf(stats) !== STAT_TOTAL) return;
        this.screen.remove();
        resolve({ name: this.nameInput.value.trim() || 'Vô Danh', root, stats, background, look, robe });
      });
    });
  }

  private readonly refreshers: (() => void)[] = [];

  private pickable<T extends { id: string }>(selector: string, options: T[], words: (o: T) => string[], pick: (o: T) => void, current: () => T): void {
    for (const option of options) {
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.id = option.id;
      const [title, note] = words(option);
      button.append(Object.assign(document.createElement('b'), { textContent: title }));
      if (note) button.append(Object.assign(document.createElement('small'), { textContent: note }));
      button.addEventListener('click', () => {
        pick(option);
        this.refresh();
      });
      this.refreshers.push(() => button.setAttribute('aria-pressed', String(current() === option)));
      element(selector).append(button);
    }
  }

  private buildStats(): void {
    for (const { key, name, effect } of STATS) {
      const row = document.createElement('div');
      const label = document.createElement('p');
      const value = document.createElement('output');
      const step = (by: number, text: string, title: string) => {
        const button = Object.assign(document.createElement('button'), { type: 'button', textContent: text, title });
        button.setAttribute('aria-label', title);
        button.addEventListener('click', () => {
          this.stats[key] += by;
          this.refresh();
        });
        this.refreshers.push(() => {
          const next = this.stats[key] + by;
          button.disabled = next < STAT_MIN || next > STAT_MAX || (by > 0 && sumOf(this.stats) >= STAT_TOTAL);
        });
        return button;
      };
      const note = document.createElement('small');
      label.append(Object.assign(document.createElement('b'), { textContent: name }), note);
      row.append(label, step(-1, '−', `Bớt ${name}`), value, step(1, '+', `Thêm ${name}`));
      this.refreshers.push(() => {
        value.textContent = String(this.stats[key]);
        note.textContent = effect(this.stats[key]);
      });
      element('#creation-stats').append(row);
    }
  }

  private refresh(): void {
    for (const refresh of this.refreshers) refresh();
    const { root } = this;
    element('#creation-root-title').textContent = root.name;
    element('#creation-root-text').textContent = root.heavenly
      ? 'Thiên linh căn: thuần một nguyên tố, vạn người khó có một. Tu luyện nhanh gấp rưỡi Tạp linh căn, nên chơi dễ hơn.'
      : 'Đủ cả năm nguyên tố nên hệ nào cũng loãng, tu luyện chậm. Phải tính toán từng năm tuổi thọ: đây là độ khó gốc của trò chơi.';
    element('#creation-root-gains').replaceChildren(...root.gains.map((g) => Object.assign(document.createElement('li'), { textContent: g })));
    const left = STAT_TOTAL - sumOf(this.stats);
    element('#creation-left').textContent = left ? `Còn ${left} điểm chưa chia` : 'Đã chia hết. Bớt chỗ này để thêm chỗ khác.';
    this.start.disabled = left !== 0;
    // Mỗi kiểu mặc luôn màu áo đang chọn.
    for (const button of document.querySelectorAll<HTMLElement>('#creation-looks button')) {
      const { idle, colors } = heroSprite(button.dataset.id!, this.robe.id);
      button.querySelector('.pixels')?.remove();
      button.prepend(pixelCanvas(idle.map((row) => row.slice(1, 25)), Object.fromEntries(Object.entries(colors).map(([k, v]) => [k, `#${v}`]))));
    }
  }
}
