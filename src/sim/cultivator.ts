/**
 * Một tu sĩ: thân phận, chỉ số, tu vi, tuổi thọ và các kỹ năng đang dùng.
 * Gói cả thân xác (Character) và thần thức (SpiritSense) để các kỹ năng không giẫm lên nhau.
 */
import { gatheredQi, isInside, shiftPlots, type Abode } from './abode.ts';
import { Brew, type Recipe } from './alchemy.ts';
import { activeElements, CYCLE, elementById, ELEMENTS, HEAVENLY_SOUL, MERGE_COUNT, nativeElement, readSoul, soulId, soulSlots, TOP_SOUL, type ElementId, type Setting, type SoulEffect, type SoulGrade } from './beastSouls.ts';
import { BREAK_HEALTH, breakFactors, GATES, totalOdds, Trial, type GateKind } from './breakthrough.ts';
import { trophyBonus, type BossId, type Trophies } from './bosses.ts';
import type { Character } from './character.ts';
import { LORE, nextStage, realmOf, stageById, STAGES, type Stage, type Stats } from './cultivation.ts';
import { newLedger, SEAL, sealWait, STELE, type Ledger } from './fortunes.ts';
import { gearById, VIRTUES, type Gear, type GearBonus, type Outfit, type Virtue } from './gear.ts';
import type { SpiritRoot } from './origins.ts';
import { BOOSTS, itemById, LIFE_PILLS, LIFE_YEARS, RIVALS, toleranceOf, TOLERANCES, type Bag, type BoostId, type DulledId, type GearId, type ItemId, type Tolerance, type TonicId, type TreasureId } from './items.ts';
import type { Point } from './navigator.ts';
import { NO_PERKS, type Perks } from './perks.ts';
import { petDesign, rear, type Pet } from './pet.ts';
import { MOST_SIN, SIN, SIN_FADE, type RoverKind } from './rovers.ts';
import { CORE_LEVEL, GRADE_LEVELS, lockReason, SOUL_LEVEL } from './skills.ts';
import { Gauge } from './gauge.ts';
import { BLINK_LENGTH, ESCAPE_SECONDS, ESCAPE_SPEED, HAVEN_QI, LEAST_YEARS, REBIRTH_HEALTH, REBIRTH_STAGE, REBIRTH_YEARS, SEIZE_HEALTH, SEIZE_REACH, SEIZE_SIN, SEIZE_SLIP, SOUL_DRAIN, SOUL_ENERGY, SOUL_RANGE, SOUL_SPEED, type Host } from './soul.ts';
import type { SpiritSense } from './spiritSense.ts';
import { SCRIPTURES, type Art, type ArtId, type Scripture, type Technique } from './techniques.ts';
import { CORE_WINGS, FORGE, Forging, isTreasure, NATAL_TOP, natalLevel, TAKEOFF_MANA, treasureById, TREASURES, type Grade, type Natal, type Strike, type Treasure, type Wings } from './treasures.ts';
import { noTraits, spentOn, TRAIT_MOST, traitFactor, type TraitId, type Traits } from './traits.ts';

export const DAYS_PER_YEAR = 365;
/** Bình thường một phút thật là một ngày; ngồi thiền thì mỗi giây là 8 ngày. */
const DAYS_PER_SECOND = 1 / 60;
export const MEDITATION_DAYS_PER_SECOND = 8;

/** Dẫn khí nhập thể: phàm nhân ngồi theo sách chừng này giây thì vào Luyện Khí, ở đâu cũng được. */
const AWAKENING_SECONDS = 20;

/** Thần thức còn lại bao nhiêu phần khi liễm tức (công pháp có thể đổi) và khi thiền định. */
export const HIDING_SENSE = 0.5;
export const MEDITATION_SENSE = 0.35;
/** Liễm tức thì đi chậm còn chừng này. */
export /** Hoá thành sương thì đi nhanh hơn. */
const MIST_PACE = 1.3;
const HIDING_PACE = 0.5;
/** Đang rét cóng thì bước chậm chừng này. */
const NUMB_PACE = 0.5;
/** Linh lực mỗi giây. */
const HIDING_MANA = 2;
const MANA_RECOVERY = 1;
const MEDITATION_RECOVERY = 6;
/** Phần khí huyết hồi mỗi ngày trong game. */
const HEALING_PER_DAY = 0.02;
/** Phần khí huyết hồi mỗi giây khi không làm gì. */
const HEALING_PER_SECOND = 0.005;
/** Phần sát thương còn chịu khi phòng thủ. */
export const GUARDED_DAMAGE = 0.3;
/** Giơ đỡ lại sớm hơn chừng này giây thì không tính là đỡ chuẩn, để nhấp liên tục không ăn may được. */
const PARRY_REST = 0.8;

/** Nhiều nhất mấy ô phụ bảo. */
const MOST_SIDES = 2;

/** Thọ nguyên còn đúng chừng này năm thì báo, và đứng dậy nếu đang thiền. */
const AGE_WARNINGS = [10, 1];

/** Đang liễm tức thì yêu thú chỉ thấy trong chừng này phần tầm nhìn của nó. */
const HIDING_STEALTH = 0.35;
/** Có người canh cho thì động tĩnh lúc đột phá chỉ còn chừng này phần. */
const WARDED = 0.5;
/** Ra đòn từ trên không thì lộ mình chừng này giây, dài hơn lúc chờ hồi đòn để không đánh mà không sợ trả đũa. */
const ALOFT_EXPOSURE = 15;
/** Ra tay ngay trước cửa động phủ thì chừng này giây kẻ địch thấy mình. */
const HOME_EXPOSURE = 12;
/** Dò linh địa gần nhất: mỗi bước, và xa nhất. */
const HAVEN_STEP = 64;
const HAVEN_SEARCH = 8400;
/** Phần khí huyết tối đa mất mỗi giây khi trúng độc. */
const VENOM_DAMAGE = 0.015;
/** Nhiên Huyết: đốt chừng này phần khí huyết tối đa, được thêm chừng này sức đánh trong mấy giây. */
const IGNITE_COST = 0.2;
const IGNITE_POWER = 0.4;
export const IGNITE_SECONDS = 10;
/** Niết Bàn: ngồi yên chừng này giây, hồi dần chừng này phần khí huyết tối đa. */
export const NIRVANA_SECONDS = 3;
const NIRVANA_HEAL = 0.4;
/** Bất Diệt Thể vừa cứu mạng thì chừng này giây không mất máu, để đòn liền sau không lấy mạng luôn. */
const DEATHLESS_GRACE = 1.5;
/** Luyện hoá yêu đan bị yêu khí phản phệ mất chừng này khí huyết tối đa, và phải còn đủ khoẻ mới làm được. */
export const CORE_BACKLASH = 0.15;
const REFINE_HEALTH = 0.3;

export interface Identity {
  /** Mã riêng của nhân vật. */
  hero?: string;
  name: string;
  origin: string;
  age: number;
  root: SpiritRoot;
  stats: Stats;
  /** Mã kiểu người và mã màu áo, chỉ để vẽ. */
  look?: string;
  robe?: string;
}

export interface Ground {
  /** Mã vùng đất. */
  key: string;
  qi: number;
}

export type RefineFailure = 'none' | 'no-technique' | 'mortal' | 'peak' | 'weak';

export type PillFailure = 'none' | 'mortal' | 'peak' | 'full-health' | 'active' | 'full-mana' | 'clash' | 'no-effect' | 'dulled';

/** Một viên đan đang có tác dụng: còn bao lâu (ngày hay giây, xem BOOSTS) và mạnh bao nhiêu. */
export interface Boost {
  left: number;
  power: number;
}

/** Nhờn một loại đan: mấy nấc, và bao nhiêu giây nữa thì bớt một nấc. */
export interface Dose {
  count: number;
  wait: number;
}

export type BrewFailure = 'mortal' | 'ingredients' | 'mana' | 'flying';

export type ForgeFailure = 'level' | 'rank' | 'owned' | 'base' | 'ingredients' | 'mana' | 'weak' | 'flying';

/** Vì sao chưa khảm được: chưa Trúc Cơ, chưa có viên nào, trái hệ với Thiên linh căn, hết chỗ, đã có viên ngang hoặc hơn. */
export type InlayFailure = 'level' | 'none' | 'alien' | 'full' | 'better';

/** Những con số mà đồ trên người đổi được. armour, recovery, healing là phần thêm bớt, 0 là không đổi gì. */
export interface Measures {
  health: number;
  mana: number;
  attack: number;
  /** Sức đánh khi đòn do pháp bảo tung ra. */
  treasure: number;
  /** Phần sát thương lúc nào cũng được bớt. */
  armour: number;
  /** Linh lực hồi nhanh hơn bao nhiêu. */
  recovery: number;
  /** Khí huyết hồi nhanh hơn bao nhiêu. */
  healing: number;
}

/** Một lần thử đổi đồ: mặc hay cởi trang bị, cầm pháp bảo khác, khảm hay tháo thú hồn của món đang cầm. */
export type Swap = { gear: GearId } | { treasure: TreasureId } | { soul: ItemId } | { pry: ElementId };

export type FlightFailure = 'locked' | 'mana' | 'veiled';

export type BreakFailure = 'no-gate' | 'weak' | 'natal' | 'busy';

export type SoulFailure = 'locked' | 'flying' | 'busy' | 'energy' | 'veiled';
export type SeizeFailure = 'not-fleeing' | 'too-strong';

/** unlearned là còn chưa học bộ mở đầu. */
/** Vì sao chưa gắn được một món làm phụ bảo: chưa mở ô, chưa đủ cảnh giới cho món đó, hay nó đang là chủ bảo. */
export type SideFailure = 'none' | 'level' | 'rank' | 'main';
export type PractiseFailure = 'unknown' | 'unlearned' | 'busy' | 'lifespan';
export type MeditationBlock = 'dead' | 'no-technique' | 'peak' | 'bottleneck' | 'no-qi';

export type CultivatorEvent = 'advanced' | 'bottleneck' | 'peaked' | 'broke-through' | 'founded' | 'core-formed' | 'soul-formed' | 'soul-startled' | 'soul-drained' | 'soul-escaped' | 'soul-resisted' | 'soul-slipped' | 'possessed' | 'reborn' | 'break-failed' | 'mana-drained' | 'flight-drained' | 'tonic-ended' | 'brew-spoiled' | 'forge-spoiled' | 'natal-grown' | 'aging' | 'death-defied' | 'deathless-ready' | 'pet-grown' | 'seal-failed' | 'stele-read' | 'stele-broken' | 'died';

/** Mã của nhân vật tạo từ trước khi mỗi người có mã riêng. */
export const OLD_HERO = 'cu';

