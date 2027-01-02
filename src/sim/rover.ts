/**
 * Một tu sĩ ngoài đường: đi đường lớn, nghỉ chân, ngồi thiền ở linh địa, và đánh nhau giống người chơi: chém, đỡ, né, phóng kiếm.
 * Tán tu bị đánh mới đánh trả, yếu máu thì chạy. Kiếp tu thấy mình mạnh hơn thì chặn đường, hô một câu rồi mới ra tay.
 * Cao nhân lờ đi, ai đánh thì giáng trả một đòn rất nặng.
 * Thương nhân bị đánh thì bỏ chạy, hộ vệ đánh thay. Người truy sát lần theo người chơi, thấy là đánh, không nhận tiền.
 * Đồng đạo mang thù (avenger) cũng lần theo như thế, nhưng chịu nhận tiền đền, và thua mà được tha thì bỏ qua chuyện cũ.
 * Giáo đồ Hắc Uyên Giáo thấy ai cũng đánh. Người đang ra trận thì có `troop`: đánh kẻ được chỉ cho, không theo luật nào ở trên.
 * Người đang thượng đài ở đại hội thì có `duel`: không ra khỏi mặt đài, và có lối đánh riêng của tông môn mình (`styles.ts`).
 */
import { covers } from './boss.ts';
import { Character, SWING_SECONDS } from './character.ts';
import type { Blow, Effect, Foe, Omen, Pool, Target } from './combat.ts';
import { STAGES } from './cultivation.ts';
import type { Navigator, Point } from './navigator.ts';
import { LINES, realmOf, roverDamage, roverHealth, SIN, tollOf, WORTH_ROBBING, type RoverDesign, type RoverKind } from './rovers.ts';
import type { Host } from './soul.ts';
import { SPAR_YIELD, type SparOutcome } from './spar.ts';
import { clampToRing, inRing, STYLES, type Duel } from './styles.ts';

type Mood = 'travel' | 'hail' | 'fight' | 'windup' | 'flee';
/** Đòn đang lấy đà: chém, phóng kiếm, cao nhân giáng xuống, hay đòn riêng trên lôi đài: kiếm khí, vòng băng, dội đòn, ném lò. */
type Move = 'slash' | 'throw' | 'smite' | 'pierce' | 'frost' | 'rebound' | 'furnace';

/** Chuyện ân oán với một đồng đạo vừa đổi: bị người chơi đánh, chạy thoát được, hoặc thôi không thù nữa (được đền, được tha). */
export type Verdict = 'wronged' | 'escaped' | 'paid' | 'spared';

/** Thứ người ra trận nhắm vào thay cho người chơi: một người bên kia, hoặc một trụ trận. */
export interface Rival extends Point {
  readonly down: boolean;
  /** Trúng đòn của người khác, mất chừng này phần khí huyết tối đa. */
  wound(share: number): void;
}

/** Ra trận, hoặc đi làm việc tông môn: phe nào, đang đánh ai. `battle.ts` và `duties.ts` chỉ huy. */
export interface Troop {
  side: 'ours' | 'theirs';
  /** Không có đối thủ thì phe địch nhắm người chơi, phe mình về đứng ở post. */
  rival?: Rival;
  post?: Point;
  /** Phe địch đang canh một chỗ: người chơi tới gần hơn chừng này mới đánh. */
  watch?: number;
  /** Đứng ngoài nhìn, không đánh ai và không ai đánh được. */
  hold?: boolean;
  /** Người cầm đầu: không bị xô đẩy, có đòn dậm đất. */
  chief?: boolean;
  /** Sức đánh vào người khác trong trận, so với người thường cùng bậc; và vào người chơi, nhẹ hơn vì hay bị vây. */
  might: number;
  bite?: number;
}

/** Đường đi và những gì cần biết về chỗ đứng. */
export interface Terrain {
  navigator: Navigator;
  costAt(x: number, y: number): number;
  /** Gần làng, tông môn, phường thị: không ai gây sự trước. */
  isCalm(p: Point): boolean;
}

/** Kiếp tu nhận ra con mồi ở chừng này, đứng cách chừng TALK mà hô, và chờ HAIL_SECONDS. */
const SIGHT = 120;
const TALK = 46;
export const HAIL_SECONDS = 5;
/** Người truy sát thì chỉ nói chừng này giây rồi đánh. */
const HUNT_HAIL = 2;
/** Con mồi ra xa quá chừng này thì mất dấu; chạy xa chỗ bắt đầu quá LEASH cũng thôi. */
const LOSE = 260;
const LEASH = 520;
/** Con mồi giấu khí tức thì người truy sát chỉ đoán được một vùng lệch chừng này, tìm quanh đó SEARCH_SECONDS rồi bỏ về hẳn. */
const GUESS = [100, 60] as const;
const SEARCH_ROAM = 45;
export const SEARCH_SECONDS = 15;
/** Mất dấu hoặc được trả tiền rồi thì chừng này giây sau mới nghĩ tới chuyện cướp nữa. */
const COOL_OFF = 60;
const STROLL_PACE = 0.75;
/** Chậm hơn người chơi một chút, để còn chạy thoát hoặc đuổi kịp được. */
const FIGHT_PACE = 0.88;
const FLEE_PACE = 0.85;
const FLEE_HEALTH = 0.3;
const FLED = 320;
const REPLAN_SECONDS = 0.2;

