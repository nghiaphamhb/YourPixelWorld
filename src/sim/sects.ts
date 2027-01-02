/**
 * Tông môn: ai nhận đệ tử, chức vị và cống hiến, việc tông môn giao, kho công đức, và thế lực các phe lên xuống từng năm.
 * Mọi may rủi tính từ mã nhân vật và năm, nên tải lại trang không đổi được.
 * Trận đại chiến đánh ra sao ở `battle.ts`, việc tông môn ở `duties.ts`, tông môn do người chơi lập ở `ownSect.ts`.
 */
import { hash2 } from '../world/noise.ts';
import { STAGES, stageById } from './cultivation.ts';
import type { Cultivator } from './cultivator.ts';
import { HERBS } from './herbs.ts';
import { itemById, type HerbId, type ItemId } from './items.ts';
import { endure, FOUND_PRICE, foundSect, isOwnSect, ownPerks, ravage, reopen, REVIVE_PRICE, stewardOf, struck, unsettle, type OwnSect, type SectNews } from './ownSect.ts';
import { NO_PERKS, type Perks } from './perks.ts';
import { techniqueById } from './techniques.ts';

/** Ba tông môn nhận đệ tử, và tông môn do người chơi lập. Mã cũng là mã địa danh, trừ 'own'. */
export type SectId = 'van-an-tong' | 'thai-hu-kiem-phai' | 'han-nguyet-cung' | 'own';
/** Phe tà tu, không ai vào được. */
export const FOE = 'hac-uyen-giao';
export type FactionId = SectId | typeof FOE;
/** Sơn môn đổ nát, nơi người chơi dựng tông môn của mình. */
export const OWN_SITE = 'di-chi-lac-ha';
export const siteOf = (id: FactionId): string => (id === 'own' ? OWN_SITE : id);

export interface SectDesign {
  id: Exclude<SectId, 'own'>;
  name: string;
  /** Tên gọi ngắn trong câu chữ. */
  short: string;
  /** Người quyết định cho vào, có tên trong `folk.ts`. */
  master: string;
  creed: string;
  /** Bậc thấp nhất được xin vào, và bài thử. */
  needs: string;
  test: 'herbs' | 'spar' | 'sit';
  trial: string;
  perk: keyof Perks;
  /** Phần thêm theo chức vị. */
  amounts: readonly [number, number, number, number];
  perkText: string;
  /** Bộ công pháp được chép bằng cống hiến. */
  manual?: string;
  /** Giá đan ở kho công đức nhân với số này. */
  pills: number;
  /** Thế lực lúc thường, từ 0 tới 100. */
  base: number;
}

/** Số cây linh thảo Vân Ẩn Tông đòi, loại nào cũng được; và số giây phải ngồi yên trong sân tuyết Hàn Nguyệt Cung. */
export const ENTRY_HERBS = 5;
export const ENTRY_SIT = 40;

export const SECTS: SectDesign[] = [
  {
    id: 'van-an-tong', name: 'Vân Ẩn Tông', short: 'Vân Ẩn', master: 'Vân Hạc chân nhân', needs: 'luyen-khi-1', test: 'herbs',
    creed: 'Linh căn tốt hay kém cũng nhận, miễn là chịu khó. Trong tông ai cũng biết luyện đan.',
    trial: `nộp ${ENTRY_HERBS} cây linh thảo, loại nào cũng được`,
    perk: 'brew', amounts: [0, 0.2, 0.3, 0.4], perkText: 'vùng vàng lúc luyện đan rộng thêm',
    pills: 0.7, base: 50,
  },
  {
    id: 'thai-hu-kiem-phai', name: 'Thái Hư Kiếm Phái', short: 'Thái Hư', master: 'Nghiêm Trường Phong', needs: 'luyen-khi-7', test: 'spar',
    creed: 'Chỉ nhìn kiếm, không nhìn linh căn. Kiếm không biết nói dối.',
    trial: 'luận bàn thắng một đệ tử trong phái',
    perk: 'slash', amounts: [0, 0.04, 0.06, 0.08], perkText: 'nhát chém mạnh thêm',
    manual: 'thai-hu', pills: 1, base: 62,
  },
  {
    id: 'han-nguyet-cung', name: 'Hàn Nguyệt Cung', short: 'Hàn Nguyệt', master: 'Tuyết Vi cung chủ', needs: 'truc-co-1', test: 'sit',
    creed: 'Tâm phải lạnh hơn tuyết. Chịu được gió ở đây thì mới nói chuyện tu hành.',
    trial: `ngồi thiền liền ${ENTRY_SIT} giây trong cung, không đứng dậy`,
    perk: 'mana', amounts: [0, 0.08, 0.12, 0.15], perkText: 'linh lực tối đa thêm',
    manual: 'han-nguyet', pills: 1, base: 56,
  },
];
export const sectById = (id: SectId): SectDesign | undefined => SECTS.find((s) => s.id === id);
export const sectOfMaster = (name: string): SectDesign | undefined => SECTS.find((s) => s.master === name);

