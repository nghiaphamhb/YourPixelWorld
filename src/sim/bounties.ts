/**
 * Bảng treo thưởng ở phường thị và các thành: mỗi bảng mỗi năm ba tờ, mỗi loại việc một tờ. Mỗi lúc chỉ nhận một việc, xong thì lĩnh ở bảng nào cũng được.
 * Chỗ đặt bảng ở `src/world/fixtures.ts`.
 * Việc nào được dán do nhân vật và năm quyết định, nên tải lại trang không đổi được. Chuyến hộ tống đi ra sao thì ở `escort.ts`.
 */
import { Beast } from './beast.ts';
import { soulId, type SoulGrade } from './beastSouls.ts';
import { realmOf, STAGES, stageById } from './cultivation.ts';
import type { Cultivator } from './cultivator.ts';
import type { EscortEnd } from './escort.ts';
import { itemById, type HerbId, type ItemId } from './items.ts';
import { MARKET_SITE } from './market.ts';
import type { Navigator, Point } from './navigator.ts';
import { raider, type Raider } from './pack.ts';
import { SPECIES, type Species, type SpeciesId } from './species.ts';
import { hash2 } from '../world/noise.ts';

export const BOARD_SITE = MARKET_SITE;
export const ESCORT_TO = 'cang-vong-hai';

/** Mỗi bảng: số lệch để may rủi không trùng nhau, và chuyến hộ tống đi đâu, trả công gấp mấy. Thành Toái Tinh nằm trên đảo nhỏ: không có đường lớn nên không có chuyến nào, và ác thú ở gần hơn (`away`). Dời salt là đổi mọi tờ việc. */
export const CONTRACTS: Record<string, { salt: number; to?: string; pay?: number; away?: readonly [number, number] }> = {
  [BOARD_SITE]: { salt: 0, to: ESCORT_TO, pay: 1 },
  'vuong-truong-thuong-lang': { salt: 1000, to: BOARD_SITE, pay: 1.8 },
  'thien-do': { salt: 2000, to: 'thien-tru-son', pay: 1.2 },
  'thanh-toai-tinh': { salt: 3000, away: [640, 1300] },
};

export type JobKind = 'gather' | 'hunt' | 'escort';
export const JOB_KINDS: readonly JobKind[] = ['gather', 'hunt', 'escort'];

interface Gather {
  kind: 'gather';
  herb: HerbId;
  count: number;
  stones: number;
}

interface Hunt extends Point {
  kind: 'hunt';
  species: SpeciesId;
  /** Biệt danh của con này, đứng sau tên loài. */
  epithet: string;
  /** Bậc người chơi lúc nhận việc; sức con vật theo đó. */
  rank: number;
  stones: number;
  soul: ItemId;
  /** Đã hạ được, chờ về lĩnh thưởng. */
  slain: boolean;
}

interface Errand {
  kind: 'escort';
  /** Mã nơi phải đưa tới. */
  to: string;
  rank: number;
  stones: number;
}

/** site là nơi có tấm bảng đã dán tờ này. */
export type Job = (Gather | Hunt | Errand) & { site: string };

/** Một tấm bảng: tâm địa danh, và chỗ dựng bảng. */
export interface Board extends Point {
  id: string;
  board: Point;
}

/** Phần treo thưởng trong bản lưu. */
export interface BoardRecord {
  /** Năm của những tờ đã gỡ, theo đồng hồ thế gian (`Peers.clock`). */
  year: number;
  /** Dạng `mã địa danh/loại việc`. */
  gone: string[];
  job: Job | null;
}
export const newBoard = (): BoardRecord => ({ year: 0, gone: [], job: null });

/** Hái thuốc theo cảnh giới. Tiền công phải dưới giá Bà Lục bán, kẻo mua ở chợ rồi đem nộp cũng lời; `tests/bounties.test.ts` giữ điều này. */
const ORDERS: { herb: HerbId; count: number; stones: number }[][] = [
  [{ herb: 'blood-herb', count: 12, stones: 60 }, { herb: 'qi-flower', count: 5, stones: 60 }],
  [{ herb: 'night-flower', count: 10, stones: 160 }, { herb: 'qi-flower', count: 13, stones: 160 }],
  [{ herb: 'ice-lotus', count: 2, stones: 256 }, { herb: 'night-flower', count: 16, stones: 256 }],
  [{ herb: 'ice-lotus', count: 4, stones: 512 }],
];
export const HUNT_STONES = [80, 200, 400, 650];
const HUNT_SOULS: SoulGrade[] = [1, 2, 2, 3];
export const ESCORT_STONES = [100, 250, 500, 800];