const REACH = 28;
const LEVEL = 7;
/** Đòn vẫn trúng nếu người chỉ lùi thêm chừng này. */
const LUNGE = 6;
/** Độ kiếp: khí huyết còn chừng này là bị đánh gãy; hỏng rồi thì còn nhiều nhất chừng này. */
const SPENT = 0.1;
const BACKLASH = 0.25;
const SLASH_WINDUP = 0.6;
const SLASH_REST = 1;
/** Phóng kiếm: từ bao xa tới bao xa, bề rộng đường bay, báo trước và chờ bao lâu mới phóng tiếp. */
const THROW_FROM = 60;
const THROW_RANGE = 170;
const THROW_WIDTH = 9;
const THROW_WINDUP = 0.9;
const THROW_EVERY = 5;
const THROW_POWER = 1.3;
/** Đòn chốt hướng khi chỉ còn chừng này giây. */
const AIM_LOCK = 0.35;
const SMITE_WINDUP = 1;
const SMITE_RADIUS = 34;
const SMITE_POWER = 3.5;
const SMITE_RANGE = 320;
/** Người ra trận đánh nhau: mỗi nhát mất chừng này phần khí huyết; phóng kiếm thì trúng với cơ hội này; bị người chơi đánh thì quay sang người chơi chừng này giây. */
const BATTLE_CUT = 0.04;
const BATTLE_AIM = 0.7;
const PROVOKED = 5;
const POST_GAP = 18;
/** Đòn dậm đất của người cầm đầu. */
const QUAKE_EVERY = 7;
const QUAKE_FROM = 95;
const QUAKE_POWER = 1.7;
/** Giáo đồ thấy người hơn mình quá chừng này bậc thì không dám ra tay. */
const CULT_NERVE = 5;
/** Ăn liền chừng này nhát thì giơ kiếm đỡ một lúc. */
const GUARD_AFTER = 2;
const GUARD_SECONDS = 1.1;
const GUARD_EVERY = 4;
const GUARDED = 0.3;
/** Hai nhát cách nhau quá chừng này thì không tính là liền. */
const COMBO_SECONDS = 1.8;
/** Ăn một đòn mất hơn chừng này phần khí huyết thì lướt ra xa. */
const HEAVY = 0.14;
const DODGE_LENGTH = 60;
const DODGE_EVERY = 7;
const HEALING = 0.05;
const SPEECH_SECONDS = 3.5;
const TRUCE_SECONDS = 4;
const CHAT_RANGE = 55;
/** Hộ vệ đi cách chủ chừng này thì thôi bước, xa hơn STRAY thì rảo chân. */
const ESCORT_GAP = 10;
const STRAY = 45;
/** Mỗi chặng đi qua chừng này điểm của đường. */
const LEG = 4;
/** Trên lôi đài thì đứng cách mép ít nhất chừng này. */
const EDGE = 10;

/** Những hạng nói một câu rồi đánh luôn, không thương lượng. */
const BLUNT: readonly RoverKind[] = ['hunter', 'cultist', 'enforcer'];
/** Những hạng yếu máu thì bỏ chạy. */
const SHY: readonly RoverKind[] = ['drifter', 'avenger', 'disciple'];

const apart = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

export class Rover implements Target, Host {
  readonly design: RoverDesign;
  readonly body: Character;
  readonly girth = 6;
  readonly height = 24;
  maxHealth: number;
  health: number;
  alarm = 0;
  dazed = 0;
  /** Số giây đã nằm xuống. */
  fallen = 0;
  /** Đã tính là bị hạ. */
  counted = false;
  /** Vừa nói chuyện với người chơi; nơi gọi đọc xong thì xoá. */
  greeted = false;
  /** Ân oán vừa đổi ra sao; nơi gọi đọc xong thì xoá. */
  verdict: Verdict | undefined;
  signs: Effect[] = [];
  /** Câu đang nói, hiện trên đầu. */
  speech: { text: string; left: number } | undefined;

  /** Những người đi cùng: một người bị đánh là cả nhóm biết. */
  private mates: readonly Rover[] = [];
  /** Người mình đi theo hộ vệ, và chỗ đứng so với người đó. */
  private charge: { master: Rover; dx: number; dy: number } | undefined;
  /** Chỗ người truy sát biết là người chơi đang đứng; mất dấu thì là vùng đoán chừng. */
  private trail: Point | undefined;
  /** Số giây còn tìm quanh vùng đoán chừng; undefined là đang biết rõ. */
  private search: number | undefined;
  /** Người truy sát đã thôi tìm, đang bỏ về. */
  retired = false;
  /** Đang ngồi độ kiếp: không đi đâu, không tự hồi khí huyết. Bị người chơi đánh thì tắt, và disturbed bật lên. */
  rapt = false;
  disturbed = false;
  /** Đang đi theo người hộ tống (`escort.ts`): chỗ cần tới, không có thì đứng yên. Lúc này không tự hồi khí huyết, không nghỉ chân. */
  led: { to: Point | undefined } | undefined;
  /** Kiếp tu vừa nhận tiền, cho qua. */
  paid = false;
  /** Đang luận bàn với người chơi (`spar.ts`): chưa ai chết được. Xong thì outcome có giá trị, nơi gọi đọc xong thì xoá. */
  sparring = false;
  outcome: SparOutcome | undefined;
  /** Đang ra trận. */
  troop: Troop | undefined;
  /** Đang thượng đài ở đại hội; và những đám lửa mình để lại trên đài. */
  duel: Duel | undefined;
  readonly pools: Pool[] = [];
  /** Chờ tới đòn riêng kế tiếp; thế thủ còn mấy giây và đã dồn bao nhiêu phần khí huyết; kiếm khí còn đâm tiếp mấy lần. */
  private artRest = 0;
  private brace = 0;
  private stored = 0;
  private volley = 0;
  /** Đang vận công hồi khí huyết; và đã dùng lượt đó chưa. */
  private mending = 0;
  private mended = false;
  private burnRest = 0;
  /** Vừa bị người chơi đánh: bỏ đối thủ mà quay sang người chơi trong chừng này giây. */
  private anger = 0;
  /** Lệch dọc khi áp sát, để nhiều người đánh một chỗ không chồng lên nhau. */
  private lane = 0;
  private quakeRest = QUAKE_EVERY / 2;
  /** Vừa thu tay: đòn còn đang bay tới thì không tính. */
  private truce = 0;

  private mood: Mood = 'travel';
  private move: Move = 'slash';
  private timer = 0;
  private span = 1;
  private rest = 0;
  private replan = 0;
  private guard = 0;
  private guardRest = 0;
  private dodgeRest = 0;
  private throwRest = 0.5;
  private combo = 0;
  private sinceHit = Infinity;
  /** Đã bị người chơi đánh trong lần chạm trán này. */
  private struck = false;
  private coolOff = 0;
  private smites = 0;
  /** Đứng lại chờ người chơi tới nói chuyện. */
  private waiting = 0;
  private chatted = false;
  private told = 0;
  /** Chỗ bắt đầu giao đấu, chỗ đòn sẽ giáng xuống, chỗ thấy người chơi lần cuối và bậc của người đó. */
  private stand: Point;
  private mark: Point = { x: 0, y: 0 };
  private seen: Point;
  private seenRank = 0;
  /** Các điểm của con đường đang đi; chỉ có một điểm là người ngồi thiền ở đó. */
  private path: readonly Point[];
  private at: number;
  private way: 1 | -1;
  private pause = 0;
  private lost = false;
  /** Chỗ đang được dẫn tới. */
  private heading: Point | undefined;
  private readonly terrain: Terrain;
  private readonly random: () => number;

  constructor(design: RoverDesign, path: readonly Point[], at: number, way: 1 | -1, terrain: Terrain, random: () => number) {
    this.design = design;
    this.path = path;
    this.at = at;
    this.way = way;
    this.terrain = terrain;
    this.random = random;
    this.body = new Character(path[at], terrain.navigator, terrain.costAt);
    this.stand = this.seen = { ...path[at] };
    this.told = design.peer || design.pupil ? 0 : Math.floor(random() * 10);
    this.health = this.maxHealth = roverHealth(design);
  }

