/**
 * Đại hội tỷ thí ở Thiên Đô: cứ TOURNEY_EVERY năm một kỳ, tám người cùng cảnh giới đấu loại ba vòng, người chơi là một trong số đó.
 * Ở đây là lịch, người dự, nhánh đấu, phần thưởng và sổ các kỳ; luật từng trận ở `match.ts`, lối đánh ở `styles.ts`, nối vào game ở `src/tourneyHub.ts`.
 * May rủi lấy từ mã nhân vật và số kỳ, nên tải lại trang không đổi được ai đấu với ai.
 */
import { hash2 } from '../world/noise.ts';
import type { SoulGrade } from './beastSouls.ts';
import { realmOf, STAGES, type Stage } from './cultivation.ts';
import type { Cultivator } from './cultivator.ts';
import type { ItemId } from './items.ts';
import { HUNTED_FROM, SECT_ROBE, type RoverDesign } from './rovers.ts';
import type { StyleId } from './styles.ts';
import { ranked } from './warband.ts';

/** Mấy năm một kỳ, và ghi danh mở mấy năm; đều theo đồng hồ thế gian (`Peers.clock`). */
export const TOURNEY_EVERY = 12;
/** Chấp sự ghi danh, đứng cạnh lôi đài. */
export const REGISTRAR = 'Ngô Bá Khánh';
export const ENTRY_YEARS = 3;
export const ROUNDS = ['Vòng đầu', 'Bán kết', 'Chung kết'] as const;
/** Sổ giữ lại chừng này kỳ gần nhất. */
const KEPT = 6;

/** Sức đánh và khí huyết của đối thủ so với tu sĩ thường cùng bậc, theo cảnh giới, rồi nhân theo vòng. Đo bằng `npm run balance -- dai-hoi`. */
const TOUGH = [{ might: 0.9, stamina: 3 }, { might: 1.1, stamina: 4.1 }, { might: 1, stamina: 4.5 }, { might: 1.4, stamina: 5.5 }] as const;
const ROUND_TOUGH = [0.88, 1, 1.05] as const;
export function mightAt(rank: number, round: number): { might: number; stamina: number } {
  const { might, stamina } = TOUGH[Math.max(0, realmOf(STAGES[rank]))];
  return { might: might * ROUND_TOUGH[round], stamina: stamina * ROUND_TOUGH[round] };
}

/** Theo cảnh giới, từ Luyện Khí tới Nguyên Anh. */
export const PRIZES = { champion: [150, 400, 900, 1800], second: [60, 150, 350, 700] } as const;
/** Thắng trận của vòng nào thì được cảm ngộ bằng chừng này phần tu vi một tầng; đang ở tông môn thì thêm cống hiến. */
export const INSIGHTS = [0.15, 0.25, 0.6] as const;
export const WIN_MERIT = 20;
/** Vô địch thì chọn một: viên đan cho cửa ải trước mặt, hoặc một thú hồn cấp này. */
export const PRIZE_PILLS: readonly ItemId[] = ['foundation-pill', 'core-pill', 'soul-pill', 'life-pill'];
export const PRIZE_SOULS: readonly SoulGrade[] = [1, 2, 2, 3];

/** Đồng đạo hơn kém quá chừng này tầng thì không cùng đài; và nhiều nhất chừng này người được mời. */
export const PEER_GAP = 2;
const MOST_PEERS = 3;
/** Hai người khác đấu với nhau: ngang tầng thì năm ăn năm thua, hơn một tầng thì thêm chừng này. */
const EDGE = 0.2;

const seedOf = (hero: string) => [...hero].reduce((h, c) => (Math.imul(h, 41) + c.charCodeAt(0)) | 0, 11);

export type StarId = 'van-an-tong' | 'thai-hu-kiem-phai' | 'han-nguyet-cung' | 'thien-tru-son';

