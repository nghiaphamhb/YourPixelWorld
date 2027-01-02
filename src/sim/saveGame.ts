/** Đóng gói tiến trình thành chữ để lưu, và đọc lại. Không biết chữ đó được cất ở đâu. */
import { isAbode, type Abode } from './abode.ts';
import { isOutfit, type Outfit } from './gear.ts';
import { isPet, type Pet } from './pet.ts';
import { NO_AUCTION, worthOf, type AuctionRecord } from './auction.ts';
import { ELEMENTS, SOUL_GRADES, type Setting } from './beastSouls.ts';
import { isBoardRecord, nameBoards, newBoard, type BoardRecord } from './bounties.ts';
import type { Trophies } from './bosses.ts';
import { STAGES, stageById, type Stats } from './cultivation.ts';
import { OLD_HERO, type Boost, type Cultivator, type Dose } from './cultivator.ts';
import type { Exploration } from './exploration.ts';
import { isLedger, newLedger, type Ledger } from './fortunes.ts';
import type { Picked } from './herbs.ts';
import { BOOSTS, itemById, TOLERANCES, type Bag, type BoostId, type DulledId, type ItemId, type TreasureId } from './items.ts';
import type { Sales } from './market.ts';
import { isTomb, MOST_TOMBS, type Tomb } from './legacy.ts';
import { rootById } from './origins.ts';
import { isSectsRecord, perksOf, type SectsRecord } from './sects.ts';
import { isTourneyRecord, type TourneyRecord } from './tourney.ts';
import { isPeersRecord, type PeersRecord } from './peers.ts';
import { MOST_SIN } from './rovers.ts';
import { noTraits, spentOn, TRAIT_MOST, TRAITS, type Traits } from './traits.ts';
import { isTreasure, type Natal } from './treasures.ts';
import type { Slain } from './wilds.ts';
import { MAX_ENERGY } from './spiritSense.ts';
import { scriptureById, techniqueById, type ArtId } from './techniques.ts';

/** Tăng khi đổi cấu trúc, và thêm bước chuyển bản cũ sang bản mới trong readSave. */
const VERSION = 31;

