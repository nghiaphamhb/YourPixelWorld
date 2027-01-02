/** Túi đồ: ô có hình chia theo nhóm, chọn một ô thì hiện chi tiết và nút dùng ở dưới. */
import { readSoul } from '../sim/beastSouls.ts';
import type { Cultivator, InlayFailure } from '../sim/cultivator.ts';
import { ITEMS, isTonic, itemById, toleranceOf, type DulledId, type GearId, type Item, type ItemId } from '../sim/items.ts';
import { PAYS } from '../sim/market.ts';
import { gearById, isGear } from '../sim/gear.ts';
import { GRADE_REALMS } from '../sim/skills.ts';
import { isTreasure, natalLevel, treasureById } from '../sim/treasures.ts';
import { element } from './hud.ts';
import { coldFurnace } from './furnace.ts';
import { itemIcon } from './itemIcon.ts';
import { SoulSockets, type SocketEvents } from './soulSockets.ts';

const GROUPS: { name: string; holds(item: Item): boolean }[] = [
  { name: 'Pháp bảo', holds: ({ id }) => isTreasure(id) },
  { name: 'Trang bị', holds: ({ id }) => isGear(id) },
  { name: 'Đan dược', holds: ({ id }) => id.endsWith('-pill') },
  { name: 'Yêu đan', holds: ({ cultivation }) => cultivation !== undefined },
  { name: 'Thú hồn', holds: ({ id }) => readSoul(id) !== undefined },
  { name: 'Nguyên liệu', holds: () => true },
];

/** Đang nhờn loại này thì viên tiếp theo còn được bao nhiêu, và khi nào hết nhờn; không nhờn thì để trống. */
function describeDose(me: Cultivator, id: ItemId): string {
  const tolerance = toleranceOf(id);
  if (!tolerance || !me.doses[id as DulledId]) return '';
  const { clears } = tolerance;
  const until = clears === 'stage' ? 'lên tầng mới thì hết nhờn' : clears === 'realm' ? 'lên cảnh giới mới thì hết nhờn' : `cứ ${clears === 60 ? 'một phút' : `${clears / 60} phút`} không uống thì bớt một nấc`;
  const power = me.potency(id as DulledId);
  const share = `${Math.round(power * 100)}%`;
  const next = !power ? 'uống nữa không có tác dụng' : id === 'mend-pill' || id === 'mana-pill' ? `viên tới chỉ hồi ${share}` : id === 'iron-pill' ? `viên tới chỉ bớt ${share}` : itemById(id).cultivation ? `viên tới chỉ được ${me.yieldOf(id)} tu vi` : `viên tới chỉ thêm ${share}`;
  return ` Đang nhờn thuốc: ${next}, ${until}.`;
}

const isWorn = (me: Cultivator, id: ItemId) => isGear(id) && me.outfit[gearById(id)!.slot] === id;

const INLAY_BLOCKS: Record<InlayFailure, string> = {
  level: 'Trúc Cơ mới khảm được',
  none: 'Không khảm được',
  alien: 'Không hợp linh căn của bạn',
  full: 'Hết chỗ khảm, tháo bớt đã',
  better: 'Đã khảm viên ngang hoặc hơn',
};

export interface BagEvents extends SocketEvents {
  onUse(id: ItemId): void;
}

interface Slot {
  item: Item;
  button: HTMLButtonElement;
  count: HTMLElement;
}

export class BagPanel {
  private readonly panel = element('#bag');
  private readonly opener = element<HTMLButtonElement>('#bag-open');
  private readonly purse = element('#stones');
  private readonly empty = element('#bag-empty');
  private readonly detail = element('#bag-detail');
  private readonly icon = element('#bag-icon');
  private readonly title = element('#bag-detail h3');
  private readonly text = element('#bag-text');
  private readonly price = element('#bag-price');
  private readonly useButton = element<HTMLButtonElement>('#bag-use');
  private readonly groups: { box: HTMLElement; slots: Slot[] }[];
  private readonly slots: Slot[];
  private readonly sockets: SoulSockets;
  private chosen: ItemId | undefined;
  private shown = '';

  constructor(events: BagEvents) {
    this.sockets = new SoulSockets(events, () => (this.shown = ''));
    this.groups = GROUPS.map(({ name }, index) => {
      const box = document.createElement('section');
      const heading = document.createElement('h3');
      heading.textContent = name;
      const grid = document.createElement('div');
      grid.className = 'slots';
      const slots = ITEMS.filter((item) => GROUPS.findIndex((g) => g.holds(item)) === index).map((item) => this.makeSlot(item));
      grid.append(...slots.map((s) => s.button));
      box.append(heading, grid);
      return { box, slots };
    });
    this.slots = this.groups.flatMap((g) => g.slots);
    element('#bag-groups').append(...this.groups.map((g) => g.box));
    this.useButton.addEventListener('click', () => this.chosen && events.onUse(this.chosen));
    element('#bag-alchemy').prepend(coldFurnace());
    element('#bag-close').addEventListener('click', () => this.toggle(false));
  }

  get open(): boolean {
    return !this.panel.hidden;
  }

