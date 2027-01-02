/** Bảng treo thưởng: ba tờ việc của năm nay, và thẻ nhỏ nhắc việc đang nhận. */
import { BOARD_SITE, CONTRACTS, quarryName, type Bounties, type Job, type JobKind, type TakeFailure } from '../sim/bounties.ts';
import type { Cultivator } from '../sim/cultivator.ts';
import type { Escort } from '../sim/escort.ts';
import { describeGifts } from '../sim/fortunes.ts';
import { HERBS } from '../sim/herbs.ts';
import { itemById } from '../sim/items.ts';
import { whereabouts } from '../sim/legacy.ts';
import type { WorldMap } from '../world/map.ts';
import { element } from './hud.ts';
import { itemIcon } from './itemIcon.ts';
import { pixelCanvas } from './skillIcons.ts';

const TITLES: Record<JobKind, string> = { gather: 'Hái thuốc', hunt: 'Săn ác thú', escort: 'Hộ tống' };
const FAILURES: Record<TakeFailure, string> = {
  mortal: 'Phải vào Luyện Khí đã.',
  busy: 'Xong việc đang nhận đã.',
  gone: '',
};
/** Bấm Bỏ rồi thì chừng này mili giây để bấm lần nữa cho chắc. */
const SURE_MS = 3000;

const fang = () => pixelCanvas(['..r....r..', '.rrr..rrr.', '.rRrrrrRr.', '.rryrryrr.', '.rrrrrrrr.', '.RrwrrwrR.', '..RwRRwR..', '...w..w...', '..........'], { r: '#c9513d', R: '#8a2f26', y: '#ffe14d', w: '#f6ecd0' });
const load = () => pixelCanvas(['...bbbb...', '..bllllb..', '..bllllb..', '.rrrrrrrr.', '.bllyylldb', '.bllyylldb', '.blllllldb', '.bllllllb.', '..bbbbbb..'], { b: '#6b4a2a', l: '#c99a5c', d: '#8a5a38', r: '#c9513d', y: '#ffd25e' });

export interface BountyEvents {
  onTake(kind: JobKind, site: string): void;
  onCollect(): void;
  onDrop(): void;
}

const write = (to: HTMLElement, text: string) => {
  if (to.textContent !== text) to.textContent = text;
};
const metres = (pixels: number, step: number) => (Math.round(pixels / 8 / step) * step).toLocaleString('vi');

export class BountyPanel {
  private readonly me: Cultivator;
  private readonly bounties: Bounties;
  private readonly map: WorldMap;
  /** Nơi có tấm bảng đang xem. */
  site = BOARD_SITE;
  private readonly events: BountyEvents;
  private readonly panel = element('#bounty');
  private readonly words = element('#bounty-words');
  private readonly list = element('#bounty-list');
  private readonly note = element('#bounty-note');
  private readonly card = element('#job');
  private readonly title = element('#job b');
  private readonly status = element('#job span');
  private readonly quit = element<HTMLButtonElement>('#job button');
  private sure = 0;
  private health = 0;
  private shown = '';

  constructor(me: Cultivator, bounties: Bounties, map: WorldMap, events: BountyEvents) {
    this.me = me;
    this.bounties = bounties;
    this.map = map;
    this.events = events;
    element('#bounty-close').addEventListener('click', () => this.close());
    this.quit.addEventListener('click', () => this.drop());
  }

  get open(): boolean {
    return !this.panel.hidden;
  }

  /** site là nơi có tấm bảng đang xem. */
  show(year: number, site: string): void {
    this.site = site;
    this.health = this.me.health;
    this.shown = '';
    this.draw(year);
    this.panel.hidden = false;
  }

  close(): void {
    this.panel.hidden = true;
  }

  /** near là còn đứng cạnh bảng; bị đánh thì bảng tự đóng, kẻo che mất kẻ địch. */
  update(year: number, near: boolean, escort: Escort | undefined): void {
    const { me } = this;
    if (this.open) {
      if (!near || me.dead || me.health < this.health) this.close();
      else this.draw(year);
      this.health = me.health;
    }
    this.remind(escort);
  }

  /** Bỏ việc phải bấm hai lần. */
  private drop(): void {
    if (performance.now() < this.sure) {
      this.sure = 0;
      this.events.onDrop();
    } else this.sure = performance.now() + SURE_MS;
  }

  private remind(escort: Escort | undefined): void {
    const { me, bounties } = this;
    const { job } = bounties;
    this.card.hidden = !job || me.dead;
    if (!job) return;
    write(this.title, `${TITLES[job.kind]}: `);
    write(this.status, this.progress(job, escort));
    write(this.quit, performance.now() < this.sure ? 'Bỏ thật?' : 'Bỏ');
    this.card.classList.toggle('alert', escort?.ambushed !== undefined || escort?.slack !== undefined);
  }