export class Cultivator {
  /** Mã riêng, để Thiên Khung Bảng biết nhân vật này với nhân vật sau là hai người. */
  readonly hero: string;
  name: string;
  readonly origin: string;
  readonly root: SpiritRoot;
  readonly stats: Stats;
  /** Kiểu người và màu áo; đoạt xá thì mang dáng của kẻ bị chiếm. */
  look: string;
  robe: string;
  readonly body: Character;
  readonly sense: SpiritSense;
  ageDays: number;
  /** Tu vi đã tích trong bậc hiện tại. */
  progress = 0;
  health: number;
  mana: number;
  readonly bag: Bag = {};
  /** Linh thạch, để mua bán ở phường thị. */
  stones = 0;
  /** Số giây còn trúng độc, còn rét cóng. */
  venom = 0;
  numbed = 0;
  /** Đan dược đang có tác dụng. */
  readonly boosts: Partial<Record<BoostId, Boost>> = {};
  /** Số giây Nhiên Huyết còn cháy; không lưu. */
  burning = 0;
  /** Số giây nữa Bất Diệt Thể mới cứu mạng được lần nữa; 0 là đang sẵn sàng. */
  deathlessWait = 0;
  /** Số giây còn lại của quãng không mất máu sau khi Bất Diệt Thể cứu mạng, và số giây Niết Bàn còn lại. */
  private grace = 0;
  private lotus = 0;
  /** Những loại đan đang bị nhờn. */
  readonly doses: Partial<Record<DulledId, Dose>> = {};
  /** Số Diên Thọ Đan đã uống. */
  lifePills = 0;
  /** Số yêu thú, kiếp tu đã hạ và số lần đột phá hỏng kể từ lần đột phá thành công gần nhất. */
  battles = 0;
  failures = 0;
  /** Sát nghiệp, từ 0 tới MOST_SIN: giết người vô tội thì tăng, năm tháng trôi thì tan dần. */
  sin = 0;
  /** Đã đoạt xá: từ nay bị giết là chết hẳn. */
  possessed = false;
  /** Tâm đắc nhận từ mộ đời trước: giúp tu luyện cho tới khi đạt bậc này. */
  lore: Stage | undefined;
  /** Động phủ riêng. */
  abode: Abode | undefined;
  /** Linh thú đang nuôi. */
  private beast: Pet | undefined;
  /** Trang bị đang mặc; món nào đòi cảnh giới cao hơn thì nằm yên. */
  private worn: Outfit = {};
  /** Chức vị trong tông môn cho thêm gì; `sects.ts` tính, đổi qua setPerks. */
  private granted: Perks = NO_PERKS;
  /** Sổ cơ duyên: chỗ nào đã hưởng, cấm chế nào vừa động vào. */
  fortunes: Ledger = newLedger();
  /** Boss đã hạ; lần đầu thì được thưởng vĩnh viễn. */
  readonly trophies: Trophies = {};
  /** Điểm thuộc tính đã cộng. */
  readonly traits: Traits = noTraits();
  /** Pháp bảo bản mệnh; luyện thành rồi thì chỉ dung luyện được vào món bậc cao hơn. */
  natal: Natal | undefined;
  /** Thú hồn khảm trong từng pháp bảo; chỉ món đang cầm có tác dụng. */
  readonly settings: Partial<Record<TreasureId, Setting>> = {};

  private current: Stage;
  /** Bậc cao nhất từng đạt; đột phá hỏng bị lùi tầng thì bình cảnh phía dưới bậc này không chắn lại nữa. */
  private highest: number;
  /** Như highest nhưng không bao giờ lùi, kể cả khi dựng lại thân xác ở bậc thấp: mỗi tầng chỉ cho điểm thuộc tính một lần. */
  private furthest: number;
  private art: Technique | undefined;
  /** Các thiên đã đọc trong phần chữ ẩn, mỗi cảnh giới một thiên. */
  private readonly read: Partial<Record<Grade, Scripture>> = {};
  /** Mã kỹ năng gắn ở phím 1, 2, 3. */
  private slots: ArtId[] = [];
  /** Các bộ công pháp đang giữ. */
  private readonly library: Technique[] = [];
  /** Số giây kể từ lần giơ thế đỡ gần nhất, và lần đó có tính đỡ chuẩn không. */
  private raised = Infinity;
  private crisp = false;
  /** Thọ nguyên còn lại ở lần cập nhật trước, để báo đúng lúc vừa xuống dưới mốc. */
  private yearsLeft: number | undefined;
  /** Đã báo là chết rồi. */
  private buried = false;
  private chosen: Treasure | undefined;
  /** Phụ bảo gắn ở từng ô, kể cả ô đang tạm khoá; undefined là còn trống. */
  private flank: (TreasureId | undefined)[] = Array(MOST_SIDES).fill(undefined);
  /** Đang bay tới chỗ đáp. */
  private descending = false;
  private sitting = false;
  /** Có đồng đạo tới canh cho lần đột phá đang diễn ra. */
  warded = false;
  private shielded = false;
  private veiled = false;
  /** Số giây giả chết còn lại. */
  private feign = 0;
  /** Số giây còn là sương. */
  private haze = 0;
  /** Tầm thần thức ở lần cập nhật trước, để biết lúc nào phải mở sương lại. */
  private lastMultiplier = 0;
  private batch: Brew | undefined;
  private forging: Forging | undefined;
  /** Số giây còn lộ mình trên không. */
  private exposure = 0;
  private attempt: Trial | undefined;
  /** Đang phá cấm chế ở phế tích nào, và đang tham ngộ bia cổ nào, còn mấy giây. */
  private breach: { id: string; gauge: Gauge } | undefined;
  private vision: { id: string; left: number } | undefined;
  /** Nguyên anh đang ở ngoài thân xác. */
  private soul: Character | undefined;
  /** Đang thoát xác: còn bao nhiêu giây, và linh địa gần nhất. */
  private escape: { left: number; haven: Point | undefined } | undefined;
  /** Kẻ mà nguyên anh đang bay tới để đoạt xá, và thanh canh lúc nếu kẻ đó chống cự. */
  private host: Host | undefined;
  private struggle: Gauge | undefined;
  private newStruggle: (() => Gauge) | undefined;
  /** Đang ở trong bí cảnh: chỗ đã bước vào ở bên ngoài, lúc về hay lúc chết thì trở lại đó. */
  private door: Point | undefined;
  /** Chỗ nhìn vừa nhảy từ thân xác sang nguyên anh hay ngược lại. */
  private eyeMoved = false;
  /** Việc xảy ra giữa hai lần cập nhật, báo ở lần sau. */
  private pending: CultivatorEvent[] = [];
  private readonly groundAt: (x: number, y: number) => Ground | undefined;

  constructor(identity: Identity, stage: Stage, body: Character, sense: SpiritSense, groundAt: (x: number, y: number) => Ground | undefined) {
    this.hero = identity.hero ?? OLD_HERO;
    this.name = identity.name;
    this.origin = identity.origin;
    this.root = identity.root;
    this.stats = identity.stats;
    this.look = identity.look ?? 'flowing';
    this.robe = identity.robe ?? 'blue';
    this.ageDays = identity.age * DAYS_PER_YEAR;
    this.body = body;
    this.sense = sense;
    // Tụ linh trận của mình biến nền đất đó thành linh địa.
    this.groundAt = (x, y) => {
      const qi = gatheredQi(this.abode, { x, y });
      return qi ? { key: 'spirit-land', qi } : groundAt(x, y);
    };
    this.current = stage;
    this.highest = this.furthest = STAGES.indexOf(stage);
    sense.setStage(stage);
    this.health = this.maxHealth;
    this.mana = this.maxMana;
    this.applyPosture();
  }

  get stage(): Stage {
    return this.current;
  }

  get technique(): Technique | undefined {
    return this.art;
  }

  /** Học công pháp mở đầu; đã học một thì không học được nữa. */
  learn(technique: Technique): boolean {
    if (this.art || this.dead) return false;
    const share = this.health / this.maxHealth;
    this.art = technique;
    this.slots = technique.arts.map((a) => a.id);
    this.acquire(technique);
    this.health = this.maxHealth * share;
    this.applyPosture();
    return true;
  }

  /** Mọi bộ công pháp đang giữ, kể cả bộ không vận. */
  get techniques(): readonly Technique[] {
    return this.library;
  }

  knows(technique: Technique): boolean {
    return this.library.includes(technique);
  }

  /** Cất thêm một bộ vào người, chưa vận. */
  acquire(technique: Technique): boolean {
    if (this.dead || this.knows(technique)) return false;
    this.library.push(technique);
    return true;
  }

  /** Vì sao chưa chuyển sang bộ này được. Bộ làm giảm thọ nguyên mà tuổi đã quá thì vận vào là chết, nên không cho. */
  practiseBlock(technique: Technique): PractiseFailure | undefined {
    if (this.dead || !this.knows(technique) || this.art === technique) return 'unknown';
    if (!this.art) return 'unlearned';
    if (this.flying || this.spirit || this.occupied) return 'busy';
    return this.age >= this.lifespan - this.art.lifespan + technique.lifespan - 1 ? 'lifespan' : undefined;
  }

  /** Chuyển sang vận bộ khác: kỹ năng của bộ cũ nhường chỗ cho bộ mới ở đúng phím đó, linh lực cạn sạch. */
  practise(technique: Technique): boolean {
    if (this.practiseBlock(technique)) return false;
    const old = this.art!;
    this.stopMeditating();
    this.setHiding(false);
    this.keepShares(() => (this.art = technique));
    this.slots = this.slots.map((id) => {
      const at = old.arts.findIndex((a) => a.id === id);
      return at < 0 ? id : technique.arts[at].id;
    });
    this.mana = 0;
    this.applyPosture();
    return true;
  }

  /** Mọi thiên đã đọc, kể cả thiên đang không vận nổi vì lùi cảnh giới. */
  get scriptures(): Scripture[] {
    return Object.values(this.read).filter((s) => s !== undefined);
  }

  /** Cảnh giới thấp nhất đã tới mà chưa đọc thiên nào; undefined là không còn gì để đọc. */
  get unread(): Grade | undefined {
    if (!this.art || this.dead) return undefined;
    return SCRIPTURES.map((s) => s.grade).find((grade) => !this.read[grade] && this.current.level >= GRADE_LEVELS[grade]);
  }

  /** Đọc một thiên trong phần chữ ẩn; mỗi cảnh giới chỉ đọc được một. Khí huyết giữ nguyên phần đang có. */
  study(scripture: Scripture): boolean {
    if (this.unread === undefined || this.read[scripture.grade] || this.current.level < GRADE_LEVELS[scripture.grade]) return false;
    this.keepShares(() => (this.read[scripture.grade] = scripture));
    this.applyPosture();
    return true;
  }

  /** Lấy lại các thiên đã đọc và kỹ năng đã gắn từ bản lưu. */
  recallArts(scriptures: Scripture[], slots: ArtId[]): void {
    for (const s of scriptures) this.read[s.grade] = s;
    if (this.art) this.slots = slots;
    this.applyPosture();
  }

  /** Mọi kỹ năng công pháp đã biết. */
  get arts(): Art[] {
    return [...(this.art?.arts ?? []), ...this.scriptures.map((s) => s.art)];
  }

  /** Kỹ năng đang gắn ở phím 1, 2, 3. */
  get loadout(): Art[] {
    const { arts } = this;
    return this.slots.map((id) => arts.find((a) => a.id === id)!);
  }

  /** Kỹ năng này thuộc thiên của cảnh giới nào; undefined là của công pháp mở đầu. */
  gradeOf(id: ArtId): Grade | undefined {
    return this.scriptures.find((s) => s.art.id === id)?.grade;
  }

  /** Gắn một kỹ năng vào ô; nó đang ở ô khác thì hai ô đổi chỗ cho nhau. */
  assign(slot: number, id: ArtId): boolean {
    if (this.dead || !(slot in this.slots) || this.slots[slot] === id || !this.arts.some((a) => a.id === id)) return false;
    const from = this.slots.indexOf(id);
    if (from >= 0) this.slots[from] = this.slots[slot];
    this.slots[slot] = id;
    return true;
  }

