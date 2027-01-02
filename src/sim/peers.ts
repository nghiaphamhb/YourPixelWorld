/**
 * Đồng đạo: những tu sĩ có tên sống cùng thời với người chơi. Cứ một năm tuổi của người chơi trôi qua thì họ cũng tu luyện,
 * đột phá, già đi hoặc chết. Ở đây chỉ tính họ sống ra sao; lúc gặp ngoài đường thì họ là một `Rover`.
 */
import { hash2 } from '../world/noise.ts';
import { GATES, gateRule, type GateKind, type GreatGate } from './breakthrough.ts';
import { realmOf, STAGES } from './cultivation.ts';
import { DAYS_PER_YEAR } from './cultivator.ts';
import { itemById, type BreakPillId, type ItemId } from './items.ts';
import { POOR_ROOT, START_STATS } from './origins.ts';
import { insightOf, keepsakeOf, type SparOutcome } from './spar.ts';
import { isVeiled, LINES, ROVER_ROBES, WORTH_ROBBING, type RoverDesign } from './rovers.ts';

/** Điều người chơi biết về một người: bậc lần cuối gặp hoặc nghe nói tới, null là không nhìn thấu. */
export interface Known {
  rank: number | null;
  /** Năm nào, theo đồng hồ của `Peers`. */
  at: number;
  /** Chỉ nghe đồn chứ không gặp tận mặt. */
  heard: boolean;
}

/**
 * Ân oán với người chơi. favour: được tặng đan, chưa trả ơn; repaid: trả rồi, vẫn là bạn; grudge: bị đánh mà còn sống.
 * great là viên đan dùng cho cửa ải lớn, used là viên đó đã dùng, và có qua được không.
 */
export interface Bond {
  kind: 'favour' | 'repaid' | 'grudge';
  /** Năm nào, theo đồng hồ của `Peers`. */
  at: number;
  great?: boolean;
  used?: 'passed' | 'failed';
  /** Được người chơi hộ pháp lúc độ kiếp, chưa trả ơn; có qua được không. */
  watched?: 'passed' | 'failed';
  /** Còn hứa tới canh cho một lần đột phá cửa ải lớn của người chơi. */
  vow?: boolean;
}

/** Người đã tới cửa ải lớn mà còn chờ, để độ kiếp ở gần người chơi. begun là đang độ kiếp, tải lại trang thì coi như bị bỏ mặc. */
export interface Calling {
  id: number;
  since: number;
  begun?: boolean;
}

export interface Peer {
  /** Không dùng lại, kể cả khi người này đã chết. */
  id: number;
  name: string;
  look: string;
  robe: number;
  /** Tốc độ tu luyện, so với một Tạp linh căn ngồi ở linh địa. */
  talent: number;
  age: number;
  /** Thứ tự trong STAGES; peak là bậc cao nhất từng đạt, cao hơn rank là vừa đột phá hỏng. */
  rank: number;
  peak: number;
  progress: number;
  known?: Known;
  bond?: Bond;
  /** Năm gần nhất luận bàn với người chơi, và đã từng thua chưa. */
  spar?: { at: number; beaten: boolean };
}

/** Hết thọ nguyên, bỏ mạng ngoài hoang dã, hay chết dưới tay người chơi. */
export type Ending = 'aged' | 'lost' | 'slain';
/** Người quen đã chết. */
export interface Departed extends Pick<Peer, 'id' | 'name' | 'look' | 'robe'> {
  known: Known;
  at: number;
  ending: Ending;
}

export interface Rumour {
  at: number;
  name: string;
  what: GreatGate | 'aged' | 'lost';
}

/** Phần cần lưu. */
export interface PeersRecord {
  /** Số năm đã trôi qua, và năm tuổi của người chơi lần cuối xem tới. Tuổi có thể lùi lại khi đoạt xá, năm tháng của người khác thì không. */
  clock: number;
  year: number;
  /** Mã cho người tới sau. */
  next: number;
  living: Peer[];
  departed: Departed[];
  rumours: Rumour[];
  calling?: Calling;
  /** Năm gần nhất có người độ kiếp gần người chơi. */
  calledAt?: number;
}