export interface SaveGame {
  version: number;
  /** Mã riêng của nhân vật. */
  hero: string;
  name: string;
  origin: string;
  /** Mã linh căn. */
  root: string;
  /** Mã kiểu người và mã màu áo; đã đoạt xá thì là của tu sĩ bị chiếm. */
  look: string;
  robe: string;
  stats: Stats;
  stage: string;
  /** Bậc cao nhất từng đạt; cao hơn stage là vừa đột phá hỏng. */
  peak: string;
  /** Bậc cao nhất trong cả đời, cao hơn peak nếu từng dựng lại thân xác; và điểm thuộc tính đã cộng. */
  summit: string;
  traits: Traits;
  /** Đang đột phá dở; mở lại thì tính là thất bại. */
  breaking: boolean;
  /** Mã công pháp; null là chưa học. */
  technique: string | null;
  /** Mọi bộ công pháp đang giữ. */
  library: string[];
  /** Mã các thiên đã đọc, và mã kỹ năng gắn ở phím 1, 2, 3. */
  scriptures: string[];
  arts: ArtId[];
  /** Số giây nữa Bất Diệt Thể mới cứu mạng được lần nữa. */
  deathless: number;
  progress: number;
  ageDays: number;
  health: number;
  mana: number;
  energy: number;
  x: number;
  y: number;
  facingLeft: boolean;
  bag: Bag;
  /** Yêu thú đã hạ, để tải lại trang không làm chúng sống lại. */
  slain: Slain;
  /** Boss đã hạ và ngày hạ gần nhất. */
  trophies: Trophies;
  /** Linh thảo đã hái chưa mọc lại. */
  picked: Picked;
  /** Đan dược đang có tác dụng, những loại đang nhờn, và số Diên Thọ Đan đã uống. */
  boosts: Partial<Record<BoostId, Boost>>;
  doses: Partial<Record<DulledId, Dose>>;
  lifePills: number;
  /** Yêu thú đã hạ và số lần đột phá hỏng, tính cho lần đột phá sắp tới. */
  battles: number;
  failures: number;
  sin: number;
  stones: number;
  /** Mã pháp bảo đang dùng; null là chưa có. */
  treasure: string | null;
  /** Phụ bảo ở từng ô; null là ô trống. */
  sides: (string | null)[];
  /** Pháp bảo bản mệnh; null là chưa luyện. */
  natal: Natal | null;
  /** Thú hồn khảm trong từng pháp bảo. */
  settings: Partial<Record<TreasureId, Setting>>;
  /** Đang thoát xác: chỗ nguyên anh và số giây còn lại; null là không. Lưu để tải lại trang không thoát chết được. */
  escape: { x: number; y: number; left: number } | null;
  /** Đã đoạt xá, bị giết lần nữa là chết hẳn. */
  possessed: boolean;
  /** Phiên đấu giá năm nay. */
  auction: AuctionRecord;
  /** Hàng đã mua trong năm nay ở phường thị. */
  trade: Sales;
  /** Đồng đạo; null là chưa có, tạo ra rồi chạy bù tới tuổi hiện tại. */
  peers: PeersRecord | null;
  /** Mộ của các đời trước, cũ trước mới sau; và bậc mà tâm đắc đã nhận còn giúp tới, null là chưa nhận. */
  tombs: Tomb[];
  lore: string | null;
  /** Sổ cơ duyên ngoài hoang dã. */
  fortunes: Ledger;
  /** Năm cửa bí cảnh mở lần tới; null là chưa từng vào. */
  realm: number | null;
  /** Bảng treo thưởng: tờ đã gỡ trong năm và việc đang nhận. */
  bounties: BoardRecord;
  /** Động phủ riêng; null là chưa có. */
  abode: Abode | null;
  /** Linh thú đang nuôi, và trang bị đang mặc. */
  pet: Pet | null;
  outfit: Outfit;
  /** Chức vị trong tông môn, thế lực các phe, và tông môn tự lập; null là chưa tính năm nào. */
  sects: SectsRecord | null;
  /** Đại hội tỷ thí: các kỳ đã qua, danh hiệu, đang thi dở hay không. null là chưa từng nghe tới. */
  tourney: TourneyRecord | null;
  explored: { cols: number; rows: number; cells: string };
}

/** Phần lớn thế giới chưa khám phá, nên nén thành từng cặp (giá trị, số ô liền nhau). */
function pack(cells: Uint8Array): string {
  let bytes = '';
  for (let p = 0; p < cells.length; ) {
    let run = 1;
    while (run < 255 && cells[p + run] === cells[p]) run++;
    bytes += String.fromCharCode(cells[p], run);
    p += run;
  }
  return btoa(bytes);
}

function unpack(text: string, length: number): Uint8Array {
  const bytes = atob(text);
  const cells = new Uint8Array(length);
  let p = 0;
  for (let i = 0; i < bytes.length; i += 2) {
    const run = bytes.charCodeAt(i + 1);
    cells.fill(bytes.charCodeAt(i), p, p + run);
    p += run;
  }
  if (p !== length) throw new Error('Phần đã khám phá bị thiếu hoặc thừa');
  return cells;
}

