/** Khung trang bị: người đứng giữa, chỉ số bên cạnh, các món đang dùng ở dưới. Chọn một ô thì bên phải hiện chi tiết và chỉ số sẽ đổi ra sao nếu thay. */
import { heroSprite } from '../render/people.ts';
import { elementById, ELEMENTS, nativeElement, OVERCOME, soulId, type ElementId } from '../sim/beastSouls.ts';
import type { Cultivator, Measures, Swap } from '../sim/cultivator.ts';
import { GEAR, gearById, GEAR_SLOTS, isGear, VIRTUE_WORDS, type GearBonus, type GearSlot } from '../sim/gear.ts';
import { itemById, type GearId, type ItemId, type TreasureId } from '../sim/items.ts';
import { PET_STAGES, PET_TOP, petDesign } from '../sim/pet.ts';
import { SIDE_FLOOR, SIDE_NATAL, SIDE_RELICS } from '../sim/sideRelics.ts';
import { CORE_LEVEL, GRADE_REALMS } from '../sim/skills.ts';
import { TRAITS } from '../sim/traits.ts';
import { isTreasure, natalLevel, treasureById, TREASURES } from '../sim/treasures.ts';
import { element } from './hud.ts';
import { itemIcon, stoneIcon } from './itemIcon.ts';
import { petIcon } from './menus.ts';
import { pixelCanvas } from './skillIcons.ts';
import { readSocket, type SocketEvents } from './soulSockets.ts';

/** Ô đang xem. */
type Spot = 'treasure' | SideSpot | GearSlot | 'pet' | ElementId;

/** Hai ô phụ bảo, và cảnh giới mở ô đó. */
const SIDE_SPOTS = ['side1', 'side2'] as const;
type SideSpot = (typeof SIDE_SPOTS)[number];
const SIDE_REALMS = ['Kim Đan', 'Nguyên Anh'];
/** Số thứ tự của ô phụ bảo; -1 nếu là ô khác. */
const sideOf = (spot: Spot) => SIDE_SPOTS.indexOf(spot as SideSpot);
const isSide = (spot: Spot): spot is SideSpot => sideOf(spot) >= 0;

interface Figure {
  key: keyof Measures;
  name: string;
  digits: number;
  /** Là phần thêm bớt, hiện theo phần trăm. */
  share?: boolean;
  sign?: boolean;
}

const FIGURES: Figure[] = [
  { key: 'health', name: 'Khí huyết', digits: 0 },
  { key: 'mana', name: 'Linh lực', digits: 0 },
  { key: 'attack', name: 'Sức đánh', digits: 1 },
  { key: 'treasure', name: 'Sức đòn pháp bảo', digits: 1 },
  { key: 'armour', name: 'Bớt sát thương', digits: 0, share: true },
  { key: 'healing', name: 'Hồi khí huyết', digits: 0, share: true, sign: true },
  { key: 'recovery', name: 'Hồi linh lực', digits: 0, share: true, sign: true },
];

const BONUSES: [keyof GearBonus, string][] = [
  ['health', 'Khí huyết tối đa'],
  ['mana', 'Linh lực tối đa'],
  ['attack', 'Sức đánh'],
  ['recovery', 'Linh lực hồi nhanh hơn'],
  ['armour', 'Bớt sát thương phải chịu'],
];

/** Hình mờ của ô còn trống. */
const GHOSTS = { treasure: 'flying-sword', side: 'wind-fan', armour: 'vine-armour', jade: 'dew-jade', ring: 'copper-ring' } as const;

const number = (v: number, digits = 0) => v.toLocaleString('vi-VN', { maximumFractionDigits: digits });
const isSlot = (spot: Spot): spot is GearSlot => GEAR_SLOTS.some((s) => s.id === spot);
/** Câu đầu của mô tả kể nguồn gốc món đồ, phần sau là con số đã có chỗ hiện riêng. */
const loreOf = (id: ItemId) => itemById(id).description.split('. ')[0];