export const PEER_COUNT = 24;
/** Người chơi bắt đầu ở tuổi này; ván cũ chưa có đồng đạo thì chạy bù từ đây. */
const START_YEAR = 16;
/** Tu vi mỗi năm của một Tạp linh căn ngồi suốt ở linh địa (linh khí 4). */
const YEARLY = 4 * POOR_ROOT.speed * (START_STATS.wit / 10) * DAYS_PER_YEAR;
/** Tư chất từ kém tới giỏi nhất; số mũ càng lớn thì người giỏi càng hiếm. */
export const TALENT = [0.3, 1.1] as const;
const RARITY = 1.8;
/** Cơ hội qua cửa ải; bình cảnh thì theo cảnh giới. */
const ODDS: Record<GreatGate, number> = { major: 0.45, core: 0.35, soul: 0.25 };
const MINOR_ODDS = [0.6, 0.5, 0.45, 0.4];
/** Mỗi năm có chừng này phần bỏ mạng ngoài hoang dã. */
const PERIL = 0.005;
/** Mới có chừng này người qua Luyện Khí thì ai Trúc Cơ cũng thành chuyện lạ; đông hơn thì chỉ người quen mới đáng kể. */
const RARE_FOUNDERS = 6;
const MOST_RUMOURS = 5;
const MOST_DEPARTED = 20;
/** Người quen dễ gặp lại hơn người lạ chừng này lần. */
const FAMILIAR = 3;
/** Người còn nợ ơn thì có ý tìm mình, càng dễ gặp. */
const INDEBTED = 8;
/** Ôm hận thì tu nhanh gấp chừng này, trong từng này năm đầu; không thế thì người chơi chăm chỉ chẳng bao giờ bị đuổi kịp. */
export const SPITE = { speed: 2.5, years: 20 };
/** Tích được chừng này phần tu vi trước cửa ải thì bắt đầu lo, và cần đan. */
const NEARING = 0.5;
/** Độ kiếp gần người chơi: hai lần cách nhau ít nhất chừng này năm, chờ người chơi rảnh tối đa chừng này năm, và chỉ khi bậc không quá xa nhau. */
export const CALL_GAP = 10;
const CALL_PATIENCE = 10;
const CALL_RANKS = { above: 7, below: 10 };
/** Giữ trọn một đợt yêu thú thì cơ hội của họ thêm chừng này. */
export const WARD_ODDS = 0.1;
/** Quà trả ơn: linh thạch theo `level` của họ, cửa ải lớn thì gấp mấy lần, kèm một món theo cảnh giới. */
const THANKS = { stones: 30, perLevel: 5, great: 4, watch: 2, items: ['qi-pill', 'gate-pill', 'life-pill', 'life-pill'] as ItemId[] };

const FAMILIES = ['Nông', 'Tăng', 'Bành', 'Mẫn', 'Lạc', 'Chúc', 'Khâu', 'Biện', 'Thái', 'Phương', 'Ông', 'Tiết'];
/** Cùng dáng với tán tu, tên thì riêng để không lẫn. */
const CAST = [
  { looks: ['hiker', 'swordsman', 'scholar', 'uncle'], names: ['Hữu Khánh', 'Sùng Sơn', 'Kiên Thạch', 'Nhật Quang', 'Vĩnh An', 'Đông Hà', 'Khắc Cần', 'Quan Hải', 'Bá Ngọc', 'Duy Tân', 'Phúc Lai', 'Trường Khoan'] },
  { looks: ['herbalist', 'swordswoman', 'veiled'], names: ['Như Ý', 'Diệu Âm', 'Tuệ Lâm', 'Thuý Vi', 'Hoài An', 'Kim Liên', 'Thanh Trà', 'Xuân Nghi', 'Mộng Điệp', 'Quế Chi', 'Nhã Đan', 'Yên Hoa'] },
];
export const PEER_LOOKS = CAST.flatMap((c) => c.looks);
export const PEER_NAMES = CAST.flatMap((c) => FAMILIES.flatMap((family) => c.names.map((name) => `${family} ${name}`)));

/** Tin nào đáng kể hơn thì đứng trước. */
const WEIGHT: Rumour['what'][] = ['soul', 'core', 'aged', 'lost', 'major'];
const NEWS: Record<Rumour['what'], string> = {
  soul: 'đã kết thành Nguyên Anh',
  core: 'đã kết Kim Đan',
  major: 'đã Trúc Cơ',
  aged: 'đã toạ hoá, thọ nguyên cạn trước khi kịp đột phá',
  lost: 'bỏ mạng ngoài hoang dã, không ai tìm thấy xác',
};
export const describeRumour = ({ name, what }: Rumour): string => `${name} ${NEWS[what]}`;

const pick = <T>(list: readonly T[], roll: number): T => list[Math.floor(roll * list.length)];

/** Ra trận thì hơn kém người chơi nhiều nhất chừng này bậc. */
const WAR_GAP = 5;

export class Peers {
  readonly living: Peer[];
  readonly departed: Departed[];
  /** Tin mới nhất đứng đầu. */
  readonly rumours: Rumour[];
  /** Tăng mỗi khi có gì đổi, để bảng biết mà vẽ lại. */
  version = 0;
  clock: number;
  private year: number;
  private next: number;
  /** Người đang chờ độ kiếp gần người chơi. */
  calling: Calling | undefined;
  private calledAt: number | undefined;
  private readonly seed: number;