/** Thiên kiêu: người trẻ giỏi nhất của mỗi tông môn, kỳ nào cũng có mặt và lên bậc cùng người chơi. */
export interface Star {
  id: StarId;
  name: string;
  look: string;
  robe: number;
  sect: string;
  style: StyleId;
  /** Lối đánh và cách đối phó, hiện ở nhánh đấu. */
  manner: string;
  /** Lời chào lần đầu gặp trên đài, khi lần trước người chơi thắng, khi lần trước người chơi thua. */
  first: string;
  beaten: string;
  victor: string;
  /** Vừa thua người chơi, vừa thắng người chơi. */
  loses: string;
  wins: string;
}

export const STARS: readonly Star[] = [
  {
    id: 'van-an-tong', name: 'Đinh Lan Chi', look: 'star-alchemist', robe: SECT_ROBE, sect: 'Vân Ẩn Tông', style: 'furnace',
    manner: 'ném lò đan, chỗ rơi thành đám lửa. Yếu máu thì vận công hồi lại một lần, chém trúng là đứt.',
    first: 'Lò của ta nóng lắm, đừng đứng yên một chỗ nhé.', beaten: 'Lần trước ta để lửa nhỏ quá. Lần này thì không.', victor: 'Lại là bạn à? Vết bỏng lần trước lành chưa?',
    loses: 'Mẻ này hỏng rồi. Ta phục.', wins: 'Đứng trong lửa lâu quá rồi đấy!',
  },
  {
    id: 'thai-hu-kiem-phai', name: 'Phạm Trục Phong', look: 'star-sword', robe: SECT_ROBE + 1, sect: 'Thái Hư Kiếm Phái', style: 'pierce',
    manner: 'kiếm khí đâm thẳng một đường dài. Bước ngang ra là tránh được; còn nửa máu thì đâm liền hai lần.',
    first: 'Kiếm của ta chỉ biết đi thẳng. Mời!', beaten: 'Ta về luyện lại một nhát đó suốt mười hai năm.', victor: 'Bạn còn đứng giữa đường kiếm của ta nữa không?',
    loses: 'Nhát đó… ta không thấy kịp. Hay lắm!', wins: 'Đường thẳng là đường ngắn nhất.',
  },
  {
    id: 'han-nguyet-cung', name: 'Dư Tố Sương', look: 'star-frost', robe: SECT_ROBE + 2, sect: 'Hàn Nguyệt Cung', style: 'frost',
    manner: 'nổ một vòng băng quanh mình, dính thì chậm chân. Thấy vòng thì lùi ra hoặc nhảy.',
    first: 'Trời sắp lạnh đấy.', beaten: 'Lần trước ta nương tay. Chỉ một chút thôi.', victor: 'Chân đã hết tê chưa?',
    loses: 'Tuyết tan rồi. Bạn thắng.', wins: 'Lại gần ta thì phải chịu rét.',
  },
  {
    id: 'thien-tru-son', name: 'Mạnh Bàn Sơn', look: 'star-mountain', robe: 0, sect: 'Thiên Trụ Sơn', style: 'bulwark',
    manner: 'giơ thế thủ rồi dội lại mọi đòn đã nhận. Thấy giơ tay thì ngừng chém, hết thế thủ là lúc hở.',
    first: 'Cứ đánh đi. Ta đứng đây.', beaten: 'Ta đã nghĩ mười hai năm về lúc ta hở sườn.', victor: 'Nóng vội như lần trước thì lại thua thôi.',
    loses: 'Ngươi biết chờ. Ta thua không oan.', wins: 'Núi có đánh ai đâu. Ngươi tự đâm đầu vào đấy.',
  },
];
export const starById = (id: StarId): Star => STARS.find((s) => s.id === id)!;
/** Mọi kiểu người của thiên kiêu, để kiểm tra kiểu nào cũng có hình. */
export const STAR_LOOKS: readonly string[] = STARS.map((s) => s.look);

/** Một người trong nhánh đấu; không có design là người chơi. */
export interface Entrant {
  name: string;
  design?: RoverDesign;
  star?: StarId;
  /** Hơn người chơi mấy tầng. */
  edge: number;
}

export interface Crown {
  edition: number;
  name: string;
  mine?: boolean;
}