/** Chức vị từ thấp tới cao: bậc tu vi và tổng cống hiến phải có. Chưởng môn chỉ có ở tông môn của mình. */
export const RANKS = [
  { name: 'Ngoại môn đệ tử', needs: 'luyen-khi-1', earned: 0 },
  { name: 'Nội môn đệ tử', needs: 'luyen-khi-7', earned: 50 },
  { name: 'Chân truyền đệ tử', needs: 'truc-co-1', earned: 140 },
  { name: 'Trưởng lão', needs: 'kim-dan-1', earned: 300 },
  { name: 'Chưởng môn', needs: 'kim-dan-1', earned: Infinity },
] as const;
export const LEADER = 4;
/** Từ chức này trở lên thì bỏ đi là phản môn. */
const SWORN = 1;
/** Từ chức này trở lên thì được phép ra ngoài khai tông lập phái. */
export const HONOURED = 2;

export type DutyKind = 'patrol' | 'escort' | 'vein';
export const DUTIES: readonly DutyKind[] = ['patrol', 'escort', 'vein'];
/** Cống hiến mỗi việc. Mỗi năm mỗi việc nhận được một lần. */
export const DUTY_MERIT: Record<DutyKind, number> = { patrol: 20, escort: 24, vein: 30 };
/** Xong một việc thì thế lực tông môn thêm chừng này, phe tà tu bớt chừng này. */
const DUTY_POWER = 1;

export interface Membership {
  sect: SectId;
  /** Thứ tự trong RANKS. */
  rank: number;
  /** Cống hiến còn để tiêu, và tổng đã lập từ lúc vào. */
  merit: number;
  earned: number;
  /** Năm vào, năm lĩnh bổng lộc gần nhất; đều theo đồng hồ thế gian (`Peers.clock`). */
  since: number;
  stipend: number;
  /** Đã góp vào kho bao nhiêu cống hiến trong năm nào. */
  given: { year: number; merit: number };
  /** Việc đã nhận trong năm nào; ghi ngay lúc nhận. */
  taken: { year: number; kinds: DutyKind[] };
  /** Đã mời trưởng lão canh cho lần đột phá cửa ải lớn sắp tới. */
  ward: boolean;
}

export type WarKind = 'defend' | 'assault';
export interface War {
  year: number;
  sect: SectId;
  kind: WarKind;
  /** Người chơi đã ra trận; tải lại trang giữa chừng thì tính là rút lui. */
  begun?: boolean;
}
export interface PastWar {
  year: number;
  sect: SectId;
  kind: WarKind;
  won: boolean;
  /** Người chơi có mặt. */
  fought: boolean;
}

/** Phần tông môn trong bản lưu. */
export interface SectsRecord {
  /** Năm đã tính tới. */
  year: number;
  powers: Record<FactionId, number>;
  /** Kho công đức đóng cửa tới năm nào. */
  closed: Partial<Record<SectId, number>>;
  /** Năm gần nhất xin vào mà hỏng. */
  failed: Partial<Record<SectId, number>>;
  /** Tông môn đang truy bắt người chơi vì phản môn, và còn mấy lượt người. */
  outrage: { sect: SectId; left: number } | null;
  member: Membership | null;
  /** Năm có đại chiến kế tiếp, và trận đang gọi người. */
  next: number;
  war: War | null;
  past: PastWar[];
  own: OwnSect | null;
}