function write({ share, sign, digits }: Figure, value: number): string {
  if (!share) return number(value, digits);
  const percent = Math.round(value * 100);
  return `${sign && percent > 0 ? '+' : ''}${number(percent)}%`;
}
/** Chênh bao nhiêu sau khi đã làm tròn như lúc hiện ra; 0 là trông không khác gì. */
function gapOf({ key, share, digits }: Figure, now: Measures, then: Measures): number {
  const scale = share ? 100 : 10 ** digits;
  return (Math.round(then[key] * scale) - Math.round(now[key] * scale)) / (share ? 1 : scale);
}

/** Người chơi đứng yên, đã cắt viền trống để đứng đúng giữa. */
function standing(me: Cultivator): HTMLCanvasElement {
  const { idle, colors } = heroSprite(me.look, me.robe);
  const rows = idle.filter((row) => /[^.]/.test(row));
  const left = Math.min(...rows.map((row) => row.search(/[^.]/)));
  const right = Math.max(...rows.map((row) => row.replace(/\.+$/, '').length));
  return pixelCanvas(rows.map((row) => row.slice(left, right)), Object.fromEntries(Object.entries(colors).map(([k, v]) => [k, `#${v}`])));
}

function make<K extends keyof HTMLElementTagNameMap>(tag: K, text = '', className = ''): HTMLElementTagNameMap[K] {
  return Object.assign(document.createElement(tag), { textContent: text, className });
}

export interface KitEvents extends SocketEvents {
  /** Mặc, cởi, hay cầm món này. */
  onUse(id: ItemId): void;
  /** Gắn một món làm phụ bảo, hoặc gỡ ô đó ra nếu không nêu món nào. */
  onSide(slot: number, id?: TreasureId): void;
  /** Mở bảng linh thú. */
  onPet(): void;
}

export class KitPanel {
  private readonly events: KitEvents;
  private readonly panel = element('#kit');
  private readonly figure = element('#kit-figure');
  private readonly traits = element('#kit-traits');
  private readonly stats = element('#kit-stats');
  private readonly worn = element('#kit-worn');
  private readonly souls = element('#kit-souls');
  private readonly room = element('#kit-room');
  private readonly purse = element('#kit-purse');
  private readonly detail = element('#kit-detail');
  private spot: Spot = 'treasure';
  private look: ItemId | undefined;
  private shown = '';
  private posture = '';
  /** Phần khí huyết cao nhất từ lúc mở bảng, để biết là vừa bị đánh. */
  private share = 0;

  constructor(events: KitEvents) {
    this.events = events;
    this.purse.append(stoneIcon(), make('span'));
    element('#kit-close').addEventListener('click', () => this.toggle(false));
  }

  get open(): boolean {
    return !this.panel.hidden;
  }

  toggle(open = !this.open): void {
    this.panel.hidden = !open;
    this.shown = '';
    this.share = 0;
  }

  /** Bảng này che gần hết màn hình nên bị đánh là tự đóng, kẻo không thấy kẻ địch. */
  update(me: Cultivator): void {
    if (!this.open) return;
    const share = me.health / me.maxHealth;
    if (me.dead || share < this.share - 0.015) return this.toggle(false);
    this.share = Math.max(this.share, share);
    const { pet } = me;
    const key = JSON.stringify([this.spot, this.look, me.measures, me.bag, me.stones, me.stage.id, me.name, me.traits, me.outfit, me.treasure?.id, me.sides, me.settings, me.natal && [me.natal.id, natalLevel(me.natal)], me.flying, pet && [pet.kind, pet.level, pet.out]]);
    if (key === this.shown) return;
    this.shown = key;
    this.draw(me);
  }

  private draw(me: Cultivator): void {
    const native = nativeElement(me.root);
    if (native && ELEMENTS.some((e) => e.id === this.spot)) this.spot = native;
    this.look = this.pickLook(me);
    // Vẽ lại là mất nút đang chọn bằng bàn phím, nên trả con trỏ về đúng chỗ.
    const at = [...this.panel.querySelectorAll('button')].indexOf(document.activeElement as HTMLButtonElement);
    const now = me.measures;
    const swap = this.swapOf(me);
    const then = swap ? me.foresee(swap) : now;
    this.drawPerson(me);
    this.drawStats(me, now, then);
    this.drawCells(me, native);
    this.detail.replaceChildren(...this.describe(me, now, then));
    if (at >= 0) this.panel.querySelectorAll('button')[at]?.focus();
  }

