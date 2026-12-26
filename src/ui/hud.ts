/** Các bảng HTML nằm trên bản đồ: tên vùng đất, thanh công cụ, thẻ địa danh. */
import type { Site } from '../world/map.ts';

export function element<T extends HTMLElement>(selector: string): T {
  const el = document.querySelector<T>(selector);
  if (!el) throw new Error(`Thiếu phần tử ${selector} trong index.html`);
  return el;
}

export interface HudEvents {
  onGoTo(site: Site): void;
  onZoom(factor: number): void;
  onFit(): void;
  onToggleLabels(visible: boolean): void;
  onCloseSite(): void;
  onFollow(): void;
}

export class Hud {
  private readonly biome = element('#biome');
  private readonly notice = element('#notice');
  private noticeTimer = 0;
  private readonly card = element('#site');
  private readonly select = element<HTMLSelectElement>('#goto');

  private sites: Site[] = [];

  constructor(events: HudEvents) {
    this.select.addEventListener('change', () => {
      const site = this.sites.find((s) => s.id === this.select.value);
      if (site) events.onGoTo(site);
      else events.onCloseSite();
    });
    element('#zoom-in').addEventListener('click', () => events.onZoom(1.6));
    element('#zoom-out').addEventListener('click', () => events.onZoom(1 / 1.6));
    element('#fit').addEventListener('click', () => events.onFit());
    element('#follow').addEventListener('click', () => events.onFollow());
    element('#site-close').addEventListener('click', () => events.onCloseSite());
    element('#restart').addEventListener('click', () => location.reload());
    const labels = element('#labels');
    labels.addEventListener('click', () => {
      const visible = labels.getAttribute('aria-pressed') !== 'true';
      labels.setAttribute('aria-pressed', String(visible));
      events.onToggleLabels(visible);
    });
  }

  /** Danh sách trong ô "Xem": chỉ những nơi đã tìm ra. */
  listSites(sites: Site[]): void {
    this.sites = sites;
    const current = this.select.value;
    this.select.length = 1;
    this.select.append(...sites.map((s) => new Option(s.name, s.id)));
    this.select.value = current;
  }

  showBiome(name: string): void {
    this.biome.textContent = name;
  }

  /** Câu báo ngắn, tự tắt sau vài giây. */
  showNotice(text: string): void {
    this.notice.textContent = text;
    this.notice.hidden = false;
    clearTimeout(this.noticeTimer);
    this.noticeTimer = window.setTimeout(() => (this.notice.hidden = true), 3500);
  }

  hideNotice(): void {
    this.notice.hidden = true;
  }

  /** Hết thọ nguyên hoặc hết khí huyết: chỉ còn cách bắt đầu lại. */
  showDeath(text: string): void {
    element('#death p').textContent = text;
    element('#death').hidden = false;
    element('#restart').focus();
  }

  showSite(site: Site | undefined): void {
    this.card.hidden = !site;
    this.select.value = site?.id ?? '';
    if (!site) return;
    element('#site h2').textContent = site.name;
    element('#site .description').textContent = site.description;
    element('#site .realm').textContent = `Nên đến khi: ${site.realm}`;
  }
}