const FIRST_WAR = [18, 6] as const;
const WAR_GAP = [26, 8] as const;
/** Người chơi được chờ tối đa chừng này năm; yếu hơn bậc này thì không ai gọi. */
export const WAR_PATIENCE = 3;
export const WAR_RANK = 4;
/** Vắng mặt khi tông môn gọi; rút lui giữa trận; đánh thắng. */
export const ABSENT_MERIT = 30;
const RETREAT_MERIT = 20;
export const WAR_MERIT = 80;
/** Thắng hay thua thì thế lực hai bên đổi chừng này, và thua thì kho đóng cửa mấy năm. */
const SWING = { won: [12, -14], lost: [-15, 9] } as const;
const CLOSED_YEARS = 8;
const LEAST_POWER = 12;
const FOE_BASE = 55;
const MOST_PAST = 6;

const STIPEND_YEARS = 10;
export const STIPENDS: { stones: number; item: ItemId }[] = [
  { stones: 20, item: 'mend-pill' }, { stones: 60, item: 'qi-pill' }, { stones: 160, item: 'gate-pill' }, { stones: 400, item: 'gate-pill' },
];

/** Góp đồ vào kho: cống hiến mỗi món, và nhiều nhất mỗi năm. */
export const GIFT_MERIT: Partial<Record<ItemId, number>> = { 'blood-herb': 0.5, 'qi-flower': 1, 'night-flower': 1.5, 'ice-lotus': 10, pelt: 0.5, 'core-low': 2, 'core-high': 8, 'core-top': 20 };
export const GIFT_MOST = 20;

/** Phản môn: bao nhiêu lượt người truy bắt, và đền bao nhiêu linh thạch thì xong chuyện. */
export const OUTRAGE_HUNTERS = 3;
export const PARDON_STONES = 300;

export type Ware = { kind: 'pill'; item: ItemId; merit: number; rank: number } | { kind: 'manual'; technique: string; merit: number; rank: number } | { kind: 'ward'; merit: number; rank: number };
const PILLS: { item: ItemId; merit: number; rank: number }[] = [
  { item: 'mend-pill', merit: 4, rank: 0 }, { item: 'mana-pill', merit: 6, rank: 0 }, { item: 'iron-pill', merit: 8, rank: 1 }, { item: 'sense-pill', merit: 8, rank: 1 },
  { item: 'gate-pill', merit: 20, rank: 1 }, { item: 'foundation-pill', merit: 45, rank: 1 }, { item: 'core-pill', merit: 110, rank: 2 },
];
export const MANUAL_MERIT = 120;
export const WARD_MERIT = 60;
/** Sách cất trong tàng kinh các của tông môn mình: đệ tử chép thì rẻ hơn, chưởng môn thì khỏi đổi gì. */
export const SHELF_MERIT = 30;

export type JoinFailure = 'member' | 'outlaw' | 'low' | 'herbs' | 'waiting' | 'dead';
export type PromoteFailure = 'top' | 'low' | 'merit';
/** Vì sao chưa dựng được sơn môn, chưa gọi được người về nơi đã vắng, chưa đòi được chức chưởng môn. */
export type FoundFailure = 'dead' | 'taken' | 'low' | 'poor';
export type ReclaimFailure = 'outsider' | 'rank' | 'low' | 'waiting';
/** Cảnh giới để tự lập tông, và để đứng đầu một tông môn đời trước để lại. */
export const FOUND_STAGE = 'kim-dan-1';
export const HEIR_STAGE = 'truc-co-1';

const seedOf = (hero: string) => [...hero].reduce((h, c) => (Math.imul(h, 37) + c.charCodeAt(0)) | 0, 5);
const clamp = (v: number, low: number, high: number) => Math.max(low, Math.min(high, v));
const at = (stage: string) => STAGES.indexOf(stageById(stage));
const rankIn = (me: Cultivator) => STAGES.indexOf(me.stage);

export const newSects = (own: OwnSect | null = null): SectsRecord => ({
  year: 0,
  powers: { 'van-an-tong': SECTS[0].base, 'thai-hu-kiem-phai': SECTS[1].base, 'han-nguyet-cung': SECTS[2].base, own: own ? 40 : 0, [FOE]: FOE_BASE },
  closed: {}, failed: {}, outrage: null, member: null, next: 0, war: null, past: [], own,
});

