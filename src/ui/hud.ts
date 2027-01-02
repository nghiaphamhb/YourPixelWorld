/** Các bảng HTML nằm trên bản đồ: tên vùng đất, câu báo, thẻ địa danh. */
import { elementById, type ElementId } from '../sim/beastSouls.ts';
import type { Gauge } from '../sim/gauge.ts';
import type { Site } from '../world/map.ts';

export function element<T extends HTMLElement>(selector: string): T {
  const el = document.querySelector<T>(selector);
  if (!el) throw new Error(`Thiếu phần tử ${selector} trong index.html`);
  return el;
}

export interface HudEvents {
  onCloseSite(): void;
  onFollow(): void;
}

/** Đưa thanh canh lúc lên trang; phần vẽ nằm ở lớp .gauge trong style.css. */
export function showGauge({ style }: HTMLElement, gauge: Gauge): void {
  style.setProperty('--zone', `${gauge.zone * 100}%`);
  style.setProperty('--width', `${gauge.width * 100}%`);
  style.setProperty('--heat', `${gauge.heat * 100}%`);
}

export class Hud {
  private readonly biome = element('#biome');
  private readonly notice = element('#notice');
  private noticeTimer = 0;
  private bossShown = '';
  private readonly card = element('#site');
  private readonly follow = element('#follow');
  /** Việc làm tiếp khi đóng bảng chúc mừng. */
  private afterAscension: (() => void) | undefined;

  constructor(events: HudEvents) {
    this.follow.addEventListener('click', () => events.onFollow());
    element('#site-close').addEventListener('click', () => events.onCloseSite());
    element('#restart').addEventListener('click', () => location.reload());
    element('#ascended button').addEventListener('click', () => {
      element('#ascended').hidden = true;
      this.afterAscension?.();
    });
  }

  /** Nút đưa khung nhìn về nhân vật, chỉ hiện khi đã kéo đi chỗ khác. */
  offerFollow(offer: boolean): void {
    if (this.follow.hidden === offer) this.follow.hidden = !offer;
  }

  showBiome(name: string): void {
    this.biome.textContent = name;
  }

  /** Câu báo ngắn, tự tắt sau vài giây. */
  showNotice(text: string): void {
    this.notice.textContent = text;
    this.notice.hidden = false;
    clearTimeout(this.noticeTimer);
    this.noticeTimer = window.setTimeout(() => (this.notice.hidden = true), Math.max(3500, text.length * 65));
  }

  hideNotice(): void {
    this.notice.hidden = true;
  }

  /** Hết thọ nguyên hoặc hết khí huyết: chỉ còn cách bắt đầu lại. */
  showDeath(title: string, text: string): void {
    element('#death h2').textContent = title;
    element('#death p').textContent = text;
    element('#death').hidden = false;
    element('#restart').focus();
  }

  /** Mừng lên cảnh giới lớn. */
  showAscension(text: string, title = 'Trúc Cơ thành công', then?: () => void): void {
    this.afterAscension = then;
    element('#ascended h2').textContent = title;
    element('#ascended p').textContent = text;
    element('#ascended').hidden = false;
    element('#ascended button').focus();
  }

  /** Thanh máu của boss đang giao đấu; không có thì cất đi. */
  showBoss(boss: { name: string; element: ElementId; health: number; maxHealth: number; enraged: boolean; turns: readonly number[]; ward?: readonly unknown[] } | undefined): void {
    const box = element('#boss');
    if (box.hidden === !boss && !boss) return;
    box.hidden = !boss;
    if (!boss) return;
    const percent = Math.ceil((boss.health / boss.maxHealth) * 1000) / 10;
    const pillars = boss.ward?.length ?? 0;
    const name = `${boss.name}, hệ ${elementById(boss.element).name}`;
    const look = `${name}|${percent}|${boss.enraged}|${pillars}`;
    if (look === this.bossShown) return;
    this.bossShown = look;
    box.classList.toggle('enraged', boss.enraged);
    box.classList.toggle('warded', pillars > 0);
    box.classList.toggle('thrice', boss.turns.length > 1);
    element('#boss b').textContent = pillars ? `${boss.name}, còn ${pillars} trụ trận` : name;
    const meter = element('#boss .meter');
    meter.style.setProperty('--fill', `${percent}%`);
    meter.setAttribute('aria-valuenow', String(Math.round(percent)));
    meter.setAttribute('aria-label', `Khí huyết của ${boss.name}`);
  }

  showSite(site: Site | undefined): void {
    this.card.hidden = !site;
    if (!site) return;
    element('#site h2').textContent = site.name;
    element('#site .description').textContent = site.description;
    element('#site .realm').textContent = `Nên đến khi: ${site.realm}`;
  }
}