  get x(): number {
    return this.body.x;
  }

  get y(): number {
    return this.body.y;
  }

  get name(): string {
    return this.design.name;
  }

  /** Tên và cảnh giới, theo mắt người chơi. */
  get title(): string {
    return `${this.name}, ${realmOf(this.design, this.seenRank)}`;
  }

  get rank(): number {
    return this.design.rank;
  }

  get down(): boolean {
    return this.health <= 0;
  }

  get vigor(): number {
    return this.health / this.maxHealth;
  }

  get sin(): number {
    return SIN[this.design.kind];
  }

  get look(): string {
    return this.design.look;
  }

  get robe(): string {
    return String(this.design.robe);
  }

  seize(seconds: number): void {
    if (!this.dazed) this.say(LINES.seized);
    this.dazed = Math.max(this.dazed, seconds);
    this.body.stop();
  }

  /** Biến mất ngay, không rơi đồ và không tính là bị giết: thân xác nay là của người chơi. */
  vacate(): void {
    this.health = 0;
    this.counted = true;
    this.fallen = Infinity;
    this.speech = undefined;
    this.body.stop();
  }

  /** Không gây sự với ai: đòn của người chơi bỏ qua, trừ khi cố ý. */
  get peaceful(): boolean {
    if (this.troop) return !this.down && this.sheltered;
    return !this.down && this.mood === 'travel' && !this.tracking;
  }

  /** Người cùng phe ngoài trận, hoặc kẻ đang đứng ngoài: đòn của người chơi không làm gì được. */
  private get sheltered(): boolean {
    return this.troop !== undefined && (this.troop.side === 'ours' || this.troop.hold === true);
  }

  /** Người ra trận không nhắm người chơi thì nhắm ai. */
  get quarry(): Point | undefined {
    const { troop } = this;
    return troop?.side === 'theirs' && !this.anger && troop.rival && !troop.rival.down ? troop.rival : undefined;
  }

  get mighty(): boolean {
    return this.troop?.chief === true;
  }

  /** Nhận lệnh ra trận; undefined là về làm người thường. */
  enlist(troop: Troop | undefined): void {
    this.troop = troop;
    this.mood = 'travel';
    this.guard = this.anger = 0;
    this.lane = troop ? (this.random() - 0.5) * 11 : 0;
    this.chatted = this.lost = true;
    this.pause = 0;
    this.body.stop();
  }

  /** Trúng đòn của người khác, không phải của người chơi. */
  wound(share: number): void {
    if (this.down || this.troop?.hold) return;
    this.health = Math.max(0, this.health - this.maxHealth * share * (this.guard > 0 ? GUARDED : 1));
    this.combo = this.sinceHit < COMBO_SECONDS ? this.combo + 1 : 1;
    this.sinceHit = 0;
    if (this.down) this.fall();
    else if (this.combo >= GUARD_AFTER && !this.guardRest && this.mood === 'fight') this.raiseGuard();
  }

  private fall(): void {
    this.body.stop();
    this.body.sitting = this.body.guarding = false;
    this.body.lying = true;
    this.speech = undefined;
    // Chết trận thì không rơi đồ, không tính sát nghiệp.
    if (this.troop) this.counted = true;
  }

  private raiseGuard(): void {
    this.guard = GUARD_SECONDS;
    this.guardRest = GUARD_EVERY;
    this.body.stop();
  }

  /** Đang lần theo người chơi để giết: người truy sát, hoặc đồng đạo mang thù. */
  get tracking(): boolean {
    return this.tracks && !this.retired;
  }

  private get tracks(): boolean {
    const { kind } = this.design;
    return kind === 'hunter' || kind === 'avenger' || kind === 'enforcer';
  }

  get hostile(): boolean {
    return !this.down && !this.peaceful && this.mood !== 'flee';
  }

  /** Còn chịu nhận linh thạch rồi cho qua: chưa ai đánh nó. */
  get bargains(): boolean {
    return (this.design.kind === 'robber' || this.design.kind === 'avenger') && this.hostile && this.mood !== 'travel' && !this.struck;
  }

  /** Phần thời gian chờ nộp linh thạch còn lại, từ 1 về 0. */
  get patience(): number {
    return this.mood === 'hail' ? this.timer / HAIL_SECONDS : 0;
  }

  /** Đòn đầu của cao nhân chỉ để dạy cho một bài học. */
  get lethal(): boolean {
    return !this.sparring && (this.design.kind !== 'elder' || this.smites > 1);
  }

  get bound(): number {
    return this.body.rooted;
  }

  get threat(): number {
    return this.mood === 'windup' ? this.timer / this.span : 0;
  }

  get omen(): Omen | undefined {
    if (this.mood !== 'windup') return undefined;
    const { x, y } = this.mark;
    const lane = (width: number): Omen => ({ kind: 'lane', x: this.x, y: this.y, dx: x - this.x, dy: y - this.y, width });
    const ring = (radius: number): Omen => ({ kind: 'ring', x, y, radius });
    switch (this.move) {
      case 'slash': return undefined;
      case 'throw': return lane(THROW_WIDTH);
      case 'smite': return ring(SMITE_RADIUS);
      case 'pierce': return lane(STYLES.pierce.width);
      case 'frost': return ring(STYLES.frost.radius);
      case 'rebound': return ring(STYLES.bulwark.radius);
      case 'furnace': return ring(STYLES.furnace.radius);
    }
  }

  /** Còn cử động nên phải vẽ lại. */
  get moving(): boolean {
    return this.body.destination !== undefined || this.body.sitting || this.speech !== undefined || !this.peaceful;
  }

  say(lines: readonly string[]): void {
    this.speech = { text: lines[Math.floor(this.random() * lines.length)], left: SPEECH_SECONDS };
  }

  /** Người chơi đang tìm tới: tán tu đứng lại chờ, cao nhân thì không. */
  await(seconds: number): void {
    if (this.peaceful && !this.rapt && this.design.kind !== 'elder') this.waiting = Math.max(this.waiting, seconds);
  }

  /** Yêu thú cắn trúng lúc đang độ kiếp: mất chừng này phần khí huyết tối đa, nhưng không chết. Trả về true nếu đã cạn. */
  wear(share: number): boolean {
    this.health = Math.max(this.maxHealth * SPENT, this.health - this.maxHealth * share);
    return this.health <= this.maxHealth * SPENT;
  }

  /** Thôi độ kiếp; hỏng thì bị thương nặng. */
  emerge(passed: boolean): void {
    this.rapt = false;
    if (!passed && !this.down) this.health = Math.min(this.health, this.maxHealth * BACKLASH);
  }