/** Chức vị cho thêm gì, tính từ phần đã lưu để lúc mở lại bản lưu còn đặt đúng linh lực. */
export function perksOf({ member, own }: Pick<SectsRecord, 'member' | 'own'>): Perks {
  if (!member) return NO_PERKS;
  if (member.sect === 'own') return own && member.rank >= SWORN ? ownPerks(own) : NO_PERKS;
  const { perk, amounts } = sectById(member.sect)!;
  return { ...NO_PERKS, [perk]: amounts[Math.min(member.rank, amounts.length - 1)] };
}

/** Một tin về tông môn: trận đánh nào vừa nổ ra hay xong mà người chơi không có mặt, và chuyện trong tông của mình. */
export type News = { kind: 'war'; war: War } | { kind: 'settled'; past: PastWar; absent: boolean } | { kind: 'own'; news: SectNews };

export class Sects {
  readonly record: SectsRecord;
  private readonly seed: number;

  constructor(hero: string, record: SectsRecord = newSects()) {
    this.seed = seedOf(hero);
    this.record = structuredClone(record);
    if (!this.record.next) this.record.next = this.record.year + FIRST_WAR[0] + Math.floor(this.roll(0, 1) * FIRST_WAR[1]);
  }

  /** Để lưu. */
  remembered(): SectsRecord {
    return structuredClone(this.record);
  }

  get member(): Membership | undefined {
    return this.record.member ?? undefined;
  }

  get own(): OwnSect | undefined {
    return this.record.own ?? undefined;
  }

  get perks(): Perks {
    return perksOf(this.record);
  }

  /** Người chơi đang đứng đầu tông môn của mình. */
  get leads(): boolean {
    const { member } = this.record;
    return member?.sect === 'own' && member.rank === LEADER;
  }

  nameOf(id: FactionId): string {
    return id === FOE ? 'Hắc Uyên Giáo' : id === 'own' ? (this.own?.name ?? 'Tông môn của bạn') : sectById(id)!.name;
  }

  power(id: FactionId): number {
    return this.record.powers[id];
  }

  /** Số người mỗi bên đưa ra trận, theo thế lực. */
  muster(id: FactionId): number {
    const power = this.power(id);
    return 6 + Number(power >= 45) + Number(power >= 65);
  }

  // ——— Vào, lên chức, rời đi ———

  joinBlock(me: Cultivator, id: SectId, year: number): JoinFailure | undefined {
    const { member, outrage, failed } = this.record;
    if (me.dead) return 'dead';
    if (member) return 'member';
    if (outrage) return 'outlaw';
    if (id === 'own') return undefined;
    const { needs, test } = sectById(id)!;
    if (rankIn(me) < at(needs)) return 'low';
    if ((failed[id] ?? -1) >= year) return 'waiting';
    return test === 'herbs' && herbsIn(me) < ENTRY_HERBS ? 'herbs' : undefined;
  }

  /** Thử mà hỏng: sang năm mới được thử lại. Gọi ngay lúc bắt đầu, kẻo tải lại trang thành cách thử lại. */
  tryEntry(id: SectId, year: number): void {
    this.record.failed[id] = year;
  }

  /** Nhận vào làm ngoại môn đệ tử. Vân Ẩn Tông thì lấy linh thảo ngay lúc này. */
  join(me: Cultivator, id: SectId, year: number, rank = 0): boolean {
    if (this.record.member || this.record.outrage || me.dead) return false;
    if (id !== 'own' && sectById(id)!.test === 'herbs' && !payHerbs(me)) return false;
    this.enrol(me, id, year, rank);
    return true;
  }

  private enrol(me: Cultivator, id: SectId, year: number, rank: number): void {
    delete this.record.failed[id];
    this.record.member = { sect: id, rank, merit: 0, earned: 0, since: year, stipend: year, given: { year, merit: 0 }, taken: { year, kinds: [] }, ward: false };
    this.refresh(me);
  }

  promoteBlock(me: Cultivator): PromoteFailure | undefined {
    const { member } = this.record;
    if (!member || member.rank >= LEADER - 1) return 'top';
    const { needs, earned } = RANKS[member.rank + 1];
    return rankIn(me) < at(needs) ? 'low' : member.earned < earned ? 'merit' : undefined;
  }

  promote(me: Cultivator): boolean {
    if (this.promoteBlock(me)) return false;
    this.record.member!.rank++;
    this.refresh(me);
    return true;
  }