  toggle(open = !this.open): void {
    this.panel.hidden = !open;
    this.opener.setAttribute('aria-expanded', String(open));
    if (document.activeElement === this.opener) this.opener.blur();
  }

  update(me: Cultivator): void {
    if (!this.open) return;
    const key = JSON.stringify([this.chosen, me.bag, me.stage.id, Object.entries(me.doses).map(([id, dose]) => [id, dose.count]), me.stones, me.treasure?.id, me.sides, me.flying, me.stage.id, me.natal && [me.natal.id, natalLevel(me.natal)], me.settings, me.outfit]);
    if (key === this.shown) return;
    this.shown = key;
    this.purse.textContent = `${me.stones.toLocaleString('vi')} linh thạch`;
    const held = this.slots.filter(({ item }) => me.bag[item.id]);
    // Món đang xem vừa dùng hết thì chuyển sang món đầu tiên còn lại.
    if (!this.chosen || !me.bag[this.chosen]) this.chosen = held[0]?.item.id;
    this.empty.hidden = held.length > 0;
    this.detail.hidden = !held.length;
    for (const { box, slots } of this.groups) box.hidden = slots.every(({ item }) => !me.bag[item.id]);
    for (const { item, button, count } of this.slots) {
      const held = me.bag[item.id] ?? 0;
      const using = me.treasure?.id === item.id || isWorn(me, item.id);
      button.hidden = !held;
      count.textContent = using ? '✓' : isTreasure(item.id) || isGear(item.id) ? '' : held.toLocaleString('vi');
      button.classList.toggle('using', using);
      button.setAttribute('aria-pressed', String(item.id === this.chosen));
      button.setAttribute('aria-label', `${item.name}, ${using ? 'đang dùng' : `có ${held}`}`);
    }
    if (this.chosen) this.showDetail(me, itemById(this.chosen));
  }

  private showDetail(me: Cultivator, { id, name, description, cultivation }: Item): void {
    this.icon.replaceChildren(itemIcon(id));
    const natal = me.natal?.id === id ? me.natal : undefined;
    const flanking = isTreasure(id) && me.sides.includes(id) ? ', phụ bảo' : '';
    this.title.textContent = natal ? `${name}, bản mệnh cấp ${natalLevel(natal)}${flanking}` : isTreasure(id) || isGear(id) ? `${name}${flanking}` : `${name} × ${me.bag[id]!.toLocaleString('vi')}`;
    const strike = natal && isTreasure(id) ? treasureById(id).natalStrike : undefined;
    this.text.textContent = strike ? `Đòn bản mệnh ${strike.name}: ${strike.description}` : `${description}${describeDose(me, id)}`;
    const pay = PAYS[id];
    this.price.textContent = pay ? `Phường thị trả ${pay} linh thạch mỗi món.` : '';
    this.sockets.show(me, isTreasure(id) ? id : undefined);
    if (readSoul(id)) return this.offerInlay(me, id);
    if (isGear(id)) return this.offerGear(me, id);
    const using = me.treasure?.id === id;
    const usable = cultivation !== undefined || isTonic(id) || isTreasure(id);
    this.useButton.hidden = !usable;
    this.useButton.textContent = cultivation ? 'Luyện hoá' : isTonic(id) ? 'Uống' : using ? 'Đang dùng' : me.flying ? 'Đáp xuống mới đổi được' : isTreasure(id) && me.outranked(id) ? `Cần ${GRADE_REALMS[treasureById(id).grade]}` : 'Dùng';
    this.useButton.disabled = isTreasure(id) && (using || me.flying || me.outranked(id));
  }

  /** Trang bị thì mặc vào hoặc cởi ra; mỗi loại chỉ mặc một món, mặc món mới là món cũ tự cởi. */
  private offerGear(me: Cultivator, id: GearId): void {
    const { slot, grade } = gearById(id)!;
    const weak = me.outranks(grade);
    const [on, off] = slot === 'armour' ? ['Mặc', 'Cởi ra'] : ['Đeo', 'Tháo ra'];
    this.useButton.hidden = false;
    this.useButton.disabled = weak;
    this.useButton.textContent = weak ? `Cần ${GRADE_REALMS[grade]}` : isWorn(me, id) ? off : on;
  }

  /** Thú hồn thì khảm thẳng vào món đang cầm. */
  private offerInlay(me: Cultivator, id: ItemId): void {
    const { treasure } = me;
    const block = treasure && me.inlayBlock(treasure.id, id);
    this.useButton.hidden = false;
    this.useButton.disabled = !treasure || block !== undefined;
    this.useButton.textContent = block ? INLAY_BLOCKS[block] : treasure ? `Khảm vào ${itemById(treasure.id).name}` : 'Chưa cầm pháp bảo nào';
  }

  private makeSlot(item: Item): Slot {
    const button = document.createElement('button');
    const count = document.createElement('span');
    button.className = 'slot';
    button.title = item.name;
    button.append(itemIcon(item.id), count);
    button.addEventListener('click', () => (this.chosen = item.id));
    return { item, button, count };
  }
}