  /** Những món trong túi đặt vừa ô đang xem. */
  private choices(me: Cultivator): ItemId[] {
    const { spot } = this;
    const side = sideOf(spot);
    const all: ItemId[] = side >= 0 ? TREASURES.map((t) => t.id).filter((id) => id !== me.treasure?.id && (me.sides.indexOf(id) === side || !me.sides.includes(id))) : spot === 'treasure' ? TREASURES.map((t) => t.id) : GEAR.filter((g) => g.slot === spot).map((g) => g.id);
    return all.filter((id) => me.bag[id]);
  }

  /** Món đang xem: món vừa chọn nếu còn đúng ô, không thì món đang dùng, không nữa thì món đầu tiên trong túi. */
  private pickLook(me: Cultivator): ItemId | undefined {
    const choices = this.choices(me);
    if (this.look && choices.includes(this.look)) return this.look;
    return this.usedIn(me) ?? choices[0];
  }

  private usedIn(me: Cultivator): ItemId | undefined {
    const side = sideOf(this.spot);
    return side >= 0 ? me.sides[side] : this.spot === 'treasure' ? me.treasure?.id : isSlot(this.spot) ? me.outfit[this.spot] : undefined;
  }

  /** Nút chính của ô đang xem sẽ đổi gì; đang xem món đang dùng thì không so. */
  private swapOf(me: Cultivator): Swap | undefined {
    const { spot, look } = this;
    if (spot === 'pet' || isSide(spot) || (look && look === this.usedIn(me))) return undefined;
    if (look && isTreasure(look)) return { treasure: look };
    if (look && isGear(look)) return me.outranks(gearById(look)!.grade) ? undefined : { gear: look };
    if (!me.treasure || !ELEMENTS.some((e) => e.id === spot)) return undefined;
    const { better, full } = readSocket(me, me.treasure.id, spot as ElementId);
    return better && !full ? { soul: better.id } : undefined;
  }

  private drawPerson(me: Cultivator): void {
    const posture = `${me.look} ${me.robe}`;
    if (posture !== this.posture) element('#kit-figure .stand').replaceChildren(standing(me));
    this.posture = posture;
    this.figure.querySelector('b')!.textContent = me.name;
    this.figure.querySelector('small')!.textContent = me.stage.name;
    this.purse.lastElementChild!.textContent = number(me.stones);
    this.traits.replaceChildren(...TRAITS.map(({ id, name }) => {
      const line = make('span', name);
      line.append(make('b', String(me.traits[id])));
      return line;
    }));
  }

  private drawStats(me: Cultivator, now: Measures, then: Measures): void {
    const lines = FIGURES.flatMap((figure) => {
      const value = make('dd', write(figure, now[figure.key]));
      const gap = gapOf(figure, now, then);
      if (gap) value.append(make('i', `${gap > 0 ? '▲' : '▼'}${number(Math.abs(gap), figure.digits)}`, gap > 0 ? 'up' : 'down'));
      return [make('dt', figure.name), value];
    });
    const { strikeElement } = me;
    const { name, beats } = strikeElement ? elementById(strikeElement) : { name: '', beats: undefined };
    const strike = beats ? `Đòn hệ ${name}, khắc hệ ${elementById(beats).name} (+${number(OVERCOME * 100)}%)${me.cycling ? '. Đủ năm hệ, Ngũ Hành Luân Chuyển' : ''}` : 'Đòn chưa mang hệ nào';
    this.stats.replaceChildren(...lines);
    element('#kit-strike').textContent = strike;
  }

