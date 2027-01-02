/**
 * Tông môn do người chơi lập: nhà cửa, đệ tử, kho, và năm tháng trôi qua thì chuyện gì xảy ra.
 * Nó sống lâu hơn người lập ra nó: nhân vật chết thì tông môn để lại cho đời sau (`bequeath`, `inheritSect`).
 * Chức vị, cống hiến và chiến tranh thì dùng chung với các tông môn khác, ở `sects.ts`.
 */
import type { GateKind } from './breakthrough.ts';
import { realmOf, STAGES, stageById } from './cultivation.ts';
import type { Cultivator } from './cultivator.ts';
import { itemById, type ItemId } from './items.ts';
import type { Perks } from './perks.ts';
import { techniqueById } from './techniques.ts';

/** Mã màu áo của đệ tử, cũng là các màu lúc tạo nhân vật (`ROBES` trong `src/render/people.ts`). */
export const OWN_ROBES = ['blue', 'green', 'red', 'purple', 'white', 'black'] as const;

export type HallId = 'alchemy' | 'library' | 'arena' | 'array';
/** Lập tông thì dựng lại đại điện trước; bốn nơi còn lại xây sau, mỗi nơi thêm chỗ cho một đệ tử. */
export const FOUND_PRICE = 500;
export const HALLS: { id: HallId; name: string; price: number; text: string }[] = [
  { id: 'alchemy', name: 'Đan phòng', price: 300, text: 'hai năm luyện được một viên đan vào kho; vùng vàng khi bạn luyện đan rộng thêm 25%' },
  { id: 'library', name: 'Tàng kinh các', price: 350, text: 'cất được công pháp bạn đang giữ cho đời sau; đệ tử tu nhanh hơn 25%; linh lực tối đa của bạn +8%' },
  { id: 'arena', name: 'Luyện võ trường', price: 300, text: 'đệ tử đi săn ít bị thương hơn một nửa, ra trận đánh mạnh hơn; nhát chém của bạn +5%' },
  { id: 'array', name: 'Hộ sơn đại trận', price: 600, text: 'lúc bị tấn công thì trụ trận bền gấp đôi; kẻ phản đồ không lấy được gì trong kho' },
];
export const hallById = (id: string) => HALLS.find((h) => h.id === id);
/** Tông môn không còn ai thì phải sửa sang lại mới gọi được người về. */
export const REVIVE_PRICE = 200;

export type Task = 'rest' | 'gather' | 'hunt' | 'vein';
export const TASKS: { id: Task; name: string; years: number; text: string }[] = [
  { id: 'rest', name: 'Ở nhà tu luyện', years: 0, text: 'tu nhanh hơn 60%' },
  { id: 'gather', name: 'Hái thuốc', years: 2, text: '2 năm về một lần, mang linh thảo' },
  { id: 'hunt', name: 'Săn yêu thú', years: 3, text: '3 năm về một lần, mang yêu đan, da thú và linh thạch; có thể bị thương, hiếm khi mất mạng' },
  { id: 'vein', name: 'Giữ linh mạch', years: 3, text: '3 năm về một lần, mang nhiều linh thạch; tà tu càng mạnh thì càng nguy' },
];
export const taskById = (id: Task) => TASKS.find((t) => t.id === id)!;

export interface Disciple {
  id: number;
  name: string;
  /** Kiểu người, tra ở `src/render/people.ts`; màu áo theo tông môn. */
  look: string;
  /** Tư chất từ 1 tới 5. */
  talent: number;
  age: number;
  /** Thứ tự trong STAGES. */
  rank: number;
  /** Phần tu vi đã tích trong tầng này, từ 0 tới 1. */
  progress: number;
  /** Lòng trung thành, từ 0 tới 100; thấp quá thì phản. */
  loyalty: number;
  task: Task;
  /** Năm bắt đầu việc đang làm, và năm lành vết thương. */
  since: number;
  hurt: number;
  /** Năm gần nhất được chưởng môn chỉ điểm. */
  taught: number;
  /** Đang giữ một viên Phá Chướng Đan cho lần gặp cửa ải tới. */
  aided: boolean;
}