  /** hero là mã nhân vật: cùng mã thì ra cùng những người đó, cùng số phận, tải lại trang không đổi được. */
  constructor(hero: string, ageDays: number, record?: PeersRecord | null) {
    this.seed = [...hero].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) | 0, 7);
    if (record) {
      const { clock, year, next, living, departed, rumours } = structuredClone(record);
      [this.clock, this.year, this.next, this.living, this.departed, this.rumours] = [clock, year, next, living, departed, rumours];
      ({ calling: this.calling, calledAt: this.calledAt } = record);
      // Bỏ đi giữa chừng bằng cách tải lại trang thì họ tự độ kiếp, không ai giúp.
      if (this.calling?.begun) this.conclude(0);
      return;
    }
    this.clock = this.next = 0;
    this.year = START_YEAR;
    this.living = [];
    this.departed = [];
    this.rumours = [];
    while (this.living.length < PEER_COUNT) {
      const newcomer = this.arrive();
      newcomer.age += Math.floor(this.roll(newcomer.id, 11) * 16);
      newcomer.rank = newcomer.peak = 1 + Math.floor(this.roll(newcomer.id, 12) * 4);
      this.living.push(newcomer);
    }
    this.pass(ageDays);
    // Chuyện trước khi người chơi để ý tới thì không kể lại.
    this.rumours.length = 0;
  }

  record(): PeersRecord {
    const { clock, year, next, living, departed, rumours, calling, calledAt } = this;
    return { clock, year, next, living, departed, rumours, calling, calledAt };
  }

  /**
   * Cho mọi người sống tới năm tuổi này của người chơi; trả về tin đồn mới. Người đang ở ngay quanh đây (present) thì chưa chết vội.
   * mine là bậc người chơi: có thì người sắp qua cửa ải lớn có khi chờ để độ kiếp gần người chơi.
   */
  pass(ageDays: number, present: ReadonlySet<number> = new Set(), mine?: number): Rumour[] {
    const now = Math.floor(ageDays / DAYS_PER_YEAR);
    // Đoạt xá thì tuổi có thể nhỏ đi.
    if (now < this.year) this.year = now;
    const fresh: Rumour[] = [];
    for (; this.year < now; this.year++) {
      const told = this.live(present, mine);
      if (told) fresh.push(told);
    }
    return fresh;
  }

  byId(id: number): Peer | undefined {
    return this.living.find((p) => p.id === id);
  }

  /** Người quen còn sống, gần đây nhất đứng trước. */
  get acquaintances(): (Peer & { known: Known })[] {
    return this.living.filter((p): p is Peer & { known: Known } => p.known !== undefined).sort((a, b) => b.known.at - a.known.at);
  }

  /** Người chơi ở bậc mine vừa nói chuyện với người này. */
  meet(id: number, mine: number): void {
    const peer = this.byId(id);
    if (!peer) return;
    peer.known = { rank: isVeiled(peer.rank, mine) ? null : peer.rank, at: this.clock, heard: false };
    this.version++;
  }

  /** Viên đan người này đang cần: sắp tới cửa ải, hoặc vừa hỏng; đang giữ sẵn một viên thì thôi. */
  wants(id: number): BreakPillId | undefined {
    const peer = this.byId(id);
    return peer && pillFor(peer);
  }

  /** Người chơi tặng đúng viên đan đang cần. Đang có thù thì chỉ đủ xoá thù. Trả về lời đáp. */
  gift(id: number, mine: number): readonly string[] | undefined {
    const peer = this.byId(id);
    const pill = this.wants(id);
    if (!peer || !pill) return undefined;
    const forgiven = peer.bond?.kind === 'grudge';
    // Viên đan vẫn được dùng, dù là để xoá thù hay để mang ơn.
    const { watched, vow } = peer.bond ?? {};
    peer.bond = { kind: forgiven ? 'repaid' : 'favour', at: this.clock, great: pill !== 'gate-pill', watched, vow };
    this.meet(id, mine);
    return forgiven ? LINES.disarmed : LINES.thanked;
  }

  /** Gặp lại người còn nợ ơn: đan đã dùng rồi, hoặc được hộ pháp rồi, thì họ trả; mỗi ơn một lần. Hộ pháp thì chỉ trả linh thạch, không kèm món nào. */
  repay(id: number): { stones: number; item?: ItemId; words: string } | undefined {
    const peer = this.byId(id);
    if (peer?.bond?.kind !== 'favour' || this.calling?.id === id) return undefined;
    const { great, used, watched, vow } = peer.bond;
    if (!used && !watched) return undefined;
    const stage = STAGES[peer.rank];
    const shares = (used ? (great ? THANKS.great : 1) : 0) + (watched ? THANKS.watch : 0);
    // Viên đan tặng sau mà chưa dùng thì vẫn còn là ơn.
    peer.bond = hasPill(peer) ? { kind: 'favour', at: peer.bond.at, great, vow } : { kind: 'repaid', at: this.clock, used, vow };
    this.version++;
    return {
      stones: Math.round((THANKS.stones + THANKS.perLevel * stage.level) * shares),
      item: used && THANKS.items[realmOf(stage)],
      words: watched
        ? watched === 'passed'
          ? 'Ân nhân! Hôm đó không có đạo hữu đứng canh thì ta đã chẳng qua nổi. Xin nhận cho chút lòng thành.'
          : 'Ân nhân! Hôm đó ta hỏng, nhưng còn mạng ngồi đây là nhờ đạo hữu. Xin nhận cho.'
        : used === 'passed'
          ? 'Ân nhân! Nhờ viên đan năm ấy mà ta qua được. Chút lòng thành, mong đạo hữu nhận cho.'
          : 'Ân nhân! Viên đan năm ấy ta dùng mà vẫn hỏng, nhưng ơn thì ta không quên. Xin nhận cho.',
    };
  }

  /** Có chịu luận bàn không: phải quen biết, không thù, và năm nay chưa đấu. */
  spars(id: number): boolean {
    const peer = this.byId(id);
    return peer?.known !== undefined && peer.bond?.kind !== 'grudge' && this.calling?.id !== id && (peer.spar?.at ?? -1) < this.clock;
  }

  /** Vào trận: ghi ngay, để tải lại trang không đấu lại được. */
  beginSpar(id: number): boolean {
    if (!this.spars(id)) return false;
    const peer = this.byId(id)!;
    peer.spar = { at: this.clock, beaten: peer.spar?.beaten ?? false };
    this.version++;
    return true;
  }

  /** Xong trận: trả về phần tu vi được cảm ngộ, và món quà nếu thắng lần đầu. */
  endSpar(id: number, outcome: SparOutcome, mine: number): { insight: number; item?: ItemId } {
    const peer = this.byId(id);
    if (!peer?.spar) return { insight: 0 };
    const insight = insightOf(outcome, peer.rank - mine);
    if (outcome !== 'won' || peer.spar.beaten) return { insight };
    peer.spar.beaten = true;
    this.version++;
    return { insight, item: keepsakeOf(STAGES[peer.rank]) };
  }

  /** Người đang chờ độ kiếp, để đưa ra gần người chơi. */
  caller(mine: number): RoverDesign | undefined {
    const peer = this.calling && this.byId(this.calling.id);
    return peer && this.appear(peer, mine, 'drifter');
  }

  /** Bắt đầu độ kiếp trước mắt người chơi; từ đây chỉ conclude mới kết thúc được. Trả về cửa ải đang phá. */
  begin(): GreatGate | undefined {
    const { calling } = this;
    const gate = calling && STAGES[this.byId(calling.id)!.rank].gate;
    if (!calling || !gate || gate === 'minor') return undefined;
    calling.begun = true;
    this.calledAt = this.clock;
    return gate;
  }

  /** Độ kiếp xong: kept là mấy đợt yêu thú người chơi đã giữ trọn, broken là bị đánh gãy giữa chừng. Trả về có qua được không. */
  conclude(kept: number, broken = false): boolean {
    const { calling } = this;
    const peer = calling && this.byId(calling.id);
    this.calling = undefined;
    const gate = peer && STAGES[peer.rank].gate;
    if (!peer || !gate) return false;
    this.version++;
    if (!this.attempt(peer, gate, 30, broken ? -Infinity : kept * WARD_ODDS)) return false;
    peer.progress = 0;
    if (gate !== 'minor') this.rumours.unshift({ at: this.clock, name: peer.name, what: gate });
    this.rumours.length = Math.min(this.rumours.length, MOST_RUMOURS);
    return true;
  }

  /** Người chơi vừa hộ pháp cho người này. Đang có thù thì chỉ đủ xoá thù. Trả về true nếu họ mang ơn. */
  thank(id: number, passed: boolean, mine: number): boolean {
    const peer = this.byId(id);
    if (!peer) return false;
    const forgiven = peer.bond?.kind === 'grudge';
    peer.bond = forgiven ? undefined : { ...(peer.bond?.kind === 'favour' && peer.bond), kind: 'favour', at: this.clock, watched: passed ? 'passed' : 'failed', vow: true };
    this.meet(id, mine);
    return !forgiven;
  }

  /** Người hứa canh cho người chơi, hứa lâu nhất đứng trước; đang ở quanh đây thì càng tốt. */
  sentinel(mine: number, present: ReadonlySet<number>): RoverDesign | undefined {
    const [peer] = this.living
      .filter((p) => p.bond?.vow && p.bond.kind !== 'grudge' && p.id !== this.calling?.id)
      .sort((a, b) => Number(present.has(b.id)) - Number(present.has(a.id)) || a.bond!.at - b.bond!.at);
    return peer && this.appear(peer, mine, 'drifter');
  }

  /** Đã tới canh, hết lời hứa. */
  fulfil(id: number): void {
    const peer = this.byId(id);
    if (!peer?.bond) return;
    peer.bond.vow = undefined;
    this.version++;
  }

  /** Bị người chơi đánh: ơn cũ mất hết, từ giờ mang thù. */
  wrong(id: number, mine: number): void {
    const peer = this.byId(id);
    if (!peer || peer.bond?.kind === 'grudge') return;
    peer.bond = { kind: 'grudge', at: this.clock };
    this.meet(id, mine);
  }

  /** Thôi thù. */
  forgive(id: number): void {
    const peer = this.byId(id);
    if (peer?.bond?.kind !== 'grudge') return;
    peer.bond = undefined;
    this.version++;
  }

  /** Người mang thù lâu nhất mà nay đã hơn bậc người chơi. Người chơi còn yếu quá thì họ không thèm. */
  avenger(mine: number, present: ReadonlySet<number>): RoverDesign | undefined {
    if (mine < WORTH_ROBBING) return undefined;
    const [peer] = this.living.filter((p) => p.bond?.kind === 'grudge' && p.rank > mine && !present.has(p.id) && p.id !== this.calling?.id).sort((a, b) => a.bond!.at - b.bond!.at);
    return peer && this.appear(peer, mine, 'avenger');
  }

  /** Những câu người này sẽ nói từ lúc này. */
  linesFor(id: number, mine: number): string[] {
    const peer = this.byId(id);
    return peer ? linesOf(peer, mine, this.clock) : [];
  }

  /** Bị người chơi giết hoặc chiếm thân xác. */
  slay(id: number): void {
    const peer = this.byId(id);
    if (peer) this.bury(peer, 'slain');
  }

  /** Một đồng đạo đang đi ngang, không phải người đã ở quanh đây; người quen dễ gặp lại hơn. Ai đủ sức trả thù thì không đi ngang mà tìm thẳng tới. */
  passerby(mine: number, present: ReadonlySet<number>, random: () => number): RoverDesign | undefined {
    const free = this.living.filter((p) => !present.has(p.id) && p.id !== this.calling?.id && !(p.bond?.kind === 'grudge' && p.rank > mine));
    const chances = free.map((p) => (p.bond?.kind === 'favour' ? INDEBTED : p.known ? FAMILIAR : 1));
    let roll = random() * chances.reduce((a, b) => a + b, 0);
    const peer = free.find((_, i) => (roll -= chances[i]) < 0);
    return peer && this.appear(peer, mine, 'drifter');
  }

  /**
   * Ai ra trận khi có đại chiến: người quen không thù thì đứng bên người chơi, thiếu thì một người chưa quen; kẻ đang thù thì đứng bên kia.
   * Chọn theo năm, và ai ngã trong trận là chết thật (`slay`).
   */
  recruits(mine: number, present: ReadonlySet<number> = new Set()): { ours: RoverDesign[]; theirs: RoverDesign[] } {
    const free = this.living.filter((p) => !present.has(p.id) && p.id !== this.calling?.id && Math.abs(p.rank - mine) <= WAR_GAP);
    const order = (p: Peer) => this.roll(p.id, 71) + (p.bond?.kind === 'favour' ? 2 : p.bond?.kind === 'repaid' ? 1 : p.known ? 0.5 : 0);
    const foes = free.filter((p) => p.bond?.kind === 'grudge').slice(0, 1);
    const mates = free.filter((p) => p.bond?.kind !== 'grudge').sort((a, b) => order(b) - order(a));
    const friends = mates.filter((p) => p.known).slice(0, 2);
    const ours = friends.length ? friends : mates.slice(0, 1);
    return { ours: ours.map((p) => this.appear(p, mine, 'drifter')), theirs: foes.map((p) => this.appear(p, mine, 'avenger')) };
  }

  /** Ai lên lôi đài ở đại hội được: hơn kém không quá gap tầng. Kẻ đang thù đứng đầu, rồi tới người quen. */
  contenders(mine: number, gap: number): RoverDesign[] {
    const order = (p: Peer) => this.roll(p.id, 72) + (p.bond?.kind === 'grudge' ? 2 : p.known ? 1 : 0);
    const fit = this.living.filter((p) => p.id !== this.calling?.id && Math.abs(p.rank - mine) <= gap);
    return fit.sort((a, b) => order(b) - order(a)).map((p) => this.appear(p, mine, 'drifter'));
  }

  /** Người quen kém bậc người chơi và không thù: tới ngồi xem. */
  audience(mine: number, most: number): RoverDesign[] {
    const fans = this.acquaintances.filter((p) => p.id !== this.calling?.id && p.rank < mine && p.bond?.kind !== 'grudge');
    return fans.slice(0, most).map((p) => this.appear(p, mine, 'drifter'));
  }

  private appear(peer: Peer, mine: number, kind: 'drifter' | 'avenger'): RoverDesign {
    const { id, name, look, robe, rank } = peer;
    return { kind, name, look, robe, rank, level: STAGES[rank].level, peer: { id, lines: linesOf(peer, mine, this.clock), grudging: peer.bond?.kind === 'grudge' } };
  }

  /** Số trong [0, 1), chỉ phụ thuộc vào nhân vật, người, năm và việc đang hỏi. */
  private roll(id: number, salt: number): number {
    return hash2((this.seed + Math.imul(id, 7919)) | 0, this.clock, salt);
  }

  private arrive(): Peer {
    const id = this.next++;
    const { looks, names } = pick(CAST, this.roll(id, 1) * 0.999);
    const taken = new Set([...this.living, ...this.departed].map((p) => p.name));
    let name = '';
    for (let salt = 100; !name || taken.has(name); salt += 2) name = `${pick(FAMILIES, this.roll(id, salt))} ${pick(names, this.roll(id, salt + 1))}`;
    return {
      id,
      name,
      look: pick(looks, this.roll(id, 2)),
      robe: Math.floor(this.roll(id, 3) * ROVER_ROBES),
      talent: Math.round((TALENT[0] + (TALENT[1] - TALENT[0]) * this.roll(id, 4) ** RARITY) * 1000) / 1000,
      age: START_YEAR + Math.floor(this.roll(id, 5) * 6),
      rank: 1,
      peak: 1,
      progress: 0,
    };
  }

  /** Một năm của cả thế gian; trả về tin đáng kể nhất trong năm. */
  private live(present: ReadonlySet<number>, mine: number | undefined): Rumour | undefined {
    this.clock++;
    this.version++;
    const news: (Rumour & { known: boolean })[] = [];
    for (const peer of [...this.living]) {
      const known = peer.known !== undefined;
      const tell = (what: Rumour['what']) => news.push({ at: this.clock, name: peer.name, what, known });
      peer.age++;
      const waits = () => this.awaits(peer, present, mine);
      this.cultivate(peer, waits, (gate) => {
        if (gate !== 'major' || known || this.living.filter((p) => realmOf(STAGES[p.rank]) >= 1).length <= RARE_FOUNDERS) tell(gate);
      });
      if (present.has(peer.id)) continue;
      const ending = peer.age >= STAGES[peer.rank].lifespan ? 'aged' : this.roll(peer.id, 20) < PERIL ? 'lost' : undefined;
      if (!ending) continue;
      if (known || realmOf(STAGES[peer.rank]) >= 1) tell(ending);
      this.bury(peer, ending);
    }
    const [top] = news.sort((a, b) => Number(b.known) - Number(a.known) || WEIGHT.indexOf(a.what) - WEIGHT.indexOf(b.what));
    if (!top) return undefined;
    const rumour: Rumour = { at: top.at, name: top.name, what: top.what };
    this.rumours.unshift(rumour);
    this.rumours.length = Math.min(this.rumours.length, MOST_RUMOURS);
    const peer = this.living.find((p) => p.name === top.name);
    if (peer?.known) peer.known = { rank: peer.rank, at: this.clock, heard: true };
    return rumour;
  }

  /** Người này đứng trước cửa ải lớn có chờ để độ kiếp gần người chơi không. */
  private awaits({ id, rank }: Peer, present: ReadonlySet<number>, mine: number | undefined): boolean {
    const { calling, clock } = this;
    if (calling?.id === id) {
      if (calling.begun || clock - calling.since < CALL_PATIENCE) return true;
      // Chờ mãi người chơi không đứng dậy thì thôi, tự phá một mình.
      this.calling = undefined;
      return false;
    }
    if (calling || mine === undefined || present.has(id) || clock - (this.calledAt ?? -CALL_GAP) < CALL_GAP) return false;
    if (mine < rank - CALL_RANKS.above || mine > rank + CALL_RANKS.below) return false;
    this.calling = { id, since: clock };
    return true;
  }

  /** Thử qua một cửa ải: qua thì lên tầng, hỏng thì lùi một tầng như người chơi. Viên đan đang giữ thì dùng luôn. */
  private attempt(peer: Peer, gate: GateKind, salt: number, bonus = 0): boolean {
    const stage = STAGES[peer.rank];
    const aid = hasPill(peer) ? gateRule(gate, stage).pillOdds / 100 : 0;
    const passed = this.roll(peer.id, salt) < (gate === 'minor' ? MINOR_ODDS[realmOf(stage)] : ODDS[gate]) + aid + bonus;
    if (aid) peer.bond!.used = passed ? 'passed' : 'failed';
    if (!passed) {
      peer.rank = Math.max(1, peer.rank - 1);
      peer.progress = 0;
      peer.age += GATES[gate].years;
      return false;
    }
    this.rise(peer);
    return true;
  }

  private rise(peer: Peer): void {
    peer.rank++;
    peer.peak = Math.max(peer.peak, peer.rank);
  }

  /** Tu luyện một năm. Cửa ải nào đã qua thì không chắn lại. */
  private cultivate(peer: Peer, waits: () => boolean, onRealm: (gate: GreatGate) => void): void {
    const spiteful = peer.bond?.kind === 'grudge' && this.clock - peer.bond.at <= SPITE.years;
    peer.progress += YEARLY * peer.talent * (spiteful ? SPITE.speed : 1);
    for (let tries = 0; peer.rank < STAGES.length - 1 && peer.progress >= STAGES[peer.rank].need; tries++) {
      const stage = STAGES[peer.rank];
      const gate = peer.rank >= peer.peak ? stage.gate : undefined;
      if (gate && gate !== 'minor' && waits()) {
        peer.progress = stage.need;
        return;
      }
      if (!gate) this.rise(peer);
      else if (!this.attempt(peer, gate, 30 + tries)) return;
      peer.progress -= stage.need;
      if (gate && gate !== 'minor') onRealm(gate);
    }
  }

  /** Người chết thì có người trẻ vào thay, để thế gian không vắng dần. */
  private bury(peer: Peer, ending: Ending): void {
    const { id, name, look, robe, known } = peer;
    if (known) {
      this.departed.unshift({ id, name, look, robe, known, at: this.clock, ending });
      this.departed.length = Math.min(this.departed.length, MOST_DEPARTED);
    }
    if (this.calling?.id === id) this.calling = undefined;
    const newcomer = this.arrive();
    this.living.splice(this.living.indexOf(peer), 1, newcomer);
    this.version++;
  }
}