  /** Hệ số của các thiên đang vận được nhân lại với nhau. */
  private scriptureFactor(key: 'health' | 'pace' | 'slash' | 'healing' | 'recovery' | 'attack' | 'mana' | 'focus'): number {
    return this.activeScriptures.reduce((product, s) => product * (s[key] ?? 1), 1);
  }

  private get activeScriptures(): Scripture[] {
    return this.scriptures.filter((s) => this.current.level >= GRADE_LEVELS[s.grade]);
  }

  /** Nhát chém có trúng mọi kẻ trước mặt không. */
  get sweeping(): boolean {
    return this.activeScriptures.some((s) => s.sweeps);
  }

  /** Hệ số sát thương của nhát chém. */
  get slashShare(): number {
    return this.scriptureFactor('slash') * (1 + this.granted.slash);
  }

  get perks(): Perks {
    return this.granted;
  }

  /** Vào tông môn, lên chức hay rời đi: giữ nguyên phần linh lực đang có. */
  setPerks(perks: Perks): void {
    this.keepShares(() => (this.granted = perks));
  }

  /** Bao nhiêu kiếm ấn thì nổ; 0 là nhát chém không để lại ấn. */
  get brandsToBurst(): number {
    return Math.max(0, ...this.activeScriptures.map((s) => s.brands ?? 0));
  }

  /** Phần sát thương gây ra được hút thành khí huyết. */
  get leech(): number {
    return Math.max(0, ...this.activeScriptures.map((s) => s.leech ?? 0));
  }

  /** Nhiên Huyết: đốt khí huyết lấy sức đánh. Trả về lý do nếu chưa đốt được. */
  ignite(): 'weak' | 'clash' | undefined {
    if (this.boosts['rage-pill']) return 'clash';
    const cost = this.maxHealth * IGNITE_COST;
    if (this.health <= cost) return 'weak';
    this.health -= cost;
    this.burning = IGNITE_SECONDS;
    return undefined;
  }

  /** Hệ số linh lực phải trả cho một kỹ năng; kỹ năng của chính thiên đó thì không bị tính thêm. */
  tollOf(id: string): number {
    return this.activeScriptures.reduce((product, s) => product * (s.art.id === id ? 1 : (s.toll ?? 1)), 1);
  }

  /** Cứ mấy giây thì Bất Diệt Thể cứu mạng được một lần; 0 là không có. */
  get deathless(): number {
    return Math.max(0, ...this.activeScriptures.map((s) => s.deathless ?? 0));
  }

  /** Số giây Niết Bàn còn lại. */
  get nirvana(): number {
    return this.lotus;
  }

  /** Lúc này không gì làm mất máu được. */
  get unharmed(): boolean {
    return this.lotus > 0 || this.grace > 0;
  }

  /** Niết Bàn: ngồi xuống giữa sen lửa. */
  bloom(): void {
    this.halt();
    this.expose();
    this.shielded = false;
    this.lotus = NIRVANA_SECONDS;
    this.applyPosture();
  }

  /** Mất chừng này khí huyết. Đòn chí mạng thì Bất Diệt Thể giữ lại một hơi, nếu đang sẵn sàng. Trả về lượng thật sự mất. */
  private lose(amount: number): number {
    if (this.unharmed) return 0;
    const before = this.health;
    this.health = Math.max(0, before - amount);
    if (!this.health && before > 0 && this.deathless && !this.deathlessWait) {
      this.health = Math.min(before, 1);
      this.deathlessWait = this.deathless;
      this.grace = DEATHLESS_GRACE;
      this.pending.push('death-defied');
    }
    return before - this.health;
  }

  /** Né được đòn thì nhát chém kế tiếp mạnh gấp mấy; 1 là không có gì thêm. */
  get riposte(): number {
    return Math.max(1, ...this.activeScriptures.map((s) => s.riposte ?? 1));
  }

  /** Vừa giơ thế đỡ, đòn tới lúc này là đỡ chuẩn. */
  get parrying(): boolean {
    return this.shielded && this.crisp && this.activeScriptures.some((s) => this.raised <= (s.parry ?? -1));
  }

  /** Phần sát thương còn phải chịu khi đỡ. */
  get guardShare(): number {
    return Math.max(GUARDED_DAMAGE, ...this.activeScriptures.map((s) => s.guard ?? 0));
  }

  /** Ghi một lần hạ boss; trả về true nếu là lần đầu. */
  triumph(id: BossId): boolean {
    const first = !(id in this.trophies);
    this.trophies[id] = this.ageDays;
    this.applyPosture();
    return first;
  }

  /** Bậc cao nhất từng đạt, để lưu. */
  get peak(): Stage {
    return STAGES[this.highest];
  }

  /** Bậc cao nhất trong cả đời, để tính điểm thuộc tính và để lưu. */
  get summit(): Stage {
    return STAGES[this.furthest];
  }

  /** Số điểm thuộc tính chưa cộng. */
  get traitsLeft(): number {
    return this.furthest - spentOn(this.traits);
  }

  /** Cộng một điểm; khí huyết và linh lực giữ nguyên phần đang có. Trả về false nếu hết điểm hoặc thuộc tính đã đầy. */
  train(id: TraitId): boolean {
    if (this.dead || this.traitsLeft <= 0 || this.traits[id] >= TRAIT_MOST) return false;
    this.keepShares(() => this.traits[id]++);
    this.applyPosture();
    return true;
  }

  /** Đổi thứ làm khí huyết, linh lực tối đa thay đổi, mà vẫn giữ nguyên phần đang có. */
  private keepShares(change: () => void): void {
    const health = this.health / this.maxHealth;
    const mana = this.maxMana && this.mana / this.maxMana;
    change();
    this.health = this.maxHealth * health;
    this.mana = this.maxMana * mana;
  }

  /** Lấy lại điểm đã cộng và bậc cao nhất cả đời từ bản lưu. */
  recallTraits(traits: Traits, summit: Stage): void {
    Object.assign(this.traits, traits);
    this.furthest = Math.max(this.furthest, STAGES.indexOf(summit));
    this.applyPosture();
  }

  /** Đặt thẳng bậc tu vi như một thân xác mới: bắt đầu lại từ đầu bậc đó, không còn nhờn thuốc. peak là bậc cao nhất từng đạt, nếu cao hơn. */
  setStage(stage: Stage, peak = stage): void {
    this.enter(stage);
    this.highest = Math.max(STAGES.indexOf(stage), STAGES.indexOf(peak));
    for (const id of Object.keys(this.doses) as DulledId[]) delete this.doses[id];
  }

  /** Lên bậc sau; lần đầu tới đó thì bớt nhờn thuốc. */
  private advance(stage: Stage): void {
    const at = STAGES.indexOf(stage);
    if (at > this.highest) {
      const newRealm = realmOf(stage) > realmOf(this.peak);
      this.highest = at;
      for (const id of Object.keys(this.doses) as DulledId[]) {
        const { clears } = TOLERANCES[id];
        if (clears === 'stage' || (clears === 'realm' && newRealm)) delete this.doses[id];
      }
    }
    this.enter(stage);
  }

  private enter(stage: Stage): void {
    this.attempt = undefined;
    this.escape = undefined;
    if (this.soul) this.setSoul(undefined);
    this.current = stage;
    this.furthest = Math.max(this.furthest, STAGES.indexOf(stage));
    this.progress = 0;
    this.sense.setStage(stage);
    this.health = this.maxHealth;
    this.mana = this.maxMana;
    if (!this.maxMana) this.setHiding(false);
    this.applyPosture();
  }

  get maxHealth(): number {
    return Math.round((60 + this.stats.bone * 4 + this.current.level * 12) * (this.art?.health ?? 1) * this.root.health * (1 + trophyBonus(this.trophies, 'vigor')) * traitFactor(this.traits, 'health') * this.soulFactor('health') * this.scriptureFactor('health') * (1 + this.gearBonus('health')));
  }

  /** Phàm nhân chưa có linh lực. */
  get maxMana(): number {
    return this.current.level ? Math.round((40 + this.current.level * 10) * this.root.mana * traitFactor(this.traits, 'mana') * this.soulFactor('mana') * this.scriptureFactor('mana') * (1 + this.gearBonus('mana')) * (1 + this.granted.mana)) : 0;
  }

  /** Sát thương một đòn đánh thường. */
  get attackPower(): number {
    return (6 + this.current.level * 2) * (this.art?.attack ?? 1) * this.root.attack * (1 + trophyBonus(this.trophies, 'might')) * traitFactor(this.traits, 'attack') * this.soulFactor('attack') * this.scriptureFactor('attack') * (1 + this.gearBonus('attack')) * (1 + this.boostOf('rage-pill')) * (this.burning ? 1 + IGNITE_POWER : 1);
  }

  /** Sức đánh khi đòn do pháp bảo tung ra. */
  get treasurePower(): number {
    return this.attackPower * this.root.treasure * this.soulFactor('treasure');
  }

  /** Phần sát thương còn lại sau những thứ lúc nào cũng đỡ hộ: trang bị, chiến tích, ngũ hành. */
  private get toughness(): number {
    return (1 - this.gearBonus('armour')) * (1 - trophyBonus(this.trophies, 'armor')) * (1 - (this.cycling ? CYCLE.armor : 0));
  }

  private get manaPace(): number {
    return this.scriptureFactor('recovery') * (1 + this.gearBonus('recovery'));
  }

  private get healPace(): number {
    return (this.art?.healing ?? 1) * this.root.healing * this.soulFactor('healing') * this.scriptureFactor('healing');
  }

  get measures(): Measures {
    return { health: this.maxHealth, mana: this.maxMana, attack: this.attackPower, treasure: this.treasurePower, armour: 1 - this.toughness, recovery: this.manaPace - 1, healing: this.healPace - 1 };
  }

  /** Chỉ số sẽ ra sao nếu đổi, không đổi thật. Thứ chưa dùng được thì chỉ số y như cũ. */
  foresee(swap: Swap): Measures {
    const { worn, chosen, settings } = this;
    const held = chosen && settings[chosen.id];
    try {
      if ('gear' in swap) {
        const { slot } = gearById(swap.gear)!;
        this.worn = { ...worn, [slot]: swap.gear };
        if (worn[slot] === swap.gear) delete this.worn[slot];
      } else if ('treasure' in swap) {
        if (!this.outranked(swap.treasure)) this.chosen = treasureById(swap.treasure);
      } else if (chosen) {
        const souls = { ...held?.souls };
        if ('pry' in swap) delete souls[swap.pry];
        else if (!this.inlayBlock(chosen.id, swap.soul)) {
          const { element, grade } = readSoul(swap.soul)!;
          souls[element] = grade;
        }
        settings[chosen.id] = { souls, lead: held?.lead && souls[held.lead] ? held.lead : ELEMENTS.find((e) => souls[e.id])?.id };
      }
      return this.measures;
    } finally {
      this.worn = worn;
      this.chosen = chosen;
      if (chosen && held) settings[chosen.id] = held;
      else if (chosen) delete settings[chosen.id];
    }
  }

  /** Thọ nguyên tính bằng năm, gồm cả phần công pháp cộng trừ. */
  get lifespan(): number {
    return this.current.lifespan + (this.art?.lifespan ?? 0) + this.lifePills * LIFE_YEARS;
  }

