/** Bảng mua bán ở một quầy phường thị: hàng đang bày, rồi những món trong túi mà quầy thu mua. */
import type { Cultivator } from '../sim/cultivator.ts';
import { itemById, type ItemId } from '../sim/items.ts';
import { PAYS, type BuyFailure, type Market, type Merchant, type Offer } from '../sim/market.ts';
import { GRADE_REALMS } from '../sim/skills.ts';
import { isTreasure, treasureById } from '../sim/treasures.ts';
import { element } from './hud.ts';
import { itemIcon } from './itemIcon.ts';

const BLOCKS: Record<BuyFailure, string> = {
  stones: 'Không đủ linh thạch',
  'sold-out': 'Hết hàng, chờ chuyến sau',
  owned: 'Bạn đã có món này',
  level: 'Chưa đủ cảnh giới thì chủ quầy chưa bán',
};

export interface MarketEvents {
  onBuy(offer: Offer): void;
  onSell(item: ItemId, count: number): void;
}

interface Row {
  row: HTMLElement;
  facts: HTMLElement;
  buttons: HTMLButtonElement[];
}

export class MarketPanel {
  /** Quầy đang mở; undefined là đang đóng. */
  merchant: Merchant | undefined;

  private readonly panel = element('#market');
  private readonly purse = element('#market-stones');
  private readonly goods = element('#market-goods');
  private readonly wanted = element('#market-wanted');
  private readonly nothing = element('#market-nothing');
  private readonly restock = element('#market-restock');
  private readonly market: Market;
  private readonly events: MarketEvents;
  private offers: { offer: Offer; view: Row }[] = [];
  private wants: { item: ItemId; view: Row }[] = [];

  constructor(market: Market, events: MarketEvents) {
    this.market = market;
    this.events = events;
    element('#market-close').addEventListener('click', () => this.close());
  }

  open(merchant: Merchant): void {
    this.merchant = merchant;
    element('#market h2').textContent = `${merchant.shop} của ${merchant.name}`;
    element('#market-greeting').textContent = `“${merchant.greeting}”`;
    this.offers = merchant.sells.map((offer) => ({ offer, view: this.makeRow(offer.item, [['Mua', () => this.events.onBuy(offer)]]) }));
    this.wants = merchant.buys.map((item) => ({
      item,
      view: this.makeRow(item, [
        ['Bán 1', () => this.events.onSell(item, 1)],
        ['Bán hết', () => this.events.onSell(item, Infinity)],
      ]),
    }));
    this.goods.replaceChildren(...this.offers.map((o) => o.view.row));
    this.wanted.replaceChildren(...this.wants.map((w) => w.view.row));
    this.panel.hidden = false;
    this.panel.scrollTop = 0;
  }

  close(): void {
    this.merchant = undefined;
    this.panel.hidden = true;
  }

  update(me: Cultivator): void {
    if (!this.merchant) return;
    const { market } = this;
    this.write(this.purse, `Bạn có ${me.stones.toLocaleString('vi')} linh thạch`);
    this.write(this.restock, `Chuyến hàng mới sau ${Math.ceil(market.daysToRestock(me.ageDays))} ngày.`);
    for (const { offer, view } of this.offers) {
      const block = market.buyBlock(me, offer);
      this.write(view.facts, `${offer.price} linh thạch, ${block === 'owned' ? 'đã có' : block === 'level' && isTreasure(offer.item) ? `cần ${GRADE_REALMS[treasureById(offer.item).grade]}` : `còn ${market.left(offer, me.ageDays)}`}`);
      const [button] = view.buttons;
      if (button.disabled !== (block !== undefined)) button.disabled = block !== undefined;
      const why = block ? BLOCKS[block] : '';
      if (button.title !== why) button.title = why;
    }
    for (const { item, view } of this.wants) {
      const held = me.bag[item] ?? 0;
      if (view.row.hidden !== !held) view.row.hidden = !held;
      this.write(view.facts, `Bạn có ${held}, trả ${PAYS[item]} linh thạch mỗi món`);
    }
    const empty = this.wants.every((w) => w.view.row.hidden);
    if (this.nothing.hidden === empty) this.nothing.hidden = !empty;
  }

  private makeRow(item: ItemId, actions: [string, () => void][]): Row {
    const { name, description } = itemById(item);
    const row = document.createElement('div');
    const text = document.createElement('p');
    const title = document.createElement('b');
    const facts = document.createElement('span');
    title.textContent = name;
    text.append(title, document.createElement('br'), description, document.createElement('br'), facts);
    const buttons = actions.map(([label, act]) => {
      const button = document.createElement('button');
      button.textContent = label;
      button.setAttribute('aria-label', `${label} ${name}`);
      button.addEventListener('click', act);
      return button;
    });
    row.append(itemIcon(item), text, ...buttons);
    return { row, facts, buttons };
  }

  private write(el: HTMLElement, text: string): void {
    if (el.textContent !== text) el.textContent = text;
  }
}