/** Phần chung mỗi cảnh giới một câu; phải đúng luật chơi. */
const BY_REALM = [
  ['Ta mới vào nghề, đường còn dài. Mỗi tầng 3, 6, 9 lại là một cái bình cảnh.', 'Nghe nói qua được Trúc Cơ thì sống tới hai trăm năm. Ta cũng muốn thử xem sao.'],
  ['Trúc Cơ rồi mới biết trời cao đất rộng. Phía trước còn Kim Đan.', 'Người cùng nhập môn với ta ngày trước, giờ còn được mấy ai.'],
  ['Kết đan rồi thì đi lại trên trời cũng được, nhưng ta vẫn thích đi bộ.', 'Muốn kết anh thì phải ôn dưỡng bản mệnh cho thật lâu. Ta còn đang ngồi với nó đây.'],
  ['Tới Nguyên Anh rồi mới hiểu, đi một mình thì đường nào cũng vắng.', 'Ngày xưa ta cũng từng đi con đường này, túi rỗng, đánh không lại con sói.'],
];
const OLD_YEARS = 12;

/** Còn giữ viên đan người chơi tặng, chưa dùng. */
const hasPill = ({ bond }: Peer) => bond !== undefined && bond.kind !== 'grudge' && bond.great !== undefined && !bond.used;
/** Cửa ải đang làm người này lo: sắp chạm tới, hoặc vừa hỏng nên phải leo lại. */
function gateAhead({ rank, peak, progress }: Peer): { gate: GateKind; failed: boolean } | undefined {
  const failed = peak > rank;
  const { gate, need } = STAGES[failed ? peak : rank];
  return gate && (failed || progress > need * NEARING) ? { gate, failed } : undefined;
}
function pillFor(peer: Peer): BreakPillId | undefined {
  const ahead = gateAhead(peer);
  return ahead && !hasPill(peer) ? GATES[ahead.gate].pill : undefined;
}

