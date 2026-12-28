/** Bản lưu trên máy chủ tài khoản. Bản trên máy vẫn là chính, bản này theo sau. */
import { API_URL } from './cloudConfig.ts';

const KEY = 'your-pixel-world.account';
/** Gửi lên mạng cách nhau chừng này mili giây, để không quá hạn mức miễn phí. */
const SEND_EVERY = 120_000;
const RETRY_AFTER = 30_000;
const TIMEOUT = 8000;
/** Trang đang đóng thì trình duyệt chỉ cho gửi tối đa 64 KB. */
const LAST_WORDS = 60_000;
const isShort = (text: string) => new Blob([text]).size < LAST_WORDS;

export interface Remote {
  /** null là chưa có nhân vật, hoặc nhân vật đã chết. */
  text: string | null;
  revision: number;
  updatedAt: number;
  /** Phiên này ghi lần cuối. */
  mine: boolean;
  /** Mã băm của bản cuối cùng máy chủ nhận từ phiên này. */
  sent: string | null;
  /** Mã những nhân vật đã khắc tên lên Thiên Khung Bảng; máy chủ bản cũ thì không có. */
  carved?: string[];
}
/** Phần của nhân vật được ghi lên Thiên Khung Bảng; tên thì người chơi tự khắc. */
export interface Feat {
  /** Mã riêng của nhân vật. */
  hero: string;
  /** Mã bậc tu vi. */
  stage: string;
  progress: number;
  /** Tính bằng năm. */
  age: number;
}
export interface SteleLine {
  place: number;
  name: string;
  stage: string;
  npc?: boolean;
  /** Mã nhân vật, chỉ có ở dòng của chính mình. */
  hero?: string;
}
export interface Stele {
  top: SteleLine[];
  /** Các dòng của mình nằm ngoài những người đứng đầu. */
  mine: SteleLine[];
}
interface Account {
  token: string;
  email: string;
  /** Nhân vật ở máy này đã chết hoặc bị bỏ. */
  gone?: boolean;
}

export class CloudSave {
  /** Gọi khi có chuyện người chơi cần biết. */
  onProblem: (text: string) => void = () => {};
  onStatus: () => void = () => {};
  status = '';
  /** Tu vi của nhân vật đang chơi; undefined là chưa có nhân vật. */
  feat: () => Feat | undefined = () => undefined;
  /** Mã những nhân vật của mình đã khắc tên lên Thiên Khung Bảng. */
  private carved = new Set<string>();
  private account: Account | undefined;
  private active = false;
  /** Số thứ tự bản mới nhất đã biết; -1 là chưa hỏi được máy chủ. */
  private base = -1;
  private pending: string | undefined;
  /** Lần gửi đang dở. */
  private sending: Promise<void> | undefined;
  private nextAt = 0;

  constructor() {
    try {
      this.account = JSON.parse(localStorage.getItem(KEY) ?? 'null') ?? undefined;
    } catch {
      // Không đọc được thì coi như chưa đăng nhập.
    }
  }

  get signedIn(): boolean {
    return this.account !== undefined;
  }

  get email(): string {
    return this.account?.email ?? '';
  }

  get gone(): boolean {
    return this.account?.gone ?? false;
  }

  /** Trả về lý do nếu không đăng nhập được. Đăng nhập xong thì phải tải lại trang. */
  async login(path: '/login' | '/dev-login', credential: string): Promise<string | undefined> {
    try {
      const response = await fetch(API_URL + path, { method: 'POST', body: credential, signal: AbortSignal.timeout(TIMEOUT) });
      if (!response.ok) return 'Máy chủ không nhận đăng nhập này, hãy thử lại';
      const { token, email } = (await response.json()) as Account;
      this.remember({ token, email });
      return this.account ? undefined : 'Trình duyệt không cho lưu nên không đăng nhập được';
    } catch {
      return 'Không nối được máy chủ, hãy thử lại sau';
    }
  }

  async logout(): Promise<void> {
    if (this.active && this.pending !== undefined) await this.send();
    this.active = false;
    await this.call('POST', '/logout').catch(() => undefined);
    this.remember(undefined);
  }

  async open(): Promise<Remote | 'offline' | 'signed-out'> {
    let response;
    try {
      response = await this.call('GET', '/save');
      if (response.ok) {
        const remote = (await response.json()) as Remote;
        this.base = remote.revision;
        this.carved = new Set(remote.carved);
        this.active = true;
        return remote;
      }
    } catch {
      response = undefined;
    }
    if (response?.status === 401) {
      this.remember(undefined);
      return 'signed-out';
    }
    // Vẫn thử gửi sau; máy chủ tự từ chối nếu máy khác đã chơi tiếp.
    this.active = true;
    this.say('Chưa nối được máy chủ, sẽ thử lại');
    return 'offline';
  }

  /** Đưa bản lưu mới nhất; tự gửi khi tới lượt, gấp thì gửi ngay. */
  offer(text: string, urgent = false): void {
    if (!this.active) return;
    if (this.gone) this.remember({ ...this.account!, gone: false });
    this.pending = text;
    if (urgent) this.nextAt = 0;
    if (Date.now() >= this.nextAt) void this.send();
  }