/** Ác thú theo cảnh giới: là con đầu đàn nên khí huyết và sát thương còn nhân thêm `CHIEF`. Càng lên cao người chơi càng nhiều kỹ năng, nên nó phải dai hơn. Đo bằng `npm run balance -- treo-thuong`. */
const BEAST: Omit<Raider, 'id'>[] = [{ hits: 5, harm: 0.55 }, { hits: 9, harm: 0.55 }, { hits: 12, harm: 0.55 }, { hits: 18, harm: 0.55 }];
/** Con khó hơn người chơi quá chừng này bậc thì không treo thưởng, vì cách đánh của nó người mới chưa đỡ nổi. */
const HARDER = 3;
const EPITHETS = ['Tai Cụt', 'Chột Mắt', 'Ba Chân', 'Vằn Máu', 'Răng Gãy', 'Lưng Sẹo', 'Ăn Đêm', 'Đuôi Cụt', 'Mặt Quỷ', 'Già Làng'];

/** Con ác thú ở cách chợ từ chừng này tới chừng này pixel, tức 300 tới 900 mét; đường đi vòng không quá DETOUR lần đường thẳng. */
const AWAY = [2400, 7200] as const;
const DETOUR = 1.6;
const DEN_BERTH = 900;
const TRIES = 60;
/** Người chơi tới gần hơn NEAR thì nó hiện ra, xa hơn FAR thì cất đi. Phải rộng hơn tầm quét thần thức. */
const NEAR = 1200;
const FAR = 1500;
const CORPSE_SECONDS = 2;

export interface HuntGround {
  navigator: Pick<Navigator, 'findRoute'>;
  biomeAt(x: number, y: number): { key: string } | undefined;
  canStand(x: number, y: number): boolean;
  isCalm(p: Point): boolean;
  dens: readonly Point[];
  /** Người chơi đã thấy chỗ này chưa; bảng chưa thấy thì không chỉ tới. */
  knows?(p: Point): boolean;
}

/** mortal: phàm nhân chưa làm được; busy: đang nhận việc khác; gone: đã có người gỡ. */
export type TakeFailure = 'mortal' | 'busy' | 'gone';

const apart = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const rankOf = (me: Cultivator) => STAGES.indexOf(me.stage);

export class Bounties {
  /** Việc đang nhận. */
  job: Job | undefined;
  /** Bản lưu ghi đang hộ tống dở: tải lại trang là coi như bỏ giữa đường. */
  readonly lapsed: boolean;

  private year: number;
  private gone: string[];
  private readonly seed: number;
  private readonly boards: readonly Board[];
  private readonly ground: HuntGround;
  private beast: Beast | undefined;
  /** Chỗ ác thú nằm đã tìm cho bảng, năm và bậc nào, vì tìm đường khá lâu. */
  private readonly found = new Map<string, Hunt | undefined>();

  constructor(hero: string, boards: readonly Board[], ground: HuntGround, record: BoardRecord = newBoard()) {
    this.seed = [...hero].reduce((h, c) => (Math.imul(h, 33) + c.charCodeAt(0)) | 0, 11);
    this.boards = boards;
    this.ground = ground;
    this.year = record.year;
    this.gone = [...record.gone];
    this.lapsed = record.job?.kind === 'escort';
    this.job = record.job && !this.lapsed ? { ...record.job } : undefined;
  }

  /** Để lưu. */
  remembered(): BoardRecord {
    return { year: this.year, gone: [...this.gone], job: this.job ? { ...this.job } : null };
  }

  /** Những tờ của năm nay trên một tấm bảng, trừ tờ đã gỡ. */
  posts(me: Cultivator, year: number, site = BOARD_SITE): Job[] {
    return JOB_KINDS.filter((kind) => !this.isGone(kind, year, site)).flatMap((kind) => this.post(kind, me, year, site) ?? []);
  }

  takeBlock(me: Cultivator, kind: JobKind, year: number, site = BOARD_SITE): TakeFailure | undefined {
    if (this.job) return 'busy';
    if (this.isGone(kind, year, site)) return 'gone';
    return kind !== 'gather' && !me.stage.level ? 'mortal' : undefined;
  }