  /** Thôi đi theo người hộ tống, từ giờ tự đi đường của mình. */
  dismiss(): void {
    this.led = undefined;
    this.lost = this.chatted = true;
    this.pause = 0;
    this.body.stop();
  }

  /** Nhận lời luận bàn. */
  challenge(): boolean {
    if (!this.peaceful || this.rapt || this.led || this.truce) return false;
    this.health = this.maxHealth;
    this.sparring = true;
    this.outcome = undefined;
    this.say(LINES.spar);
    this.engage();
    // Chừa cho người chơi một nhịp để rút kiếm.
    this.rest = this.throwRest = 1.5;
    return true;
  }

  /** Thượng đài ở đại hội: như luận bàn, nhưng trong khuôn mặt đài và có đòn riêng. */
  takeStage(duel: Duel): void {
    this.troop = undefined;
    this.duel = duel;
    this.maxHealth = Math.round(roverHealth(this.design) * (duel.stamina ?? 1));
    this.health = this.maxHealth;
    this.sparring = true;
    this.outcome = undefined;
    this.truce = this.brace = this.stored = this.volley = this.mending = this.guard = this.guardRest = 0;
    this.mended = false;
    this.artRest = duel.style ? STYLES[duel.style].first : 0;
    this.engage();
    this.throwRest = 1.5;
  }

  /** Thu tay, kết thúc trận luận bàn. */
  yield(outcome: SparOutcome): void {
    if (!this.sparring) return;
    this.sparring = false;
    this.duel = undefined;
    this.brace = this.mending = 0;
    this.pools.length = 0;
    this.outcome = outcome;
    this.truce = TRUCE_SECONDS;
    this.calm();
    this.health = Math.max(this.health, this.maxHealth * 0.5);
    this.say(LINES[outcome === 'won' ? 'bested' : outcome === 'lost' ? 'bettered' : 'parted']);
  }

  /** Kiếp tu chặn đường ngay, không cần xem con mồi yếu hay mạnh. */
  waylay(): void {
    if (!this.down && this.mood === 'travel') this.hail();
  }

  /** Tới ngồi ở một chỗ, rồi ở yên đó. */
  settleAt(seat: Point): void {
    this.path = [seat];
    this.at = this.pause = 0;
    this.lost = false;
    this.chatted = true;
    this.body.walkTo(seat);
  }

  /** Người chơi tới bắt chuyện. */
  tell(): void {
    if (!this.peaceful) return;
    if (this.rapt) {
      this.say(LINES.rapt);
      this.greeted = true;
      return;
    }
    if (this.retired && this.tracks) {
      // Đang bỏ về mà kẻ mình tìm lại tự tới trước mặt.
      this.retired = false;
      return;
    }
    this.converse();
    this.chatted = true;
    this.await(SPEECH_SECONDS);
  }

  /** Nói câu kế tiếp. Đồng đạo thì chào trước rồi mới tới chuyện của mình. */
  private converse(): void {
    const { peer, pupil, kind } = this.design;
    const lines = peer?.lines ?? pupil?.lines ?? LINES[kind];
    // Nói hết chuyện thì quay lại từ đầu, nhưng không chào lần nữa.
    if (peer && this.told >= lines.length) this.told = 1;
    this.speech = { text: lines[this.told++ % lines.length], left: SPEECH_SECONDS };
    this.greeted = true;
  }

  /** Nói một câu riêng với người chơi; những câu sẽ nói về sau đổi theo. */
  reply(words: readonly string[], later: readonly string[]): void {
    if (this.down) return;
    this.say(words);
    // Vừa nói chuyện rồi, khỏi chào lại.
    this.relearn(later, 1);
  }

  /** Chuyện giữa hai người đã khác, lời sẽ nói cũng khác; next là câu kế tiếp. */
  relearn(lines: readonly string[], next = 0): void {
    if (this.design.peer) this.design.peer.lines = lines;
    this.told = next;
  }

  /** Đồng đạo mang thù thôi thù: từ giờ lại là một tán tu đi đường. */
  private reconcile(verdict: Verdict, words: readonly string[]): void {
    this.design.kind = 'drifter';
    this.verdict = verdict;
    this.calm();
    this.say(words);
  }

  /** Đồng đạo lên hoặc lùi tầng ngay lúc đang ở quanh đây: giữ nguyên phần khí huyết. */
  grow(rank: number): void {
    const { design, vigor } = this;
    if (this.down || rank === design.rank) return;
    if (this.peaceful) this.say(rank > design.rank ? LINES.risen : LINES.fallen);
    Object.assign(design, { rank, level: STAGES[rank].level });
    this.maxHealth = roverHealth(design);
    this.health = this.maxHealth * vigor;
  }

  /** Nhận hộ vệ: họ đi theo mình, và ai bị đánh thì cả nhóm cùng biết. */
  hire(guards: readonly Rover[]): void {
    const party = [this, ...guards];
    for (const one of party) one.mates = party.filter((other) => other !== one);
    guards.forEach((g, i) => (g.charge = { master: this, dx: i % 2 ? 30 : -30, dy: i % 2 ? 12 : -12 }));
  }

  /** Người đi cùng vừa bị đánh. */
  private rally(): void {
    if (this.troop || this.down || this.mood !== 'travel') return;
    this.resist();
    this.struck = true;
  }

  /** Bị gây sự: thương nhân thì chạy, người khác thì đánh. */
  private resist(): void {
    if (this.design.kind === 'merchant') this.run(LINES.help);
    else {
      if (this.design.kind === 'guard') this.say(LINES.defend);
      else if (this.mood === 'travel' && !this.tracks) this.say(LINES.wronged);
      this.engage();
    }
  }

  private run(cry: readonly string[]): void {
    this.mood = 'flee';
    this.guard = this.replan = 0;
    this.say(cry);
  }

  /** Số linh thạch nó đòi; undefined là người chơi không có gì để nộp, hoặc nó hết muốn thương lượng. */
  toll(stones: number): number | undefined {
    return this.bargains ? tollOf(this.design, stones) : undefined;
  }

  /** Nhận linh thạch rồi cho qua. Trả về số đã nhận. */
  settle(me: { stones: number }): number {
    const price = this.toll(me.stones);
    if (!price) return 0;
    me.stones -= price;
    if (this.design.kind === 'avenger') {
      this.reconcile('paid', LINES.appeased);
      return price;
    }
    this.calm();
    this.paid = true;
    this.say(LINES.paid);
    return price;
  }