export interface OwnSect {
  name: string;
  robe: string;
  founded: number;
  /** Người lập ra; tượng giữa sân mang dáng người này. */
  founder: { name: string; look: string; robe: string; stage: string };
  /** Các đời chưởng môn đã mất, cũ trước mới sau. */
  lineage: { name: string; stage: string }[];
  halls: Partial<Record<HallId, number>>;
  /** Linh thạch và đồ trong kho. */
  stones: number;
  goods: Partial<Record<ItemId, number>>;
  /** Mã công pháp cất trong tàng kinh các. */
  manuals: string[];
  disciples: Disciple[];
  /** Mã cho người vào sau. */
  next: number;
  /** Người đang đứng chờ ngoài sơn môn. */
  applicant: Disciple | null;
  applyAt: number;
  /** Kẻ phản môn, sau này gặp lại ở phe địch. */
  traitors: { name: string; look: string; rank: number }[];
  log: { year: number; text: string }[];
}

/** Một chuyện vừa xảy ra; loud là đáng báo ngay, còn lại chỉ ghi vào sổ. */
export interface SectNews {
  text: string;
  loud: boolean;
}

const MOST_LOG = 8;
const MOST_TRAITORS = 3;
const MOST_LINEAGE = 8;
const LEAST_ROOM = 4;
/** Cứ chừng này năm lại có người xin vào, nếu còn chỗ. */
const APPLY_EVERY = [2, 3] as const;
/** Mỗi tầng mất chừng này năm với người tư chất thường, theo cảnh giới. */
const TIER_YEARS = [2.4, 6, 13, 30];
const TALENT_PACE = [0.55, 0.75, 1, 1.35, 1.8];
const ODDS: Record<GateKind, number> = { minor: 0.7, major: 0.5, core: 0.35, soul: 0.15 };
const AID = 0.25;
/** Mỗi người mỗi năm ăn lương chừng này linh thạch. */
export const WAGE = 3;
const BETRAY_BELOW = 25;
const START_LOYALTY = 60;
const FEAR = 20;
/** Đệ tử gục khi đánh cạnh người chơi thì chừng này phần là mất hẳn. */
export const SLAIN_SHARE = 0.25;
export const TEACH = { progress: 0.35, loyalty: 8 };
/** Thưởng đan: thêm bao nhiêu trung thành, và tác dụng. */
export const REWARDS: Partial<Record<ItemId, { loyalty: number; text: string }>> = {
  'mend-pill': { loyalty: 5, text: 'lành ngay vết thương' },
  'qi-pill': { loyalty: 8, text: 'tu vi thêm nửa tầng' },
  'gate-pill': { loyalty: 12, text: 'dễ qua cửa ải tới hơn' },
};
/** Giữa hai đời nhân vật là chừng này năm. */
export const INTERREGNUM = 20;

const FAMILIES = ['Tần', 'Ôn', 'Viên', 'Sầm', 'Lưu', 'Giang', 'Hồng', 'Thường', 'Dư', 'Kiều'];
const CAST = [
  { look: 'novice', names: ['A Sinh', 'Nhất Minh', 'Thạch Đầu', 'Văn Khôi', 'Tiểu Phong', 'Hạo Nhiên', 'Chí Viễn', 'Bảo Lâm'] },
  { look: 'acolyte', names: ['Tiểu Vy', 'Ngân Hạnh', 'Thanh Hà', 'Thục Anh', 'Mẫn Nhi', 'Uyển Đình', 'Tú Cầu', 'Hoàng Oanh'] },
  { look: 'swordling', names: ['Trường Thanh', 'Kiếm Bình', 'Đại Hổ', 'Tử Kỳ', 'Quảng Lực', 'Bất Phàm', 'Thiên Hữu', 'Nhật Tân'] },
];