  /** Rời đi lúc này thì tông môn coi là gì: cứ thế mà đi, được tiễn đi lập tông môn riêng, hay phản môn. */
  parting(founding = false): 'free' | 'blessed' | 'betrayal' {
    const { member } = this.record;
    if (!member || member.sect === 'own' || member.rank < SWORN) return 'free';
    return founding && member.rank >= HONOURED ? 'blessed' : 'betrayal';
  }

  leave(me: Cultivator, founding = false): void {
    const { member } = this.record;
    if (!member) return;
    if (this.parting(founding) === 'betrayal') this.record.outrage = { sect: member.sect, left: OUTRAGE_HUNTERS };
    this.record.member = null;
    this.refresh(me);
  }

  /** Giết người cùng tông: bị trục xuất và truy bắt, dù chức gì. Ở tông môn của mình thì chỉ làm người khác sợ. */
  condemn(me: Cultivator): void {
    const { member, own } = this.record;
    if (!member) return;
    if (member.sect === 'own') {
      if (own) unsettle(own);
      return;
    }
    this.record.outrage = { sect: member.sect, left: OUTRAGE_HUNTERS };
    this.record.member = null;
    this.refresh(me);
  }

  // ——— Tông môn của mình ———

  foundBlock(me: Cultivator): FoundFailure | undefined {
    if (me.dead) return 'dead';
    if (this.record.own) return 'taken';
    return rankIn(me) < at(FOUND_STAGE) ? 'low' : me.stones < FOUND_PRICE ? 'poor' : undefined;
  }

  /** Dựng lại sơn môn và làm chưởng môn. Đang ở tông môn khác thì rời nơi đó: từ chân truyền trở lên thì được tiễn đi, nội môn thì là phản môn. */
  found(me: Cultivator, name: string, robe: string, year: number): boolean {
    if (this.foundBlock(me)) return false;
    this.leave(me, true);
    me.stones -= FOUND_PRICE;
    this.record.own = foundSect(me, name, robe, year, (salt) => this.roll(year, 400 + salt));
    this.record.powers.own = 30;
    this.enrol(me, 'own', year, LEADER);
    return true;
  }

  /** Tông môn để lại mà không còn ai: bỏ tiền sửa sang, gọi người về. */
  reviveBlock(me: Cultivator): FoundFailure | undefined {
    const { own, member } = this.record;
    if (me.dead) return 'dead';
    if (!own || own.disciples.length || member) return 'taken';
    return rankIn(me) < at(HEIR_STAGE) ? 'low' : me.stones < REVIVE_PRICE ? 'poor' : undefined;
  }

  revive(me: Cultivator, year: number): boolean {
    if (this.reviveBlock(me)) return false;
    me.stones -= REVIVE_PRICE;
    reopen(this.record.own!, me.name, year, (salt) => this.roll(year, 400 + salt));
    this.enrol(me, 'own', year, LEADER);
    return true;
  }

  /** Đời sau muốn đứng đầu thì phải là chân truyền đệ tử, rồi thắng người đang lo liệu. */
  reclaimBlock(me: Cultivator, year: number): ReclaimFailure | undefined {
    const { member, own, failed } = this.record;
    if (!own || member?.sect !== 'own' || member.rank === LEADER) return 'outsider';
    return member.rank < HONOURED ? 'rank' : rankIn(me) < at(HEIR_STAGE) ? 'low' : (failed.own ?? -1) >= year ? 'waiting' : undefined;
  }

  /** Người đang lo liệu đã nhường chỗ. */
  reclaim(me: Cultivator): boolean {
    const { member } = this.record;
    if (me.dead || member?.sect !== 'own') return false;
    member.rank = LEADER;
    this.refresh(me);
    return true;
  }

  /** Đệ tử của mình vừa gục khi đánh cạnh người chơi. */
  strikeDown(id: number): { name: string; died: boolean } | undefined {
    const { own, year } = this.record;
    return own ? struck(own, id, year, this.roll(year, 800 + id)) : undefined;
  }

  get steward() {
    return this.record.own && !this.leads ? stewardOf(this.record.own) : undefined;
  }

  /** Nộp linh thạch tạ tội. */
  pardon(me: Cultivator): boolean {
    if (!this.record.outrage || me.stones < PARDON_STONES) return false;
    me.stones -= PARDON_STONES;
    this.record.outrage = null;
    return true;
  }

  /** Một người truy bắt đã tới và không làm gì được. */
  evade(): void {
    const { outrage } = this.record;
    if (outrage && --outrage.left <= 0) this.record.outrage = null;
  }