  hurt(amount: number): number {
    if (this.down || this.truce > 0 || this.sheltered) return 0;
    const full = amount * (this.brace > 0 ? STYLES.bulwark.guard : this.guard > 0 ? GUARDED : 1);
    if (this.brace > 0) this.stored += amount / this.maxHealth;
    this.mending = 0;
    const dealt = this.sparring ? Math.min(full, Math.max(0, this.health - this.maxHealth * SPAR_YIELD)) : full;
    this.health = Math.max(0, this.health - dealt);
    for (const mate of this.mates) mate.rally();
    if (this.rapt) {
      // Chân khí đang dồn vào cửa ải, bị đánh là nghịch hành.
      this.disturbed = true;
      this.emerge(false);
    }
    if (this.down) {
      this.fall();
      return dealt;
    }
    if (this.design.kind === 'elder') {
      if (this.mood !== 'windup') this.prepare('smite', this.seen, SMITE_WINDUP);
      return dealt;
    }
    if (this.sparring && this.health <= this.maxHealth * SPAR_YIELD + 1e-6) {
      this.yield('won');
      return dealt;
    }
    if (this.troop) this.anger = PROVOKED;
    else if (!this.sparring) {
      if (this.design.peer && this.design.kind === 'drifter' && !this.struck) this.verdict = 'wronged';
      if (this.mood === 'travel' || this.mood === 'hail') this.resist();
      this.struck = true;
    }
    this.combo = this.sinceHit < COMBO_SECONDS ? this.combo + 1 : 1;
    this.sinceHit = 0;
    if (this.mood !== 'fight' || this.brace > 0) return dealt;
    if (dealt > this.maxHealth * HEAVY && !this.dodgeRest && !this.bound && !this.dazed) this.sidestep();
    else if (this.combo >= GUARD_AFTER && !this.guardRest && !this.dazed) this.raiseGuard();
    return dealt;
  }

  bind(seconds: number): void {
    if (this.design.kind !== 'elder') this.body.rooted = Math.max(this.body.rooted, seconds);
  }

  shove(dx: number, dy: number, daze: number): void {
    if (this.down || this.design.kind === 'elder' || this.mighty || this.sheltered) return;
    this.dazed = Math.max(this.dazed, daze);
    this.guard = this.brace = this.stored = this.volley = this.mending = 0;
    if (this.mood === 'windup') this.mood = 'fight';
    this.body.stop();
    const steps = Math.ceil(Math.hypot(dx, dy) / 3);
    for (let i = 0; i < steps; i++) {
      const [x, y] = [this.x + dx / steps, this.y + dy / steps];
      if (!this.terrain.costAt(x, y)) return;
      this.body.x = x;
      this.body.y = y;
    }
  }

  update(seconds: number, foe: Foe): Blow | undefined {
    if (this.down) {
      this.fallen += seconds;
      return undefined;
    }
    this.tick(seconds);
    this.seenRank = foe.rank ?? 0;
    const { troop } = this;
    const prey: Point = troop?.side === 'ours' ? (troop.rival ?? troop.post ?? this) : (foe.lure ?? foe);
    this.seen = { x: prey.x, y: prey.y };
    const blow = (this.dazed > 0 || this.rapt ? undefined : troop ? this.serve(seconds, troop, foe, prey) : this.act(seconds, foe, prey)) ?? this.scorch(seconds, foe);
    this.body.guarding = this.guard > 0 || this.brace > 0;
    this.body.pace = this.mood === 'travel' ? (this.hurried ? 1 : STROLL_PACE) : this.mood === 'flee' ? FLEE_PACE : FIGHT_PACE;
    this.body.sitting = this.rapt || (this.mood === 'travel' && this.settled && !this.waiting);
    this.body.update(seconds);
    // Giơ kiếm chờ sẵn cho tới lúc đòn tới.
    if (this.mood === 'windup') this.body.swinging = SWING_SECONDS;
    return blow;
  }

  private tick(seconds: number): void {
    const wane = (v: number) => Math.max(0, v - seconds);
    this.alarm = wane(this.alarm);
    this.dazed = wane(this.dazed);
    this.rest = wane(this.rest);
    this.replan = wane(this.replan);
    this.guard = wane(this.guard);
    this.guardRest = wane(this.guardRest);
    this.dodgeRest = wane(this.dodgeRest);
    this.throwRest = wane(this.throwRest);
    this.coolOff = wane(this.coolOff);
    this.waiting = wane(this.waiting);
    this.truce = wane(this.truce);
    this.anger = wane(this.anger);
    this.quakeRest = wane(this.quakeRest);
    this.artRest = wane(this.artRest);
    this.sinceHit += seconds;
    if (this.speech && (this.speech.left -= seconds) <= 0) this.speech = undefined;
  }

  /** Đang ra trận: đánh kẻ được chỉ cho, hết kẻ thì về chỗ đứng. */
  private serve(seconds: number, troop: Troop, foe: Foe, prey: Point): Blow | undefined {
    const distance = apart(this, prey);
    const onPlayer = prey === foe;
    if (troop.hold || (onPlayer && !foe.stealth)) {
      this.mood = 'travel';
      this.body.stop();
      this.face(foe);
      return undefined;
    }
    if (this.mood === 'windup') {
      this.timer -= seconds;
      if (this.timer > AIM_LOCK) this.aim(prey);
      return this.timer > 0 ? undefined : this.release(foe, distance);
    }
    const idle = troop.side === 'ours' ? !troop.rival || troop.rival.down : onPlayer && !this.anger && troop.watch !== undefined && distance > troop.watch;
    if (idle) {
      const post = troop.post ?? this;
      this.mood = 'travel';
      if (apart(this, post) > POST_GAP) this.walk(post);
      else this.body.stop();
      return undefined;
    }
    this.mood = 'fight';
    if (troop.chief && !this.quakeRest && !this.rest && distance < QUAKE_FROM && !(onPlayer && foe.aloft)) this.prepare('smite', prey, SMITE_WINDUP);
    else this.press(prey, distance, onPlayer && (foe.aloft ?? false));
    return undefined;
  }

  /** Nhát đánh vào đối thủ trong trận. */
  private cutDown(power: number): void {
    const { troop } = this;
    if (!troop?.rival || this.anger) return;
    troop.rival.wound(BATTLE_CUT * troop.might * power * (0.7 + this.random() * 0.6));
  }