  private progress(job: Job, escort: Escort | undefined): string {
    const { me, bounties } = this;
    if (job.kind === 'gather') {
      const held = me.bag[job.herb] ?? 0;
      return `${itemById(job.herb).name} ${Math.min(held, job.count)}/${job.count}${held >= job.count ? ', về bảng treo thưởng nộp' : ''}`;
    }
    if (job.kind === 'hunt') {
      if (job.slain) return `đã hạ ${quarryName(job)}, về bảng lĩnh thưởng`;
      const at = bounties.target(me) ?? job;
      return `${quarryName(job)}, còn ${metres(Math.hypot(at.x - me.body.x, at.y - me.body.y), 10)} mét`;
    }
    if (!escort) return '';
    if (escort.slack !== undefined) return `quá xa thương nhân, còn ${Math.ceil(escort.slack)} giây để quay lại`;
    return escort.ambushed === 'beasts' ? `yêu thú vây thương nhân, còn ${Math.ceil((escort.rover.health / escort.rover.maxHealth) * 100)}% khí huyết` : escort.ambushed === 'robber' ? 'hạ kiếp tu, hoặc nộp linh thạch' : `tới ${this.nameOf(job.to)}, đã đi ${Math.round(escort.progress * 100)}%`;
  }

  private draw(year: number): void {
    const { me, bounties } = this;
    const { job } = bounties;
    const posts = bounties.posts(me, year, this.site);
    const ready = bounties.isReady(me);
    const blocks = posts.map((p) => bounties.takeBlock(me, p.kind, year, this.site));
    const key = JSON.stringify([this.site, job, ready, posts, blocks, job?.kind === 'gather' && me.bag[job.herb], posts.map((p) => p.kind === 'gather' && me.bag[p.herb]), performance.now() < this.sure]);
    if (key === this.shown) return;
    this.shown = key;
    write(this.words, job ? (ready ? 'Việc đã xong, gỡ tờ giấy xuống mà lĩnh tiền thôi.' : 'Bạn đang nhận một việc rồi. Mỗi lúc chỉ nhận được một.') : posts.length ? 'Giấy dán chồng lên giấy, tờ nào cũng có triện của thương hội bảo đảm tiền công.' : 'Mấy tờ của năm nay bạn đã gỡ hết cả.');
    write(this.note, `Sang năm những tờ còn lại được thay mới. Việc đã nhận thì không có hạn, xong thì lĩnh ở bảng nào cũng được; bỏ dở không bị phạt, chỉ mất tờ đó.${CONTRACTS[this.site].to ? '' : ' Nơi này không có đường lớn nên không ai thuê hộ tống.'}`);
    this.list.replaceChildren(
      ...(job ? [this.row(job, this.button(ready ? 'Lĩnh thưởng' : 'Chưa xong', !ready, () => this.events.onCollect()), this.button(performance.now() < this.sure ? 'Bỏ thật?' : 'Bỏ việc', false, () => this.drop()))] : []),
      ...posts.map((post, i) => this.row(post, this.button('Nhận', blocks[i] !== undefined, () => this.events.onTake(post.kind, this.site)), undefined, blocks[i] && FAILURES[blocks[i]])),
    );
  }

  private button(text: string, disabled: boolean, act: () => void): HTMLButtonElement {
    const button = Object.assign(document.createElement('button'), { type: 'button', textContent: text, disabled });
    button.addEventListener('click', act);
    return button;
  }

  private row(job: Job, first: HTMLButtonElement, second?: HTMLButtonElement, why?: string): HTMLElement {
    const row = document.createElement('div');
    const line = document.createElement('p');
    const pay = document.createElement('span');
    const side = document.createElement('div');
    side.className = 'side';
    side.append(first, ...(second ? [second] : []));
    if (second) row.className = 'held';
    pay.textContent = ` Trả ${describeGifts(job.stones, job.kind === 'hunt' ? [{ item: job.soul, count: 1 }] : [])}.`;
    line.append(Object.assign(document.createElement('b'), { textContent: `${TITLES[job.kind]}:` }), ` ${this.describe(job)}`, pay, ...(why ? [` ${why}`] : []));
    row.append(job.kind === 'gather' ? itemIcon(job.herb) : job.kind === 'hunt' ? fang() : load(), line, side);
    return row;
  }

  private nameOf(site: string): string {
    return this.map.sites.find((s) => s.id === site)?.name ?? '';
  }

  private describe(job: Job): string {
    if (job.kind === 'gather') return `nộp ${job.count} ${itemById(job.herb).name}, đang có ${this.me.bag[job.herb] ?? 0}. Mọc ở ${HERBS.find((h) => h.id === job.herb)!.home}.`;
    if (job.kind === 'escort') return `đưa một thương nhân tới ${this.nameOf(job.to)}, chừng ${job.site === 'vuong-truong-thuong-lang' ? 'bốn phút. Đường dài, thế nào cũng bị chặn ba lần: yêu thú, kiếp tu, rồi lại yêu thú' : 'hai phút. Dọc đường thế nào cũng bị chặn hai lần: yêu thú, rồi kiếp tu'}. Nhận là lên đường ngay, tới nơi trả công tại chỗ.`;
    if (job.slain) return `đã hạ được ${quarryName(job)}.`;
    const { wind, away, region } = whereabouts(this.map.sites.find((s) => s.id === job.site)!, job, this.map.regions);
    return `hạ ${quarryName(job)}, ở phía ${wind}, cách nơi dán tờ này chừng ${metres(away, 50)} mét, trong vùng ${region}. Nó to khoẻ hơn hẳn đồng loại.`;
  }
}