export function writeSave(me: Cultivator, exploration: Exploration, land: { slain: Slain; picked: Picked; trade: Sales; auction?: AuctionRecord; peers?: PeersRecord; tombs?: Tomb[]; realm?: number | null; bounties?: BoardRecord; sects?: SectsRecord; tourney?: TourneyRecord }): string {
  // Đang bay thì lưu chỗ đáp được, để mở lại không rơi giữa biển; trong bí cảnh thì lưu chỗ cửa vào, mở lại là đã ra ngoài.
  const { x, y } = me.outside ?? (me.flying ? me.body.ground : me.body);
  const save: SaveGame = {
    version: VERSION,
    hero: me.hero,
    name: me.name,
    origin: me.origin,
    root: me.root.id,
    look: me.look,
    robe: me.robe,
    stats: me.stats,
    stage: me.stage.id,
    peak: me.peak.id,
    summit: me.summit.id,
    traits: me.traits,
    breaking: me.trial !== undefined,
    technique: me.technique?.id ?? null,
    library: me.techniques.map((t) => t.id),
    scriptures: me.scriptures.map((s) => s.id),
    arts: me.loadout.map((a) => a.id),
    deathless: me.deathlessWait,
    progress: me.progress,
    ageDays: me.ageDays,
    health: me.health,
    mana: me.mana,
    energy: me.sense.energy,
    x,
    y,
    facingLeft: me.body.facingLeft,
    bag: me.bag,
    slain: land.slain,
    trophies: me.trophies,
    picked: land.picked,
    boosts: me.boosts,
    doses: me.doses,
    lifePills: me.lifePills,
    battles: me.battles,
    failures: me.failures,
    sin: me.sin,
    stones: me.stones,
    treasure: me.treasure?.id ?? null,
    sides: me.sides.map((id) => id ?? null),
    natal: me.natal ?? null,
    settings: me.settings,
    escape: me.fleeing ? { x: me.eye.x, y: me.eye.y, left: me.escapeLeft } : null,
    possessed: me.possessed,
    trade: land.trade,
    auction: land.auction ?? NO_AUCTION,
    peers: land.peers ?? null,
    tombs: land.tombs ?? [],
    lore: me.lore?.id ?? null,
    fortunes: me.fortunes,
    realm: land.realm ?? null,
    bounties: land.bounties ?? newBoard(),
    abode: me.abode ?? null,
    pet: me.pet ?? null,
    outfit: me.outfit,
    sects: land.sects ?? null,
    tourney: land.tourney ?? null,
    explored: { cols: exploration.cols, rows: exploration.rows, cells: pack(exploration.clarity) },
  };
  return JSON.stringify(save);
}

/** Tu vi cần của từng bậc cho tới bản 14. */
function oldNeed(id: string): number {
  const { tier } = stageById(id);
  if (id.startsWith('luyen-khi')) return Math.round((300 * 1.5 ** (Math.min(tier, 6) - 1)) / 10) * 10;
  if (id.startsWith('truc-co')) return 870 + 60 * tier;
  if (id.startsWith('kim-dan')) return 1120 + 80 * tier;
  if (id.startsWith('nguyen-anh')) return 1400 + 100 * tier;
  return 200;
}

/** Tu vi cần của các bậc cũ ở bản 9, để biết người chơi đã đi được bao nhiêu phần. */
const OLD_LATE_QI: Record<string, number> = { 'luyen-khi-7': 2620, 'luyen-khi-8': 3010, 'luyen-khi-9': 3460 };
const OLD_REALMS = [
  { realm: 'truc-co', periods: [['truc-co', 3600], ['truc-co-2', 4000], ['truc-co-3', 4400]] },
  { realm: 'kim-dan', periods: [['kim-dan', 4800], ['kim-dan-2', 5200], ['kim-dan-3', 5600]] },
] as const;

/** Ba kỳ cũ thành mười tầng: giữ nguyên phần đường đã đi trong cảnh giới, bình cảnh nằm phía sau thì coi như đã qua. */
function splitTiers(save: SaveGame): void {
  if (save.stage === 'luyen-khi-10') save.progress = oldNeed(save.stage);
  else if (save.stage in OLD_LATE_QI) save.progress = Math.min(1, save.progress / OLD_LATE_QI[save.stage]) * oldNeed(save.stage);
  else if (save.stage === 'nguyen-anh') {
    save.stage = 'nguyen-anh-1';
    save.progress = 0;
  }
  for (const { realm, periods } of OLD_REALMS) {
    const at = periods.findIndex(([id]) => id === save.stage);
    if (at < 0) continue;
    const sum = (needs: number[]) => needs.reduce((a, b) => a + b, 0);
    const walked = sum(periods.slice(0, at).map(([, need]) => need)) + Math.min(save.progress, periods[at][1]);
    const tiers = STAGES.filter((s) => s.id.startsWith(`${realm}-`)).map(({ id }) => ({ id, need: oldNeed(id) }));
    let rest = (walked / sum(periods.map(([, need]) => need))) * sum(tiers.map((s) => s.need));
    let tier = 0;
    while (tier < tiers.length - 1 && rest >= tiers[tier].need) rest -= tiers[tier++].need;
    save.stage = tiers[tier].id;
    save.progress = Math.min(rest, tiers[tier].need);
    break;
  }
}