  private act(seconds: number, foe: Foe, prey: Point): Blow | undefined {
    const distance = apart(this, prey);
    // Trên lôi đài thì không ai trốn được ai.
    const stealth = foe.lure || this.duel ? 1 : foe.stealth;
    switch (this.mood) {
      case 'travel':
        if (this.led) {
          this.follow(this.led.to);
          return undefined;
        }
        this.health = Math.min(this.maxHealth, this.health + this.maxHealth * HEALING * seconds);
        if (this.covets(foe, distance, stealth)) this.hail();
        else if (this.stalking) this.stalk(seconds, foe, stealth);
        else this.wander(seconds, foe, distance, stealth);
        return undefined;
      case 'hail':
        this.timer -= seconds;
        if (this.isLost(prey, distance, stealth)) this.giveUp(stealth);
        else if (this.timer <= 0 || distance > SIGHT * 1.25) {
          if (this.bargains) this.say(LINES.assault);
          this.engage();
        } else if (distance > TALK) this.walk(prey);
        else {
          this.body.stop();
          this.face(prey);
        }
        return undefined;
      case 'fight':
        if (this.duel) this.contend(seconds, this.duel, prey, distance, foe.aloft ?? false);
        else if (this.isLost(prey, distance, stealth)) this.giveUp(stealth);
        else if (!this.sparring && SHY.includes(this.design.kind) && this.health < this.maxHealth * FLEE_HEALTH) {
          this.run(LINES.flee);
        } else this.press(prey, distance, foe.aloft ?? false);
        return undefined;
      case 'windup':
        if (!stealth && this.move !== 'smite') {
          this.giveUp(stealth);
          return undefined;
        }
        this.timer -= seconds;
        if (this.timer > AIM_LOCK) this.aim(prey);
        return this.timer > 0 ? undefined : this.release(foe, distance);
      case 'flee':
        if (distance > FLED) {
          if (this.design.kind === 'avenger') this.reconcile('spared', LINES.humbled);
          else this.calm();
          // Người đang ngồi thiền thì tìm chỗ khác, không về cạnh kẻ vừa đánh mình.
          if (this.path.length === 1) this.path = [{ x: this.x, y: this.y }];
        } else if (!this.replan) {
          this.replan = REPLAN_SECONDS * 2;
          const away = distance || 1;
          this.body.walkTo({ x: this.x + ((this.x - prey.x) / away) * 160, y: this.y + ((this.y - prey.y) / away) * 160 });
        }
        return undefined;
    }
  }

  /** Kiếp tu nhắm tới người yếu hơn mình, giáo đồ thì cả người mạnh hơn chút ít, người truy sát thì ai cũng nhắm; phải còn thấy được, và không ở gần nơi có người. */
  private covets(foe: Foe, distance: number, stealth: number): boolean {
    const rank = foe.rank ?? 0;
    const { kind } = this.design;
    if ((kind !== 'robber' && kind !== 'cultist' && !this.tracks) || this.coolOff > 0 || this.retired || foe.aloft || foe.lure) return false;
    return (this.tracks || (rank >= WORTH_ROBBING && this.design.rank > rank - (kind === 'cultist' ? CULT_NERVE : 0))) && distance <= SIGHT * stealth && !this.terrain.isCalm(foe) && !this.terrain.isCalm(this);
  }

  private hail(): void {
    this.mood = 'hail';
    this.timer = BLUNT.includes(this.design.kind) ? HUNT_HAIL : HAIL_SECONDS;
    this.alarm = 0.9;
    this.struck = false;
    this.stand = { x: this.x, y: this.y };
    const { kind } = this.design;
    this.say(kind === 'avenger' || BLUNT.includes(kind) ? LINES[kind] : LINES.hail);
  }

  private engage(): void {
    this.mood = 'fight';
    this.rest = 0.5;
    this.replan = this.waiting = 0;
    this.stand = { x: this.x, y: this.y };
    this.body.stop();
  }

  /** Mất dấu, đuổi quá xa, hoặc con mồi đã chạy được về nơi có người. Bị đánh thì ở đâu cũng đánh trả. */
  private isLost(prey: Point, distance: number, stealth: number): boolean {
    return distance > LOSE * stealth || !stealth || apart(this, this.stand) > LEASH || (!this.struck && !this.sparring && this.terrain.isCalm(prey));
  }

  private giveUp(stealth: number): void {
    if (this.sparring) return this.yield('off');
    // Con mồi chết hoặc giả chết trước mắt thì không có gì để hỏi.
    if (stealth) this.say(LINES.lost);
    this.calm();
    // Người truy sát chưa về ngay, còn lùng quanh đó một lúc.
    if (this.tracks && stealth < 1) {
      this.coolOff = 0;
      this.trail = this.seen;
      this.search = undefined;
    }
  }

  /** Thôi gây sự, quay lại đường cũ. */
  private calm(): void {
    if (this.struck && this.design.peer && this.design.kind === 'drifter' && !this.verdict) this.verdict = 'escaped';
    this.mood = 'travel';
    this.coolOff = COOL_OFF;
    this.guard = this.combo = 0;
    this.struck = false;
    this.chatted = this.lost = true;
    this.pause = 0;
    this.body.stop();
  }

  private face(p: Point): void {
    if (Math.abs(p.x - this.x) > 1) this.body.facingLeft = p.x < this.x;
  }

  /** Đi tới một chỗ, không tìm đường lại quá dày. Đang thượng đài thì không bước ra ngoài. */
  private walk(to: Point): void {
    if (this.replan) return;
    this.replan = REPLAN_SECONDS;
    this.body.walkTo(this.duel ? clampToRing(this.duel.ring, to, EDGE) : to);
  }

  /** Trên lôi đài: ra ngoài thì về ngay, đang giơ thế thủ hay vận công thì đứng yên, không thì đánh. */
  private contend(seconds: number, duel: Duel, prey: Point, distance: number, aloft: boolean): void {
    if (!inRing(duel.ring, this)) {
      this.brace = this.mending = 0;
      return this.walk(duel.ring);
    }
    if (this.brace > 0) {
      this.brace -= seconds;
      this.face(prey);
      if (this.brace <= 0) this.unbrace(prey);
      return;
    }
    if (this.mending > 0) {
      this.mending -= seconds;
      this.health = Math.min(this.maxHealth, this.health + (this.maxHealth * STYLES.furnace.mends * seconds) / STYLES.furnace.mendSeconds);
      return;
    }
    if (!this.rest && !this.guard && !this.body.dashing && !aloft && this.perform(duel, prey, distance)) return;
    this.press(prey, distance, aloft);
  }

