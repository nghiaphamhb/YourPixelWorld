/** Bảng xếp hạng: mười người đứng đầu, chỗ của mình, và ô tự bật hiện tên. */
import type { CloudSave, Rank } from '../storage/cloud.ts';
import { HAS_ACCOUNTS } from '../storage/cloudConfig.ts';
import { element } from './hud.ts';

export class RankPanel {
  private readonly opener = element<HTMLButtonElement>('#ranks-open');
  private readonly panel = element('#ranks');
  private readonly status = element('#ranks [role=status]');
  private readonly table = element('#ranks table');
  private readonly rows = element('#ranks tbody');
  private readonly choice = element('#ranks label');
  private readonly box = element<HTMLInputElement>('#ranks input');
  private readonly note = element('#ranks-note');
  private readonly cloud: CloudSave;
  /** Lần hỏi mới nhất; trả lời của lần cũ tới muộn thì bỏ. */
  private asked = 0;

  /** beforeOpen để đóng các bảng nằm cùng chỗ; beforeJoin để gửi bản lưu mới nhất trước khi ghi tên. */
  constructor(cloud: CloudSave, beforeOpen: () => void, beforeJoin: () => void) {
    this.cloud = cloud;
    if (!HAS_ACCOUNTS) return;
    this.opener.hidden = false;
    this.opener.addEventListener('click', (e) => {
      if (this.panel.hidden) beforeOpen();
      this.toggle();
      if (e.detail) this.opener.blur();
    });
    element('#ranks-close').addEventListener('click', () => this.toggle(false));
    this.box.addEventListener('change', async () => {
      const { checked } = this.box;
      this.box.disabled = true;
      if (checked) beforeJoin();
      const problem = await this.cloud.setListed(checked);
      this.box.disabled = false;
      await this.load();
      if (problem) this.status.textContent = problem;
    });
  }

  toggle(open = this.panel.hidden): void {
    this.panel.hidden = !open;
    this.opener.setAttribute('aria-expanded', String(open));
    if (open) void this.load();
  }

  private async load(): Promise<void> {
    const { cloud } = this;
    const asked = ++this.asked;
    this.choice.hidden = !cloud.signedIn;
    this.box.checked = cloud.listed;
    this.note.textContent = cloud.signedIn ? 'Bật thì ai mở bảng này cũng thấy tên nhân vật, tu vi và tuổi của bạn, kể cả nhân vật sau này. Email không bao giờ hiện.' : 'Đăng nhập ở cuối bảng nhân vật thì mới ghi tên lên bảng được.';
    if (this.table.hidden) this.status.textContent = 'Đang tải…';
    const ranks = await cloud.ranks();
    if (asked !== this.asked) return;
    this.box.checked = cloud.listed;
    this.table.hidden = !ranks?.top.length;
    if (!ranks) this.status.textContent = 'Chưa tải được bảng xếp hạng, hãy thử lại sau';
    else if (!ranks.top.length) this.status.textContent = cloud.listed ? 'Tên bạn sẽ hiện sau lần lưu lên mạng kế tiếp.' : 'Chưa có ai ghi tên.';
    else this.status.textContent = cloud.listed && !ranks.me && !ranks.top.some((r) => r.mine) ? 'Tên bạn sẽ hiện sau lần lưu lên mạng kế tiếp.' : '';
    this.rows.replaceChildren(...(ranks?.top ?? []).map((r) => this.row(r)), ...(ranks?.me ? [this.row(ranks.me, true)] : []));
  }

  private row({ place, name, title, percent, age, mine }: Rank, apart = false): HTMLElement {
    const row = document.createElement('tr');
    row.classList.toggle('mine', mine);
    row.classList.toggle('apart', apart);
    const cell = (text: string, small?: string) => {
      const td = document.createElement('td');
      td.textContent = text;
      if (small) td.append(Object.assign(document.createElement('small'), { textContent: small }));
      return td;
    };
    row.append(cell(String(place)), cell(name), cell(title, `${percent}%`), cell(String(age)));
    return row;
  }
}