  /** Gỡ một tờ xuống. Từ lúc này tờ đó coi như đã dùng. */
  take(me: Cultivator, kind: JobKind, year: number, site = BOARD_SITE): Job | undefined {
    if (me.dead || this.takeBlock(me, kind, year, site)) return undefined;
    const job = this.post(kind, me, year, site);
    if (!job) return undefined;
    if (this.year !== year) [this.year, this.gone] = [year, []];
    this.gone.push(`${site}/${kind}`);
    this.job = job;
    return job;
  }

  /** Bỏ việc đang nhận; không mất gì ngoài tờ đó. */
  drop(): void {
    this.job = undefined;
    this.beast = undefined;
  }

  /** Đủ để về bảng lĩnh thưởng chưa. */
  isReady(me: Cultivator): boolean {
    const { job } = this;
    return job?.kind === 'gather' ? (me.bag[job.herb] ?? 0) >= job.count : job?.kind === 'hunt' && job.slain;
  }

  /** Nộp việc ở bảng. */
  collect(me: Cultivator): { stones: number; item?: ItemId } | undefined {
    const { job } = this;
    if (!job || me.dead || !this.isReady(me)) return undefined;
    if (job.kind === 'gather') me.take(job.herb, -job.count);
    return this.pay(me, job);
  }

  /** Chuyến hộ tống xong: tới nơi thì được trả công ngay tại chỗ. */
  conclude(me: Cultivator, ending: EscortEnd): { stones: number } | undefined {
    const { job } = this;
    if (job?.kind !== 'escort') return undefined;
    if (ending === 'delivered') return this.pay(me, job);
    this.drop();
    return undefined;
  }

  /** Con ác thú đang có mặt, kể cả ảo ảnh của nó. */
  get beasts(): Beast[] {
    return this.beast ? [this.beast, ...this.beast.images.filter((image) => !image.down)] : [];
  }

  /** Nơi cần tới cho việc đang nhận; chuyến hộ tống thì nơi gọi tự chỉ. */
  target(me: Cultivator): Point | undefined {
    const { job } = this;
    if (this.isReady(me)) return this.nearest(me.body).board;
    if (job?.kind !== 'hunt') return undefined;
    return this.beast && !this.beast.down ? this.beast : job;
  }

  /** Con ác thú hiện ra khi người chơi tới gần, cất đi khi ở xa. Trả về nó nếu vừa bị hạ. */
  update(eyes: readonly Point[]): Beast | undefined {
    const { job, beast } = this;
    const away = (p: Point) => Math.min(...eyes.map((e) => apart(e, p)));
    if (beast) {
      if (beast.down) {
        if (beast.fallen > CORPSE_SECONDS) this.beast = undefined;
        if (job?.kind !== 'hunt' || job.slain) return undefined;
        job.slain = true;
        return beast;
      }
      if (away(beast) > FAR) this.beast = undefined;
    } else if (job?.kind === 'hunt' && !job.slain && away(job) < NEAR) {
      this.beast = new Beast(wanted(job), 'treo-thuong', job, 0, this.ground.canStand, true);
    }
    return undefined;
  }

  /** Tấm bảng gần nhất trong những tấm đã thấy; chưa thấy tấm nào thì là tấm đã nhận việc. */
  private nearest(from: Point): Board {
    const known = this.boards.filter((b) => b.id === this.job?.site || this.ground.knows?.(b.board));
    return known.reduce((a, b) => (apart(b.board, from) < apart(a.board, from) ? b : a));
  }

  private isGone(kind: JobKind, year: number, site: string): boolean {
    return this.year === year && this.gone.includes(`${site}/${kind}`);
  }

  private pay(me: Cultivator, job: Job): { stones: number; item?: ItemId } {
    const item = job.kind === 'hunt' ? job.soul : undefined;
    me.stones += job.stones;
    if (item) me.take(item);
    this.drop();
    return { stones: job.stones, item };
  }

  private post(kind: JobKind, me: Cultivator, year: number, site: string): Job | undefined {
    const rank = rankOf(me);
    const realm = Math.max(0, realmOf(me.stage));
    const { salt, to, pay = 1 } = CONTRACTS[site];
    if (kind === 'escort') return to ? { kind, site, to, rank, stones: Math.round((ESCORT_STONES[realm] * pay) / 10) * 10 } : undefined;
    if (kind === 'hunt') {
      const hunt = this.hunt(rank, realm, year, site);
      return hunt && { ...hunt, site };
    }
    // Phàm nhân thì chỉ nhờ hái thứ mọc ngay đồng cỏ.
    const orders = rank ? ORDERS[realm] : ORDERS[0].slice(0, 1);
    return { kind, site, ...orders[Math.floor(this.roll(year, salt + 1) * orders.length)] };
  }