  get age(): number {
    return this.ageDays / DAYS_PER_YEAR;
  }

  get dead(): boolean {
    return this.health <= 0 || this.age >= this.lifespan;
  }

  get meditating(): boolean {
    return this.sitting;
  }

  get hiding(): boolean {
    return this.veiled;
  }

  get guarding(): boolean {
    return this.shielded;
  }

  get feigning(): boolean {
    return this.feign > 0;
  }

  /** Nguyên anh nếu nó đang ở ngoài: xuất khiếu, hoặc thoát xác sau khi bị giết. */
  get spirit(): Character | undefined {
    return this.soul;
  }

  /** Đang nhìn từ đâu: nguyên anh nếu nó ở ngoài, không thì thân xác. */
  get eye(): Character {
    return this.soul ?? this.body;
  }

  /** Thân xác đã chết, nguyên anh đang tìm về linh địa. */
  get fleeing(): boolean {
    return this.escape !== undefined;
  }

  /** Số giây còn lại để nguyên anh tìm được linh địa. */
  get escapeLeft(): number {
    return this.escape?.left ?? 0;
  }

  /** Linh địa gần nhất khi thoát xác. */
  get haven(): Point | undefined {
    return this.escape?.haven;
  }

  /** Kẻ đang bị nhắm để đoạt xá. */
  get prey(): Host | undefined {
    return this.host;
  }

  /** Thanh canh lúc khi kẻ mạnh hơn đang chống cự. */
  get resistance(): Gauge | undefined {
    return this.struggle;
  }

  /** Pháp bảo đang dùng. */
  get treasure(): Treasure | undefined {
    return this.chosen;
  }

  get flying(): boolean {
    return this.body.flight !== undefined;
  }

  /** Đang bay tới chỗ đáp. */
  get landing(): boolean {
    return this.descending;
  }

  /** Tự bay, không đứng trên pháp bảo. */
  get soaring(): boolean {
    return this.flying && this.current.level >= CORE_LEVEL;
  }

  /** Thứ nâng mình lên khi phi hành. */
  private get wings(): Wings | undefined {
    if (this.current.level < CORE_LEVEL) return this.chosen;
    return this.chosen && this.chosen.grade > 1 && !this.outranked(this.chosen.id) ? this.chosen : CORE_WINGS;
  }

  /** Món đang dùng là bản mệnh và đủ tu vi để dùng hết sức nó. */
  private get bonded(): boolean {
    return this.current.level >= CORE_LEVEL && this.natal !== undefined && this.natal.id === this.chosen?.id;
  }

  /** Đòn của pháp bảo đang dùng. */
  get strike(): Strike | undefined {
    return this.bonded ? this.chosen?.natalStrike : this.chosen?.strike;
  }

  /** Chưa đủ tu vi để cầm món này; món Trúc Cơ thì cầm trước được, chỉ là chưa ngự nổi. */
  outranked(id: TreasureId): boolean {
    const { grade } = treasureById(id);
    return grade > 1 && this.current.level < GRADE_LEVELS[grade];
  }

  /** Khảm được mấy viên thú hồn vào một món ở cảnh giới này. */
  get soulSlots(): number {
    return soulSlots(this.root, this.current);
  }

  /** Những hệ đang có tác dụng nhờ món đang cầm, viên làm chủ đứng đầu. */
  get elements(): ElementId[] {
    const setting = this.chosen && this.settings[this.chosen.id];
    return setting ? activeElements(setting, this.soulSlots) : [];
  }

  /** Đủ năm hệ thì ngũ hành tự xoay vòng. */
  get cycling(): boolean {
    return this.elements.length === ELEMENTS.length;
  }

  /** Đòn đánh đang mang hệ gì: Thiên linh căn thì luôn là hệ của mình, Tạp linh căn thì theo viên làm chủ. */
  get strikeElement(): ElementId | undefined {
    return nativeElement(this.root) ?? this.elements[0];
  }

  /** Hệ số do thú hồn đang khảm cộng vào một chỉ số. */
  private soulFactor(effect: SoulEffect): number {
    const souls = this.chosen && this.settings[this.chosen.id]?.souls;
    if (!souls) return 1;
    const { elements } = this;
    const id = elements.find((e) => elementById(e).effect === effect);
    const power = id ? elementById(id).powers[souls[id]! - 1] * (this.root.heavenly ? HEAVENLY_SOUL : 1) : 0;
    return 1 + power + (effect === 'attack' && this.cycling ? CYCLE.attack : 0);
  }

  /** Vì sao chưa khảm được viên này vào món đó; undefined nếu được. */
  inlayBlock(into: TreasureId, id: ItemId): InlayFailure | undefined {
    const soul = readSoul(id);
    if (!soul || !this.bag[id] || !this.bag[into] || this.dead) return 'none';
    if (!this.soulSlots) return 'level';
    if (this.root.heavenly && soul.element !== nativeElement(this.root)) return 'alien';
    const souls = this.settings[into]?.souls ?? {};
    const now = souls[soul.element];
    if (now) return now >= soul.grade ? 'better' : undefined;
    return Object.keys(souls).length >= this.soulSlots ? 'full' : undefined;
  }

  /** Khảm một viên thú hồn; viên cấp thấp hơn cùng hệ thì về lại túi. */
  inlay(into: TreasureId, id: ItemId): boolean {
    const soul = readSoul(id);
    if (!soul || this.inlayBlock(into, id)) return false;
    this.keepShares(() => {
      this.pluck(into, soul.element);
      const setting = (this.settings[into] ??= { souls: {} });
      setting.souls[soul.element] = soul.grade;
      setting.lead ??= soul.element;
      this.bag[id]!--;
    });
    return true;
  }

  /** Tháo một viên ra, trả về túi. */
  pry(from: TreasureId, element: ElementId): boolean {
    const setting = this.settings[from];
    if (!setting?.souls[element] || this.dead) return false;
    this.keepShares(() => {
      this.pluck(from, element);
      if (setting.lead === element) setting.lead = ELEMENTS.find((e) => setting.souls[e.id])?.id;
    });
    return true;
  }

  private pluck(from: TreasureId, element: ElementId): void {
    const souls = this.settings[from]?.souls;
    const grade = souls?.[element];
    if (!grade) return;
    delete souls![element];
    this.take(soulId(element, grade));
  }

  /** Chọn viên quyết định hệ của đòn đánh. */
  setLead(of: TreasureId, element: ElementId): boolean {
    const setting = this.settings[of];
    if (!setting?.souls[element] || this.dead) return false;
    // Đang có viên thừa vì lùi cảnh giới thì đổi chủ là đổi cả viên có tác dụng.
    this.keepShares(() => (setting.lead = element));
    return true;
  }

  /** Có ghép được mấy viên này thành một viên cấp cao hơn không. */
  canMerge(id: ItemId): boolean {
    const soul = readSoul(id);
    return soul !== undefined && soul.grade < TOP_SOUL && (this.bag[id] ?? 0) >= MERGE_COUNT && this.current.level > 0 && !this.dead;
  }

  /** Ghép xong thì trả về viên mới. */
  merge(id: ItemId): ItemId | undefined {
    const soul = readSoul(id);
    if (!soul || !this.canMerge(id)) return undefined;
    const better = soulId(soul.element, (soul.grade + 1) as SoulGrade);
    this.bag[id]! -= MERGE_COUNT;
    this.take(better);
    return better;
  }

  /** Bản mệnh cũ tan vào món mới: thú hồn của nó sang theo, thú hồn khảm sẵn trong món mới thì về túi. */
  private moveSouls(from: TreasureId, to: TreasureId): void {
    const setting = this.settings[from];
    if (!setting || !Object.keys(setting.souls).length) return;
    for (const { id } of ELEMENTS) this.pluck(to, id);
    this.settings[to] = setting;
    delete this.settings[from];
  }

  /** Nhận pháp bảo của đời trước cùng thú hồn khảm trong đó. Viên trái hệ, hay viên đang khảm trong món cùng loại của mình, thì về túi. */
  receive(id: TreasureId, setting?: Setting): void {
    this.keepShares(() => {
      this.take(id);
      if (!setting) return;
      for (const { id: element } of ELEMENTS) this.pluck(id, element);
      delete this.settings[id];
      const souls: Setting['souls'] = {};
      const native = nativeElement(this.root);
      for (const [element, grade] of Object.entries(setting.souls) as [ElementId, SoulGrade][]) {
        if (native && element !== native) this.take(soulId(element, grade));
        else souls[element] = grade;
      }
      const lead = setting.lead && souls[setting.lead] ? setting.lead : ELEMENTS.find((e) => souls[e.id])?.id;
      if (lead) this.settings[id] = { souls, lead };
    });
  }

  get pet(): Pet | undefined {
    return this.beast;
  }

  /** Nhận nuôi một con, hoặc thả nó đi. */
  keepPet(pet: Pet | undefined): void {
    this.beast = pet;
    this.applyPosture();
  }

  /** Gọi linh thú ra, hoặc cất nó đi. */
  callPet(out: boolean): void {
    if (!this.beast) return;
    this.beast.out = out;
    this.applyPosture();
  }

  /** Trang bị đang mặc trên người. */
  get outfit(): Readonly<Outfit> {
    return this.worn;
  }

  /** Mặc một món trong túi, hoặc cởi ra nếu đang mặc chính nó. */
  wearGear(id: GearId): boolean {
    const gear = gearById(id)!;
    if (this.dead || !this.bag[id] || this.outranks(gear.grade)) return false;
    this.keepShares(() => {
      if (this.worn[gear.slot] === id) delete this.worn[gear.slot];
      else this.worn[gear.slot] = id;
    });
    return true;
  }

  /** Lấy lại linh thú và trang bị từ bản lưu. */
  recallBelongings(pet: Pet | undefined, outfit: Outfit): void {
    this.worn = outfit;
    this.keepPet(pet);
  }

  /** Cảnh giới chưa đủ cho bậc này. */
  outranks(grade: Grade): boolean {
    return this.current.level < GRADE_LEVELS[grade];
  }

  /** Những món đang mặc mà còn vận nổi. */
  private get gear(): Gear[] {
    return Object.values(this.worn).map((id) => gearById(id)!).filter((g) => !this.outranks(g.grade));
  }

  /** Các món đang mặc cộng thêm bao nhiêu vào một chỉ số. */
  private gearBonus(key: keyof GearBonus): number {
    return this.gear.reduce((sum, g) => sum + (g[key] ?? 0), 0);
  }

  /** Đang mặc thần khí có linh tính này. */
  hasVirtue(virtue: Virtue): boolean {
    return this.gear.some((g) => g.virtue === virtue);
  }

  /** Đổi pháp bảo; phải có trong túi và đang ở dưới đất. Món đó đang là phụ bảo thì đổi chỗ với món vừa cầm. */
  equip(id: ItemId): boolean {
    if (!isTreasure(id) || !this.bag[id] || this.flying || this.outranked(id)) return false;
    const former = this.chosen?.id;
    const slot = this.flank.indexOf(id);
    this.keepShares(() => (this.chosen = treasureById(id)));
    if (slot >= 0) this.flank[slot] = former && this.bag[former] ? former : undefined;
    return true;
  }

