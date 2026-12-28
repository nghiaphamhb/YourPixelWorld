/** Bảng Lạc Chuỳ Lâu: ba món của phiên năm nay, rồi lúc đấu thì giá, búa gõ và các vị khách. */
import { portraitRows, type CharacterSprite } from '../render/characterSprites.ts';
import { roverSprite, spriteOf } from '../render/people.ts';
import { AUCTIONEER, openingOf, worthOf, type Auction, type Bidder, type RivalDesign } from '../sim/auction.ts';
import type { Cultivator } from '../sim/cultivator.ts';
import { itemById, type ItemId } from '../sim/items.ts';
import { element } from './hud.ts';
import { itemIcon } from './itemIcon.ts';
import { pixelCanvas } from './skillIcons.ts';

export interface AuctionEvents {
  onBegin(item: ItemId): void;
  onBid(): void;
  /** Bỏ món đang đấu. */
  onLeave(): void;
}

const money = (v: number) => v.toLocaleString('vi');
const CALLS = ['', 'lần thứ nhất!', 'lần thứ hai!'];

function portraitOf({ name, look, robe = 0 }: RivalDesign): HTMLElement {
  const sprite: CharacterSprite = look ? roverSprite(look, robe) : spriteOf(name);
  return pixelCanvas(portraitRows(sprite, 18), Object.fromEntries(Object.entries(sprite.colors).map(([k, v]) => [k, `#${v}`])));
}

export class AuctionPanel {
  open = false;

  private readonly panel = element('#auction');
  private readonly call = element('#auction-call');
  private readonly purse = element('#auction-stones');
  private readonly hall = element('#auction-hall');
  private readonly goods = element('#auction-goods');
  private readonly floor = element('#auction-floor');
  private readonly ware = element('#auction-ware');
  private readonly price = element('#auction-price');
  private readonly guests = element('#auction-guests');
  private readonly bidButton = element<HTMLButtonElement>('#auction-bid');
  private readonly auction: Auction;
  private readonly events: AuctionEvents;
  /** Đang bày những món nào, để chỉ dựng lại khi đổi. */
  private shown = '';
  private selling: ItemId | undefined;
  private rows: { bidder: Bidder; row: HTMLElement; says: HTMLElement }[] = [];

  constructor(auction: Auction, events: AuctionEvents) {
    this.auction = auction;
    this.events = events;
    element('#auction-close').addEventListener('click', () => this.close());
    element('#auction-leave').addEventListener('click', () => events.onLeave());
    this.bidButton.addEventListener('click', () => events.onBid());
  }

  show(): void {
    this.open = true;
    this.shown = '';
    this.panel.hidden = false;
    this.panel.scrollTop = 0;
  }

  /** Đóng bảng lúc đang đấu là bỏ món đó. */
  close(): void {
    if (!this.open) return;
    if (this.auction.lot) this.events.onLeave();
    this.open = false;
    this.panel.hidden = true;
  }

  update(me: Cultivator): void {
    if (!this.open) return;
    const { lot } = this.auction;
    this.write(this.purse, `Bạn có ${money(me.stones)} linh thạch`);
    if (this.hall.hidden !== (lot !== undefined)) this.hall.hidden = lot !== undefined;
    if (this.floor.hidden !== !lot) this.floor.hidden = !lot;
    if (lot) this.showLot(me);
    else this.showHall(me);
  }

  private showHall(me: Cultivator): void {
    const { auction } = this;
    this.selling = undefined;
    this.write(this.call, `“${AUCTIONEER.greeting}”`);
    const key = auction.lots.map((id) => `${id}${auction.lotBlock(id, me)}${me.stones >= openingOf(id)}`).join();
    if (key === this.shown) return;
    this.shown = key;
    this.goods.replaceChildren(...auction.lots.map((id) => {
      const block = auction.lotBlock(id, me);
      const poor = me.stones < openingOf(id);
      const row = document.createElement('div');
      const button = document.createElement('button');
      button.textContent = 'Đấu giá';
      button.setAttribute('aria-label', `Đấu giá ${itemById(id).name}`);
      button.disabled = block !== undefined || poor;
      button.title = block === 'held' ? 'Năm nay đã đấu món này' : block ? 'Bạn đã có món này' : poor ? 'Không đủ linh thạch để trả giá khởi điểm' : '';
      button.addEventListener('click', () => this.events.onBegin(id));
      row.append(itemIcon(id), this.describe(id, block === 'held' ? 'Đã đấu xong' : block ? 'Bạn đã có món này' : `Khởi điểm ${money(openingOf(id))}, đáng giá chừng ${money(worthOf(id))} linh thạch`), button);
      return row;
    }));
  }

  private showLot(me: Cultivator): void {
    const { auction } = this;
    const lot = auction.lot!;
    if (this.selling !== lot.item) {
      this.selling = lot.item;
      this.ware.replaceChildren(itemIcon(lot.item), this.describe(lot.item, `Đáng giá chừng ${money(worthOf(lot.item))} linh thạch`));
      this.rows = lot.bidders.map((bidder) => {
        const row = document.createElement('li');
        const text = document.createElement('p');
        const name = document.createElement('b');
        const says = document.createElement('span');
        name.textContent = bidder.design.name;
        text.append(name, `, ${bidder.design.manner}`, document.createElement('br'), says);
        row.append(portraitOf(bidder.design), text);
        return { bidder, row, says };
      });
      this.guests.replaceChildren(...this.rows.map((r) => r.row));
      this.panel.scrollTop = 0;
      this.bidButton.focus({ preventScroll: true });
    }
    const mine = lot.leader === 'player';
    const leader = lot.leader === undefined ? 'Chưa ai trả' : lot.leader === 'player' ? 'Bạn đang dẫn' : `${lot.leader.design.name} đang dẫn`;
    this.write(this.call, lot.knocks ? `“${money(lot.price || openingOf(lot.item))} linh thạch, ${CALLS[lot.knocks]}”` : lot.leader ? `“${money(lot.price)} linh thạch! Còn ai trả nữa không?”` : `“${itemById(lot.item).name}, khởi điểm ${money(openingOf(lot.item))} linh thạch!”`);
    this.write(this.price, `${lot.price ? `${money(lot.price)} linh thạch. ` : ''}${leader}`);
    this.price.classList.toggle('mine', mine);
    this.panel.dataset.knocks = `${lot.knocks}`;
    for (const { bidder, row, says } of this.rows) {
      row.classList.toggle('out', bidder.out);
      row.classList.toggle('lead', bidder === lot.leader);
      this.write(says, bidder.says ? `“${bidder.says}”` : '');
    }
    const block = auction.bidBlock(me);
    this.write(this.bidButton, block === 'leading' ? 'Đang chờ búa' : block ? `Không đủ ${money(auction.asking)} linh thạch` : `Trả ${money(auction.asking)} (Space)`);
    // Không dùng disabled: nút đang được chọn mà tắt đi thì mất chọn, phím Space hết ăn.
    this.bidButton.setAttribute('aria-disabled', `${block !== undefined}`);
  }

  private describe(id: ItemId, fact: string): HTMLElement {
    const { name, description } = itemById(id);
    const text = document.createElement('p');
    const title = document.createElement('b');
    const facts = document.createElement('span');
    title.textContent = name;
    facts.textContent = fact;
    text.append(title, document.createElement('br'), description, document.createElement('br'), facts);
    return text;
  }

  private write(el: HTMLElement, text: string): void {
    if (el.textContent !== text) el.textContent = text;
  }
}