  private drawCells(me: Cultivator, native: ElementId | undefined): void {
    const { treasure, pet, outfit } = me;
    this.worn.replaceChildren(
      this.cell('treasure', 'Chủ bảo', itemIcon(treasure?.id ?? GHOSTS.treasure), treasure && itemById(treasure.id).name),
      ...SIDE_SPOTS.map((spot, slot) => {
        const id = me.sides[slot];
        const cell = this.cell(spot, 'Phụ bảo', itemIcon(id ?? GHOSTS.side), id && itemById(id).name);
        cell.classList.toggle('weak', Boolean(id && !me.activeSides.includes(id)));
        cell.classList.toggle('shut', slot >= me.sideSlots);
        if (slot >= me.sideSlots) cell.title = `${SIDE_REALMS[slot]} mới mở`;
        return cell;
      }),
      ...GEAR_SLOTS.map(({ id, name }) => {
        const worn = outfit[id];
        const cell = this.cell(id, name, itemIcon(worn ?? GHOSTS[id]), worn && itemById(worn).name);
        cell.classList.toggle('relic', Boolean(worn && gearById(worn)!.boss));
        cell.classList.toggle('weak', Boolean(worn && me.outranks(gearById(worn)!.grade)));
        return cell;
      }),
      this.cell('pet', 'Linh thú', petIcon(pet ?? { kind: 'wolf', level: 1 }), pet && petDesign(pet.kind).name),
    );
    const souls = (treasure && me.settings[treasure.id]?.souls) ?? {};
    this.souls.replaceChildren(...ELEMENTS.filter((e) => !native || e.id === native).map(({ id, name }) => {
      const grade = souls[id];
      const cell = this.cell(id, grade ? `${name} ${grade}` : name, itemIcon(soulId(id, grade ?? 1)), grade && `cấp ${grade}`);
      const socket = treasure && readSocket(me, treasure.id, id);
      cell.classList.toggle('ready', Boolean(me.soulSlots && socket && !grade && socket.better && !socket.full));
      cell.classList.toggle('lead', Boolean(!native && socket?.lead));
      return cell;
    }));
    this.room.textContent = me.soulSlots ? `${Object.keys(souls).length}/${me.soulSlots} ổ` : 'Trúc Cơ mới khảm được';
  }

  private cell(spot: Spot, label: string, icon: HTMLElement, holds: string | false | 0 | undefined): HTMLButtonElement {
    const button = make('button', '', `cell${holds ? '' : ' void'}`);
    button.type = 'button';
    button.append(icon, make('span', label));
    button.title = holds || 'Còn trống';
    button.ariaLabel = `${label}: ${holds || 'còn trống'}`;
    button.ariaPressed = String(spot === this.spot);
    this.listen(button, () => {
      this.spot = spot;
      this.look = undefined;
    });
    return button;
  }

  /** Bấm bằng chuột thì trả bàn phím lại cho game. */
  private listen(button: HTMLButtonElement, run: () => void): void {
    button.addEventListener('click', (e) => {
      if (e.detail) button.blur();
      run();
    });
  }

  private act(label: string, run?: () => void, minor = false): HTMLButtonElement {
    const button = make('button', label, minor ? '' : 'main');
    button.type = 'button';
    button.disabled = !run;
    if (run) this.listen(button, run);
    return button;
  }

  private acts(...buttons: HTMLButtonElement[]): HTMLElement {
    const box = make('div', '', 'acts');
    box.append(...buttons);
    return box;
  }

  private describe(me: Cultivator, now: Measures, then: Measures): HTMLElement[] {
    const { spot, look } = this;
    if (spot === 'pet') return this.describePet(me);
    if (isSide(spot)) return this.describeSide(me, sideOf(spot), look);
    if (spot === 'treasure') return look && isTreasure(look) ? this.describeTreasure(me, look, now, then) : [make('h3', 'Chưa có pháp bảo'), make('p', 'Từ Trúc Cơ thì cầm pháp bảo mà bay, mà ra đòn riêng của nó, và khảm được thú hồn.')];
    if (isSlot(spot)) return look && isGear(look) ? this.describeGear(me, look, now, then) : [make('h3', `Chưa có ${GEAR_SLOTS.find((s) => s.id === spot)!.name.toLowerCase()}`), make('p', 'Các thành có bán, mỗi nơi vài món. Mỗi boss thì giữ một món thần khí, hạ nó là có.')];
    return this.describeSoul(me, spot, now, then);
  }

  /** Dòng cảnh giới cần có, đỏ lên khi chưa đủ. */
  private need(grade: 1 | 2 | 3, weak: boolean): HTMLElement {
    return make('p', `Cảnh giới cần có: ${GRADE_REALMS[grade]}`, weak ? 'need' : '');
  }