/** Thế giới rộng gấp đôi mỗi chiều: chỗ đứng và phần đã khám phá giãn theo. Tổ yêu thú và linh thảo xếp lại từ đầu nên quên những con đã hạ. */
function stretchWorld(save: SaveGame): void {
  save.x *= 2;
  save.y *= 2;
  if (save.escape) save.escape = { ...save.escape, x: save.escape.x * 2, y: save.escape.y * 2 };
  save.slain = {};
  save.picked = {};
  const { cols, rows, cells } = save.explored;
  if (cols !== 500 || rows !== 313) return;
  const old = unpack(cells, cols * rows);
  const wide = new Uint8Array(1000 * 625);
  for (let p = 0; p < wide.length; p++) wide[p] = old[(Math.floor(p / 1000) >> 1) * cols + ((p % 1000) >> 1)];
  save.explored = { cols: 1000, rows: 625, cells: pack(wide) };
}

/** Đọc bản lưu; báo lỗi nếu hỏng, để nơi gọi giữ lại bản gốc thay vì ghi đè. */
export function readSave(text: string): SaveGame {
  const save = JSON.parse(text) as SaveGame;
  // Bản 1 chưa có công pháp: giữ nguyên tu vi, tới gặp ông lão để chọn.
  if (save?.version === 1) {
    save.version = 2;
    save.technique = null;
  }
  // Bản 2 chưa có yêu thú.
  if (save?.version === 2) {
    save.version = 3;
    save.bag = {};
    save.slain = {};
  }
  // Bản 3 chưa có linh thảo và đan dược.
  if (save?.version === 3) {
    save.version = 4;
    save.picked = {};
    save.lifePills = 0;
  }
  // Bản 4 chưa có đột phá.
  if (save?.version === 4) {
    save.version = 5;
    save.battles = save.failures = 0;
  }
  // Bản 5 chưa có phường thị và pháp bảo.
  if (save?.version === 5) {
    save.version = 6;
    save.stones = 0;
    save.treasure = null;
    save.trade = { year: 0, bought: {} };
  }
  // Bản 6 chưa có pháp bảo bản mệnh. Bậc 'truc-co' cũ thành Trúc Cơ sơ kỳ.
  if (save?.version === 6) {
    save.version = 7;
    save.natal = null;
  }
  // Bản 7 chưa có Nguyên Anh. Bậc 'kim-dan' cũ thành Kim Đan sơ kỳ.
  if (save?.version === 7) {
    save.version = 8;
    save.escape = null;
  }
  // Bản 8 chưa chọn được linh căn và màu áo: ai cũng là Tạp linh căn, áo lam.
  if (save?.version === 8) {
    save.version = 9;
    save.root = 'tap';
    save.robe = 'blue';
  }
  // Bản 9 chưa chia mười tầng cho các cảnh giới sau Luyện Khí, và Luyện Khí tầng 10 chưa phải tích tu vi.
  if (save?.version === 9) {
    save.version = 10;
    splitTiers(save);
  }
  // Bản 10 là thế giới 16000×10000.
  if (save?.version === 10) {
    save.version = 11;
    stretchWorld(save);
  }
  // Bản 11 chưa chọn được kiểu người: giữ kiểu tóc xoã giống hình cũ.
  if (save?.version === 11) {
    save.version = 12;
    save.look = 'flowing';
  }
  // Bản 12 chưa có boss.
  if (save?.version === 12) {
    save.version = 13;
    save.trophies = {};
  }
  // Bản 13 chưa có sát nghiệp.
  if (save?.version === 13) {
    save.version = 14;
    save.sin = 0;
  }
  // Bản 14 có tu vi cần khác, chưa có nhờn thuốc, và đột phá hỏng không lùi tầng. Giữ nguyên phần đường đã đi trong tầng.
  if (save?.version === 14) {
    save.version = 15;
    save.progress = Math.min(1, save.progress / oldNeed(save.stage)) * stageById(save.stage).need;
    save.peak = save.stage;
    save.breaking = false;
    const { qiBoost, senseBoost } = save as unknown as { qiBoost: number; senseBoost: number };
    save.boosts = {
      ...(qiBoost > 0 && { 'qi-pill': { left: qiBoost, power: 0.5 } }),
      ...(senseBoost > 0 && { 'sense-pill': { left: senseBoost, power: 0.25 } }),
    };
    save.doses = {};
  }
  // Bản 15 chưa có đoạt xá.
  if (save?.version === 15) {
    save.version = 16;
    save.possessed = false;
  }
  // Bản 16 chưa có Lạc Chuỳ Lâu.
  if (save?.version === 16) {
    save.version = 17;
    save.auction = NO_AUCTION;
  }
  // Bản 17 chưa có mã riêng của nhân vật. Mã chung thì mở ở máy nào cũng ra cùng một người.
  if (save?.version === 17) {
    save.version = 18;
    save.hero = OLD_HERO;
  }
  // Bản 18 chưa có điểm thuộc tính: được bù đủ điểm theo bậc cao nhất còn ghi lại, tự cộng.
  if (save?.version === 18) {
    save.version = 19;
    save.summit = save.peak;
    save.traits = noTraits();
  }
  // Bản 19 chưa có thú hồn.
  if (save?.version === 19) {
    save.version = 20;
    save.settings = {};
  }
  // Bản 20 chưa có đồng đạo.
  if (save?.version === 20) {
    save.version = 21;
    save.peers = null;
  }
  // Bản 21 chưa có phần chữ ẩn: chưa đọc thiên nào, kỹ năng nằm đúng phím cũ.
  if (save?.version === 21) {
    save.version = 22;
    save.scriptures = [];
    save.arts = save.technique === null ? [] : techniqueById(save.technique).arts.map((a) => a.id);
  }
  // Bản 22 chưa có ba thiên Nguyên Anh.
  if (save?.version === 22) {
    save.version = 23;
    save.deathless = 0;
  }
  // Bản 23 chưa có truyền thừa.
  if (save?.version === 23) {
    save.version = 24;
    save.tombs = [];
    save.lore = null;
  }
  // Bản 24 chưa có cơ duyên: cả bản đồ còn nguyên.
  if (save?.version === 24) {
    save.version = 25;
    save.fortunes = newLedger();
  }
  // Bản 25 chưa có bí cảnh: cửa mở ngay khi đủ bậc.
  if (save?.version === 25) {
    save.version = 26;
    save.realm = null;
  }
  // Bản 26 chưa có bảng treo thưởng.
  if (save?.version === 26) {
    save.version = 27;
    save.bounties = newBoard();
  }
  // Bản 27 chỉ giữ được một bộ công pháp, chỉ có bảng treo thưởng ở Bến Đá, chưa có động phủ, linh thú và trang bị.
  if (save?.version === 27) {
    save.version = 28;
    save.library = save.technique === null ? [] : [save.technique];
    nameBoards(save.bounties);
    save.abode = save.pet = null;
    save.outfit = {};
  }
  // Bản 28 chưa có tông môn: ai cũng là tán tu.
  if (save?.version === 28) {
    save.version = 29;
    save.sects = null;
  }
  // Bản 29 chưa có đại hội tỷ thí.
  if (save?.version === 29) {
    save.version = 30;
    save.tourney = null;
  }
  // Bản 30 chưa có phụ bảo.
  if (save?.version === 30) {
    save.version = 31;
    save.sides = [];
  }
  if (save?.version !== VERSION) throw new Error(`Không đọc được bản lưu phiên bản ${save?.version}`);
  const numbers = [save.deathless, save.progress, save.ageDays, save.health, save.mana, save.energy, save.x, save.y, save.lifePills, save.battles, save.failures, save.sin, save.stones, save.trade?.year, save.auction?.year];
  const { bone, wit, soul, agility } = save.stats ?? {};
  if (![...numbers, bone, wit, soul, agility].every(Number.isFinite)) throw new Error('Bản lưu có số bị hỏng');
  if (typeof save.hero !== 'string' || typeof save.name !== 'string' || typeof save.origin !== 'string' || typeof save.look !== 'string' || typeof save.robe !== 'string' || typeof save.possessed !== 'boolean') throw new Error('Bản lưu thiếu thân phận');
  if (STAGES.indexOf(stageById(save.peak)) < STAGES.indexOf(stageById(save.stage)) || typeof save.breaking !== 'boolean') throw new Error('Bậc tu vi bị hỏng');
  const summit = STAGES.indexOf(stageById(save.summit));
  if (summit < STAGES.indexOf(stageById(save.peak))) throw new Error('Bậc cao nhất cả đời bị hỏng');
  if (!save.traits || !TRAITS.every(({ id }) => Number.isInteger(save.traits[id]) && save.traits[id] >= 0 && save.traits[id] <= TRAIT_MOST) || spentOn(save.traits) > summit) throw new Error('Điểm thuộc tính bị hỏng');
  rootById(save.root);
  if (!Array.isArray(save.library) || (save.technique !== null && !save.library.includes(save.technique))) throw new Error('Các bộ công pháp bị hỏng');
  save.library.forEach(techniqueById);
  if (!Array.isArray(save.scriptures) || !Array.isArray(save.arts)) throw new Error('Phần công pháp bị hỏng');
  const read = save.scriptures.map(scriptureById);
  const known = save.technique === null ? [] : [...techniqueById(save.technique).arts, ...read.map((s) => s.art)].map((a) => a.id);
  if (new Set(read.map((s) => s.grade)).size !== read.length || (save.technique === null && read.length)) throw new Error('Phần chữ ẩn bị hỏng');
  if (save.arts.length !== (save.technique === null ? 0 : 3) || new Set(save.arts).size !== save.arts.length || !save.arts.every((id) => known.includes(id))) throw new Error('Kỹ năng công pháp bị hỏng');
  for (const [id, count] of Object.entries(save.bag)) {
    itemById(id);
    if (!Number.isInteger(count) || count < 0) throw new Error('Túi đồ bị hỏng');
  }
  for (const [id, boost] of Object.entries(save.boosts)) if (!(id in BOOSTS) || !(boost.left > 0) || !(boost.power > 0)) throw new Error('Tác dụng đan dược bị hỏng');
  for (const [id, dose] of Object.entries(save.doses)) if (!(id in TOLERANCES) || !(dose.count > 0) || !Number.isFinite(dose.wait)) throw new Error('Phần nhờn thuốc bị hỏng');
  if (save.treasure !== null && !isTreasure(save.treasure)) throw new Error('Pháp bảo bị hỏng');
  const sides = Array.isArray(save.sides) ? save.sides.filter((id) => id !== null) : undefined;
  if (!sides?.every((id) => isTreasure(id) && id !== save.treasure) || new Set(sides).size !== sides.length) throw new Error('Phụ bảo bị hỏng');
  if (save.natal !== null && !(isTreasure(save.natal?.id) && Number.isFinite(save.natal.nurture))) throw new Error('Pháp bảo bản mệnh bị hỏng');
  if (!save.settings) throw new Error('Thú hồn bị hỏng');
  for (const [id, setting] of Object.entries(save.settings)) {
    const { souls, lead } = setting ?? {};
    const known = Object.keys(souls ?? {}).every((e) => ELEMENTS.some((x) => x.id === e));
    if (!isTreasure(id) || !souls || !known || !Object.values(souls).every((g) => SOUL_GRADES.includes(g)) || (lead !== undefined && !souls[lead])) throw new Error('Thú hồn bị hỏng');
  }
  if (save.escape !== null && ![save.escape?.x, save.escape?.y, save.escape?.left].every(Number.isFinite)) throw new Error('Chỗ nguyên anh bị hỏng');
  for (const record of [save.slain, save.trophies, save.picked, save.trade.bought]) {
    if (!record || !Object.values(record).every(Number.isFinite)) throw new Error('Phần yêu thú và boss đã hạ, linh thảo đã hái hoặc hàng đã mua bị hỏng');
  }
  for (const list of [save.auction.lots, save.auction.held, save.auction.wanted]) {
    if (!Array.isArray(list)) throw new Error('Phiên đấu giá bị hỏng');
    list.forEach(worthOf);
  }
  if (save.peers !== null && !(save.peers && isPeersRecord(save.peers))) throw new Error('Phần đồng đạo bị hỏng');
  if (!Array.isArray(save.tombs) || save.tombs.length > MOST_TOMBS || !save.tombs.every(isTomb)) throw new Error('Mộ của đời trước bị hỏng');
  if (save.lore !== null) stageById(save.lore);
  if (save.realm !== null && !Number.isFinite(save.realm)) throw new Error('Năm mở bí cảnh bị hỏng');
  if (!isBoardRecord(save.bounties)) throw new Error('Phần treo thưởng bị hỏng');
  if (save.sects !== null && !isSectsRecord(save.sects)) throw new Error('Phần tông môn bị hỏng');
  if (save.tourney !== null && !isTourneyRecord(save.tourney)) throw new Error('Phần đại hội tỷ thí bị hỏng');
  if (!isPet(save.pet)) throw new Error('Linh thú bị hỏng');
  if (!isOutfit(save.outfit)) throw new Error('Trang bị bị hỏng');
  if (!isAbode(save.abode)) throw new Error('Động phủ bị hỏng');
  if (!isLedger(save.fortunes)) throw new Error('Sổ cơ duyên bị hỏng');
  unpack(save.explored.cells, save.explored.cols * save.explored.rows);
  return save;
}