  private hunt(rank: number, realm: number, year: number, site: string): Hunt | undefined {
    const key = `${site},${year},${rank}`;
    if (!this.found.has(key)) this.found.set(key, this.track(rank, realm, year, site));
    return this.found.get(key);
  }

  /** Tìm một chỗ ngoài hoang dã đi bộ tới được, và một loài sống ở đất đó. */
  private track(rank: number, realm: number, year: number, site: string): Hunt | undefined {
    const { ground } = this;
    const market = this.boards.find((b) => b.id === site)!;
    const { salt, away = AWAY } = CONTRACTS[site];
    for (let i = 0; i < TRIES; i++) {
      const angle = this.roll(year, salt + 10 + i * 3) * Math.PI * 2;
      const far = away[0] + this.roll(year, salt + 11 + i * 3) * (away[1] - away[0]);
      const at = { x: Math.round(market.x + Math.cos(angle) * far), y: Math.round(market.y + Math.sin(angle) * far) };
      const biome = ground.biomeAt(at.x, at.y)?.key;
      if (!biome || !ground.canStand(at.x, at.y) || ground.isCalm(at) || ground.dens.some((d) => apart(d, at) < DEN_BERTH)) continue;
      const kinds = SPECIES.filter((s) => s.soul && s.habitats.includes(biome) && STAGES.indexOf(stageById(s.stage)) <= Math.max(1, rank) + HARDER);
      if (!kinds.length) continue;
      const { points, end } = ground.navigator.findRoute(market, at);
      if (apart(end, at) > 12 || points.reduce((sum, p, j) => sum + (j ? apart(points[j - 1], p) : 0), 0) > far * DETOUR) continue;
      const species = kinds[Math.floor(this.roll(year, salt + 12 + i * 3) * kinds.length)];
      const epithet = EPITHETS[Math.floor(this.roll(year, salt + 2) * EPITHETS.length)];
      return { kind: 'hunt', species: species.id, epithet, rank: Math.max(1, rank), ...at, stones: HUNT_STONES[realm], soul: soulId(species.soul!.element, HUNT_SOULS[realm]), slain: false };
    }
    return undefined;
  }

  /** Số may rủi cố định theo nhân vật và năm. */
  private roll(year: number, salt: number): number {
    return hash2(this.seed, year, 500 + salt);
  }
}

/** Con ác thú của tờ này, sức theo bậc người chơi lúc nhận việc. */
export const wanted = ({ species, rank, epithet }: Pick<Hunt, 'species' | 'rank' | 'epithet'>): Species => ({ ...raider({ id: species, ...BEAST[Math.max(0, realmOf(STAGES[rank]))] }, rank), epithet, flock: undefined });

/** Tên con ác thú, không kèm chữ đầu đàn. */
export const quarryName = ({ species, epithet }: Pick<Hunt, 'species' | 'epithet'>): string => `${SPECIES.find((s) => s.id === species)!.name} ${epithet}`;

const isCount = (v: unknown) => Number.isInteger(v) && (v as number) >= 0;

const isSheet = (key: unknown) => {
  const [site, kind, ...rest] = String(key).split('/');
  return !rest.length && site in CONTRACTS && JOB_KINDS.includes(kind as JobKind);
};

/** Bản lưu 27 chỉ có bảng ở Bến Đá, nên không ghi tên nơi. */
export function nameBoards(record: BoardRecord): void {
  record.gone = record.gone.map((kind) => `${BOARD_SITE}/${kind}`);
  if (record.job) record.job.site = BOARD_SITE;
  if (record.job?.kind === 'escort') record.job.to = ESCORT_TO;
}

/** Phần treo thưởng đọc từ bản lưu có lành lặn không. */
export function isBoardRecord(record: BoardRecord | undefined): boolean {
  if (!record || !isCount(record.year) || !Array.isArray(record.gone) || !record.gone.every(isSheet)) return false;
  const { job } = record;
  if (job === null) return true;
  if (!job || !isCount(job.stones) || !(job.site in CONTRACTS)) return false;
  if (job.kind === 'gather') return isCount(job.count) && Boolean(itemById(job.herb));
  if (job.kind === 'escort') return job.rank in STAGES && typeof job.to === 'string';
  return job.kind === 'hunt' && SPECIES.some((s) => s.id === job.species) && typeof job.epithet === 'string' && job.rank in STAGES && [job.x, job.y].every(Number.isFinite) && typeof job.slain === 'boolean' && Boolean(itemById(job.soul));
}
