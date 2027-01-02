/** Bí cảnh: bảng trước cửa để quyết định có bước vào không, và thanh giờ ở đầu màn hình khi đang ở trong. */
import type { Cultivator } from '../sim/cultivator.ts';
import { realmOf } from '../sim/cultivation.ts';
import { itemById } from '../sim/items.ts';
import { EYE_REACH, EYE_SECONDS, REALM_PILLS, REALM_YEARS, TRIP_SECONDS, type SecretRealm } from '../sim/secretRealm.ts';
import { element } from './hud.ts';

/** Còn ít hơn chừng này giây thì đồng hồ đổi màu. */
const HURRY = 60;
const write = (to: HTMLElement, text: string) => {
  if (to.textContent !== text) to.textContent = text;
};

export class RealmPanel {
  private readonly me: Cultivator;
  private readonly realm: SecretRealm;
  private readonly door = element('#gate');
  private readonly words = element('#gate-words');
  private readonly rules = element('#gate-rules');
  private readonly enter = element<HTMLButtonElement>('#gate-enter');
  private readonly bar = element('#realm');
  private readonly title = element('#realm b');
  private readonly meter = element('#realm .meter');
  private readonly status = element('#realm small');
  private readonly leave = element<HTMLButtonElement>('#realm-leave');

  constructor(me: Cultivator, realm: SecretRealm, events: { onEnter(): void; onLeave(): void }) {
    this.me = me;
    this.realm = realm;
    this.enter.addEventListener('click', () => {
      this.close();
      if (realm.trip) events.onLeave();
      else events.onEnter();
    });
    this.leave.addEventListener('click', () => events.onLeave());
    for (const id of ['#gate-close', '#gate-later']) element(id).addEventListener('click', () => this.close());
  }

  get open(): boolean {
    return !this.door.hidden;
  }

  /** Mở bảng trước cửa vào, hoặc trước lối ra. */
  show(): void {
    const { trip } = this.realm;
    write(element('#gate h2'), trip ? 'Lối ra' : 'Cửa bí cảnh');
    write(this.words, trip ? 'Bước qua là về lại chỗ đã vào. Cửa khép ngay sau lưng, chưa hưởng hết cũng không quay lại được.' : 'Bên kia là một hòn đảo giữa màn sương, linh khí dày gấp ba linh địa. Nhưng yêu thú cũng biết điều đó.');
    this.rules.hidden = trip !== undefined;
    const pill = itemById(REALM_PILLS[realmOf(this.me.stage)]).name;
    const lines = [
      `Ở trong đó được ${TRIP_SECONDS / 60} phút, hết giờ là bị đẩy ra. Muốn về sớm lúc nào cũng được.`,
      `Có ba linh nhãn, mỗi nơi một đàn yêu thú giữ, đàn sau dữ hơn đàn trước. Hạ hết thì ngồi thiền ở đó được ${EYE_SECONDS} giây.`,
      `Hưởng trọn cả ba thì được thêm một ${pill}.`,
      'Trong đảo không bay được. Ngã xuống là chết thật, và yêu thú ở đó không rơi gì.',
      `Mỗi ${REALM_YEARS} năm cửa chỉ mở một lần. Chưa sẵn sàng thì cứ đi chuẩn bị, cửa sẽ chờ.`,
    ];
    this.rules.replaceChildren(...lines.map((text) => Object.assign(document.createElement('li'), { textContent: text })));
    write(this.enter, trip ? 'Rời bí cảnh' : 'Bước vào');
    this.door.hidden = false;
  }

  close(): void {
    this.door.hidden = true;
  }

  update(near: boolean): void {
    const { me, realm } = this;
    if (this.open && (!near || me.dead)) this.close();
    const { trip } = realm;
    this.bar.hidden = !trip || me.dead;
    if (!trip || me.dead) return;
    const seconds = Math.ceil(trip.left);
    write(this.title, seconds ? `Bí cảnh, còn ${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}` : 'Bí cảnh sắp khép');
    this.bar.classList.toggle('hurry', trip.left < HURRY);
    this.meter.style.setProperty('--fill', `${(trip.left / TRIP_SECONDS) * 100}%`);
    const dry = trip.eyes.filter((e) => e.state === 'dry').length;
    const eye = realm.target;
    const guards = eye?.beasts.filter((b) => !b.down).length ?? 0;
    const here = eye && Math.hypot(eye.x - me.body.x, eye.y - me.body.y) <= EYE_REACH;
    write(this.status, !eye ? 'Ba linh nhãn đã cạn, về được rồi'
      : eye.state === 'guarded' ? `Linh nhãn ${dry + 1}/3: còn ${guards} yêu thú giữ`
      : me.gate && !me.meditating ? `Linh nhãn ${dry + 1}/3 đang mở, nhưng đã chạm bình cảnh: ấn Z để đột phá`
      : me.meditating && here ? `Linh nhãn ${dry + 1}/3: đang hấp thu, còn ${Math.ceil(eye.left)} giây`
      : here ? `Linh nhãn ${dry + 1}/3 đang mở: ấn Z ngồi thiền, còn ${Math.ceil(eye.left)} giây`
      : `Linh nhãn ${dry + 1}/3 đang mở: tới giữa nền đá mà ngồi`);
    this.leave.disabled = me.trial !== undefined;
  }
}