export interface TourneyRecord {
  /** Kỳ gần nhất đã dự, và lúc đó ở cảnh giới nào (0 là Luyện Khí). */
  entered: number;
  realm: number;
  /** Đang thi dở: đã thắng mấy trận. null là không thi. Mở game mà thấy số ở đây là đã bỏ dở, xử thua. */
  wins: number | null;
  /** Kỳ gần nhất người chơi vô địch. */
  crowned: number;
  /** Vô địch ở cảnh giới này mà chưa chọn phần thưởng. */
  owed: number | null;
  /** Kỳ gần nhất đã mời; người chơi từ chối thì không mời lại. */
  invited: number;
  /** Khôi thủ các kỳ, mới trước cũ sau. */
  crowns: Crown[];
  /** Lần gần nhất gặp từng thiên kiêu thì người chơi thắng hay thua. */
  met: Partial<Record<StarId, 'won' | 'lost'>>;
}

export type EntryBlock = 'closed' | 'mortal' | 'sin' | 'done';

/** Nhánh đấu của một kỳ: tám chỗ, người chơi ở chỗ đầu. */
export class Contest {
  readonly edition: number;
  /** Bậc của người chơi lúc ghi danh, thứ tự trong STAGES. */
  readonly mine: number;
  readonly entrants: readonly Entrant[];
  /** Chỗ của những người còn lại ở từng vòng: tám, bốn, hai, rồi một. */
  readonly rounds: number[][] = [[0, 1, 2, 3, 4, 5, 6, 7]];
  private readonly roll: (salt: number) => number;

  constructor(edition: number, mine: number, entrants: readonly Entrant[], roll: (salt: number) => number) {
    this.edition = edition;
    this.mine = mine;
    this.entrants = entrants;
    this.roll = roll;
  }

  /** Đang ở vòng mấy, tính từ 0. */
  get round(): number {
    return this.rounds.length - 1;
  }

  /** Đối thủ sắp gặp; người chơi đã bị loại hoặc đã vô địch thì undefined. */
  get rival(): Entrant | undefined {
    const left = this.rounds[this.round];
    return left.length > 1 && left[0] === 0 ? this.entrants[left[1]] : undefined;
  }

  get champion(): Entrant | undefined {
    const left = this.rounds[this.round];
    return left.length === 1 ? this.entrants[left[0]] : undefined;
  }

  /** Người chơi xong một trận: các cặp khác của vòng đó cũng xong. Thua thì đánh nốt cả giải. Trả về những cặp khác vừa đấu. */
  settle(won: boolean): { winner: Entrant; loser: Entrant }[] {
    const others = this.playRound(won);
    while (!won && !this.champion) this.playRound(false);
    return others;
  }

  private playRound(won: boolean): { winner: Entrant; loser: Entrant }[] {
    const left = this.rounds[this.round];
    const next: number[] = [];
    const others: { winner: Entrant; loser: Entrant }[] = [];
    for (let i = 0; i < left.length; i += 2) {
      const [a, b] = [left[i], left[i + 1]];
      const mine = a === 0;
      const first = mine ? won : this.roll(40 + this.round * 8 + i) < 0.5 + EDGE * (this.entrants[a].edge - this.entrants[b].edge);
      next.push(first ? a : b);
      if (!mine) others.push({ winner: this.entrants[first ? a : b], loser: this.entrants[first ? b : a] });
    }
    this.rounds.push(next);
    return others;
  }
}

export const newTourneyRecord = (): TourneyRecord => ({ entered: 0, realm: 0, wins: null, crowned: 0, owed: null, invited: 0, crowns: [], met: {} });

export class Tourney {
  readonly record: TourneyRecord;
  /** Kỳ đang thi. */
  contest: Contest | undefined;
  /** Mở game thấy kỳ trước bỏ dở: đã thắng mấy trận, và tiền á quân nếu dở ở chung kết. */
  lapsed: { wins: number; stones: number } | undefined;
  private readonly seed: number;

  constructor(hero: string, record?: TourneyRecord | null) {
    this.seed = seedOf(hero);
    this.record = record ? structuredClone(record) : newTourneyRecord();
    const { wins, realm, entered } = this.record;
    if (wins === null) return;
    this.lapsed = { wins, stones: wins === 2 ? PRIZES.second[realm] : 0 };
    this.record.wins = null;
    this.crown(entered, { name: this.absentee(entered) });
  }