  /** Mang được mấy phụ bảo ở cảnh giới này. */
  get sideSlots(): number {
    return this.current.level >= SOUL_LEVEL ? MOST_SIDES : this.current.level >= CORE_LEVEL ? 1 : 0;
  }

  /** Phụ bảo gắn ở từng ô, kể cả món đang tạm không ngự nổi. */
  get sides(): readonly (TreasureId | undefined)[] {
    return this.flank;
  }

  /** Những phụ bảo đang có tác dụng. */
  get activeSides(): TreasureId[] {
    return this.flank.slice(0, this.sideSlots).filter((id) => id !== undefined && !this.outranked(id) && this.bag[id]) as TreasureId[];
  }

  /** Món này là bản mệnh cấp mấy; 0 là không phải. */
  sideNatal(id: TreasureId): number {
    return this.natal?.id === id ? natalLevel(this.natal) : 0;
  }

  /** Vì sao chưa gắn được món này làm phụ bảo ở ô đó; undefined nếu được. */
  sideBlock(slot: number, id: ItemId): SideFailure | undefined {
    if (!isTreasure(id) || !this.bag[id] || this.dead) return 'none';
    if (slot >= this.sideSlots) return 'level';
    if (this.outranked(id)) return 'rank';
    return this.chosen?.id === id ? 'main' : undefined;
  }

  /** Gắn một món vào ô phụ bảo; món đang ở ô kia thì hai ô đổi chỗ. Không nêu món nào là gỡ ra. Gọi qua Combat.setSide để không đổi giữa trận. */
  setSide(slot: number, id?: TreasureId): SideFailure | undefined {
    const block = id && this.sideBlock(slot, id);
    if (block) return block;
    const from = id ? this.flank.indexOf(id) : -1;
    if (from >= 0) this.flank[from] = this.flank[slot];
    this.flank[slot] = id;
    return undefined;
  }

  /** Còn ô phụ bảo trống mà trong túi có món gắn được. */
  get sideWaiting(): boolean {
    const slot = this.flank.slice(0, this.sideSlots).indexOf(undefined);
    return slot >= 0 && TREASURES.some(({ id }) => !this.flank.includes(id) && !this.sideBlock(slot, id));
  }

  /** Lấy lại phụ bảo từ bản lưu, sau khi túi đồ và pháp bảo đang cầm đã về chỗ. */
  recallSides(sides: readonly (TreasureId | null)[]): void {
    this.flank = this.flank.map((_, i) => (sides[i] && this.bag[sides[i]] && sides[i] !== this.chosen?.id ? sides[i] : undefined));
  }

  /** Bay lên. Trả về lý do nếu không được. */
  takeOff(): FlightFailure | undefined {
    const { wings } = this;
    if (this.dead || this.flying || !wings || lockReason('fly', this)) return 'locked';
    if (this.door) return 'veiled';
    if (this.mana < TAKEOFF_MANA) return 'mana';
    this.halt();
    this.expose();
    this.shielded = false;
    this.applyPosture();
    this.descending = false;
    this.exposure = 0;
    this.body.seated = wings.seated;
    this.body.flight = wings.speed;
    return undefined;
  }

  /** Đáp xuống; dưới chân là nước hay nhà thì bay tới chỗ đứng được gần nhất rồi mới đáp. */
  land(): void {
    if (!this.flying) return;
    this.body.walkTo(this.body.ground);
    this.descending = true;
  }

  /** Mẻ đan đang luyện. */
  get brew(): Brew | undefined {
    return this.batch;
  }

  /** Pháp bảo bản mệnh đang luyện. */
  get forge(): Forging | undefined {
    return this.forging;
  }

  /** Yêu thú nhận ra mình ở bao nhiêu phần tầm nhìn của nó; 0 là không thấy, đột phá thì hơn 1. */
  get stealth(): number {
    // Trên không thì không ai để ý, trừ khi vừa ra đòn.
    if (this.flying) return this.exposure > 0 ? 1 : 0;
    if (this.attempt) return GATES[this.attempt.kind].loudness * (this.warded || this.atHome ? WARDED : 1);
    if (this.atHome && !this.exposure) return 0;
    return this.feign || this.haze ? 0 : this.veiled ? HIDING_STEALTH : 1;
  }

  /** Đang ở trong khuôn viên động phủ của mình. */
  get atHome(): boolean {
    return isInside(this.abode, this.body);
  }

  /** Lần đột phá đang diễn ra. */
  get trial(): Trial | undefined {
    return this.attempt;
  }

  /** Thanh canh lúc của cấm chế đang phá. */
  get seal(): Gauge | undefined {
    return this.breach?.gauge;
  }

  /** Số giây còn phải ngồi trước tấm bia cổ đang tham ngộ; undefined là không tham ngộ. */
  get pondering(): number | undefined {
    return this.vision?.left;
  }

  /** Đang dở một việc phải ngồi làm cho xong. */
  get occupied(): boolean {
    return (this.batch ?? this.forging ?? this.attempt ?? this.breach ?? this.vision) !== undefined;
  }

  /** Cửa ải đang chắn trước mặt: đã tích đủ tu vi mà còn phải đột phá. */
  get gate(): GateKind | undefined {
    return this.progress >= this.current.need ? this.barrier : undefined;
  }

  /** Cửa ải ở cuối bậc này, nếu chưa từng qua. */
  private get barrier(): GateKind | undefined {
    return STAGES.indexOf(this.current) < this.highest ? undefined : this.current.gate;
  }

  /** Viên tiếp theo của loại này mạnh bao nhiêu; 0 là không còn tác dụng. */
  potency(id: DulledId): number {
    const { powers, most = Infinity } = TOLERANCES[id] as Tolerance;
    const count = this.doses[id]?.count ?? 0;
    return count >= most ? 0 : powers[Math.min(count, powers.length - 1)];
  }

  /** Phần được cộng thêm từ loại đan đang có tác dụng; 0 là không có. */
  boostOf(id: BoostId): number {
    return this.boosts[id]?.power ?? 0;
  }

  /** Tu vi nhận được nếu luyện hoá yêu đan này ngay bây giờ. */
  yieldOf(id: ItemId): number {
    return Math.round((itemById(id).cultivation ?? 0) * (toleranceOf(id) ? this.potency(id as DulledId) : 1));
  }

  /** Uống vào thì nhờn thêm một nấc; trả về sức của viên này. */
  private absorb(id: DulledId): number {
    const power = this.potency(id);
    const { clears, powers, most = powers.length - 1 } = TOLERANCES[id] as Tolerance;
    const { count, wait } = this.doses[id] ?? { count: 0, wait: typeof clears === 'number' ? clears : 0 };
    this.doses[id] = { count: Math.min(count + 1, most), wait };
    return power;
  }

  /** Bớt nhờn dần; viên trước còn tác dụng thì chưa bớt. */
  private recover(seconds: number): void {
    for (const id of Object.keys(this.doses) as DulledId[]) {
      const { clears } = TOLERANCES[id];
      const dose = this.doses[id]!;
      if (typeof clears !== 'number' || this.boosts[id as BoostId]) continue;
      dose.wait -= seconds;
      if (dose.wait > 0) continue;
      dose.wait += clears;
      if (--dose.count <= 0) delete this.doses[id];
    }
  }

  /** Trả về true nếu viên đan vừa hết tác dụng. */
  private wear(id: BoostId, amount: number): boolean {
    const boost = this.boosts[id];
    if (!boost) return false;
    boost.left -= amount;
    if (boost.left > 0) return false;
    delete this.boosts[id];
    this.applyPosture();
    return true;
  }

  /** Đầy tu vi ở bậc cuối cùng, không còn đường tu tiếp. */
  get peaked(): boolean {
    return this.progress >= this.current.need && !nextStage(this.current);
  }

  /** Không tích thêm tu vi được nữa. */
  private get full(): boolean {
    return this.peaked || this.gate !== undefined;
  }

  /** Khí huyết và linh lực đều đầy. */
  get rested(): boolean {
    return this.health >= this.maxHealth && this.mana >= this.maxMana;
  }

  /** Ngồi đây thì ôn dưỡng được pháp bảo bản mệnh. */
  get nurturing(): boolean {
    return this.current.level >= CORE_LEVEL && this.natal !== undefined && natalLevel(this.natal) < NATAL_TOP && this.qi > 0;
  }

  /** Đầy tu vi mà bản mệnh còn thiếu cấp để kết anh, nên ngồi tiếp để ôn dưỡng. */
  private get tending(): boolean {
    return this.gate === 'soul' && this.nurturing;
  }

  /** Linh khí ở chỗ đang đứng, đã tính vùng đất hợp công pháp và linh căn; đồng cỏ thường là 1. */
  get qi(): number {
    const ground = this.groundAt(this.body.x, this.body.y);
    if (!ground) return 0;
    const boost = (favours?: { biomes: string[]; qi: number }) => (favours?.biomes.includes(ground.key) ? favours.qi : 1);
    return ground.qi * boost(this.art?.favours) * boost(this.root.favours);
  }

  /** Đang đi đoạn đường mà đời trước đã đi qua, nên tâm đắc còn giúp được. */
  get guided(): boolean {
    return this.lore !== undefined && STAGES.indexOf(this.current) < STAGES.indexOf(this.lore);
  }

  /** Tu vi tích được mỗi ngày nếu ngồi thiền ở đây. */
  get gainPerDay(): number {
    if (!this.art) return 0;
    if (!this.current.level) return this.current.need / (AWAKENING_SECONDS * MEDITATION_DAYS_PER_SECOND);
    return (this.qi * this.root.speed * this.stats.wit * this.art.speed * (1 + this.boostOf('qi-pill')) * (this.guided ? 1 + LORE.speed : 1)) / 10;
  }

  /** Vì sao không ngồi thiền được lúc này; undefined nếu được. */
  get meditationBlock(): MeditationBlock | undefined {
    if (this.dead) return 'dead';
    if (!this.art) return 'no-technique';
    // Chạm bình cảnh thì chỉ còn ngồi để hồi khí huyết, linh lực.
    if (this.gate) return this.rested && !this.tending ? 'bottleneck' : undefined;
    if (this.peaked) return this.rested && !this.nurturing ? 'peak' : undefined;
    return this.gainPerDay > 0 ? undefined : 'no-qi';
  }

  meditate(): boolean {
    if (this.flying || this.meditationBlock) return false;
    this.body.stop();
    this.veiled = false;
    this.shielded = false;
    this.rise();
    this.sitting = true;
    this.applyPosture();
    return true;
  }

  /** Đứng dậy, dù đang thiền, giả chết, luyện đan, luyện pháp bảo hay đột phá. */
  stopMeditating(): void {
    this.rise();
    this.applyPosture();
  }

  /** Thôi mọi việc phải ngồi hay nằm; bỏ dở mẻ đan thì mất nguyên liệu, bỏ dở đột phá là thất bại, nguyên anh ở ngoài thì về ngay. */
  private rise(): void {
    if (this.soul && !this.escape) this.setSoul(undefined);
    this.sitting = false;
    this.feign = this.lotus = 0;
    if (this.attempt) this.failBreak(this.attempt.kind);
    if (this.breach) this.failSeal();
    if (this.vision) {
      this.vision = undefined;
      if (!this.dead) this.pending.push('stele-broken');
    }
    if (this.forging) {
      this.forging = undefined;
      if (!this.dead) this.pending.push('forge-spoiled');
    }
    if (!this.batch) return;
    this.batch = undefined;
    if (!this.dead) this.pending.push('brew-spoiled');
  }