/** Những gì người này sẽ nói khi gặp người chơi ở bậc mine, theo thứ tự. */
export function linesOf(peer: Peer, mine: number, clock: number): string[] {
  const { name, rank, age, known, bond } = peer;
  const stage = STAGES[rank];
  const realm = realmOf(stage);
  const lines: string[] = [];
  const pill = pillFor(peer);
  if (bond?.kind === 'grudge') {
    return ['Ngươi còn dám tới trước mặt ta à?', 'Trận đòn đó ta nhớ từng ngày mà tu. Chờ ta hơn bậc ngươi rồi tính.', ...(pill ? [`Nếu không kẹt vì thiếu ${itemById(pill).name} thì ta đã tìm ngươi từ lâu.`] : [])];
  }
  if (bond?.kind === 'favour') lines.push(hasPill(peer) ? 'Ân nhân! Viên đan đạo hữu cho, ta còn cất kỹ, chờ đúng lúc mới dùng.' : 'Ân nhân! Lại gặp được đạo hữu rồi.');
  else if (bond?.kind === 'repaid') lines.push('Cố nhân! Đường xa mà gặp được đạo hữu thì vui rồi.');
  else if (!known) lines.push(`Tại hạ ${name}, tán tu. Đạo hữu xưng hô thế nào?`);
  else {
    const years = clock - known.at;
    const before = known.rank === null || known.heard ? undefined : realmOf(STAGES[known.rank]);
    lines.push(
      before !== undefined && before < realm
        ? `Đạo hữu còn nhớ ${name} không? Lần trước gặp ta mới ${['Luyện Khí', 'Trúc Cơ', 'Kim Đan'][before]}, giờ đã khác rồi.`
        : years >= 2 && !known.heard
          ? `Lại gặp đạo hữu. Thoáng cái đã ${years} năm.`
          : 'Lại là đạo hữu à? Đúng là có duyên.',
    );
    if (realmOf(STAGES[mine]) > realm) lines.push('Đạo hữu tiến nhanh thật. Ta theo không kịp nữa rồi.');
  }
  if (bond?.vow) lines.push('Ta còn nợ đạo hữu một lần đứng canh. Khi nào đạo hữu phá cửa ải lớn, ta sẽ tới.');
  if (stage.lifespan - age <= OLD_YEARS) lines.push('Thọ nguyên của ta sắp cạn. Không đột phá được thì chắc đây là lần cuối gặp nhau.');
  const ahead = gateAhead(peer);
  if (ahead?.failed) lines.push('Ta đột phá hỏng, lùi mất tầng. Thôi, tích lại từ đầu.');
  else if (ahead) lines.push(ahead.gate === 'minor' ? 'Ta sắp chạm bình cảnh rồi, trong lòng cứ thấp thỏm.' : 'Ta sắp tới cửa ải lớn. Qua được thì sống thêm trăm năm, hỏng thì già đi.');
  if (pill) lines.push(`Giá mà có một viên ${itemById(pill).name} thì đỡ lo. Nhưng thứ đó đâu dễ kiếm.`);
  return [...lines, ...BY_REALM[realm]];
}