/** Đưa tiến trình đã lưu vào một nhân vật vừa tạo. canStand cho biết chỗ cũ còn đứng được không. */
export function applySave(save: SaveGame, me: Cultivator, exploration: Exploration, canStand: (x: number, y: number) => boolean): void {
  const between = (v: number, max: number) => Math.max(0, Math.min(max, v));
  Object.assign(me.trophies, save.trophies);
  for (const id of save.library) me.acquire(techniqueById(id));
  if (save.technique !== null) me.learn(techniqueById(save.technique));
  me.recallArts(save.scriptures.map(scriptureById), save.arts);
  me.deathlessWait = Math.max(0, save.deathless);
  // Trước khi đặt linh lực, vì chức vị làm linh lực tối đa đổi.
  if (save.sects) me.setPerks(perksOf(save.sects));
  me.lifePills = save.lifePills;
  me.battles = save.battles;
  me.failures = save.failures;
  me.sin = between(save.sin, MOST_SIN);
  me.possessed = save.possessed;
  me.lore = save.lore === null ? undefined : stageById(save.lore);
  me.fortunes = structuredClone(save.fortunes);
  me.abode = structuredClone(save.abode) ?? undefined;
  me.recallBelongings(structuredClone(save.pet) ?? undefined, { ...save.outfit });
  me.setStage(stageById(save.stage), stageById(save.peak));
  me.recallTraits(save.traits, stageById(save.summit));
  Object.assign(me.boosts, save.boosts);
  Object.assign(me.doses, save.doses);
  me.progress = between(save.progress, me.stage.need);
  me.ageDays = save.ageDays;
  for (const [id, count] of Object.entries(save.bag)) me.bag[id as ItemId] = count;
  me.stones = save.stones;
  if (save.natal !== null) me.natal = { id: save.natal.id, nurture: Math.max(0, save.natal.nurture) };
  Object.assign(me.settings, save.settings);
  if (save.treasure !== null) me.equip(save.treasure as ItemId);
  me.recallSides(save.sides as (TreasureId | null)[]);
  // Thú hồn trong món đang cầm nâng cả khí huyết và linh lực tối đa, nên đặt hai thứ này sau cùng.
  me.health = between(save.health, me.maxHealth);
  me.mana = between(save.mana, me.maxMana);
  // Đặt lại tầm nhìn theo đan dược còn tác dụng.
  me.stopMeditating();
  me.sense.energy = between(save.energy, MAX_ENERGY);
  // Bản đồ có thể đã được sửa từ lần chơi trước.
  if (canStand(save.x, save.y)) {
    me.body.x = save.x;
    me.body.y = save.y;
    me.body.facingLeft = save.facingLeft;
  }
  if (save.escape !== null) me.breakAway(save.escape);
  else if (save.breaking) me.breakOff();
  const { cols, rows, cells } = save.explored;
  if (cols === exploration.cols && rows === exploration.rows) exploration.restore(unpack(cells, cols * rows));
}
