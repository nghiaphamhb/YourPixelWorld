/** Mục Người quen và Tin đồn trong bảng nhân vật. Chỉ kể điều người chơi đã thấy hoặc đã nghe. */
import { portraitRows } from '../render/characterSprites.ts';
import { roverSprite } from '../render/people.ts';
import { STAGES } from '../sim/cultivation.ts';
import { describeRumour, type Bond, type Departed, type Ending, type Known, type Peer, type Peers } from '../sim/peers.ts';
import { element } from './hud.ts';
import { pixelCanvas } from './skillIcons.ts';

/** Nhiều người quen hơn chừng này thì phần còn lại gập lại. */
const SHOWN = 5;
const ENDINGS: Record<Ending, string> = { aged: 'Đã toạ hoá', lost: 'Đã bỏ mạng ngoài hoang dã', slain: 'Đã chết dưới tay bạn' };

const BONDS: Record<Bond['kind'], string> = { favour: 'Mang ơn bạn', repaid: 'Bạn cũ, đã trả ơn', grudge: 'Ghi thù bạn' };

const ago = (years: number) => (years > 0 ? `${years} năm trước` : 'trong năm nay');

function describe(known: Known, clock: number): string {
  const realm = known.rank === null ? 'Không nhìn thấu' : STAGES[known.rank].name.replace(/ \(.*/, '');
  return `${realm}, ${known.heard ? 'nghe đồn' : 'gặp'} ${ago(clock - known.at)}`;
}

export class PeersList {
  private readonly sheet = element('#sheet');
  private readonly count = element('#peers-count');
  private readonly empty = element('#peers-empty');
  private readonly near = element('#peers');
  private readonly rest = element<HTMLDetailsElement>('#peers-rest');
  private readonly rumours = element('#rumours');
  private shown = '';

  /** hearsay là tin đồn về những chỗ có cơ duyên. */
  update(peers: Peers, hearsay: () => { text: string; at: number }[]): void {
    if (this.sheet.hidden) return;
    const places = hearsay();
    const key = `${peers.version} ${places.map((p) => p.text).join()}`;
    if (this.shown === key) return;
    this.shown = key;
    const { clock, acquaintances, departed } = peers;
    const rumours = [...places, ...peers.rumours.map((r) => ({ text: describeRumour(r), at: r.at }))].sort((a, b) => b.at - a.at);
    const rows = [
      ...acquaintances.map((p) => this.row(p, describe(p.known, clock), p.bond)),
      ...departed.map((p) => this.row(p, `${ENDINGS[p.ending]}, ${ago(clock - p.at)}`, undefined, true)),
    ];
    this.count.textContent = rows.length ? `${rows.length} người` : '';
    this.empty.hidden = rows.length > 0;
    this.near.replaceChildren(...rows.slice(0, SHOWN));
    this.rest.hidden = rows.length <= SHOWN;
    element('#peers-rest summary').textContent = `Xem thêm ${rows.length - SHOWN} người`;
    element('#peers-rest ul').replaceChildren(...rows.slice(SHOWN));
    element('#rumours-title').hidden = this.rumours.hidden = !rumours.length;
    this.rumours.replaceChildren(
      ...rumours.map((r) => Object.assign(document.createElement('li'), { textContent: `${r.text[0].toLocaleUpperCase('vi')}${r.text.slice(1)}, ${ago(clock - r.at)}` })),
    );
  }

  private row({ name, look, robe }: Peer | Departed, note: string, bond?: Bond, gone = false): HTMLLIElement {
    const row = document.createElement('li');
    const sprite = roverSprite(look, robe);
    const colors = Object.fromEntries(Object.entries(sprite.colors).map(([k, v]) => [k, `#${v}`]));
    const words = document.createElement('p');
    const small = Object.assign(document.createElement('small'), { textContent: note });
    if (bond) {
      small.append(', ', Object.assign(document.createElement('b'), { textContent: BONDS[bond.kind].toLowerCase() }));
      if (bond.vow) small.append(', hứa canh cho bạn một lần phá cửa ải lớn');
      row.classList.add(bond.kind);
    }
    words.append(Object.assign(document.createElement('b'), { textContent: name }), small);
    row.append(pixelCanvas(portraitRows(sprite, 18), colors), words);
    row.classList.toggle('gone', gone);
    return row;
  }
}
