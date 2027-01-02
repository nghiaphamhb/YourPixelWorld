/** Nút loa ở góc trên bên phải và bảng chỉnh tiếng: tắt bật, to nhỏ từng loại. */
import { CHANNELS, readSound, rememberSound, type SoundSettings } from '../storage/sound.ts';
import { element } from './hud.ts';
import { pixelCanvas } from './skillIcons.ts';

const COLORS = { a: '#f0c060', b: '#a87832', w: '#fff3c4', r: '#d9604a' };
const HORN = ['....aa', '...awa', '..aawa', 'aaaawa', 'awwawa', 'awwawa', 'aaaawa', '..aawa', '...bba', '....bb'];
const WAVES = ['.....b', '..b..b', '...b.b', '.b.b.b', '.b.b.b', '.b.b.b', '.b.b.b', '...b.b', '..b..b', '.....b'];
const CROSS = ['......', '......', '.r...r', '..r.r.', '...r..', '...r..', '..r.r.', '.r...r', '......', '......'];

export interface SoundEvents {
  /** Để đóng các bảng nằm cùng chỗ. */
  beforeOpen(): void;
  onChange(settings: SoundSettings): void;
  /** Vừa thả thanh tiếng động ra: kêu thử một tiếng cho biết to nhỏ. */
  onTry(): void;
}

export class SoundPanel {
  private readonly opener = element<HTMLButtonElement>('#sound-open');
  private readonly panel = element('#sound');
  private readonly switch = element<HTMLButtonElement>('#sound-switch');
  private readonly events: SoundEvents;
  readonly settings = readSound();

  constructor(events: SoundEvents) {
    this.events = events;
    this.opener.addEventListener('click', (e) => {
      if (this.panel.hidden) events.beforeOpen();
      this.toggle();
      // Bấm bằng chuột xong thì trả phím Space về cho bản đồ.
      if (e.detail) this.opener.blur();
    });
    element('#sound-close').addEventListener('click', () => this.toggle(false));
    this.switch.addEventListener('click', () => this.flip());
    for (const channel of CHANNELS) {
      const slider = element<HTMLInputElement>(`#sound input[name=${channel}]`);
      slider.value = String(this.settings[channel]);
      slider.addEventListener('input', () => {
        this.settings[channel] = Number(slider.value);
        this.commit();
      });
      if (channel === 'effects') slider.addEventListener('change', () => events.onTry());
      // Thanh kéo còn giữ bàn phím thì phím tắt của game không ăn.
      slider.addEventListener('pointerup', () => slider.blur());
    }
    this.draw();
  }

  toggle(open = this.panel.hidden): void {
    this.panel.hidden = !open;
    this.opener.setAttribute('aria-expanded', String(open));
  }

  /** Tắt hoặc bật tiếng; trả về đang bật hay không. */
  flip(): boolean {
    this.settings.on = !this.settings.on;
    this.draw();
    this.commit();
    return this.settings.on;
  }

  private commit(): void {
    rememberSound(this.settings);
    this.events.onChange(this.settings);
  }

  private draw(): void {
    const { on } = this.settings;
    const label = on ? 'Âm thanh: đang bật' : 'Âm thanh: đang tắt';
    this.opener.replaceChildren(pixelCanvas(HORN.map((row, i) => row + (on ? WAVES : CROSS)[i]), COLORS));
    this.opener.setAttribute('aria-label', label);
    this.opener.title = `${label} (phím M để ${on ? 'tắt' : 'bật'})`;
    this.switch.textContent = on ? 'Tắt tiếng' : 'Bật tiếng';
    this.panel.classList.toggle('muted', !on);
  }
}
