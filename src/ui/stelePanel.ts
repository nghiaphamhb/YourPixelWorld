/** Thiên Khung Bảng: năm mươi người đứng đầu, và chỗ khắc tên nhân vật đang chơi. Phủ kín màn hình. */
import { realmOf, stageById } from '../sim/cultivation.ts';
import type { Cultivator } from '../sim/cultivator.ts';
import type { CloudSave, SteleLine } from '../storage/cloud.ts';
import { HAS_ACCOUNTS } from '../storage/cloudConfig.ts';
import { element } from './hud.ts';
import { drawCloth, drawCrown, drawRoller, layoutOf, NightSky, type Box, type Layout } from './steleArt.ts';

const BEAT_MS = 200;
/** Nút xoá phải bấm hai lần trong chừng này mili giây. */
const SURE_MS = 4000;

export interface SteleEvents {
  beforeOpen(): void;
  /** Gửi bản lưu mới nhất, để máy chủ nhận nhân vật này. */
  beforeCarve(): void;
  /** Đang xem thì bị mất máu nên bảng tự đóng. */
  onHurt(): void;
}

const make = <K extends keyof HTMLElementTagNameMap>(tag: K, className = '', text = '') => Object.assign(document.createElement(tag), { className, textContent: text });

export class StelePanel {
  private readonly opener = element<HTMLButtonElement>('#ranks-open');
  private readonly panel = element('#stele');
  private readonly board = element('#stele-board');
  private readonly podium = element('#stele-podium');
  private readonly list = element('#stele-list');
  private readonly foot = element('#stele-foot');
  private readonly status = element('#stele [role=status]');
  private readonly hint = element('#stele-hint');
  private readonly carveButton = element<HTMLButtonElement>('#stele-carve');
  private readonly form = element<HTMLFormElement>('#stele form');
  private readonly name = element<HTMLInputElement>('#stele-name');
  private readonly submit = element<HTMLButtonElement>('#stele form button');
  private readonly closer = element('#stele-close');
  private readonly crown = element<HTMLCanvasElement>('#stele-crown');
  private readonly stillness = matchMedia('(prefers-reduced-motion: reduce)');
  private readonly me: Cultivator;
  private readonly cloud: CloudSave;
  private readonly events: SteleEvents;
  private sky: NightSky | undefined;
  private layout: Layout | undefined;
  private timer: ReturnType<typeof setInterval> | undefined;
  private time = 0;
  private health = 0;
  /** Lần hỏi mới nhất; trả lời của lần cũ tới muộn thì bỏ. */
  private asked = 0;

  constructor(me: Cultivator, cloud: CloudSave, events: SteleEvents) {
    this.me = me;
    this.cloud = cloud;
    this.events = events;
    if (!HAS_ACCOUNTS) return;
    this.opener.hidden = false;
    this.opener.addEventListener('click', () => {
      events.beforeOpen();
      this.toggle(true);
    });
    this.closer.addEventListener('click', () => this.toggle(false));
    this.carveButton.addEventListener('click', () => this.write(true));
    this.name.addEventListener('keydown', (e) => {
      if (e.code === 'Escape') this.write(false);
    });
    this.form.addEventListener('submit', (e) => {
      e.preventDefault();
      void this.carve();
    });
    window.addEventListener('resize', () => this.open && this.fit());
  }

  get open(): boolean {
    return !this.panel.hidden;
  }

  toggle(open = !this.open): void {
    if (open === this.open) return;
    this.panel.hidden = !open;
    this.opener.setAttribute('aria-expanded', String(open));
    clearInterval(this.timer);
    this.asked++;
    if (!open) {
      if (this.panel.contains(document.activeElement)) (document.activeElement as HTMLElement).blur();
      return;
    }
    this.health = this.me.health;
    this.list.scrollTop = 0;
    this.fit();
    if (!this.stillness.matches) {
      this.timer = setInterval(() => {
        this.time += BEAT_MS / 1000;
        this.animate();
      }, BEAT_MS);
    }
    this.closer.focus({ preventScroll: true });
    this.write(false);
    void this.load();
  }

  /** Bảng che hết màn hình, nên đang bị đánh thì tự đóng. */
  update({ health }: Cultivator): void {
    if (this.open && health < this.health) {
      this.toggle(false);
      this.events.onHurt();
    }
    this.health = health;
  }

  /** Chọn cỡ pixel theo cửa sổ rồi vẽ lại; cửa sổ dọc hay hẹp thì dùng dạng điện thoại. */
  private fit(): void {
    const { innerWidth: width, innerHeight: height } = window;
    const wide = width > height * 0.95 && width >= 760;
    const pixel = wide ? Math.max(1.5, Math.floor(Math.min(width / 390, height / 236) * 2) / 2) : width < 350 ? 1.5 : 2;
    const w = wide ? Math.min(400, Math.floor(width / pixel)) : Math.min(230, Math.floor(width / pixel));
    const h = wide ? Math.min(250, Math.floor(height / pixel)) : Math.floor(height / pixel);
    const layout = (this.layout = layoutOf(w, h, wide));
    const [left] = layout.cloth;
    this.panel.classList.toggle('narrow', !wide);
    this.panel.classList.toggle('low', wide && pixel < 2);
    const { style } = this.panel;
    style.setProperty('--p', `${pixel}px`);
    style.setProperty('--k', String(pixel));
    style.setProperty('--edge', `${(left / w) * 100}%`);
    style.setProperty('--roll', `${(w / 2 - left) * pixel}px`);
    Object.assign(this.board.style, { left: `${Math.round((width - w * pixel) / 2)}px`, top: `${Math.round((height - h * pixel) / 2)}px`, width: `${w * pixel}px`, height: `${h * pixel}px` });
    drawCloth(element<HTMLCanvasElement>('#stele-cloth canvas'), layout);
    drawRoller(element<HTMLCanvasElement>('#stele-left'), layout, left);
    drawRoller(element<HTMLCanvasElement>('#stele-right'), layout, w - left - 1);
    this.place(this.list, layout.list);
    this.place(this.foot, layout.foot);
    this.place(this.closer, [w - (wide ? 16 : 15), 4, 12, 12]);
    [...this.podium.children].forEach((item, i) => this.place(item as HTMLElement, layout.podium[i]));
    this.sky ??= new NightSky(element<HTMLCanvasElement>('#stele-sky'));
    this.sky.resize(Math.ceil(width / pixel), Math.ceil(height / pixel), wide);
    this.animate();
  }

