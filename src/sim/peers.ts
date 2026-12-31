/**
 * Đồng đạo: những tu sĩ có tên sống cùng thời với người chơi. Cứ một năm tuổi của người chơi trôi qua thì họ cũng tu luyện,
 * đột phá, già đi hoặc chết. Ở đây chỉ tính họ sống ra sao; lúc gặp ngoài đường thì họ là một `Rover`.
 */
import { hash2 } from '../world/noise.ts';
import { GATES, type GateKind } from './breakthrough.ts';
import { realmOf, STAGES } from './cultivation.ts';
import { DAYS_PER_YEAR } from './cultivator.ts';
import { POOR_ROOT, START_STATS } from './origins.ts';
import { isVeiled, ROVER_ROBES, type RoverDesign } from './rovers.ts';

/** Điều người chơi biết về một người: bậc lần cuối gặp hoặc nghe nói tới, null là không nhìn thấu. */
export interface Known {
  rank: number | null;
  /** Năm nào, theo đồng hồ của `Peers`. */
  at: number;
  /** Chỉ nghe đồn chứ không gặp tận mặt. */
  heard: boolean;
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
  what: Exclude<GateKind, 'minor'> | 'aged' | 'lost';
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
const ODDS: Record<Exclude<GateKind, 'minor'>, number> = { major: 0.45, core: 0.35, soul: 0.25 };
const MINOR_ODDS = [0.6, 0.5, 0.45, 0.4];
/** Mỗi năm có chừng này phần bỏ mạng ngoài hoang dã. */
const PERIL = 0.005;
/** Mới có chừng này người qua Luyện Khí thì ai Trúc Cơ cũng thành chuyện lạ; đông hơn thì chỉ người quen mới đáng kể. */
const RARE_FOUNDERS = 6;
const MOST_RUMOURS = 5;
const MOST_DEPARTED = 20;
/** Người quen dễ gặp lại hơn người lạ chừng này lần. */
const FAMILIAR = 3;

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
  private readonly seed: number;