  private describeGear(me: Cultivator, id: GearId, now: Measures, then: Measures): HTMLElement[] {
    const gear = gearById(id)!;
    const { name } = GEAR_SLOTS.find((s) => s.id === gear.slot)!;
    const weak = me.outranks(gear.grade);
    const worn = me.outfit[gear.slot];
    const [on, off] = gear.slot === 'armour' ? ['Mặc vào', 'Cởi ra'] : ['Đeo vào', 'Tháo ra'];
    return [
      make('h3', itemById(id).name),
      this.need(gear.grade, weak),
      make('p', `Loại: ${name}${gear.boss ? ', thần khí' : ''}`),
      ...BONUSES.flatMap(([key, text]) => (gear[key] ? [make('p', `+ ${text}: ${number(gear[key] * 100)}%`, 'plus')] : [])),
      ...(gear.virtue ? [make('p', `Linh tính: ${VIRTUE_WORDS[gear.virtue]}`, 'virtue')] : []),
      make('p', `${loreOf(id)}.`, 'lore'),
      ...this.versus(now, then),
      this.spares(me, `${name} trong túi`),
      this.acts(weak ? this.act(`Cần ${GRADE_REALMS[gear.grade]}`) : this.act(worn === id ? off : worn ? 'Thay món này' : on, () => this.events.onUse(id))),
    ];
  }

  private describeTreasure(me: Cultivator, id: TreasureId, now: Measures, then: Measures): HTMLElement[] {
    const { grade, strike, natalStrike } = treasureById(id);
    const natal = me.natal?.id === id ? me.natal : undefined;
    const move = natal && me.stage.level >= CORE_LEVEL ? natalStrike : strike;
    const weak = me.outranked(id);
    const label = me.treasure?.id === id ? 'Đang cầm' : weak ? `Cần ${GRADE_REALMS[grade]}` : me.flying ? 'Đáp xuống mới đổi được' : me.sides.includes(id) ? 'Lên làm chủ bảo' : 'Cầm món này';
    return [
      make('h3', itemById(id).name),
      this.need(grade, weak),
      ...(natal ? [make('p', `Bản mệnh cấp ${natalLevel(natal)}`, 'virtue')] : []),
      make('p', `Đòn ${move.name} (phím 4)`, 'plus'),
      make('p', move.description),
      make('p', `Tốn ${move.mana} linh lực, hồi ${move.cooldown} giây.`),
      ...this.versus(now, then),
      this.spares(me, 'Pháp bảo trong túi'),
      this.acts(this.act(label, me.treasure?.id === id || weak || me.flying ? undefined : () => this.events.onUse(id))),
    ];
  }

  /** Phụ bảo không đổi chỉ số, nên chỉ kể lúc nào nó ra tay và tốn gì. */
  private describeSide(me: Cultivator, slot: number, look: ItemId | undefined): HTMLElement[] {
    const shut = slot >= me.sideSlots;
    if (!look || !isTreasure(look)) {
      return [
        make('h3', 'Ô phụ bảo'),
        ...(shut ? [make('p', `Cảnh giới cần có: ${SIDE_REALMS[slot]}`, 'need')] : []),
        make('p', 'Phụ bảo bay quanh người và tự ra tay theo việc bạn làm, không cần bấm phím. Trong túi chưa có món nào khác để gắn.'),
      ];
    }
    const { when, deed, mana, rest } = SIDE_RELICS[look];
    const { grade } = treasureById(look);
    const weak = me.outranked(look);
    const natal = me.sideNatal(look);
    const on = me.sides[slot] === look;
    return [
      make('h3', itemById(look).name),
      this.need(grade, weak),
      make('p', 'Khi làm phụ bảo:', 'plus'),
      make('p', `${when}: ${deed}`),
      make('p', mana ? `Mỗi lần tốn ${mana} linh lực${rest ? `, nghỉ ${rest} giây` : ''}. Linh lực dưới ${number(SIDE_FLOOR * 100)}% thì thôi ra tay.` : 'Không tốn linh lực.'),
      ...(natal ? [make('p', `Bản mệnh cấp ${natal}: mạnh gấp ${number(SIDE_NATAL[natal - 1], 2)}`, 'virtue')] : []),
      ...(me.settings[look] ? [make('p', 'Thú hồn khảm trong món phụ tạm không có tác dụng.')] : []),
      this.spares(me, 'Pháp bảo trong túi'),
      this.acts(
        shut || weak
          ? this.act(`Cần ${shut ? SIDE_REALMS[slot] : GRADE_REALMS[grade]}`)
          : this.act(on ? 'Gỡ ra' : me.sides[slot] ? 'Thay món này' : 'Gắn làm phụ bảo', () => this.events.onSide(slot, on ? undefined : look)),
      ),
    ];
  }

