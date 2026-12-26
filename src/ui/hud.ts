/** Các bảng HTML nằm trên bản đồ: tên vùng đất, câu báo, thẻ địa danh. */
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

export class Hud {
  private readonly biome = element('#biome');
  private readonly notice = element('#notice');
  private noticeTimer = 0;
  private readonly card = element('#site');
  private readonly follow = element('#follow');

  constructor(events: HudEvents) {
    this.follow.addEventListener('click', () => events.onFollow());
    element('#site-close').addEventListener('click', () => events.onCloseSite());
    element('#restart').addEventListener('click', () => location.reload());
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

  showSite(site: Site | undefined): void {
    this.card.hidden = !site;
    if (!site) return;
    element('#site h2').textContent = site.name;
    element('#site .description').textContent = site.description;
    element('#site .realm').textContent = `Nên đến khi: ${site.realm}`;
  }
}