  /** Vì sao chưa xuất khiếu được lúc này; undefined nếu được. */
  get soulBlock(): SoulFailure | undefined {
    if (this.dead || lockReason('soul', this)) return 'locked';
    if (this.flying) return 'flying';
    if (this.door) return 'veiled';
    if (this.occupied) return 'busy';
    return this.sense.energy < SOUL_ENERGY || this.sense.blocked ? 'energy' : undefined;
  }

  /** Nguyên anh rời xác đi do thám; thân xác ngồi lại, bị đánh hay cử động là nó về ngay. */
  project(): boolean {
    if (this.soul || this.soulBlock) return false;
    this.halt();
    this.expose();
    this.shielded = false;
    this.setSoul(this.body.split(SOUL_SPEED));
    this.applyPosture();
    return true;
  }

  private setSoul(soul: Character | undefined): void {
    this.soul = soul;
    this.host = this.struggle = undefined;
    this.sense.drain = soul && !this.escape ? SOUL_DRAIN : 0;
    this.eyeMoved = true;
  }

  /** Bay nguyên anh tới một chỗ; đang xuất khiếu thì không rời xác quá xa. */
  private steer(soul: Character, target: Point): Point {
    const { body } = this;
    const away = this.escape ? 0 : Math.hypot(target.x - body.x, target.y - body.y);
    const share = away > SOUL_RANGE ? SOUL_RANGE / away : 1;
    return soul.walkTo({ x: body.x + (target.x - body.x) * share, y: body.y + (target.y - body.y) * share });
  }

  /** Thuấn di về phía to. Trả về false nếu không có chỗ hiện ra. */
  blink(to: Point): boolean {
    if (this.dead || this.soul || this.descending || !this.body.blink(to, BLINK_LENGTH)) return false;
    this.shielded = false;
    this.stopMeditating();
    this.eyeMoved = true;
    return true;
  }

  /** Lọt qua khe nứt hư không, hiện ra ở to. */
  warp(to: Point): boolean {
    if (this.dead || this.flying || !this.body.blink(to, Infinity)) return false;
    this.expose();
    this.eyeMoved = true;
    return true;
  }

  /** Chỗ sẽ trở về khi rời bí cảnh; undefined là đang ở ngoài đời. */
  get outside(): Point | undefined {
    return this.door;
  }

  /** Bước qua cửa bí cảnh tới to. outside là chỗ sẽ trở về; không có thì là đang đi ra. */
  cross(to: Point, outside?: Point): boolean {
    if (!this.warp(to)) return false;
    this.stopMeditating();
    this.door = outside;
    return true;
  }

  /** Bật hoặc tắt liễm tức; trả về false nếu không đủ linh lực để bật. */
  setHiding(on: boolean): boolean {
    if (on && (this.dead || this.flying || lockReason('hide', this) || this.mana < HIDING_MANA)) return false;
    if (on) {
      this.rise();
      this.shielded = false;
    }
    this.veiled = on;
    this.applyPosture();
    return true;
  }

  /** Phóng một làn sóng thần thức; đang đi, bay hay ngồi thiền đều được, không ngắt việc đang làm. */
  scan(): boolean {
    return !this.dead && !this.soul && !lockReason('scan', this) && this.sense.pulse();
  }

  /** Giơ hoặc hạ thế phòng thủ; đang đỡ thì đứng yên. */
  setGuard(on: boolean): void {
    if (on && (this.dead || this.flying || this.soul)) return;
    if (on) {
      this.halt();
      this.rise();
      if (!this.shielded) {
        this.crisp = this.raised >= PARRY_REST;
        this.raised = 0;
      }
    }
    this.shielded = on;
    this.applyPosture();
  }

  /** Nằm xuống giả chết. */
  playDead(seconds: number): void {
    this.halt();
    this.expose();
    this.shielded = false;
    this.feign = seconds;
    this.applyPosture();
  }

  take(item: ItemId, count = 1): void {
    this.bag[item] = (this.bag[item] ?? 0) + count;
  }

  /** Bỏ bớt khỏi túi. */
  discard(item: ItemId, count = 1): void {
    this.bag[item] = Math.max(0, (this.bag[item] ?? 0) - count);
  }

  /** Tan thành sương: không đòn nào trúng, không ai thấy. Ra đòn là hiện hình. */
  dissolve(seconds: number): void {
    this.haze = seconds;
    this.applyPosture();
  }

  get misty(): boolean {
    return this.haze > 0;
  }

  /** Luyện hoá một yêu đan trong túi thành tu vi; trả về lý do nếu không được. */
  refine(id: ItemId): RefineFailure | undefined {
    const cultivation = this.yieldOf(id);
    const count = this.bag[id] ?? 0;
    if (!cultivation || !count || this.dead) return 'none';
    if (!this.art) return 'no-technique';
    if (!this.current.level) return 'mortal';
    if (this.full) return 'peak';
    if (this.health < this.maxHealth * REFINE_HEALTH) return 'weak';
    this.bag[id] = count - 1;
    this.health -= this.maxHealth * CORE_BACKLASH;
    if (toleranceOf(id)) this.absorb(id as DulledId);
    this.gain(cultivation, this.pending);
    return undefined;
  }

  /** Uống một viên đan trong túi; trả về lý do nếu không uống được. */
  swallow(id: TonicId): PillFailure | undefined {
    const count = this.bag[id] ?? 0;
    if (!count || this.dead) return 'none';
    if (id !== 'mend-pill' && !this.current.level) return 'mortal';
    switch (id) {
      case 'mend-pill':
        if (this.health >= this.maxHealth && !this.venom) return 'full-health';
        this.venom = 0;
        this.heal(this.maxHealth * this.absorb(id));
        break;
      case 'qi-pill':
        if (this.full) return 'peak';
        if (this.boosts[id]) return 'active';
        if (!this.potency(id)) return 'dulled';
        this.boosts[id] = { left: BOOSTS[id].lasts, power: this.absorb(id) };
        break;
      case 'mana-pill':
        if (this.mana >= this.maxMana) return 'full-mana';
        this.mana = Math.min(this.maxMana, this.mana + this.maxMana * this.absorb(id));
        break;
      case 'sense-pill':
      case 'rage-pill':
      case 'iron-pill':
        if (this.boosts[id]) return 'active';
        if ((RIVALS[id] && this.boosts[RIVALS[id]]) || (id === 'rage-pill' && this.burning)) return 'clash';
        this.boosts[id] = { left: BOOSTS[id].lasts, power: this.absorb(id) };
        this.applyPosture();
        break;
      case 'life-pill':
        if (this.lifePills >= LIFE_PILLS) return 'no-effect';
        this.lifePills++;
        break;
    }
    this.bag[id] = count - 1;
    return undefined;
  }

  /** Vì sao chưa luyện được đan phương này; undefined nếu được. */
  brewBlock(recipe: Recipe): BrewFailure | undefined {
    if (!this.current.level) return 'mortal';
    if (this.flying) return 'flying';
    if (recipe.needs.some(({ item, count }) => (this.bag[item] ?? 0) < count)) return 'ingredients';
    return this.mana < recipe.mana ? 'mana' : undefined;
  }

  /** Ngồi xuống nhóm lò. Nguyên liệu và linh lực mất ngay. */
  startBrew(recipe: Recipe, random: () => number): boolean {
    if (this.dead || this.occupied || this.brewBlock(recipe)) return false;
    this.halt();
    this.expose();
    this.shielded = false;
    for (const { item, count } of recipe.needs) this.bag[item] = (this.bag[item] ?? 0) - count;
    this.mana -= recipe.mana;
    this.batch = new Brew(recipe, this.stats.wit, random, 1 + this.granted.brew);
    this.applyPosture();
    return true;
  }

  /** Thêm lửa; xong mẻ thì đan vào túi. Trả về mẻ đan vừa xong. */
  stoke(): Brew | undefined {
    const { batch } = this;
    batch?.press();
    if (!batch?.done) return undefined;
    this.batch = undefined;
    for (let i = 0; i < batch.hits; i++) this.take(batch.recipe.pill);
    this.applyPosture();
    return batch;
  }

  /** Bản mệnh đang có thì chỉ dung luyện được vào món bậc cao hơn; chưa có thì món nào cũng làm phôi được. */
  canFuse(base: TreasureId): boolean {
    return !this.natal || treasureById(base).grade > treasureById(this.natal.id).grade;
  }

  /** Món này có thể thành bản mệnh lúc này không, nếu đủ nguyên liệu. */
  canForge(base: TreasureId): boolean {
    return this.canFuse(base) && !this.outranked(base);
  }

  /** Vì sao chưa luyện được món này thành bản mệnh; undefined nếu được. */
  forgeBlock(base: ItemId): ForgeFailure | undefined {
    if (this.current.level < CORE_LEVEL) return 'level';
    if (isTreasure(base) && !this.canFuse(base)) return 'owned';
    if (!isTreasure(base) || !this.bag[base]) return 'base';
    if (this.outranked(base)) return 'rank';
    if (this.flying) return 'flying';
    if (FORGE.needs.some(({ item, count }) => (this.bag[item] ?? 0) < count)) return 'ingredients';
    if (this.mana < FORGE.mana) return 'mana';
    return this.health < this.maxHealth * BREAK_HEALTH ? 'weak' : undefined;
  }

  /** Dùng tinh huyết và thọ nguyên luyện một pháp bảo thành bản mệnh, hoặc hoà bản mệnh cũ vào nó. Mọi cái giá trả ngay lúc nhóm lò; hỏng thì bản mệnh cũ và phôi đều còn. */
  startForge(base: ItemId, random: () => number): boolean {
    if (this.dead || this.occupied || !isTreasure(base) || this.forgeBlock(base)) return false;
    this.halt();
    this.expose();
    this.shielded = false;
    for (const { item, count } of FORGE.needs) this.bag[item] = (this.bag[item] ?? 0) - count;
    this.mana -= FORGE.mana;
    this.health -= this.maxHealth * FORGE.health;
    this.grow(FORGE.years);
    this.forging = new Forging(base, this.stats.wit, random);
    this.applyPosture();
    return true;
  }

  /** Thêm lửa cho lò luyện pháp bảo; trả về lần luyện vừa xong. Thành thì cầm món đó lên luôn. */
  temper(): Forging | undefined {
    const { forging } = this;
    forging?.press();
    if (!forging?.done) return undefined;
    this.forging = undefined;
    if (forging.success) {
      const { natal } = this;
      // Món cũ tan vào món mới, linh khí đã ôn dưỡng thì giữ nguyên.
      this.keepShares(() => {
        if (!natal) return;
        this.bag[natal.id] = 0;
        this.flank = this.flank.map((id) => (id === natal.id ? undefined : id));
        this.moveSouls(natal.id, forging.base);
      });
      this.natal = { id: forging.base, nurture: natal?.nurture ?? 0 };
      this.equip(forging.base);
    }
    this.applyPosture();
    return forging;
  }

  /** Vì sao chưa đột phá được lúc này; undefined nếu được. */
  get breakBlock(): BreakFailure | undefined {
    if (!this.gate || this.dead) return 'no-gate';
    if (this.occupied || this.flying || this.soul) return 'busy';
    // Xét khí huyết trước, để còn ngồi dưỡng thương được.
    if (this.health < this.maxHealth * BREAK_HEALTH) return 'weak';
    return this.gate === 'soul' && !(this.natal && natalLevel(this.natal) >= NATAL_TOP) ? 'natal' : undefined;
  }