  private describePet({ pet }: Cultivator): HTMLElement[] {
    if (!pet) return [make('h3', 'Chưa nuôi linh thú'), make('p', 'Nghe nói có người bán thú non. Từ Luyện Khí là nuôi được, mỗi người một con.')];
    const { name, text } = petDesign(pet.kind);
    return [
      make('h3', name),
      make('p', `Bậc: ${PET_STAGES[pet.level - 1]} (${pet.level}/${PET_TOP})${pet.out ? '' : ', đang cất'}`),
      make('p', `Ngón riêng: ${text}`, 'plus'),
      this.acts(this.act('Cho ăn, gọi ra, cất đi', () => this.events.onPet())),
    ];
  }

  private describeSoul(me: Cultivator, id: ElementId, now: Measures, then: Measures): HTMLElement[] {
    const { name, boon } = elementById(id);
    const { treasure } = me;
    if (!me.soulSlots || !treasure) return [make('h3', `Thú hồn ${name}`), make('p', `Khảm vào pháp bảo thì thêm ${boon}.`), make('p', me.soulSlots ? 'Phải cầm một pháp bảo đã.' : 'Trúc Cơ mới khảm được.', 'need')];
    const { grade, better, full, leadable, note } = readSocket(me, treasure.id, id);
    return [
      make('h3', `Thú hồn ${name}${grade ? ` cấp ${grade}` : ''}`),
      make('p', note, grade ? 'plus' : ''),
      make('p', `Khảm trong ${itemById(treasure.id).name}. Mỗi pháp bảo có bộ thú hồn riêng, tháo ra không mất.`),
      ...this.versus(now, then, `Nếu khảm viên cấp ${better?.grade}:`),
      this.acts(
        ...(better ? [this.act(full ? 'Hết chỗ khảm' : `Khảm cấp ${better.grade}`, full ? undefined : () => this.events.onInlay(treasure.id, better.id))] : []),
        ...(leadable ? [this.act('Cho làm chủ', () => this.events.onLead(treasure.id, id), true)] : []),
        ...(grade ? [this.act('Tháo ra', () => this.events.onPry(treasure.id, id), true)] : []),
      ),
    ];
  }

  private versus(now: Measures, then: Measures, title = 'Nếu thay vào:'): HTMLElement[] {
    const changed = FIGURES.filter((f) => gapOf(f, now, then));
    if (!changed.length) return [];
    const box = make('div', '', 'versus');
    box.append(make('p', title), ...changed.map((figure) => {
      const line = make('div');
      line.append(make('span', figure.name), make('span', `${write(figure, now[figure.key])} → ${write(figure, then[figure.key])}`, then[figure.key] > now[figure.key] ? 'up' : 'down'));
      return line;
    }));
    return [box];
  }

  private spares(me: Cultivator, title: string): HTMLElement {
    const box = make('div', '', 'spares');
    const row = make('div');
    const used = this.usedIn(me);
    row.append(...this.choices(me).map((id) => {
      const weak = isGear(id) ? me.outranks(gearById(id)!.grade) : isTreasure(id) && me.outranked(id);
      const button = make('button', '', `${id === used ? 'on' : ''} ${weak ? 'weak' : ''}`);
      button.type = 'button';
      button.append(itemIcon(id));
      button.title = itemById(id).name;
      button.ariaLabel = `${itemById(id).name}${id === used ? ', đang dùng' : ''}`;
      button.ariaPressed = String(id === this.look);
      this.listen(button, () => (this.look = id));
      return button;
    }));
    box.append(make('p', title), row);
    return box;
  }
}