/** Bản lưu có đọc được không. */
export function isPeersRecord(record: PeersRecord): boolean {
  const known = (k: Known | undefined) => k !== undefined && (k.rank === null || k.rank in STAGES) && Number.isFinite(k.at) && typeof k.heard === 'boolean';
  const person = (p: Pick<Peer, 'id' | 'name' | 'look' | 'robe'>) => Number.isInteger(p.id) && typeof p.name === 'string' && PEER_LOOKS.includes(p.look) && Number.isInteger(p.robe) && p.robe >= 0 && p.robe < ROVER_ROBES;
  const bond = (b: Bond) => ['favour', 'repaid', 'grudge'].includes(b.kind) && Number.isFinite(b.at) && [undefined, true, false].includes(b.great) && [undefined, 'passed', 'failed'].includes(b.used) && [undefined, 'passed', 'failed'].includes(b.watched) && [undefined, true, false].includes(b.vow);
  const { clock, year, next, living, departed, rumours, calling, calledAt } = record;
  return (
    [clock, year, next, calledAt ?? 0].every(Number.isInteger) &&
    (calling === undefined || (living.some((p) => p.id === calling.id) && Number.isInteger(calling.since))) &&
    [living, departed, rumours].every(Array.isArray) &&
    living.every((p) => person(p) && [p.talent, p.age, p.progress].every(Number.isFinite) && p.rank >= 1 && p.rank in STAGES && p.peak in STAGES && (p.known === undefined || known(p.known)) && (!p.bond || bond(p.bond)) && (!p.spar || (Number.isFinite(p.spar.at) && typeof p.spar.beaten === 'boolean'))) &&
    departed.every((p) => person(p) && known(p.known) && Number.isFinite(p.at) && ['aged', 'lost', 'slain'].includes(p.ending)) &&
    rumours.every((r) => Number.isFinite(r.at) && typeof r.name === 'string' && r.what in NEWS)
  );
}