  /** Ngồi xuống đột phá; đan dược mất ngay. Bị ngắt giữa chừng là thất bại. */
  startBreak(usePill: boolean, random: () => number): boolean {
    const { gate } = this;
    if (!gate || this.breakBlock) return false;
    const { pill } = GATES[gate];
    const count = this.bag[pill] ?? 0;
    if (usePill && !count) return false;
    const odds = totalOdds(breakFactors(this, gate, usePill));
    this.halt();
    this.expose();
    this.shielded = false;
    if (usePill) this.bag[pill] = count - 1;
    this.fortunes.blessed = false;
    this.warded = false;
    this.attempt = new Trial(gate, odds, this.stats.wit, random);
    this.applyPosture();
    return true;
  }

  /** Xung quan; xong lần cuối thì biết thành hay bại, báo qua sự kiện. */
  pushBreak(random: () => number): void {
    const { attempt } = this;
    attempt?.press();
    if (!attempt?.done) return;
    if (random() * 100 >= attempt.odds) {
      this.failBreak(attempt.kind);
      this.applyPosture();
      return;
    }
    this.advance(nextStage(this.current)!);
    this.battles = 0;
    this.failures = 0;
    this.applyPosture();
    this.pending.push(({ minor: 'broke-through', major: 'founded', core: 'core-formed', soul: 'soul-formed' } as const)[attempt.kind]);
  }

  /** Mở lại bản lưu ghi giữa lúc đột phá: tính là bị ngắt, để tải lại trang không né được thất bại. */
  breakOff(): void {
    const kind = this.gate;
    if (kind) this.failBreak(kind);
    this.applyPosture();
  }

  /** Khí tức chạy loạn: lùi một tầng, bị thương nhưng không chết ngay, và rút ra được chút cảm ngộ. */
  private failBreak(kind: GateKind): void {
    this.attempt = undefined;
    if (this.dead) return;
    const { wound, years } = GATES[kind];
    const share = this.health / this.maxHealth;
    const { mana } = this;
    // Cửa ải nào cũng nằm sau ít nhất hai tầng nên lùi một tầng vẫn còn trong cảnh giới đó.
    this.enter(STAGES[STAGES.indexOf(this.current) - 1]);
    this.health = this.maxHealth * Math.max(Math.min(share, 0.1), share - wound);
    this.mana = Math.min(mana, this.maxMana);
    this.grow(years);
    this.failures++;
    this.pending.push('break-failed');
  }

  /** Ngồi xuống phá cấm chế; lần động vào này được ghi lại ngay. Bị ngắt giữa chừng là hỏng. */
  startSeal(id: string, random: () => number): boolean {
    if (this.dead || this.flying || this.soul || this.occupied || sealWait(this.fortunes, id, this.ageDays)) return false;
    this.halt();
    this.expose();
    this.shielded = false;
    this.fortunes.tried[id] = this.ageDays;
    this.breach = { id, gauge: new Gauge(this.stats.wit, random) };
    this.applyPosture();
    return true;
  }

  /** Điểm một nhát vào cấm chế. Xong cả ba mà đủ số lần trúng thì trả về mã phế tích vừa mở; hỏng thì báo qua sự kiện. */
  strikeSeal(): string | undefined {
    const { breach } = this;
    breach?.gauge.press();
    if (!breach?.gauge.done) return undefined;
    if (breach.gauge.hits < SEAL.need) {
      this.failSeal();
      this.applyPosture();
      return undefined;
    }
    this.breach = undefined;
    this.applyPosture();
    return breach.id;
  }

  /** Cấm chế dội ngược: bị thương nhưng không chết. */
  private failSeal(): void {
    this.breach = undefined;
    if (this.dead) return;
    this.health = Math.max(Math.min(this.health, this.maxHealth * 0.1), this.health - this.maxHealth * SEAL.wound);
    this.pending.push('seal-failed');
  }

  /** Ngồi xuống trước bia cổ; yên đủ lâu thì ngộ ra, bị ngắt thì ngồi lại từ đầu. */
  ponder(id: string): boolean {
    if (this.dead || this.flying || this.soul || this.occupied || id in this.fortunes.done) return false;
    this.halt();
    this.expose();
    this.shielded = false;
    this.vision = { id, left: STELE.seconds };
    this.applyPosture();
    return true;
  }

  /** Ăn linh quả: thêm chừng này phần tu vi cần của tầng đang tu. Trả về số tu vi. */
  ripen(share: number): number {
    const amount = Math.round(this.current.need * share);
    this.gain(amount, this.pending);
    return amount;
  }

  /** Già đi nhưng không chết ngay vì thế: luôn chừa lại ít nhất một năm, nếu trước đó còn chừng ấy. */
  private grow(years: number): void {
    this.ageDays += Math.min(years, Math.max(0, this.lifespan - this.age - 1)) * DAYS_PER_YEAR;
  }

  /** Trúng đòn: thiền thì bị ngắt, đang đỡ thì chịu ít hơn. Trả về sát thương thật. */
  takeHit(damage: number): number {
    if (this.unharmed) return 0;
    const bulwark = this.hasVirtue('bulwark') && this.health < this.maxHealth * VIRTUES.bulwark.below ? VIRTUES.bulwark.less : 0;
    const amount = this.lose(damage * this.toughness * (1 - bulwark) * (this.shielded ? this.guardShare : 1) * (1 - this.boostOf('iron-pill')));
    if (this.soul && this.health > 0) this.pending.push('soul-startled');
    this.stopMeditating();
    return amount;
  }

  /** Bị tơ trói chân; nơi định tới thì vẫn nhớ, đứt tơ là đi tiếp. */
  snare(seconds: number): void {
    if (!this.dead) this.body.rooted = Math.max(this.body.rooted, seconds);
  }

  /** Rét cóng: chậm chân một lúc. */
  numb(seconds: number): void {
    if (!this.dead) this.numbed = Math.max(this.numbed, seconds);
  }

  /** Trúng độc thêm chừng này giây; độc mới không cộng dồn mà chỉ kéo dài. */
  poison(seconds: number): void {
    this.venom = Math.max(this.venom, seconds * (1 - trophyBonus(this.trophies, 'antidote')));
  }

  /** Bị kéo tuột về phía to. */
  drag(to: Point, length: number): void {
    if (this.dead || this.flying || length < 1) return;
    this.body.dash(to, length);
  }

  /** Trả về lượng khí huyết hồi được. */
  heal(amount: number): number {
    const before = this.health;
    this.health = Math.min(this.maxHealth, this.health + amount);
    return this.health - before;
  }

  dash(to: Point, length: number): boolean {
    if (this.dead || this.flying || !this.body.dash(to, length)) return false;
    this.shielded = false;
    this.stopMeditating();
    return true;
  }

  /** Nhảy vọt tới to, qua đầu mọi thứ trên đường; trên không thì né được đòn. */
  vault(to: Point, length: number): boolean {
    if (this.dead || this.flying || !this.body.vault(to, length)) return false;
    this.shielded = false;
    this.expose();
    return true;
  }

  /** Nhảy lên để né đòn; đang đi thì vẫn đi tiếp. Đang đỡ thì không nhảy được. */
  jump(): boolean {
    if (this.dead || this.flying || this.shielded || !this.body.jump()) return false;
    this.stopMeditating();
    return true;
  }

  /** Đứng lại chém một nhát; ra đòn là lộ khí tức. Đang đỡ thì không chém được. */
  swing(): boolean {
    if (this.dead || this.flying || this.shielded) return false;
    this.halt();
    this.expose();
    if (this.atHome) this.exposure = HOME_EXPOSURE;
    this.body.swing();
    return true;
  }

  /** Quay về phía dx rồi thi triển pháp thuật tấn công; làm lộ khí tức và phải hạ thế đỡ. */
  cast(dx: number): void {
    this.shielded = false;
    this.expose();
    if (this.flying) this.exposure = ALOFT_EXPOSURE;
    else if (this.atHome) this.exposure = HOME_EXPOSURE;
    this.body.facingLeft = dx < 0;
  }

  halt(): void {
    this.body.stop();
  }

  private expose(): void {
    if (this.haze) {
      this.haze = 0;
      this.applyPosture();
    }
    this.setHiding(false);
    this.stopMeditating();
  }

  /** Bước đi là mất tập trung và thôi thiền; nguyên anh đang ở ngoài thì nó đi thay. Trả về nơi sẽ dừng. */
  walkTo(target: Point): Point {
    if (this.soul) {
      this.host = this.struggle = undefined;
      return this.steer(this.soul, target);
    }
    if (this.dead) return this.body;
    // Cạn linh lực thì không đổi hướng được nữa, phải đáp đã.
    if (this.descending && this.mana <= 0) return this.body.destination ?? this.body;
    this.descending = false;
    this.shielded = false;
    this.stopMeditating();
    return this.body.walkTo(target);
  }

  /** Vừa giết một người: vô tội thì mang thêm sát nghiệp. Trả về số thêm vào. */
  stain(kind: RoverKind): number {
    this.sin = Math.min(MOST_SIN, this.sin + SIN[kind]);
    return SIN[kind];
  }

  /** Làm chuyện thất đức ngoài việc giết người, như đào mộ. */
  defile(sin: number): void {
    this.sin = Math.min(MOST_SIN, this.sin + sin);
  }