const pick = <T>(list: readonly T[], roll: number): T => list[Math.min(list.length - 1, Math.floor(roll * list.length))];
const clamp = (v: number, low: number, high: number) => Math.max(low, Math.min(high, v));

export const roomIn = (own: OwnSect): number => LEAST_ROOM + Object.keys(own.halls).length;
export const ownPerks = ({ halls }: OwnSect): Perks => ({ brew: halls.alchemy === undefined ? 0 : 0.25, slash: halls.arena === undefined ? 0 : 0.05, mana: halls.library === undefined ? 0 : 0.08 });
/** Người đứng ra lo liệu khi tông môn không có chưởng môn: đệ tử mạnh nhất. */
export const stewardOf = (own: OwnSect): Disciple | undefined => own.disciples.reduce<Disciple | undefined>((a, b) => (!a || b.rank > a.rank ? b : a), undefined);
export const tierName = (rank: number): string => STAGES[rank].name.replace(/ \(.*/, '');

/** Một người mới tới xin vào. roll là số may rủi theo mã số muối. */
function newcomer(own: OwnSect, year: number, roll: (salt: number) => number): Disciple {
  const id = own.next++;
  const { look, names } = pick(CAST, roll(1));
  const taken = new Set([...own.disciples, ...own.traitors].map((d) => d.name));
  let name = '';
  for (let salt = 10; !name || (taken.has(name) && salt < 60); salt += 2) name = `${pick(FAMILIES, roll(salt))} ${pick(names, roll(salt + 1))}`;
  return {
    id, name, look,
    // Người giỏi thì hiếm.
    talent: 1 + Math.floor(roll(2) ** 1.7 * 5),
    age: 15 + Math.floor(roll(3) * 8),
    rank: 1 + Math.floor(roll(4) * 3),
    progress: 0, loyalty: START_LOYALTY, task: 'rest', since: year, hurt: -1, taught: -1, aided: false,
  };
}

/** Dựng lại sơn môn. Hai người đầu tiên theo vào ngay lúc đó. */
export function foundSect(me: Cultivator, name: string, robe: string, year: number, roll: (salt: number) => number): OwnSect {
  const own: OwnSect = {
    name, robe, founded: year, founder: { name: me.name, look: me.look, robe: me.robe, stage: me.summit.id }, lineage: [],
    halls: {}, stones: 60, goods: {}, manuals: [], disciples: [], next: 0, applicant: null, applyAt: year + APPLY_EVERY[0], traitors: [], log: [],
  };
  for (let i = 0; i < 2; i++) own.disciples.push(newcomer(own, year, (salt) => roll(100 + i * 70 + salt)));
  note(own, year, `${me.name} dựng lại sơn môn, đặt tên là ${name}`);
  return own;
}

/** Sơn môn đã vắng nay có người gọi về. */
export function reopen(own: OwnSect, by: string, year: number, roll: (salt: number) => number): void {
  for (let i = 0; i < 2; i++) own.disciples.push(newcomer(own, year, (salt) => roll(100 + i * 70 + salt)));
  own.applyAt = year + APPLY_EVERY[0];
  note(own, year, `${by} quét dọn sơn môn, gọi người về`);
}

/** Chưởng môn vừa giết người trong nhà: ai cũng sợ. */
export function unsettle(own: OwnSect): void {
  for (const one of own.disciples) one.loyalty = clamp(one.loyalty - FEAR, 0, 100);
}

/** Tên tông môn người chơi đặt: bỏ khoảng trắng thừa, dài từ 2 tới 24 chữ; không hợp thì undefined. */
export function readSectName(text: string): string | undefined {
  const name = text.normalize('NFC').replace(/\s+/g, ' ').trim();
  return name.length >= 2 && name.length <= 24 && /^[\p{L}\p{N} '.-]+$/u.test(name) ? name : undefined;
}

function note(own: OwnSect, year: number, text: string): void {
  own.log.unshift({ year, text });
  own.log.length = Math.min(own.log.length, MOST_LOG);
}

const store = (own: OwnSect, item: ItemId, count = 1) => (own.goods[item] = (own.goods[item] ?? 0) + count);

/**
 * Một năm của tông môn. led: có chưởng môn là người chơi; menace là thế lực phe tà tu.
 * roll cho số trong [0, 1) theo mã số muối, cố định theo nhân vật và năm.
 */
export function endure(own: OwnSect, year: number, led: boolean, menace: number, roll: (salt: number) => number): SectNews[] {
  const news: SectNews[] = [];
  const tell = (text: string, loud = false) => {
    news.push({ text, loud });
    note(own, year, text);
  };
  const paid = own.disciples.length > 0 && own.stones >= own.disciples.length * WAGE;
  for (const one of [...own.disciples]) {
    const luck = (salt: number) => roll(1000 + one.id * 40 + salt);
    one.age++;
    if (one.age >= STAGES[one.rank].lifespan) {
      remove(own, one);
      tell(`${one.name} toạ hoá, thọ ${one.age} tuổi`, true);
      continue;
    }
    // Lương bổng, và lòng người.
    if (own.stones >= WAGE) own.stones -= WAGE;
    else one.loyalty -= 6;
    one.loyalty = clamp(one.loyalty + (led ? 1 : -0.5), 0, 100);
    if (one.loyalty < BETRAY_BELOW && luck(1) < 0.3) {
      betray(own, one);
      tell(`${one.name} phản môn, trốn sang Hắc Uyên Giáo${own.halls.array === undefined ? ', cuỗm theo một phần linh thạch trong kho' : ''}`, true);
      continue;
    }
    if (one.hurt >= year) {
      one.since = year;
      continue;
    }
    if (one.task !== 'rest' && year - one.since >= taskById(one.task).years) {
      one.since = year;
      const lost = finishTask(own, one, year, menace, luck, tell);
      if (lost) continue;
    }
    grow(own, one, year, led, luck, tell);
  }
  // Báo đúng một lần, khi vừa xuống dưới mức lương của năm tới.
  if (led && paid && own.stones < own.disciples.length * WAGE) tell('Kho sắp cạn, sang năm không đủ trả lương đệ tử', true);
  if (own.halls.alchemy !== undefined && (year - own.halls.alchemy) % 2 === 0) {
    const item = pick<ItemId>(['mend-pill', 'mend-pill', 'mana-pill', 'qi-pill', 'sense-pill', 'gate-pill'], roll(5));
    store(own, item);
    tell(`Đan phòng luyện được một viên ${itemById(item).name}`);
  }
  if (!own.applicant && year >= own.applyAt && own.disciples.length < roomIn(own)) {
    const one = newcomer(own, year, (salt) => roll(200 + salt));
    own.applyAt = year + APPLY_EVERY[0] + Math.floor(roll(6) * APPLY_EVERY[1]);
    if (led) {
      own.applicant = one;
      tell(`${one.name} quỳ trước sơn môn xin nhập môn`, true);
    } else {
      own.disciples.push(one);
      // Không ai cắt đặt thì mỗi người tự chọn lấy một việc.
      one.task = pick(TASKS, roll(7)).id;
      tell(`${one.name} nhập môn`);
    }
  }
  return news;
}

function remove(own: OwnSect, one: Disciple): void {
  own.disciples = own.disciples.filter((d) => d !== one);
}

function betray(own: OwnSect, one: Disciple): void {
  remove(own, one);
  if (own.halls.array === undefined) own.stones = Math.round(own.stones * 0.8);
  own.traitors.unshift({ name: one.name, look: one.look, rank: one.rank });
  own.traitors.length = Math.min(own.traitors.length, MOST_TRAITORS);
}

/** Đi làm việc về. Trả về true nếu người đó không về nữa. */
function finishTask(own: OwnSect, one: Disciple, year: number, menace: number, luck: (salt: number) => number, tell: (text: string, loud?: boolean) => void): boolean {
  const realm = realmOf(STAGES[one.rank]);
  if (one.task === 'gather') {
    const item = pick<ItemId>(realm ? ['qi-flower', 'night-flower', 'night-flower', 'ice-lotus'] : ['blood-herb', 'blood-herb', 'qi-flower', 'night-flower'], luck(2));
    const count = item === 'ice-lotus' ? 1 : 3 + Math.floor(luck(3) * 3);
    store(own, item, count);
    tell(`${one.name} hái về ${count} ${itemById(item).name}`);
    return false;
  }
  const guarded = own.halls.arena === undefined ? 1 : 0.5;
  const risk = (one.task === 'vein' ? 0.08 + menace / 500 : 0.14) * guarded;
  const roll = luck(4);
  if (roll < risk * 0.16) {
    remove(own, one);
    tell(`${one.name} đi ${one.task === 'vein' ? 'giữ linh mạch' : 'săn yêu thú'} rồi không về nữa`, true);
    return true;
  }
  if (roll < risk) {
    one.hurt = year + 1;
    one.loyalty = clamp(one.loyalty - 5, 0, 100);
    tell(`${one.name} bị thương, về tay không`);
    return false;
  }
  const stones = Math.round((one.task === 'vein' ? 45 : 18) * (1 + realm * 0.8) * (0.8 + luck(5) * 0.4));
  own.stones += stones;
  if (one.task === 'hunt') {
    store(own, 'pelt', 1 + Math.floor(luck(6) * 2));
    store(own, realm && luck(7) < 0.5 ? 'core-high' : 'core-low');
  }
  tell(`${one.name} mang về ${stones} linh thạch${one.task === 'hunt' ? ', yêu đan và da thú' : ''}`);
  return false;
}

/** Tu luyện một năm, gặp cửa ải thì thử phá. */
function grow(own: OwnSect, one: Disciple, year: number, led: boolean, luck: (salt: number) => number, tell: (text: string, loud?: boolean) => void): void {
  const stage = STAGES[one.rank];
  if (one.rank >= STAGES.length - 1) return;
  one.progress += (TALENT_PACE[one.talent - 1] * (one.task === 'rest' ? 1.6 : 1) * (own.halls.library === undefined ? 1 : 1.25) * (led ? 1 : 0.85)) / TIER_YEARS[Math.max(0, realmOf(stage))];
  if (one.progress < 1) return;
  one.progress = 0;
  if (stage.gate) {
    const aid = one.aided ? AID : 0;
    one.aided = false;
    if (luck(8) >= ODDS[stage.gate] + aid) {
      one.progress = 0.3;
      one.hurt = year;
      if (stage.gate !== 'minor') tell(`${one.name} đột phá hỏng, phải nằm dưỡng thương`);
      return;
    }
  }
  one.rank++;
  const next = STAGES[one.rank];
  if (next.tier === 1) tell(`${one.name} đã lên ${tierName(one.rank).replace(/ tầng.*/, '')}!`, true);
}

// ——— Việc của chưởng môn ———

export function admit(own: OwnSect, year: number): Disciple | undefined {
  const one = own.applicant;
  if (!one || own.disciples.length >= roomIn(own)) return undefined;
  own.applicant = null;
  one.since = year;
  own.disciples.push(one);
  note(own, year, `${one.name} nhập môn`);
  return one;
}

export function turnAway(own: OwnSect): void {
  own.applicant = null;
}

export function expel(own: OwnSect, id: number, year: number): void {
  const one = own.disciples.find((d) => d.id === id);
  if (!one) return;
  remove(own, one);
  note(own, year, `${one.name} bị trục xuất khỏi sư môn`);
}

export function assign(one: Disciple, task: Task, year: number): void {
  if (one.task === task) return;
  one.task = task;
  one.since = year;
}

export type TeachFailure = 'taught' | 'stronger' | 'hurt';
export const teachBlock = (one: Disciple, mine: number, year: number): TeachFailure | undefined => (one.taught >= year ? 'taught' : one.rank >= mine ? 'stronger' : one.hurt >= year ? 'hurt' : undefined);

/** Chỉ điểm: mỗi người mỗi năm một lần, chỉ dạy được người thấp hơn mình. */
export function teach(one: Disciple, mine: number, year: number): boolean {
  if (teachBlock(one, mine, year)) return false;
  one.taught = year;
  one.progress = Math.min(0.99, one.progress + TEACH.progress);
  one.loyalty = clamp(one.loyalty + TEACH.loyalty, 0, 100);
  return true;
}

/** Thưởng một viên đan lấy từ túi của mình. */
export function reward(me: Cultivator, one: Disciple, item: ItemId): boolean {
  const gift = REWARDS[item];
  if (!gift || !me.bag[item] || me.dead) return false;
  me.discard(item, 1);
  one.loyalty = clamp(one.loyalty + gift.loyalty, 0, 100);
  if (item === 'mend-pill') one.hurt = -1;
  else if (item === 'qi-pill') one.progress = Math.min(0.99, one.progress + 0.5);
  else one.aided = true;
  return true;
}

export type BuildFailure = 'built' | 'poor';
export const buildBlock = (me: Cultivator, own: OwnSect, id: HallId): BuildFailure | undefined => (own.halls[id] !== undefined ? 'built' : me.stones < hallById(id)!.price ? 'poor' : undefined);

export function build(me: Cultivator, own: OwnSect, id: HallId, year: number): boolean {
  if (me.dead || buildBlock(me, own, id)) return false;
  me.stones -= hallById(id)!.price;
  own.halls[id] = year;
  note(own, year, `${hallById(id)!.name} dựng xong`);
  return true;
}

/** Mỗi lần chưởng môn bỏ thêm vào kho thì bỏ chừng này linh thạch, không đủ thì bỏ hết túi. */
export const FUND = 50;
export function fund(me: Cultivator, own: OwnSect): number {
  const stones = Math.min(FUND, me.stones);
  me.stones -= stones;
  own.stones += stones;
  return stones;
}

/** Lấy hết đồ và linh thạch trong kho. */
export function collectStores(me: Cultivator, own: OwnSect): { stones: number; items: [ItemId, number][] } {
  const items = Object.entries(own.goods) as [ItemId, number][];
  // Chừa lại tiền lương của đệ tử trong mấy năm tới.
  const stones = Math.max(0, own.stones - reserveOf(own));
  me.stones += stones;
  own.stones -= stones;
  for (const [id, count] of items) me.take(id, count);
  own.goods = {};
  return { stones, items };
}
export const reserveOf = (own: OwnSect): number => own.disciples.length * WAGE * 5;

/** Chép các bộ công pháp đang giữ vào tàng kinh các; trả về số bộ mới. */
export function shelve(me: Cultivator, own: OwnSect): number {
  if (own.halls.library === undefined) return 0;
  const fresh = me.techniques.map((t) => t.id).filter((id) => !own.manuals.includes(id));
  own.manuals.push(...fresh);
  return fresh.length;
}

/** Bị đánh thua thì mất gì: kho vơi đi, người bị thương, có khi mất một người. Thắng mà không có chưởng môn thì cũng có người bị thương. */
export function ravage(own: OwnSect, won: boolean, year: number, roll: (salt: number) => number): void {
  if (!won) own.stones = Math.round(own.stones * 0.6);
  for (const one of [...own.disciples]) {
    const luck = roll(700 + one.id);
    if (!won && luck < 0.12 && own.disciples.length > 1) {
      remove(own, one);
      note(own, year, `${one.name} ngã xuống khi giữ sơn môn`);
    } else if (luck < (won ? 0.2 : 0.5)) one.hurt = year + 1;
  }
}

/** Một đệ tử gục xuống khi đánh cạnh người chơi: phần lớn được khiêng về dưỡng thương, số ít thì mất hẳn. roll là số may rủi trong [0, 1). */
export function struck(own: OwnSect, id: number, year: number, roll: number): { name: string; died: boolean } | undefined {
  const one = own.disciples.find((d) => d.id === id);
  if (!one) return undefined;
  const died = roll < SLAIN_SHARE;
  if (died) remove(own, one);
  else one.hurt = Math.max(one.hurt, year + 1);
  note(own, year, died ? `${one.name} tử trận` : `${one.name} trọng thương, được khiêng về`);
  return { name: one.name, died };
}

// ——— Truyền đời ———

/** Nhân vật chết hoặc bỏ đi: tông môn để lại cho đời sau. led là người này đang làm chưởng môn. */
export function bequeath(own: OwnSect, me: Cultivator, led: boolean): OwnSect {
  const left = structuredClone(own);
  if (!led) return left;
  const stage = me.summit.id;
  if (left.founder.name === me.name && !left.lineage.length) left.founder.stage = stage;
  left.lineage.push({ name: me.name, stage });
  left.lineage.splice(0, left.lineage.length - MOST_LINEAGE);
  return left;
}

/** Hai mươi năm không có chưởng môn trôi qua, năm của thế gian tính lại từ 0. from là năm cuối của đời trước. */
export function inheritSect(left: OwnSect, from: number, menace: number, roll: (year: number, salt: number) => number): OwnSect {
  const own = structuredClone(left);
  const back = (year: number) => year - from - INTERREGNUM;
  own.founded = back(own.founded);
  own.applyAt = back(own.applyAt);
  own.applicant = null;
  for (const id of Object.keys(own.halls) as HallId[]) own.halls[id] = back(own.halls[id]!);
  for (const one of own.disciples) Object.assign(one, { since: back(one.since), hurt: back(one.hurt), taught: back(one.taught) });
  own.log = own.log.map((l) => ({ ...l, year: back(l.year) }));
  for (let year = 1 - INTERREGNUM; year <= 0; year++) endure(own, year, false, menace, (salt) => roll(year, salt));
  return own;
}

const isNumber = (v: unknown): v is number => Number.isFinite(v);
const isStage = (id: unknown) => typeof id === 'string' && Boolean(stageById(id));

function isDisciple(d: Disciple | null | undefined): boolean {
  if (!d || typeof d.name !== 'string' || typeof d.look !== 'string' || typeof d.aided !== 'boolean') return false;
  return [d.id, d.age, d.progress, d.loyalty, d.since, d.hurt, d.taught].every(isNumber) && d.rank in STAGES && d.talent >= 1 && d.talent <= 5 && TASKS.some((t) => t.id === d.task);
}

/** Tông môn đọc từ bản lưu, hoặc từ chỗ cất giữa hai đời, có lành lặn không. */
export function isOwnSect(own: OwnSect | null | undefined): boolean {
  if (!own || typeof own.name !== 'string' || !OWN_ROBES.some((id) => id === own.robe)) return false;
  if (![own.founded, own.stones, own.next, own.applyAt].every(isNumber) || typeof own.founder?.name !== 'string' || !isStage(own.founder.stage)) return false;
  if (!Array.isArray(own.disciples) || !own.disciples.every(isDisciple) || (own.applicant !== null && !isDisciple(own.applicant))) return false;
  if (!own.halls || !Object.entries(own.halls).every(([id, year]) => hallById(id) && isNumber(year))) return false;
  if (!own.goods || !Object.entries(own.goods).every(([id, count]) => itemById(id) && isNumber(count))) return false;
  if (![own.lineage, own.traitors, own.log, own.manuals].every(Array.isArray)) return false;
  own.manuals.forEach(techniqueById);
  return own.lineage.every((l) => typeof l.name === 'string' && isStage(l.stage)) && own.traitors.every((t) => typeof t.name === 'string' && t.rank in STAGES) && own.log.every((l) => isNumber(l.year) && typeof l.text === 'string');
}