  /** hero là mã nhân vật: cùng mã thì ra cùng những người đó, cùng số phận, tải lại trang không đổi được. */
  constructor(hero: string, ageDays: number, record?: PeersRecord | null) {
    this.seed = [...hero].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) | 0, 7);
    if (record) {
      const { clock, year, next, living, departed, rumours } = structuredClone(record);
      [this.clock, this.year, this.next, this.living, this.departed, this.rumours] = [clock, year, next, living, departed, rumours];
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
    const { clock, year, next, living, departed, rumours } = this;
    return { clock, year, next, living, departed, rumours };
  }

  /** Cho mọi người sống tới năm tuổi này của người chơi; trả về tin đồn mới. Người đang ở ngay quanh đây (present) thì chưa chết vội. */
  pass(ageDays: number, present: ReadonlySet<number> = new Set()): Rumour[] {
    const now = Math.floor(ageDays / DAYS_PER_YEAR);
    // Đoạt xá thì tuổi có thể nhỏ đi.
    if (now < this.year) this.year = now;
    const fresh: Rumour[] = [];
    for (; this.year < now; this.year++) {
      const told = this.live(present);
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

  /** Bị người chơi giết hoặc chiếm thân xác. */
  slay(id: number): void {
    const peer = this.byId(id);
    if (peer) this.bury(peer, 'slain');
  }

  /** Một đồng đạo đang đi ngang, không phải người đã ở quanh đây; người quen dễ gặp lại hơn. */
  passerby(mine: number, present: ReadonlySet<number>, random: () => number): RoverDesign | undefined {
    const free = this.living.filter((p) => !present.has(p.id));
    const chances = free.map((p) => (p.known ? FAMILIAR : 1));
    let roll = random() * chances.reduce((a, b) => a + b, 0);
    const peer = free.find((_, i) => (roll -= chances[i]) < 0);
    if (!peer) return undefined;
    const { id, name, look, robe, rank } = peer;
    return { kind: 'drifter', name, look, robe, rank, level: STAGES[rank].level, peer: { id, lines: linesOf(peer, mine, this.clock) } };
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
  private live(present: ReadonlySet<number>): Rumour | undefined {
    this.clock++;
    this.version++;
    const news: (Rumour & { known: boolean })[] = [];
    for (const peer of [...this.living]) {
      const known = peer.known !== undefined;
      const tell = (what: Rumour['what']) => news.push({ at: this.clock, name: peer.name, what, known });
      peer.age++;
      this.cultivate(peer, (gate) => {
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

  /** Tu luyện một năm. Cửa ải nào đã qua thì không chắn lại; hỏng thì lùi một tầng như người chơi. */
  private cultivate(peer: Peer, onRealm: (gate: Exclude<GateKind, 'minor'>) => void): void {
    peer.progress += YEARLY * peer.talent;
    for (let tries = 0; peer.rank < STAGES.length - 1 && peer.progress >= STAGES[peer.rank].need; tries++) {
      const stage = STAGES[peer.rank];
      const gate = peer.rank >= peer.peak ? stage.gate : undefined;
      if (gate && this.roll(peer.id, 30 + tries) >= (gate === 'minor' ? MINOR_ODDS[realmOf(stage)] : ODDS[gate])) {
        peer.rank = Math.max(1, peer.rank - 1);
        peer.progress = 0;
        peer.age += GATES[gate].years;
        return;
      }
      peer.progress -= stage.need;
      peer.rank++;
      peer.peak = Math.max(peer.peak, peer.rank);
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

/** Những gì người này sẽ nói khi gặp người chơi ở bậc mine, theo thứ tự. */
export function linesOf({ name, rank, peak, age, progress, known }: Peer, mine: number, clock: number): string[] {
  const stage = STAGES[rank];
  const realm = realmOf(stage);
  const lines: string[] = [];
  if (!known) lines.push(`Tại hạ ${name}, tán tu. Đạo hữu xưng hô thế nào?`);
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
  if (stage.lifespan - age <= OLD_YEARS) lines.push('Thọ nguyên của ta sắp cạn. Không đột phá được thì chắc đây là lần cuối gặp nhau.');
  else if (peak > rank) lines.push('Ta vừa đột phá hỏng, lùi mất một tầng. Thôi, tích lại từ đầu.');
  else if (stage.gate && progress > stage.need * 0.5) lines.push(stage.gate === 'minor' ? 'Ta sắp chạm bình cảnh rồi, trong lòng cứ thấp thỏm.' : 'Ta sắp tới cửa ải lớn. Qua được thì sống thêm trăm năm, hỏng thì già đi.');
  return [...lines, ...BY_REALM[realm]];
}

/** Bản lưu có đọc được không. */
export function isPeersRecord(record: PeersRecord): boolean {
  const known = (k: Known | undefined) => k !== undefined && (k.rank === null || k.rank in STAGES) && Number.isFinite(k.at) && typeof k.heard === 'boolean';
  const person = (p: Pick<Peer, 'id' | 'name' | 'look' | 'robe'>) => Number.isInteger(p.id) && typeof p.name === 'string' && PEER_LOOKS.includes(p.look) && Number.isInteger(p.robe) && p.robe >= 0 && p.robe < ROVER_ROBES;
  const { clock, year, next, living, departed, rumours } = record;
  return (
    [clock, year, next].every(Number.isInteger) &&
    [living, departed, rumours].every(Array.isArray) &&
    living.every((p) => person(p) && [p.talent, p.age, p.progress].every(Number.isFinite) && p.rank >= 1 && p.rank in STAGES && p.peak in STAGES && (p.known === undefined || known(p.known))) &&
    departed.every((p) => person(p) && known(p.known) && Number.isFinite(p.at) && ['aged', 'lost', 'slain'].includes(p.ending)) &&
    rumours.every((r) => Number.isFinite(r.at) && typeof r.name === 'string' && r.what in NEWS)
  );
}