  // ——— Lịch ———

  /** Kỳ mới nhất đã tới, đếm từ 1; 0 là chưa có kỳ nào. */
  edition(year: number): number {
    return Math.max(0, Math.floor(year / TOURNEY_EVERY));
  }

  /** Còn ghi danh được mấy năm nữa; 0 là đã đóng. */
  openFor(year: number): number {
    const edition = this.edition(year);
    return edition ? Math.max(0, edition * TOURNEY_EVERY + ENTRY_YEARS - year) : 0;
  }

  /** Còn mấy năm tới kỳ sau. */
  nextIn(year: number): number {
    return (this.edition(year) + 1) * TOURNEY_EVERY - year;
  }

  block(me: Cultivator, year: number): EntryBlock | undefined {
    if (!this.openFor(year)) return 'closed';
    if (this.record.entered >= this.edition(year)) return 'done';
    if (realmOf(me.stage) < 0) return 'mortal';
    return me.sin >= HUNTED_FROM ? 'sin' : undefined;
  }

  /** Người chơi đang giữ danh hiệu Khôi thủ: từ lúc thắng tới khi kỳ sau mở. */
  reigns(year: number): boolean {
    return this.record.crowned > 0 && this.record.crowned >= this.edition(year);
  }

  /** Sang năm: kỳ nào đã đóng ghi danh mà người chơi không dự thì vẫn có người vô địch. Trả về người đó nếu vừa mới biết. */
  pass(year: number): Crown | undefined {
    const edition = this.edition(year);
    if (this.contest || !edition || this.openFor(year) || this.record.entered >= edition || this.record.crowns.some((c) => c.edition === edition)) return undefined;
    return this.crown(edition, { name: this.absentee(edition) });
  }

  // ——— Một kỳ ———

  /** Ghi danh. peers là những đồng đạo dự được, người nên mời trước đứng đầu. Ghi sổ ngay, tải lại trang giữa chừng là xử thua. */
  enter(me: Cultivator, year: number, peers: readonly RoverDesign[]): Contest | undefined {
    if (this.block(me, year)) return undefined;
    const edition = this.edition(year);
    Object.assign(this.record, { entered: edition, realm: realmOf(me.stage), wins: 0, invited: edition });
    const roll = (salt: number) => this.roll(edition, salt);
    return (this.contest = new Contest(edition, STAGES.indexOf(me.stage), draw(me, peers, roll), roll));
  }

  /** Người chơi vừa xong trận của vòng này; fought là có đánh thật chứ không phải bỏ cuộc. Trả về những cặp khác vừa đấu. */
  settle(won: boolean, fought = true): { winner: Entrant; loser: Entrant }[] {
    const { contest, record } = this;
    const rival = contest?.rival;
    if (!contest || !rival) return [];
    const others = contest.settle(won);
    if (rival.star && fought) record.met[rival.star] = won ? 'won' : 'lost';
    if (won) record.wins = (record.wins ?? 0) + 1;
    const { champion } = contest;
    if (champion) {
      record.wins = null;
      const mine = !champion.design;
      this.crown(contest.edition, { name: champion.name, mine });
      if (mine) {
        record.crowned = contest.edition;
        record.owed = record.realm;
      }
    }
    return others;
  }

  /** Vô địch chọn xong phần thưởng. */
  collect(): void {
    this.record.owed = null;
  }

  private crown(edition: number, { name, mine }: { name: string; mine?: boolean }): Crown {
    const crown: Crown = { edition, name, ...(mine && { mine }) };
    this.record.crowns = [crown, ...this.record.crowns.filter((c) => c.edition !== edition)].slice(0, KEPT);
    return crown;
  }

  /** Kỳ người chơi không dự thì ai thắng. */
  private absentee(edition: number): string {
    return STARS[Math.floor(this.roll(edition, 90) * STARS.length)].name;
  }

