/** Phần tài khoản, có ở bảng nhân vật và ở màn hình tạo nhân vật. */
import { GOOGLE_CLIENT_ID, HAS_ACCOUNTS } from '../storage/cloudConfig.ts';
import type { CloudSave } from '../storage/cloud.ts';

interface GoogleId {
  initialize(options: { client_id: string; callback: (response: { credential: string }) => void }): void;
  renderButton(parent: HTMLElement, options: Record<string, string | number>): void;
  disableAutoSelect(): void;
}
const googleId = () => (globalThis as { google?: { accounts: { id: GoogleId } } }).google?.accounts.id;

let script: Promise<void> | undefined;
/** Chỉ tải mã của Google khi người chơi thật sự muốn đăng nhập. */
function loadGoogle(callback: (credential: string) => void): Promise<void> {
  script ??= new Promise<void>((resolve, reject) => {
    const tag = Object.assign(document.createElement('script'), { src: 'https://accounts.google.com/gsi/client', async: true });
    tag.addEventListener('load', () => {
      googleId()!.initialize({ client_id: GOOGLE_CLIENT_ID, callback: ({ credential }) => callback(credential) });
      resolve();
    });
    tag.addEventListener('error', () => {
      script = undefined;
      tag.remove();
      reject(new Error('Không tải được phần đăng nhập của Google'));
    });
    document.head.append(tag);
  });
  return script;
}

export class AccountPanel {
  private readonly statuses: HTMLElement[] = [];
  private readonly cloud: CloudSave;

  constructor(cloud: CloudSave) {
    this.cloud = cloud;
    if (!HAS_ACCOUNTS) return;
    for (const box of document.querySelectorAll<HTMLElement>('.account')) {
      box.hidden = false;
      const status = document.createElement('p');
      status.setAttribute('role', 'status');
      const buttons = document.createElement('div');
      box.append(status, buttons);
      this.statuses.push(status);
      if (cloud.signedIn) this.offerLogout(buttons);
      else this.offerLogin(buttons);
    }
    cloud.onStatus = () => this.refresh();
    this.refresh();
  }

  private refresh(): void {
    const { cloud } = this;
    if (cloud.signedIn) this.say(`${cloud.email}. ${cloud.status}`);
    else this.say(cloud.status || 'Đăng nhập để chơi tiếp nhân vật này trên máy khác.');
  }

  private say(text: string): void {
    for (const status of this.statuses) status.textContent = text;
  }

  private button(parent: HTMLElement, text: string, onClick: (button: HTMLButtonElement) => void): void {
    const button = Object.assign(document.createElement('button'), { type: 'button', textContent: text });
    button.addEventListener('click', () => onClick(button));
    parent.append(button);
  }

  private offerLogin(buttons: HTMLElement): void {
    if (GOOGLE_CLIENT_ID) {
      this.button(buttons, 'Đăng nhập', (button) => {
        button.disabled = true;
        loadGoogle((credential) => void this.enter('/login', credential)).then(
          () => {
            button.remove();
            const place = document.createElement('div');
            buttons.prepend(place);
            googleId()!.renderButton(place, { theme: 'filled_black', text: 'signin_with', locale: 'vi' });
          },
          (error: Error) => {
            button.disabled = false;
            this.say(error.message);
          },
        );
      });
    }
    if (import.meta.env.DEV) this.button(buttons, 'Đăng nhập thử', () => void this.enter('/dev-login', 'a'));
  }

  private async enter(path: '/login' | '/dev-login', credential: string): Promise<void> {
    this.say('Đang đăng nhập…');
    const problem = await this.cloud.login(path, credential);
    // Tải lại để đi qua bước chọn bản lưu như mọi lần mở game.
    if (problem) this.say(problem);
    else location.reload();
  }

  private offerLogout(buttons: HTMLElement): void {
    this.button(buttons, 'Đăng xuất', (button) => {
      button.disabled = true;
      googleId()?.disableAutoSelect();
      void this.cloud.logout().then(() => location.reload());
    });
  }
}