  // ——— Cống hiến ———

  /** Thêm cống hiến (bớt thì không xuống dưới 0; tổng đã lập thì không bao giờ bớt). */
  credit(amount: number): number {
    const { member } = this.record;
    if (!member) return 0;
    const before = member.merit;
    member.merit = Math.max(0, Math.round((member.merit + amount) * 10) / 10);
    if (amount > 0) member.earned = Math.round((member.earned + amount) * 10) / 10;
    return member.merit - before;
  }

  dutyBlock(kind: DutyKind, year: number): 'done' | undefined {
    const { taken } = this.record.member!;
    return taken.year === year && taken.kinds.includes(kind) ? 'done' : undefined;
  }

  /** Nhận việc: từ lúc này năm nay coi như đã nhận. */
  takeDuty(kind: DutyKind, year: number): boolean {
    const { member } = this.record;
    if (!member || this.dutyBlock(kind, year)) return false;
    if (member.taken.year !== year) member.taken = { year, kinds: [] };
    member.taken.kinds.push(kind);
    return true;
  }

  /** Làm xong việc. */
  finishDuty(kind: DutyKind): number {
    const { member } = this.record;
    if (!member) return 0;
    this.shift(member.sect, DUTY_POWER);
    this.shift(FOE, -DUTY_POWER);
    return this.credit(DUTY_MERIT[kind]);
  }

  /** Góp một món thì được bao nhiêu cống hiến; 0 là năm nay đã góp đủ. */
  giftWorth(item: ItemId, year: number): number {
    const { member } = this.record;
    if (!member) return 0;
    const given = member.given.year === year ? member.given.merit : 0;
    return Math.min(GIFT_MERIT[item] ?? 0, GIFT_MOST - given);
  }

  give(me: Cultivator, item: ItemId, year: number): number {
    const worth = this.giftWorth(item, year);
    const { member } = this.record;
    if (!member || worth <= 0 || !me.bag[item]) return 0;
    me.discard(item, 1);
    member.given = { year, merit: (member.given.year === year ? member.given.merit : 0) + worth };
    return this.credit(worth);
  }

  /** Còn mấy năm nữa mới tới kỳ bổng lộc; 0 là lĩnh được. */
  stipendWait(year: number): number {
    return Math.max(0, this.record.member!.stipend + STIPEND_YEARS - year);
  }

  stipend(me: Cultivator, year: number): { stones: number; item: ItemId } | undefined {
    const { member } = this.record;
    if (!member || member.rank >= STIPENDS.length || this.stipendWait(year)) return undefined;
    member.stipend = year;
    const pay = STIPENDS[member.rank];
    me.stones += pay.stones;
    me.take(pay.item);
    return pay;
  }

  /** Những thứ đổi được ở kho công đức. */
  wares(): Ware[] {
    const { member } = this.record;
    if (!member) return [];
    const sect = sectById(member.sect);
    return [
      ...PILLS.map((p): Ware => ({ kind: 'pill', ...p, merit: Math.max(1, Math.round(p.merit * (sect?.pills ?? 1))) })),
      ...(member.sect === 'own' && this.own?.halls.library !== undefined ? this.own.manuals.map((technique): Ware => ({ kind: 'manual', technique, merit: member.rank === LEADER ? 0 : SHELF_MERIT, rank: 0 })) : []),
      ...(sect?.manual ? [{ kind: 'manual' as const, technique: sect.manual, merit: MANUAL_MERIT, rank: 1 }] : []),
      { kind: 'ward', merit: WARD_MERIT, rank: 1 },
    ];
  }

  wareBlock(me: Cultivator, ware: Ware, year: number): 'closed' | 'rank' | 'merit' | 'owned' | undefined {
    const member = this.record.member!;
    if ((this.record.closed[member.sect] ?? -1) > year) return 'closed';
    if (ware.kind === 'ward' && member.ward) return 'owned';
    if (ware.kind === 'manual' && me.knows(techniqueById(ware.technique))) return 'owned';
    return member.rank < ware.rank ? 'rank' : member.merit < ware.merit ? 'merit' : undefined;
  }