  private roll(edition: number, salt: number): number {
    return hash2(this.seed, edition, 8000 + salt);
  }
}

/** Người hơn người chơi edge tầng. Không vượt khỏi cảnh giới của người chơi: hết tầng thì chỉ mạnh thêm hoặc yếu đi chừng ấy. */
export function contender(mine: number, edge: number, design: RoverDesign): RoverDesign {
  const realm = realmOf(STAGES[mine]);
  const all = STAGES.flatMap((s: Stage, i) => (realmOf(s) === realm ? [i] : []));
  const [low, high] = [all[0], all[all.length - 1]];
  const rank = Math.max(low, Math.min(high, mine + edge));
  const step = (STAGES[high].level - STAGES[low].level) / (high - low);
  return { ...design, rank, level: STAGES[rank].level + (mine + edge - rank) * step };
}

/**
 * Xếp nhánh: chỗ 1 là đối thủ vòng đầu (kém một hai tầng), chỗ 2, 3 là bán kết (ngang tầng), chỗ 4 tới 7 là nửa bên kia (hơn một hai tầng).
 * Đồng đạo có bậc thật nên vào đúng chỗ hợp với mình; thiên kiêu thì chia ra; còn trống là tán tu.
 */
function draw(me: Cultivator, peers: readonly RoverDesign[], roll: (salt: number) => number): Entrant[] {
  const mine = STAGES.indexOf(me.stage);
  const places: (Entrant | undefined)[] = [{ name: me.name, edge: 0 }, ...Array<undefined>(7)];
  let salt = 0;
  const edgeOf = (place: number) => (place === 1 ? -1 - Math.round(roll(salt++)) : place < 4 ? 0 : 1 + Math.round(roll(salt++)));
  const stars = [...STARS].map((star, i) => ({ star, at: roll(60 + i) })).sort((a, b) => a.at - b.at);
  const seats = roll(70) < 0.4 ? [1, 3, 4, 6] : [2, 4, 5, 7];
  stars.forEach(({ star }, i) => {
    const edge = edgeOf(seats[i]);
    places[seats[i]] = { name: star.name, star: star.id, edge, design: contender(mine, edge, { kind: 'disciple', name: star.name, look: star.look, robe: star.robe, rank: mine, level: 0 }) };
  });
  let invited = 0;
  for (const design of peers) {
    const edge = design.rank - mine;
    if (invited >= MOST_PEERS || Math.abs(edge) > PEER_GAP || realmOf(STAGES[design.rank]) !== realmOf(me.stage)) continue;
    const place = (edge < 0 ? [1] : edge ? [4, 5, 6, 7] : [2, 3]).find((i) => !places[i]);
    if (place === undefined) continue;
    places[place] = { name: design.name, design, edge };
    invited++;
  }
  let draws = 100;
  for (let i = 1; i < places.length; i++) {
    if (places[i]) continue;
    const edge = edgeOf(i);
    let design: RoverDesign;
    // Trong một kỳ không có hai người trùng tên.
    do design = ranked('drifter', mine, () => roll(draws++));
    while (places.some((p) => p?.name === design.name));
    places[i] = { name: design.name, edge, design: contender(mine, edge, design) };
  }
  return places as Entrant[];
}

export function isTourneyRecord(value: unknown): value is TourneyRecord {
  const r = value as TourneyRecord | null;
  const whole = (n: unknown) => Number.isInteger(n) && (n as number) >= 0;
  const realm = (n: unknown) => whole(n) && (n as number) < PRIZES.champion.length;
  return (
    typeof r === 'object' && r !== null && [r.entered, r.crowned, r.invited].every(whole) && realm(r.realm) &&
    (r.wins === null || (whole(r.wins) && r.wins < ROUNDS.length)) && (r.owed === null || realm(r.owed)) &&
    Array.isArray(r.crowns) && r.crowns.every((c) => whole(c?.edition) && typeof c.name === 'string') &&
    typeof r.met === 'object' && r.met !== null && Object.entries(r.met).every(([id, how]) => STARS.some((s) => s.id === id) && (how === 'won' || how === 'lost'))
  );
}