  /** Ra đòn riêng của tông môn mình, nếu tới lượt và đúng tầm. */
  private perform({ style }: Duel, prey: Point, distance: number): boolean {
    if (style === 'furnace' && !this.mended && this.vigor < STYLES.furnace.mendBelow) {
      this.mended = true;
      this.mending = STYLES.furnace.mendSeconds;
      this.body.stop();
      this.say(LINES.mend);
      this.signs.push({ kind: 'lotus', x: this.x, y: this.y });
      return true;
    }
    if (this.artRest) return false;
    switch (style) {
      case 'pierce': {
        const { every, windup, length, least } = STYLES.pierce;
        if (distance < least || distance > length) return false;
        this.artRest = every;
        this.volley = this.vigor < 0.5 ? 1 : 0;
        this.prepare('pierce', prey, windup);
        return true;
      }
      case 'frost':
        if (distance > STYLES.frost.near) return false;
        this.artRest = STYLES.frost.every;
        this.prepare('frost', this, STYLES.frost.windup);
        return true;
      case 'bulwark':
        if (distance > STYLES.bulwark.near) return false;
        this.artRest = STYLES.bulwark.every;
        this.brace = STYLES.bulwark.brace;
        this.stored = 0;
        this.body.stop();
        this.face(prey);
        this.signs.push({ kind: 'note', x: this.x, y: this.y, text: 'Thế thủ!' });
        return true;
      case 'furnace':
        if (distance > STYLES.furnace.far) return false;
        this.artRest = STYLES.furnace.every;
        this.prepare('furnace', prey, STYLES.furnace.windup);
        return true;
      case undefined:
        return false;
    }
  }

  /** Hết thế thủ: có đòn dồn lại thì dội ra, không thì hụt đà. Cách nào cũng hở một lúc. */
  private unbrace(prey: Point): void {
    if (this.stored >= STYLES.bulwark.least) this.prepare('rebound', this, STYLES.bulwark.windup);
    else {
      this.face(prey);
      this.rest = STYLES.bulwark.open;
      this.signs.push({ kind: 'note', x: this.x, y: this.y, text: 'Hở!' });
    }
  }

  /** Lửa mình để lại trên đài: cháy dần, người chơi đứng trong thì bỏng. */
  private scorch(seconds: number, foe: Foe): Blow | undefined {
    if (!this.pools.length) return undefined;
    for (const pool of this.pools) pool.left -= seconds;
    while (this.pools.length && this.pools[0].left <= 0) this.pools.shift();
    this.burnRest = Math.max(0, this.burnRest - seconds);
    if (this.burnRest || !this.pools.some((p) => covers({ kind: 'ring', x: p.x, y: p.y, radius: p.radius }, foe))) return undefined;
    this.burnRest = STYLES.furnace.beat;
    return { damage: roverDamage(this.design) * (this.duel?.might ?? 1) * STYLES.furnace.burn, seeps: true };
  }

  /** Đang giao đấu: ở xa thì phóng kiếm, không thì áp sát rồi chém. Đang đỡ thì đứng yên. */
  private press(prey: Point, distance: number, aloft: boolean): void {
    if (this.guard > 0 || this.body.dashing) return this.guard > 0 ? this.face(prey) : undefined;
    if (!this.rest && !this.throwRest && distance >= (aloft ? 0 : THROW_FROM) && distance <= THROW_RANGE) return this.prepare('throw', prey, THROW_WINDUP);
    if (aloft) {
      if (distance > THROW_RANGE * 0.7) this.walk(prey);
      else this.body.stop();
      return;
    }
    const close = Math.abs(prey.x - this.x) <= REACH && Math.abs(prey.y - this.y) <= LEVEL;
    if (!close) {
      const side = this.x < prey.x ? -1 : 1;
      return this.walk({ x: prey.x + side * (REACH - 6), y: prey.y + this.lane });
    }
    this.body.stop();
    this.face(prey);
    if (!this.rest) this.prepare('slash', prey, SLASH_WINDUP);
  }

  private prepare(move: Move, prey: Point, seconds: number): void {
    this.mood = 'windup';
    this.move = move;
    this.timer = this.span = seconds;
    this.guard = 0;
    this.body.stop();
    this.aim(prey);
  }

  private aim(prey: Point): void {
    this.face(prey);
    if (this.move === 'frost' || this.move === 'rebound') {
      this.mark = { x: this.x, y: this.y };
      return;
    }
    if (this.move !== 'throw' && this.move !== 'pierce') {
      this.mark = { x: prey.x, y: prey.y };
      return;
    }
    const away = apart(this, prey) || 1;
    const length = this.move === 'pierce' ? STYLES.pierce.length : THROW_RANGE;
    this.mark = { x: this.x + ((prey.x - this.x) / away) * length, y: this.y + ((prey.y - this.y) / away) * length };
  }

  /** Hết quãng lấy đà: đòn tới. */
  private release(foe: Foe, distance: number): Blow | undefined {
    const damage = roverDamage(this.design) * (this.troop?.bite ?? this.duel?.might ?? 1);
    const { omen } = this;
    this.mood = 'fight';
    const aimed = this.troop?.side === 'ours' || foe.lure !== undefined;
    const caught = !aimed && omen !== undefined && covers(omen, foe);
    switch (this.move) {
      case 'slash':
        this.rest = SLASH_REST;
        this.signs.push({ kind: 'slash', x: this.x, y: this.y, left: this.body.facingLeft });
        if (aimed && distance <= REACH + LUNGE * 2) this.cutDown(1);
        return !aimed && !foe.aloft && distance <= REACH + LUNGE ? { damage } : undefined;
      case 'throw':
        this.rest = SLASH_REST * 0.7;
        this.throwRest = THROW_EVERY;
        if (aimed && this.random() < BATTLE_AIM) this.cutDown(THROW_POWER);
        if (omen?.kind === 'lane') this.signs.push({ kind: 'dart', x: omen.x, y: omen.y, dx: omen.dx, dy: omen.dy });
        return caught ? { damage: damage * THROW_POWER, sky: true, dive: true } : undefined;
      case 'smite':
        if (this.troop) {
          this.quakeRest = QUAKE_EVERY;
          this.rest = SLASH_REST;
          this.signs.push({ kind: 'quake', ...this.mark, reach: SMITE_RADIUS });
          if (aimed) this.cutDown(QUAKE_POWER);
          return caught ? { damage: damage * QUAKE_POWER, dive: true } : undefined;
        }
        this.smites++;
        this.calm();
        this.say(this.smites > 1 ? LINES.smite : LINES.spare);
        this.signs.push({ kind: 'quake', ...this.mark, reach: SMITE_RADIUS });
        return caught && distance <= SMITE_RANGE ? { damage: damage * SMITE_POWER, sky: true, dive: true } : undefined;
      case 'pierce':
        if (omen?.kind === 'lane') this.signs.push({ kind: 'gleam', x: omen.x, y: omen.y - this.height * 0.4, dx: omen.dx, dy: omen.dy });
        this.rest = SLASH_REST * 0.6;
        // Đâm tiếp thì nhắm lại từ đầu, và cách đủ xa để người vừa nhảy còn nhảy được nữa.
        if (this.volley > 0) {
          this.volley--;
          this.prepare('pierce', foe, STYLES.pierce.again);
        }
        return caught ? { damage: damage * STYLES.pierce.power, dive: true } : undefined;
      case 'frost':
        this.rest = SLASH_REST;
        this.signs.push({ kind: 'frost-nova', ...this.mark, reach: STYLES.frost.radius });
        return caught ? { damage: damage * STYLES.frost.power, dive: true, chill: STYLES.frost.chill } : undefined;
      case 'rebound': {
        const { base, gain, most, open, radius } = STYLES.bulwark;
        const power = Math.min(most, base + this.stored * gain);
        this.stored = 0;
        this.rest = SLASH_REST;
        this.dazed = open;
        this.signs.push({ kind: 'quake', ...this.mark, reach: radius });
        return caught ? { damage: damage * power, dive: true } : undefined;
      }
      case 'furnace': {
        const { radius, burns, power, beat } = STYLES.furnace;
        this.rest = SLASH_REST;
        this.signs.push({ kind: 'quake', ...this.mark, reach: radius, matter: 'fire' });
        this.pools.push({ ...this.mark, radius, left: burns, matter: 'fire' });
        this.burnRest = beat;
        return caught ? { damage: damage * power, dive: true } : undefined;
      }
    }
  }