  /** visionChanged là true nếu vùng nhìn thấy vừa thay đổi. */
  update(seconds: number): { visionChanged: boolean; events: CultivatorEvent[] } {
    const events = this.pending;
    this.pending = [];
    if (this.buried) return { visionChanged: false, events };
    this.body.update(seconds);
    this.soul?.update(seconds);

    const days = seconds * (this.sitting ? MEDITATION_DAYS_PER_SECOND : DAYS_PER_SECOND);
    this.ageDays += days;
    if (this.beast && rear(this.beast, days / DAYS_PER_YEAR, this.current)) events.push('pet-grown');
    this.sin = Math.max(0, this.sin - (days / DAYS_PER_YEAR) * SIN_FADE);
    this.numbed = Math.max(0, this.numbed - seconds);
    if (this.venom > 0) {
      this.lose(this.maxHealth * VENOM_DAMAGE * Math.min(seconds, this.venom));
      this.venom = Math.max(0, this.venom - seconds);
    }
    this.batch?.update(seconds);
    this.forging?.update(seconds);
    this.attempt?.update(seconds);
    this.breach?.gauge.update(seconds);
    if (this.vision && (this.vision.left -= seconds) <= 0) {
      this.fortunes.done[this.vision.id] = this.ageDays;
      this.vision = undefined;
      this.applyPosture();
      events.push('stele-read');
    }
    this.exposure = Math.max(0, this.exposure - seconds);
    this.raised += seconds;
    this.burning = this.dead ? 0 : Math.max(0, this.burning - seconds);
    this.grace = Math.max(0, this.grace - seconds);
    if (this.deathlessWait && !(this.deathlessWait = Math.max(0, this.deathlessWait - seconds)) && this.deathless && !this.dead) events.push('deathless-ready');
    if (this.lotus) {
      this.heal(this.maxHealth * NIRVANA_HEAL * (Math.min(seconds, this.lotus) / NIRVANA_SECONDS));
      this.lotus = Math.max(0, this.lotus - seconds);
      if (!this.lotus) this.applyPosture();
    }
    this.recover(seconds);
    for (const id of ['sense-pill', 'rage-pill', 'iron-pill'] as const) if (this.wear(id, seconds)) events.push('tonic-ended');
    if (this.haze) {
      this.haze = Math.max(0, this.haze - seconds);
      if (!this.haze) this.applyPosture();
    }
    if (this.feign) {
      this.feign = Math.max(0, this.feign - seconds);
      if (!this.feign) this.applyPosture();
    }
    if (!this.dead) this.heal(this.maxHealth * (HEALING_PER_DAY * days + HEALING_PER_SECOND * seconds) * this.healPace);
    if (this.veiled) {
      this.mana = Math.max(0, this.mana - HIDING_MANA * seconds);
      if (!this.mana) {
        this.setHiding(false);
        events.push('mana-drained');
      }
    } else if (this.flying) {
      this.mana = Math.max(0, this.mana - (this.wings?.drain ?? 0) * seconds);
      if (!this.mana && !this.descending) {
        this.land();
        events.push('flight-drained');
      }
      if (this.descending && !this.body.destination) this.touchDown();
    } else {
      this.mana = Math.min(this.maxMana, this.mana + (this.sitting ? MEDITATION_RECOVERY : MANA_RECOVERY) * this.manaPace * seconds);
    }

    if (this.sitting) {
      const { full } = this;
      if (!full) this.gain(this.gainPerDay * days, events);
      // Đan dược không phí vào lúc chỉ ngồi dưỡng thương.
      if (!full && this.wear('qi-pill', days)) events.push('tonic-ended');
      if (this.natal && this.nurturing) {
        const before = natalLevel(this.natal);
        this.natal.nurture += this.qi * days;
        if (natalLevel(this.natal) > before) events.push('natal-grown');
      }
      // Vừa chạm bình cảnh thì dừng ngay cho người chơi biết, linh lực còn thiếu thì ngồi lại sau.
      if (this.gate && !this.tending && (this.rested || (!full && this.health >= this.maxHealth))) {
        this.stopMeditating();
        events.push('bottleneck');
      } else if (this.peaked && this.rested && !this.nurturing) this.stopMeditating();
    }

    const left = this.lifespan - this.age;
    const before = this.yearsLeft ?? left;
    this.yearsLeft = left;
    if (!this.dead && AGE_WARNINGS.some((mark) => before > mark && left <= mark)) {
      if (this.sitting) this.stopMeditating();
      events.push('aging');
    }

    const visionChanged = this.sense.update(seconds) || this.eyeMoved || this.lastMultiplier !== this.sense.multiplier;
    this.eyeMoved = false;
    this.lastMultiplier = this.sense.multiplier;
    if (this.soul && !this.escape && this.sense.blocked === 'exhausted') {
      this.stopMeditating();
      events.push('soul-drained');
    }

    if (this.escape) this.flee(this.escape, seconds, events);
    else if (this.dead) {
      this.shielded = false;
      this.body.stop();
      // Bí cảnh không giữ người chết: thân xác trôi ra ngoài cửa.
      if (this.door) {
        Object.assign(this.body, this.door);
        this.door = undefined;
        this.eyeMoved = true;
      }
      this.touchDown();
      this.stopMeditating();
      this.setHiding(false);
      if (this.current.level >= SOUL_LEVEL && this.age < this.lifespan && !this.possessed) {
        this.breakAway({ x: this.body.x, y: this.body.y, left: ESCAPE_SECONDS });
        events.push('soul-escaped');
      } else {
        this.buried = true;
        events.push('died');
      }
    }
    return { visionChanged, events };
  }

  /** Nguyên anh thoát khỏi thân xác đã chết; cũng dùng khi mở lại bản lưu đang thoát dở. */
  breakAway({ x, y, left }: Point & { left: number }): void {
    this.health = 0;
    this.venom = 0;
    this.escape = { left, haven: this.nearestHaven({ x, y }) };
    const soul = this.body.split(ESCAPE_SPEED);
    soul.x = x;
    soul.y = y;
    this.setSoul(soul);
    this.applyPosture();
  }

  /** Nguyên anh bay tới một người để đoạt xá; người đó đi đâu nó theo đó. */
  pursue(host: Host, random: () => number): SeizeFailure | undefined {
    if (!this.escape) return 'not-fleeing';
    if (!Number.isFinite(host.rank)) return 'too-strong';
    if (this.host !== host) this.struggle = undefined;
    this.host = host;
    this.newStruggle = () => new Gauge(this.stats.wit, random);
    return undefined;
  }

  /** Bấm lúc kẻ kia đang chống cự: trúng thì chiếm được, trượt thì mất thời gian. */
  wrest(): void {
    const { struggle, host, escape } = this;
    if (!struggle || !host || !escape) return;
    struggle.press();
    if (struggle.hits) {
      this.possess(host);
      this.pending.push('possessed');
      return;
    }
    escape.left -= SEIZE_SLIP;
    this.struggle = this.newStruggle!();
    this.pending.push('soul-slipped');
  }

  /** Bám theo kẻ đang nhắm; chạm được thì kẻ yếu mất xác ngay, kẻ mạnh hơn thì chống cự. */
  private haunt(host: Host, soul: Character, seconds: number, events: CultivatorEvent[]): void {
    if (host.down) {
      this.host = this.struggle = undefined;
      return;
    }
    if (Math.hypot(host.x - soul.x, host.y - soul.y) > SEIZE_REACH) {
      this.struggle = undefined;
      soul.walkTo(host);
      return;
    }
    soul.stop();
    if (host.rank <= STAGES.indexOf(this.current)) {
      this.possess(host);
      events.push('possessed');
      return;
    }
    host.seize(0.3);
    if (!this.struggle) {
      this.struggle = this.newStruggle!();
      events.push('soul-resisted');
    }
    this.struggle.update(seconds);
  }

  /** Thân xác kẻ kia thành của mình: mang dáng vẻ, tu vi và thương tích của nó. */
  private possess(host: Host): void {
    const { x, y, vigor, look, robe } = host;
    host.vacate();
    Object.assign(this.body, { x, y, altitude: 0 });
    Object.assign(this, { look, robe });
    this.possessed = true;
    this.sin = Math.min(MOST_SIN, this.sin + (host.sin && host.sin + SEIZE_SIN));
    this.settleInto(STAGES[host.rank], Math.max(SEIZE_HEALTH, vigor), 0);
  }

  /** Nguyên anh vào một thân xác mới ở bậc stage, già thêm years năm. */
  private settleInto(stage: Stage, vigor: number, years: number): void {
    this.setStage(stage);
    // Thân xác mới có thể không cầm nổi món đang dùng nữa; nó vẫn nằm trong túi.
    if (this.chosen && this.outranked(this.chosen.id)) this.chosen = undefined;
    this.health = this.maxHealth * vigor;
    this.mana = 0;
    this.battles = 0;
    this.failures = 0;
    // Cảnh giới thấp hơn thì sống ngắn hơn, nên luôn chừa lại ít năm để còn gỡ.
    const before = this.ageDays;
    this.ageDays = Math.min(this.age + years, this.lifespan - LEAST_YEARS) * DAYS_PER_YEAR;
    shiftPlots(this.abode, this.ageDays - before);
    this.yearsLeft = undefined;
  }

  /** Bay tới linh địa thì dựng lại thân xác, hết giờ thì tan. Đang nhắm một người thì bay ngang linh địa không dừng. */
  private flee(escape: { left: number }, seconds: number, events: CultivatorEvent[]): void {
    const soul = this.soul!;
    escape.left -= seconds;
    if (this.host && escape.left > 0 && this.age < this.lifespan) {
      this.haunt(this.host, soul, seconds, events);
      return;
    }
    if ((this.groundAt(soul.x, soul.y)?.qi ?? 0) >= HAVEN_QI) {
      this.escape = undefined;
      this.setSoul(undefined);
      Object.assign(this.body, soul.ground);
      this.body.altitude = 0;
      this.settleInto(stageById(REBIRTH_STAGE), REBIRTH_HEALTH, REBIRTH_YEARS);
      events.push('reborn');
    } else if (escape.left <= 0 || this.age >= this.lifespan) {
      this.escape = undefined;
      this.setSoul(undefined);
      this.buried = true;
      this.applyPosture();
      events.push('died');
    }
  }

  /** Linh địa gần nhất, dò theo từng vòng vuông lớn dần. */
  private nearestHaven({ x, y }: Point): Point | undefined {
    const rich = (p: Point) => (this.groundAt(p.x, p.y)?.qi ?? 0) >= HAVEN_QI;
    for (let ring = 0; ring * HAVEN_STEP <= HAVEN_SEARCH; ring++) {
      let best: Point | undefined;
      let least = Infinity;
      for (let i = -ring; i <= ring; i++) {
        for (const [a, b] of [[i, -ring], [i, ring], [-ring, i], [ring, i]]) {
          const p = { x: x + a * HAVEN_STEP, y: y + b * HAVEN_STEP };
          const away = Math.hypot(a, b);
          if (away < least && rich(p)) [best, least] = [p, away];
        }
      }
      if (best) return best;
    }
    return undefined;
  }

  private touchDown(): void {
    this.descending = false;
    this.body.flight = undefined;
  }

  /** Cộng tu vi; đủ thì lên bậc, phần dư chuyển sang bậc sau. Gặp bình cảnh thì dừng lại ở đó. */
  private gain(amount: number, events: CultivatorEvent[]): void {
    this.progress += amount;
    while (this.progress >= this.current.need) {
      const next = nextStage(this.current);
      if (this.barrier || !next) {
        this.progress = this.current.need;
        if (!next) events.push('peaked');
        else if (!this.sitting) events.push('bottleneck');
        return;
      }
      const rest = this.progress - this.current.need;
      this.advance(next);
      events.push('advanced');
      this.progress = rest;
    }
  }

  private applyPosture(): void {
    this.sense.multiplier = (this.stats.soul / 10) * (1 + trophyBonus(this.trophies, 'insight')) * traitFactor(this.traits, 'sense') * (1 + this.boostOf('sense-pill')) * (1 + ((this.beast?.out && petDesign(this.beast.kind).sight) || 0));
    this.sense.recovery = this.scriptureFactor('focus');
    this.sense.scale = this.sitting ? MEDITATION_SENSE : this.veiled ? (this.art?.hidingSense ?? HIDING_SENSE) : 1;
    this.body.pace = (this.stats.agility / 10) * (1 + trophyBonus(this.trophies, 'pace')) * traitFactor(this.traits, 'pace') * this.scriptureFactor('pace') * (this.art?.pace ?? 1) * (this.haze ? MIST_PACE : 1) * (this.veiled ? HIDING_PACE : 1) * (this.numbed ? NUMB_PACE : 1);
    this.body.sitting = this.sitting || this.lotus > 0 || this.batch !== undefined || this.forging !== undefined || this.attempt !== undefined || this.breach !== undefined || this.vision !== undefined || (this.soul !== undefined && !this.escape);
    this.body.veiled = this.veiled || this.haze > 0;
    this.body.guarding = this.shielded;
    this.body.lying = this.feign > 0 || this.escape !== undefined;
  }
}