  /** Trang sắp đóng hoặc bị che: gửi nốt, không chờ trả lời. */
  flush(): void {
    if (!this.active || this.pending === undefined) return;
    const text = this.pending;
    // Có thể trang còn sống, nên giữ pending để lần gửi thường vẫn chạy.
    this.call('PUT', `/save?base=${this.base}`, text, isShort(text)).catch(() => undefined);
  }

  /**
   * Nhân vật đã chết hoặc bị bỏ. Không gửi được thì lần mở sau gửi lại.
   * Sau đó thôi gửi cho tới khi tải lại trang, để người vừa chết không bị lưu lại; resume là vẫn gửi tiếp.
   */
  async clear(resume = false): Promise<void> {
    if (!this.account) return;
    this.remember({ ...this.account, gone: true });
    if (!this.active) return;
    this.active = false;
    this.pending = undefined;
    // Bản lưu mất rồi thì máy chủ không nhận tu vi nữa, nên ghi nốt mức cuối cùng trước.
    await this.sending;
    await this.report();
    try {
      const response = await this.call('DELETE', `/save?base=${this.base}`, undefined, true);
      if (!response.ok) return;
      this.base = ((await response.json()) as { revision: number }).revision;
    } catch {
      // Dấu gone vẫn còn đó.
    } finally {
      this.active = resume;
    }
  }

  /** Nhân vật đang chơi đã có tên trên Thiên Khung Bảng chưa. */
  get isCarved(): boolean {
    return this.carved.has(this.feat()?.hero ?? '');
  }

  /** Khắc tên nhân vật đang chơi, hoặc sửa tên đã khắc. Trả về lý do nếu không được. */
  async carve(name: string): Promise<string | undefined> {
    // Máy chủ chỉ nhận nhân vật đã có bản lưu trên đó.
    await this.sending;
    const feat = this.feat();
    if (!feat) return 'Chưa có nhân vật để khắc tên';
    const response = await this.call('PUT', '/stele', JSON.stringify({ ...feat, name })).catch(() => undefined);
    if (response?.ok) {
      this.carved.add(feat.hero);
      return undefined;
    }
    if (response?.status === 422) return ((await response.json()) as { why: string }).why;
    return response?.status === 409 ? 'Nhân vật này chưa lưu được lên mạng nên chưa khắc tên được' : 'Chưa khắc được, hãy thử lại sau';
  }

  /** Xoá một dòng của mình khỏi Thiên Khung Bảng. Trả về lý do nếu không được. */
  async erase(hero: string): Promise<string | undefined> {
    const response = await this.call('DELETE', `/stele?hero=${hero}`).catch(() => undefined);
    if (!response?.ok) return 'Chưa xoá được, hãy thử lại sau';
    this.carved.delete(hero);
    return undefined;
  }

  async stele(): Promise<Stele | undefined> {
    try {
      const response = await this.call('GET', '/stele');
      return response.ok ? ((await response.json()) as Stele) : undefined;
    } catch {
      return undefined;
    }
  }

  /** Cập nhật tu vi của dòng đã khắc; chưa khắc thì thôi. */
  private async report(): Promise<void> {
    if (this.isCarved) await this.call('PUT', '/stele', JSON.stringify(this.feat()), true).catch(() => undefined);
  }

  /** Thôi gửi cho tới khi tải lại trang. */
  stop(why: string): void {
    this.active = false;
    this.pending = undefined;
    this.say(why);
  }

  private send(): Promise<void> {
    if (this.pending === undefined) return this.sending ?? Promise.resolve();
    return (this.sending ??= this.sendPending(this.pending).finally(() => (this.sending = undefined)));
  }

  private async sendPending(text: string): Promise<void> {
    this.pending = undefined;
    this.nextAt = Date.now() + SEND_EVERY;
    let response: Response | undefined;
    try {
      response = await this.call('PUT', `/save?base=${this.base}`, text, isShort(text));
      if (response.ok) this.base = ((await response.json()) as { revision: number }).revision;
    } catch {
      response = undefined;
    }
    if (!this.active) return;
    // Tu vi trên Thiên Khung Bảng đi theo bản lưu; lỡ một lần thì lần sau bù.
    if (response?.ok) await this.report();
    if (!this.active) return;
    if (response?.ok) return this.say(`Đã lưu lên mạng lúc ${new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}`);
    if (response?.status === 409) return this.fail('Nhân vật đang được chơi ở máy khác, máy này thôi lưu lên mạng');
    if (response?.status === 401) {
      this.remember(undefined);
      return this.fail('Phiên đăng nhập đã hết hạn, máy này thôi lưu lên mạng');
    }
    this.pending ??= text;
    this.nextAt = Date.now() + RETRY_AFTER;
    this.say('Chưa lưu được lên mạng, sẽ thử lại');
  }

  private fail(why: string): void {
    this.stop(why);
    this.onProblem(why);
  }

  private say(status: string): void {
    this.status = status;
    this.onStatus();
  }

  private call(method: string, path: string, body?: string, keepalive = false): Promise<Response> {
    return fetch(API_URL + path, { method, body, keepalive, headers: this.account ? { Authorization: `Bearer ${this.account.token}` } : {}, signal: AbortSignal.timeout(TIMEOUT) });
  }

  private remember(account: Account | undefined): void {
    this.account = account;
    try {
      if (account) localStorage.setItem(KEY, JSON.stringify(account));
      else localStorage.removeItem(KEY);
    } catch {
      this.account = undefined;
    }
  }
}