  /** Lướt ra xa kẻ vừa đánh, rồi phóng kiếm lại. */
  private sidestep(): void {
    const away = apart(this, this.seen) || 1;
    const far = { x: this.x + ((this.x - this.seen.x) / away || 1) * DODGE_LENGTH, y: this.y + ((this.y - this.seen.y) / away) * DODGE_LENGTH };
    const to = this.duel ? clampToRing(this.duel.ring, far, EDGE) : far;
    const from = { x: this.x, y: this.y };
    if (!this.body.dash(to, DODGE_LENGTH)) return;
    this.signs.push({ kind: 'dust', ...from });
    this.dodgeRest = DODGE_EVERY;
    this.throwRest = 0;
    this.rest = 0.3;
  }

  /** Ngồi thiền một chỗ, và đang ở đúng chỗ đó. */
  private get settled(): boolean {
    return this.path.length === 1 && !this.led && !this.stalking && apart(this, this.path[0]) < 4;
  }

  /** Đang lần theo người chơi. */
  private get stalking(): boolean {
    return this.tracking && !this.coolOff;
  }

  /** Còn chủ để đi theo. */
  private get master(): Rover | undefined {
    return this.charge?.master.down ? undefined : this.charge?.master;
  }

  /** Hộ vệ tụt lại, hoặc người truy sát đang đuổi theo dấu. */
  private get hurried(): boolean {
    return this.led !== undefined || this.stalking || (this.master !== undefined && apart(this, this.master) > STRAY);
  }

  /** Đi tới chỗ người hộ tống dẫn. */
  private follow(to: Point | undefined): void {
    if (!to) this.body.stop();
    else if (!this.body.destination || this.heading !== to) this.walk(to);
    this.heading = to;
  }

  /** Lần theo người chơi. Người chơi giấu khí tức thì chỉ lùng quanh một vùng đoán chừng rồi bỏ về; ở nơi yên ổn thì chờ bên ngoài. */
  private stalk(seconds: number, foe: Foe, stealth: number): void {
    if (this.design.kind === 'avenger' && this.design.rank <= (foe.rank ?? 0)) return this.retire(LINES.outgrown);
    if (stealth >= 1) {
      this.trail = { x: foe.x, y: foe.y };
      this.search = undefined;
    } else if (this.search === undefined) {
      this.search = SEARCH_SECONDS;
      this.trail = this.guess(this.trail ?? this);
      this.body.stop();
    } else if ((this.search -= seconds) <= 0) {
      this.retire();
      return;
    }
    if (!this.trail || this.terrain.isCalm(this.trail)) this.body.stop();
    else if (this.search === undefined ? !this.replan : !this.body.destination) {
      this.replan = 1;
      const roam = this.search === undefined ? 0 : SEARCH_ROAM;
      const angle = this.random() * Math.PI * 2;
      this.body.walkTo({ x: this.trail.x + Math.cos(angle) * roam, y: this.trail.y + Math.sin(angle) * roam });
    }
  }

  /** Đoán chỗ con mồi trốn: lệch về phía mình đang đứng, nên không đi ngang qua đúng chỗ nó nấp. */
  private guess(from: Point): Point {
    const angle = Math.atan2(this.y - from.y, this.x - from.x) + (this.random() - 0.5) * 2;
    const off = GUESS[0] + this.random() * GUESS[1];
    return { x: from.x + Math.cos(angle) * off, y: from.y + Math.sin(angle) * off };
  }

  /** Tìm không ra: quay về chỗ cũ, không lần theo nữa. */
  private retire(words: readonly string[] = LINES.lost): void {
    this.retired = this.lost = this.chatted = true;
    this.pause = 0;
    this.say(words);
    this.body.stop();
  }

  /** Đi tiếp đường của mình, thỉnh thoảng nghỉ chân. */
  private wander(seconds: number, foe: Foe, distance: number, stealth: number): void {
    const { body } = this;
    if (distance < CHAT_RANGE * stealth && !this.chatted && !foe.aloft && this.design.kind !== 'elder') {
      // Không phải ai cũng muốn bắt chuyện.
      this.chatted = true;
      if (this.random() < 0.5 && !this.settled) {
        if (this.design.peer) this.converse();
        else this.say(LINES[this.design.kind]);
      }
    }
    if (this.waiting > 0) {
      body.stop();
      this.face(foe);
      return;
    }
    const { master } = this;
    if (master) {
      const spot = { x: master.x + this.charge!.dx, y: master.y + this.charge!.dy };
      if (apart(this, spot) > ESCORT_GAP) this.walk(spot);
      else if (!master.body.destination) this.body.stop();
      return;
    }
    if (body.destination) return;
    this.pause -= seconds;
    if (this.pause > 0) return;
    if (this.lost) {
      // Vừa đánh nhau hay bỏ chạy xong: quay lại chỗ gần nhất trên đường.
      this.lost = false;
      this.at = this.path.reduce((best, p, i) => (apart(p, this) < apart(this.path[best], this) ? i : best), 0);
      body.walkTo(this.path[this.at]);
      return;
    }
    if (this.path.length === 1) {
      if (!this.settled) body.walkTo(this.path[0]);
      this.pause = 1;
      return;
    }
    if (!this.path[this.at + this.way]) {
      this.way = this.way === 1 ? -1 : 1;
      this.pause = 4 + this.random() * 6;
      return;
    }
    if (this.random() < 0.12) {
      this.pause = 3 + this.random() * 5;
      return;
    }
    this.at = Math.max(0, Math.min(this.path.length - 1, this.at + this.way * LEG));
    const to = this.path[this.at];
    if (apart(body.walkTo(to), to) > 40) this.way = this.way === 1 ? -1 : 1;
  }
}