  private animate(): void {
    this.sky?.draw(this.time);
    if (this.layout) drawCrown(this.crown, this.layout, this.time);
  }

  private place({ style }: HTMLElement, [x, y, w, h]: Box): void {
    Object.assign(style, { left: `calc(var(--p) * ${x})`, top: `calc(var(--p) * ${y})`, width: `calc(var(--p) * ${w})`, height: `calc(var(--p) * ${h})` });
  }

  /** Bật hay tắt ô điền tên. */
  private write(on: boolean): void {
    const { cloud, me } = this;
    const able = cloud.signedIn && (!me.dead || me.fleeing);
    this.form.hidden = !on;
    this.carveButton.hidden = on || !able;
    this.hint.hidden = on || able;
    this.hint.textContent = cloud.signedIn ? 'Có nhân vật còn sống thì mới khắc tên được' : 'Đăng nhập ở cuối bảng nhân vật (C) để khắc tên';
    this.carveButton.textContent = cloud.isCarved ? 'Sửa tên đã khắc' : 'Khắc tên lên bảng';
    if (!on) return;
    this.status.textContent = '';
    this.name.value = this.panel.querySelector('.me .name')?.textContent ?? me.name;
    element('#stele-realm').replaceChildren(...this.realm(me.stage.id));
    this.name.select();
  }

  private async carve(): Promise<void> {
    this.submit.disabled = true;
    this.events.beforeCarve();
    const problem = await this.cloud.carve(this.name.value);
    this.submit.disabled = false;
    if (!this.open) return;
    this.status.textContent = problem ?? '';
    if (problem) return this.name.focus();
    this.write(false);
    await this.load();
    const line = this.panel.querySelector<HTMLElement>('.me');
    if (!line) return;
    line.classList.add('fresh');
    // Hàng ngoài năm mươi đã ghim sẵn ở đáy.
    if (line.parentElement === this.list && !line.classList.contains('apart')) this.list.scrollTop = line.offsetTop - line.offsetHeight * 2;
  }

  private async erase(hero: string): Promise<void> {
    const problem = await this.cloud.erase(hero);
    if (!this.open) return;
    this.write(false);
    await this.load();
    if (problem) this.status.textContent = problem;
  }

  private async load(): Promise<void> {
    const asked = ++this.asked;
    if (!this.list.childElementCount) this.status.textContent = 'Đang tải…';
    const stele = await this.cloud.stele();
    if (asked !== this.asked) return;
    this.status.textContent = stele ? '' : 'Chưa tải được bảng, hãy thử lại sau';
    if (!stele) return;
    const lines = stele.top.map((line) => this.line(line));
    this.podium.replaceChildren(...lines.slice(0, 3));
    lines.slice(0, 3).forEach((item, i) => this.layout && this.place(item, this.layout.podium[i]));
    const apart = stele.mine.map((line) => {
      const item = this.line(line);
      item.classList.add('apart');
      return item;
    });
    this.list.replaceChildren(...lines.slice(3), ...apart);
  }

  private line({ place, name, stage, npc, hero }: SteleLine): HTMLLIElement {
    const item = make('li', hero === undefined ? '' : hero === this.me.hero ? 'mine me' : 'mine');
    const who = make('div', 'who');
    who.append(make('b', 'name', name));
    if (npc) who.append(make('small', '', 'NPC'));
    const what = make('span', 'what');
    what.append(...this.realm(stage));
    item.append(make('i', 'place', String(place)), who, what);
    if (hero !== undefined) item.append(this.eraser(hero, name));
    return item;
  }

  private realm(id: string): HTMLElement[] {
    const stage = stageById(id);
    const realm = realmOf(stage);
    const seal = make('span', `seal realm-${Math.max(0, realm)}`, stage.name.replace(/ tầng.*/, ''));
    if (realm < 0) return [seal];
    const tier = make('span', 'tier');
    tier.append(make('span', 'word', 'tầng '), String(stage.tier));
    return [seal, tier];
  }

  /** Xoá là mất hẳn, nên phải bấm lần nữa để chắc. */
  private eraser(hero: string, name: string): HTMLButtonElement {
    const button = make('button', 'erase', '×');
    button.type = 'button';
    button.title = 'Xoá dòng này khỏi bảng';
    button.setAttribute('aria-label', `Xoá tên ${name} khỏi bảng`);
    let sure = false;
    button.addEventListener('click', () => {
      if (sure) {
        button.disabled = true;
        return void this.erase(hero);
      }
      sure = true;
      button.textContent = 'Xoá?';
      setTimeout(() => {
        sure = false;
        button.textContent = '×';
      }, SURE_MS);
    });
    return button;
  }
}