  redeem(me: Cultivator, ware: Ware, year: number): boolean {
    if (!this.record.member || me.dead || this.wareBlock(me, ware, year)) return false;
    this.credit(-ware.merit);
    if (ware.kind === 'pill') me.take(ware.item);
    else if (ware.kind === 'manual') me.acquire(techniqueById(ware.technique));
    else this.record.member.ward = true;
    return true;
  }

  /** Trưởng lão đã tới canh, hết lời hẹn. */
  spendWard(): void {
    if (this.record.member) this.record.member.ward = false;
  }

  // ——— Năm tháng và chiến tranh ———

  /** Cho thế gian trôi tới năm này; mine là bậc người chơi, yếu quá thì không ai gọi ra trận. */
  pass(year: number, mine: number): News[] {
    const { record } = this;
    const news: News[] = [];
    while (record.year < year) {
      record.year++;
      this.drift();
      if (record.own) news.push(...endure(record.own, record.year, this.leads, this.power(FOE), (salt) => this.roll(record.year, 300 + salt)).map((n): News => ({ kind: 'own', news: n })));
      const { war } = record;
      if (war && !war.begun && record.year >= war.year + WAR_PATIENCE) news.push(this.miss());
      if (!record.war && record.year >= record.next) {
        const call = this.brew();
        if (mine >= WAR_RANK) {
          record.war = call;
          news.push({ kind: 'war', war: call });
        } else news.push({ kind: 'settled', past: this.decide(call, this.gamble(call), false), absent: false });
      }
    }
    return news;
  }

  /** Người chơi đã ra trận. */
  march(): War | undefined {
    const { war } = this.record;
    if (war) war.begun = true;
    return war ?? undefined;
  }

  /** Trận đánh xong khi người chơi có mặt. Rút lui thì cũng là thua. */
  conclude(won: boolean, retreated: boolean): { past: PastWar; merit: number } | undefined {
    const { war, member } = this.record;
    if (!war) return undefined;
    const past = this.decide(war, won, true);
    const merit = member?.sect === war.sect ? this.credit(won ? WAR_MERIT : retreated ? -RETREAT_MERIT : WAR_MERIT / 4) : 0;
    return { past, merit };
  }

  /** Không đi, hoặc để quá hạn: trận đánh tự phân thắng bại. */
  miss(): News {
    const war = this.record.war!;
    const { member } = this.record;
    // Chưởng môn vắng mặt thì cái giá là thế lực và kho của chính mình, không trừ cống hiến.
    const absent = member?.sect === war.sect && member.rank < LEADER;
    if (absent) this.credit(-ABSENT_MERIT);
    return { kind: 'settled', past: this.decide(war, this.gamble(war), false), absent };
  }

  /** Bản lưu đang dở trận đánh: coi như đã rút lui. */
  abandon(): PastWar | undefined {
    return this.record.war?.begun ? this.conclude(false, true)?.past : undefined;
  }

  /** Mở trận mới: đánh ở đâu tuỳ bên nào đang mạnh. Người chơi thuộc tông nào thì tông đó ra trận. */
  private brew(): War {
    const { record } = this;
    const sect = record.member?.sect ?? SECTS[Math.floor(this.roll(record.year, 40) * SECTS.length)].id;
    return { year: record.year, sect, kind: this.power(sect) > this.power(FOE) ? 'assault' : 'defend' };
  }

  private gamble({ sect }: War): boolean {
    return this.roll(this.record.year, 50) < 0.5 + (this.power(sect) - this.power(FOE)) / 160;
  }

  private decide({ year, sect, kind }: War, won: boolean, fought: boolean): PastWar {
    const { record } = this;
    const [ours, theirs] = SWING[won ? 'won' : 'lost'];
    this.shift(sect, ours);
    this.shift(FOE, theirs);
    if (!won) record.closed[sect] = record.year + CLOSED_YEARS;
    if (sect === 'own' && record.own && !(won && fought)) ravage(record.own, won, record.year, (salt) => this.roll(record.year, salt));
    const past = { year, sect, kind, won, fought };
    record.past.unshift(past);
    record.past.length = Math.min(record.past.length, MOST_PAST);
    record.war = null;
    record.next = record.year + WAR_GAP[0] + Math.floor(this.roll(record.year, 51) * WAR_GAP[1]);
    return past;
  }

  /** Mỗi năm thế lực nhích về mức thường, cộng chút may rủi. */
  private drift(): void {
    const { powers, own } = this.record;
    (Object.keys(powers) as FactionId[]).forEach((id, i) => {
      if (id === 'own' && !own) return;
      const base = id === FOE ? FOE_BASE : id === 'own' ? 22 + own!.disciples.length * 4 + Object.keys(own!.halls).length * 3 : sectById(id)!.base;
      powers[id] = clamp(powers[id] + (base - powers[id]) * 0.05 + (this.roll(this.record.year, 60 + i) - 0.5) * 4, LEAST_POWER, 100);
    });
  }

  shift(id: FactionId, amount: number): void {
    const { powers } = this.record;
    powers[id] = clamp(powers[id] + amount, LEAST_POWER, 100);
  }

  /** Chức vị hay nhà cửa vừa đổi: người chơi được thêm hay mất phần cộng. */
  refresh(me: Cultivator): void {
    me.setPerks(this.perks);
  }

  private roll(year: number, salt: number): number {
    return hash2(this.seed, year, 900 + salt);
  }
}

/** May rủi của những năm trước khi nhân vật này vào đời, để tính hai mươi năm tông môn không có chủ. */
export const fateOf = (hero: string) => (year: number, salt: number): number => hash2(seedOf(hero), year, 5000 + salt);

export const herbsIn = (me: Cultivator): number => HERBS.reduce((sum, { id }) => sum + (me.bag[id] ?? 0), 0);

/** Lấy linh thảo nhập môn, thứ rẻ trước. */
function payHerbs(me: Cultivator): boolean {
  if (herbsIn(me) < ENTRY_HERBS) return false;
  let left = ENTRY_HERBS;
  for (const id of ['blood-herb', 'qi-flower', 'night-flower', 'ice-lotus'] satisfies HerbId[]) {
    const count = Math.min(left, me.bag[id] ?? 0);
    if (count) me.discard(id, count);
    left -= count;
  }
  return true;
}

/** Nói về thế lực một phe bằng lời. */
export const describePower = (power: number): string => (power < 25 ? 'suy yếu' : power < 45 ? 'cầm cự' : power < 65 ? 'vững vàng' : 'hưng thịnh');

/** Cảnh giới cần có, viết gọn: “Luyện Khí tầng 7”. */
export const stageName = (id: string): string => stageById(id).name.replace(/ \(.*/, '');

const IDS = [...SECTS.map((s) => s.id), 'own'] as SectId[];
const isSect = (v: unknown): v is SectId => IDS.includes(v as SectId);
const isNumber = (v: unknown): v is number => Number.isFinite(v);
const isWar = (w: War | null): boolean => w === null || (isNumber(w.year) && isSect(w.sect) && (w.kind === 'defend' || w.kind === 'assault'));

function isMember(m: Membership | null): boolean {
  if (m === null) return true;
  if (!m || !isSect(m.sect) || !(m.rank in RANKS) || (m.rank === LEADER && m.sect !== 'own')) return false;
  return [m.merit, m.earned, m.since, m.stipend, m.given?.year, m.given?.merit, m.taken?.year].every(isNumber) && m.merit >= 0 && Array.isArray(m.taken.kinds) && m.taken.kinds.every((k) => DUTIES.includes(k)) && typeof m.ward === 'boolean';
}

/** Phần tông môn đọc từ bản lưu có lành lặn không. */
export function isSectsRecord(r: SectsRecord | undefined): boolean {
  if (!r || ![r.year, r.next].every(isNumber) || !r.powers || ![...IDS, FOE].every((id) => isNumber(r.powers[id as FactionId]))) return false;
  if (!r.closed || !r.failed || ![...Object.entries(r.closed), ...Object.entries(r.failed)].every(([id, v]) => isSect(id) && isNumber(v))) return false;
  if (r.outrage !== null && !(isSect(r.outrage?.sect) && isNumber(r.outrage.left))) return false;
  if (!isMember(r.member) || !isWar(r.war) || !Array.isArray(r.past) || !r.past.every((p) => isWar(p) && typeof p.won === 'boolean')) return false;
  if (r.member?.sect === 'own' && !r.own) return false;
  return r.own === null || isOwnSect(r.own);
}

/** Kiểm tra mọi món trong kho đều có thật. */
export const wareItems = (): ItemId[] => [...PILLS.map((p) => p.item), ...STIPENDS.map((s) => s.item), ...(Object.keys(GIFT_MERIT) as ItemId[])].map((id) => itemById(id).id);
