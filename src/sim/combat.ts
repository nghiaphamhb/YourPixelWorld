/**
 * Đánh nhau thời gian thực: mỗi lần ấn là một nhát chém ra trước mặt, trúng hay hụt tuỳ chỗ đứng.
 * Khoá mục tiêu (`targetLock.ts`) lo quay mặt, ngắm và bước tới; Hoả Đạn vẫn bay thẳng và có thể trượt. Gồm cả kỹ năng công pháp, chín đòn pháp bảo và chín đòn bản mệnh.
 * Riêng Kiếm Vũ thì bóng kiếm tự tìm yêu thú.
 * Không biết gì về hình ảnh; phần vẽ đọc `effects` sau mỗi lần cập nhật.
 */
import { OVERCOME, overcomes, type ElementId } from './beastSouls.ts';
import { STAGES } from './cultivation.ts';
import type { Cultivator, PractiseFailure } from './cultivator.ts';
import type { Point } from './navigator.ts';
import { BACKLASH, BACKLASH_SPARES, PRESS_RANGE, pressureOn } from './pressure.ts';
import type { ArtId, Technique } from './techniques.ts';
import { NATAL_POWER, natalLevel, type StrikeId } from './treasures.ts';
import { BLINK_RETREAT } from './soul.ts';
import { REACH, SWEEP, TargetLock } from './targetLock.ts';
import { VIRTUES } from './gear.ts';
import { Handler } from './pet.ts';
import { isSecret, SecretArts } from './secretArts.ts';
import { ART_SLOTS, artOf, isAway, isGrounded, lockReason, manaCost, moveOf, type SkillId } from './skills.ts';

/** Một đòn giáng xuống người chơi; venom là số giây trúng độc kèm theo. */
export interface Blow {
  damage: number;
  venom?: number;
  /** Với tới cả người đang bay. */
  sky?: boolean;
  frost?: boolean;
  /** Bổ nhào chứ không phun: khỏi vẽ luồng hơi. */
  dive?: boolean;
  /** Tơ trói chân chừng này giây; đỡ hoặc nhảy được thì không dính. */
  web?: number;
  /** Kéo người về phía kẻ đánh chừng này pixel; đỡ hoặc nhảy được thì không bị kéo. */
  drag?: number;
  /** Lọt vào khe nứt: người hiện ra ở chỗ này. Tự nó không gây đau, nhảy qua khe thì không lọt. */
  warp?: Point;
  /** Độc ngấm từ dưới đất lên chứ không phải bị đánh: không phản đòn lại. */
  seeps?: boolean;
}

/** Vũng độc đọng trên đất, còn chừng left giây nữa thì khô. */
export interface Pool extends Point {
  radius: number;
  left: number;
}

/** Đòn giáng xuống người chơi rồi ra sao. */
export type Landing = 'hit' | 'guarded' | 'dodged';

/** Chỗ đòn sắp giáng xuống: một đường thẳng, một vòng tròn, hoặc một vòng lửa đang lan, chỉ có viền dày width tính từ mép ngoài vào. band là cả một dải rộng như thế giáng cùng lúc, đứng trong lòng nó thì yên. */
export type Omen = { kind: 'lane'; x: number; y: number; dx: number; dy: number; width: number } | { kind: 'ring'; x: number; y: number; radius: number } | { kind: 'wave'; x: number; y: number; radius: number; width: number } | { kind: 'band'; x: number; y: number; radius: number; width: number };

/** Một vùng sắp trúng đòn: còn bao nhiêu phần thời gian, từ 1 về 0, riêng vòng lửa là còn lan được bao xa; falls là thứ rơi từ trên xuống, riêng herd là bầy bóng thú chạy dọc theo đường. */
export interface Zone {
  omen: Omen;
  left: number;
  falls?: 'moon' | 'venom' | 'rock' | 'ember' | 'herd';
}

/** Người chơi trong mắt kẻ địch. */
export interface Foe extends Point {
  /** Bị nhận ra ở bao nhiêu phần tầm nhìn; 0 là không thấy. */
  stealth: number;
  /** Đang bay: chỉ loài đánh được lên trời mới để ý tới. */
  aloft?: boolean;
  /** Bóng giả đang thu hút kẻ địch. */
  lure?: Point;
  facingLeft?: boolean;
  /** Thứ tự bậc tu vi trong STAGES, để tu sĩ khác lượng sức. */
  rank?: number;
}

/** Thứ có thể bị đánh. (x, y) là chân. */
export interface Target extends Point {
  readonly name: string;
  readonly health: number;
  readonly maxHealth: number;
  /** Có thể đánh chết người không; nếu không thì luôn chừa lại một ít khí huyết. */
  readonly lethal: boolean;
  /** Đã gục, không đánh được nữa. */
  readonly down: boolean;
  /** Nửa bề ngang thân, cộng vào tầm với khi tính trúng đòn; và chiều cao. */
  readonly girth: number;
  readonly height: number;
  /** Sắp ra đòn: phần thời gian báo trước còn lại, từ 1 về 0; 0 là không. */
  readonly threat: number;
  /** Lớn hơn 0 khi vừa phát hiện ra người, và khi đang bị trói chân. */
  readonly alarm: number;
  readonly bound: number;
  /** Đang ở chỗ không đánh tới được. */
  readonly hidden?: boolean;
  /** Không gây sự với ai: không tự khoá, đòn bay lạc cũng không trúng, muốn đánh thì phải cố ý. */
  readonly peaceful?: boolean;
  /** Chỉ là ảo ảnh, trúng một đòn là tan. */
  readonly phantom?: boolean;
  /** Hiện thay cho khí huyết khi khoá một người không gây sự. */
  readonly title?: string;
  /** Hệ ngũ hành; đòn mang hệ khắc nó thì mạnh hơn. */
  readonly element?: ElementId;
  /** Mạnh ngang bậc tu vi thứ mấy trong STAGES; không có thì thần thức không đánh dấu. */
  readonly rank?: number;
  /** Đang choáng, số giây còn lại. */
  readonly dazed?: number;
  readonly omen?: Omen;
  /** Thứ nó đang nhắm tới thay cho người chơi. */
  readonly quarry?: Point;
  /** Boss: không bị xô, hút hay thu vào hồ lô, và có thể giáng nhiều vùng cùng lúc. */
  readonly mighty?: boolean;
  readonly zones?: readonly Zone[];
  /** Những trụ đang che cho nó; còn trụ nào thì đánh nó không ăn thua. */
  readonly ward?: readonly Point[];
  /** Hai màu tàn lửa bốc quanh boss đã nổi giận. */
  readonly aura?: readonly [string, string];
  /** Vòng lửa của nó màu ngọc chứ không phải màu lửa thường. */
  readonly flame?: 'jade';
  /** Những gì vừa xảy ra với nó mà cần vẽ; Combat lấy đi. */
  signs?: Effect[];
  /** Trả về sát thương thật sự phải chịu. */
  hurt(amount: number): number;
  bind?(seconds: number): void;
  /** Đang luận bàn với người chơi: linh thú không xen vào. */
  readonly sparring?: boolean;
  /** Bị xô đi một quãng, và choáng chừng daze giây. */
  shove?(dx: number, dy: number, daze: number): void;
  onLanding?(landing: Landing, amount: number): void;
  /** Bị sóng thần thức quét trúng; stun là người quét hơn hẳn một cảnh giới. */
  exposed?(stun: boolean): void;
  /** Phần tự hoạt động: đuổi, đánh, hồi phục. Trả về đòn vừa giáng xuống người chơi. */
  update(seconds: number, foe: Foe): Blow | undefined;
}

export type Effect =
  | { kind: 'slash' | 'maul'; x: number; y: number; left: boolean }
  | { kind: 'hit' | 'hurt' | 'blocked' | 'heal'; x: number; y: number; amount: number; dulled?: boolean; keen?: boolean }
  | { kind: 'web'; x: number; y: number; dx: number; dy: number }
  | { kind: 'breath'; x: number; y: number; dx: number; dy: number; frost?: boolean }
  | { kind: 'gust'; x: number; y: number; dx: number; dy: number }
  | { kind: 'note'; x: number; y: number; text: string }
  | { kind: 'burst' | 'blast' | 'ascend' | 'vines' | 'dust' | 'dodged' | 'parried' | 'blink' | 'howl' | 'nova' | 'shard' | 'splash' | 'ward' | 'spire' | 'rend'; x: number; y: number }
  | { kind: 'tongue' | 'fissure' | 'beam' | 'gaze' | 'dart' | 'whip' | 'herd' | 'gleam'; x: number; y: number; dx: number; dy: number }
  | { kind: 'lightning' | 'chime' | 'shatter'; x: number; y: number }
  | { kind: 'toll'; x: number; y: number; reach: number }
  | { kind: 'brand-burst'; x: number; y: number; count: number }
  | { kind: 'leech' | 'lotus' | 'defied'; x: number; y: number }
  | { kind: 'mind-cut'; x: number; y: number; height: number }
  | { kind: 'giant-slash'; x: number; y: number; left: boolean; reach: number }
  | { kind: 'collapse'; x: number; y: number; reach: number; hollow: number; matter?: 'jade' }
  | { kind: 'frost-nova'; x: number; y: number; reach: number }
  | { kind: 'quake'; x: number; y: number; reach: number; matter?: 'venom' | 'fire' | 'jade' };

export interface Bolt extends Point {
  /** Hướng bay, dài 1. */
  dx: number;
  dy: number;
  /** Còn bay được bao xa. */
  left: number;
  damage: number;
}

/** Phi kiếm đang bay của Ngự Kiếm. */
export interface Blade extends Point {
  dx: number;
  dy: number;
  /** Còn bay ra được bao xa; hết thì quay về. */
  left: number;
  damage: number;
  /** Những thứ đã trúng ở lượt này. */
  struck: Set<Target>;
}

/** Một bóng kiếm của Kiếm Vũ, bám theo mục tiêu tới khi trúng. */
export interface Shade extends Point {
  dx: number;
  dy: number;
  left: number;
  damage: number;
  prey: Target | undefined;
}

/** Cơn lốc của Long Quyển. */
export interface Cyclone extends Point {
  dx: number;
  dy: number;
  /** Số giây còn quay. */
  left: number;
  damage: number;
}

/** Hồ lô đang mở miệng của Thu Yêu và Thôn Yêu. */
export interface Gourd extends Point {
  facingLeft: boolean;
  left: number;
  damage: number;
  range: number;
  /** Yêu thú tới miệng mà còn dưới chừng này phần khí huyết thì bị thu luôn; 0 là không thu. */
  swallow: number;
}

/** Trấn Sơn Ấn đang rơi, đang nện, hoặc đã nằm yên chờ bay về. */
export interface Seal extends Point {
  /** Ấn lớn của Sơn Băng. */
  grand: boolean;
  radius: number;
  damage: number;
  daze: number;
  /** Còn mấy lần nện, tính cả lần đang rơi; 0 là đã nện xong. */
  slams: number;
  /** Đã chạm đất lần nào chưa. */
  landed: boolean;
  /** Số giây tới lúc chạm đất, hay tới lúc bay về nếu đã nện xong. */
  left: number;
}

/** Lôi trận đang đứng trên đất. */
export interface ThunderArray extends Point {
  radius: number;
  damage: number;
  /** Mỗi nhịp đánh mấy kẻ, còn mấy nhịp, và mấy giây nữa tới nhịp sau. */
  bolts: number;
  beats: number;
  wait: number;
  /** Đã đứng được bao lâu. */
  age: number;
  flags: Point[];
}

/** Thanh Đồng Chung đang úp quanh người. */
export interface Shell {
  left: number;
  /** Còn đỡ được mấy đòn, và lúc đầu đỡ được mấy đòn. */
  blocks: number;
  most: number;
  age: number;
  /** Mấy giây trước vừa đỡ một đòn. */
  rung: number;
  /** Sát thương lúc vỡ, và của mỗi vòng sóng; 0 là không ngân. */
  burst: number;
  wave: number;
}

/** Một thanh kiếm đã rời Kiếm Hạp: bay từ quanh người lúc hộp mở được since giây, tới con mồi sau SWORD_FLIGHT giây. */
export interface StarSword {
  from: Point;
  since: number;
  prey: Target;
  age: number;
}

/** Thất Tinh Kiếm Hạp đang mở; (x, y) là chỗ đặt hộp. */
export interface Casket extends Point {
  /** Chín kiếm của Cửu Tinh. */
  nine: boolean;
  count: number;
  damage: number;
  finale: number;
  radius: number;
  age: number;
  /** Mấy giây nữa thì kiếm tự phóng thêm được một thanh, khi đang ở trên không. */
  wait: number;
  shots: StarSword[];
  /** Chỗ kiếm sao sẽ giáng xuống: bám theo kẻ trúng kiếm sau cùng. */
  mark: Point;
  /** Mấy giây từ lúc các kiếm bắt đầu hợp lại; chưa phóng đủ thì undefined. */
  merging?: number;
  /** Hết giờ mà chưa phóng đủ: mấy giây từ lúc kiếm bắt đầu tan. */
  fading?: number;
}

/** Giang Sơn Đồ đang trải trên đất; (x, y) là giữa tranh. */
export interface Painting extends Point {
  /** Tranh rộng của Vạn Lý Giang Sơn. */
  vast: boolean;
  halfWidth: number;
  halfHeight: number;
  /** Chỗ người đứng lúc tung tranh. */
  from: Point;
  age: number;
  /** Lúc triện son đóng xuống, tính theo age. */
  sealed: number;
  bite: number;
  stamp: number;
  wait: number;
  /** Những chỗ rồng vừa cắn và những lần người thuấn di trong tranh, để vẽ. */
  bites: (Point & { age: number })[];
  flits: { from: Point; to: Point; age: number }[];
}

/** Minh Nguyệt Kính đang chiếu; (x, y) là chỗ chùm sáng rọi tới. */
export interface Moonbeam extends Point {
  /** Chùm sáng lớn của Nguyệt Hoa. */
  full: boolean;
  /** Chỗ người đứng; rời khỏi đó là gương tắt. */
  stand: Point;
  aloft: boolean;
  reach: number;
  width: number;
  damage: number;
  age: number;
  beats: number;
  /** Số nhịp lúc còn nguyên. */
  most: number;
  wait: number;
  /** Mấy giây từ lúc tắt; còn chiếu thì undefined. */
  closing?: number;
}

/** Liên Trảm đang chém dở: còn mấy nhát, và mấy giây nữa tới nhát sau. */
export interface Flurry {
  left: number;
  wait: number;
}

/** Phản Chấn đang tích đòn. */
export interface Recoil {
  left: number;
  /** Sát thương đã tích. */
  stored: number;
}

/** Kiếm ấn đang găm trên một kẻ địch. */
export interface Brand {
  count: number;
  /** Số giây nữa thì tan nếu không chém thêm. */
  left: number;
}

/** Khôi lỗi của Triệu Khôi. */
export interface Puppet extends Point {
  facingLeft: boolean;
  left: number;
  /** Còn chịu được mấy đòn. */
  blocks: number;
  /** Mấy giây nữa thì chém được tiếp, và đã mấy giây từ nhát vừa rồi. */
  wait: number;
  swung: number;
  travelled: number;
}

/** Pháp Tướng đang đứng sau lưng người. */
export interface Colossus {
  left: number;
  age: number;
  /** Mấy giây từ lúc nó vung kiếm lần gần nhất. */
  swung: number;
  /** Những nhát đang vung theo, chờ chém xuống. */
  blows: { wait: number; damage: number; facingLeft: boolean }[];
}

/** Uy áp đang đè lên một kẻ, hoặc hơi lạnh đang ngấm vào nó (cold); kneel là nó đã quỵ, không thì chỉ chậm còn pace. */
export interface Burden {
  cold?: boolean;
  kneel: boolean;
  pace: number;
  left: number;
}

/** Bóng giả của Thế Thân. */
export interface Decoy extends Point {
  facingLeft: boolean;
  left: number;
}

export type ArtSlot = Extract<SkillId, 'art1' | 'art2' | 'art3' | 'strike' | 'blink' | 'press'>;
/** Vì sao chưa đổi được kỹ năng gắn ở phím. */
export type AssignFailure = 'fighting' | 'cooldown' | 'unknown';
export type ArtFailure = 'locked' | 'cooldown' | 'mana' | 'full-health' | 'no-room' | 'no-target' | 'not-hidden' | 'flying' | 'away' | 'no-brand' | 'weak' | 'clash' | 'no-mark' | 'sense' | 'too-far' | 'no-will' | 'peaceful';

/** Đứng chồng lên mục tiêu, hơi quá về sau lưng chừng này, vẫn tính là trước mặt. */
const OVERLAP = 4;
/** Lưỡi kiếm chém tới sau chừng này giây kể từ lúc ấn, rồi phải chờ mới chém tiếp được. */
const STRIKE_DELAY = 0.12;
const ATTACK_SECONDS = 0.5;
/** Tay cao hơn chân chừng này: chỗ pháp thuật bay ra. */
const HAND = 7;
const BOLT_RANGE = 240;
const BOLT_RADIUS = 9;
const BOLT_SPEED = 280;
const BOLT_POWER = 2.2;
const HEAL_SHARE = 0.35;
const BIND_RANGE = 96;
const BIND_SECONDS = 4;
const FEIGN_SECONDS = 8;
const FLAMES_SECONDS = 8;
const BLAST_RANGE = 64;
const BLAST_POWER = 3;
const DECOY_SECONDS = 5;
const AMBUSH_POWER = 3;
/** Liên Trảm: số nhát, nhịp giữa hai nhát, và vừa chém vừa áp sát nhanh chừng này pixel mỗi giây. */
const FLURRY_CUTS = 3;
const FLURRY_BEAT = 0.2;
const FLURRY_POWER = 1.5;
const FLURRY_SPEED = 110;
/** Chém xong nhát cuối thì phải chờ chừng này mới chém thường được. */
const FLURRY_REST = 0.2;
export const RECOIL_SECONDS = 5;
export const RECOIL_RANGE = 72;
/** Dội lại: phần có sẵn và mức cao nhất tính bằng đòn thường, cộng chừng này phần sát thương đã tích. */
const RECOIL_BASE = 1;
const RECOIL_MOST = 6;
const RECOIL_SHARE = 1.2;
const RECOIL_PUSH = 30;
const RECOIL_DAZE = 0.5;
const VAULT_LENGTH = 130;
const VAULT_AHEAD = 72;
const VAULT_POWER = 2;
/** Đáp xuống sâu hơn tầm kiếm chừng này để chắc chắn chém tới. */
const VAULT_MARGIN = 8;
/** Né xong thì phải chém trúng trong chừng này giây mới được mạnh thêm. */
export const RIPOSTE_SECONDS = 3;
/** Đỡ chuẩn thì kẻ đánh choáng chừng này giây. */
const PARRY_DAZE = 1;
/** Kiếm ấn: nổ vì đủ số thì mạnh chừng này và lan quanh kẻ trúng; Dẫn Bạo thì tính theo từng ấn. */
const BRAND_SECONDS = 10;
const BRAND_POWER = 1.2;
const BRAND_RANGE = 24;
const DETONATE_RANGE = 200;
const DETONATE_POWER = 0.8;
export const PUPPET_SECONDS = 15;
export const PUPPET_BLOCKS = 4;
/** Một đòn của boss làm nó hỏng bằng mấy đòn thường. */
const PUPPET_MIGHTY = 2;
const PUPPET_SPEED = 95;
const PUPPET_BEAT = 1;
const PUPPET_POWER = 0.6;
/** Nó tìm kẻ địch trong chừng này quanh người, và xa người quá PUPPET_LEASH thì hiện về bên cạnh. */
const PUPPET_SEEK = 150;
const PUPPET_LEASH = 220;
/** Kẻ địch cách nó trong chừng này, mà gần nó hơn gần người, thì quay sang nó. */
const PUPPET_LURE = 90;
export const COLOSSUS_SECONDS = 12;
/** Nó chém xuống sau nhát của người chừng này giây, lên một vòng bán kính COLOSSUS_REACH có tâm cách người COLOSSUS_AHEAD về phía trước. */
export const COLOSSUS_BEAT = 0.22;
const COLOSSUS_REACH = 56;
const COLOSSUS_AHEAD = 34;
const COLOSSUS_POWER = 0.4;
/** Thần Niệm Trảm chém kẻ còn dấu quét trong chừng này quanh người. */
const MIND_RANGE = 320;
const MIND_POWER = 3;
/** Chừng này giây không đánh ai và không ai đánh thì tính là đã yên. */
const QUIET_SECONDS = 5;
/** Chân cách đất từ chừng này pixel thì đòn quét qua bên dưới. */
const DODGE_LIFT = 5;
const DASH_LENGTH = 72;
const BLADE_RANGE = 170;
const BLADE_SPEED = 330;
const BLADE_RADIUS = 8;
const BLADE_POWER = 2.2;
export const GUST_RANGE = 110;
/** Nửa góc của luồng gió, tính bằng cos: chừng 45 độ. */
const GUST_SPREAD = 0.7;
const GUST_POWER = 1.8;
const GUST_PUSH = 80;
const GUST_DAZE = 0.9;
const GOURD_RANGE = 110;
export const GOURD_SECONDS = 3;
const GOURD_PULL = 90;
/** Mỗi nhịp nửa giây gây một lần sát thương. */
const GOURD_BEAT = 0.5;
const GOURD_POWER = 0.6;
/** Ra đòn từ trên không mà không chỉ đâu thì nhắm xuống đất trước mặt chừng này. */
const ALOFT_REACH = 70;
/** Kiếm Vũ: số bóng kiếm ở cấp 1, mỗi cấp thêm một. */
const SHADES = 5;
/** Tìm yêu thú trong chừng này quanh người. */
const SHADE_SEEK = 260;
const SHADE_RANGE = 420;
const SHADE_SPEED = 300;
/** Tốc độ đổi hướng, radian mỗi giây. */
const SHADE_TURN = 9;
const SHADE_POWER = 1.5;
const CYCLONE_SECONDS = 4;
const CYCLONE_SPEED = 48;
export const CYCLONE_RANGE = 62;
const CYCLONE_PULL = 130;
const CYCLONE_BEAT = 0.5;
const CYCLONE_POWER = 0.9;
export const SWALLOW_SECONDS = 4;
const SWALLOW_RANGE = 180;
const SWALLOW_POWER = 0.8;
const SWALLOW_HEALTH = 0.35;
/** Kéo tới gần miệng hồ lô chừng này thì thu được. */
const SWALLOW_MOUTH = 14;
/** Trấn Áp và Sơn Băng: đặt ấn được trong chừng này quanh người; không chỉ đâu thì ra trước mặt chừng SEAL_AHEAD. */
const SEAL_RANGE = 170;
const SEAL_AHEAD = 60;
export const SEAL_FALL = 0.7;
/** Từ lúc chạm đất tới lần nện sau, và nằm lại bao lâu trước khi bay về. */
export const SEAL_GAP = 0.9;
export const SEAL_REST = 1;
const CRUSH_RADIUS = 22;
const CRUSH_POWER = 7;
const CRUSH_DAZE = 1.2;
const LANDSLIDE_RADIUS = 40;
const LANDSLIDE_SLAMS = 3;
const LANDSLIDE_POWER = 3.8;
const LANDSLIDE_DAZE = 1;
/** Giữa hai lần nện thì ấn nhích theo kẻ đang khoá được chừng này pixel mỗi giây. */
const LANDSLIDE_CHASE = 45;
const ARRAY_RANGE = 170;
const ARRAY_AHEAD = 70;
/** Cờ bay tới nơi rồi mới có nhịp sét đầu tiên. */
export const ARRAY_OPENING = 0.8;
export const ARRAY_CLOSING = 0.4;
const ARRAY_RADIUS = 56;
const ARRAY_BEATS = 6;
const ARRAY_POWER = 1.25;
const STORM_RADIUS = 74;
const STORM_BEATS = 8;
const STORM_POWER = 1.6;
export const SHELL_SECONDS = 4;
const SHELL_BLOCKS = 3;
const SHELL_POWER = 2;
const GREAT_SECONDS = 6;
const GREAT_BLOCKS = 5;
const GREAT_POWER = 2.5;
const GREAT_WAVE = 0.9;
export const SHELL_REACH = 62;
const SHELL_PUSH = 45;
const SHELL_DAZE = 0.6;
/** Kiếm Hạp: kiếm lên trời rồi xuống hộ thân xong mới phóng được; phóng tới kẻ địch trong chừng SWORD_SEEK quanh người. */
export const CASKET_OPENING = 1.3;
const CASKET_SECONDS = 13.3;
export const CASKET_FADE = 0.5;
export const SWORD_FLIGHT = 0.28;
const SWORD_SEEK = 190;
/** Trên không không chém được, nên cứ chừng này giây kiếm tự phóng một thanh. */
const SWORD_GAP = 0.6;
/** Từ lúc phóng đủ tới lúc kiếm sao chạm đất, và dư âm sau đó. */
export const STAR_FALL = 1;
export const STAR_REST = 0.9;
const SEVEN_POWER = 1.2;
const SEVEN_FINALE = 7;
const SEVEN_RADIUS = 44;
const NINE_POWER = 1.4;
const NINE_FINALE = 9.5;
const NINE_RADIUS = 58;
/** Giang Sơn Đồ: đặt tranh được trong chừng này quanh người, và tranh mở xong sau chừng này giây. */
const PAINTING_RANGE = 170;
const PAINTING_AHEAD = 80;
export const PAINTING_OPENING = 0.65;
export const PAINTING_REST = 1.2;
const PAINTING_SECONDS = 6;
const VAST_SECONDS = 8;
/** Thời gian của kẻ đứng trong tranh chỉ trôi chừng này phần; boss thì chậm nhẹ thôi. */
const PAINTING_PACE = 0.4;
const PAINTING_PACE_MIGHTY = 0.8;
const BITE_BEAT = 1.1;
const BITE_POWER = 1.1;
const STAMP_POWER = 6;
const VAST_BITE_POWER = 1.3;
const VAST_STAMP_POWER = 8;
const STAMP_DAZE = 1;
/** Ấn đánh từ chỗ xa hơn thế này thì không thuấn di vào tranh được. */
const FLIT_RANGE = 280;
/** Dấu cắn và dấu thuấn di còn để lại chừng này giây. */
export const INK_SECONDS = 0.8;
/** Minh Nguyệt Kính: gương treo cao hơn chân chừng MIRROR_LIFT, cứ BEAM_BEAT giây rọi trúng một lần. */
export const MIRROR_LIFT = 62;
export const BEAM_OPENING = 0.7;
export const BEAM_CLOSING = 0.8;
const BEAM_BEAT = 0.25;
const MOONLIGHT_SECONDS = 5;
const MOONLIGHT_REACH = 176;
const MOONLIGHT_WIDTH = 14;
const MOONLIGHT_POWER = 1.1;
const GLORY_SECONDS = 7;
const GLORY_REACH = 200;
const GLORY_WIDTH = 18;
const GLORY_POWER = 1.2;
/** Chùm sáng dời theo con trỏ, nhanh nhất chừng này pixel mỗi giây. */
const BEAM_SPEED = 420;
/** Tắt gương giữa chừng thì lúc chờ hồi bớt đi tối đa chừng này phần. */
const BEAM_RETURN = 0.7;
/** Người bị xê dịch hơn chừng này là mất thế đứng. */
const BEAM_STEADY = 3;
/** Vòng tròn trên đất nhìn nghiêng nên bẹt theo chiều dọc, như vùng báo của yêu thú. */
const SQUASH = 0.8;
const SPARED_HEALTH = 0.1;

const apart = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const isOpen = (t: Target) => !t.down && !t.hidden;

export class Combat {
  readonly bolts: Bolt[] = [];
  /** Những gì vừa xảy ra; nơi vẽ lấy ra rồi xoá. */
  effects: Effect[] = [];
  /** Số giây còn phải chờ của từng kỹ năng công pháp và đòn pháp bảo. */
  readonly cooldowns: Record<ArtSlot, number> = { art1: 0, art2: 0, art3: 0, strike: 0, blink: 0, press: 0 };
  /** Số giây Viêm Giáp còn cháy. */
  flames = 0;
  decoy: Decoy | undefined;
  flurry: Flurry | undefined;
  recoil: Recoil | undefined;
  puppet: Puppet | undefined;
  /** Linh thú đi cùng. */
  readonly pets: Handler;
  colossus: Colossus | undefined;
  /** Kiếm ấn trên từng kẻ địch. */
  readonly brands = new Map<Target, Brand>();
  /** Uy áp của người chơi trên từng kẻ địch. */
  readonly burdens = new Map<Target, Burden>();
  /** Số giây còn lại để chém nhát mạnh thêm sau khi né được đòn. */
  riposte = 0;
  blade: Blade | undefined;
  gourd: Gourd | undefined;
  readonly shades: Shade[] = [];
  cyclone: Cyclone | undefined;
  seal: Seal | undefined;
  array: ThunderArray | undefined;
  shell: Shell | undefined;
  casket: Casket | undefined;
  painting: Painting | undefined;
  beam: Moonbeam | undefined;
  /** Chỗ con trỏ hay ngón tay đang chỉ, để lái chùm sáng của Minh Nguyệt Kính; undefined thì nó tự theo kẻ đang khoá. */
  aim: Point | undefined;
  /** Kẻ vừa đánh trúng người chơi gần đây nhất. */
  lastFoe: string | undefined;
  readonly lock: TargetLock;
  /** Kỹ năng của bốn bộ công pháp đặc biệt. */
  readonly secret: SecretArts;

  private readonly me: Cultivator;
  private readonly targetsNow: () => Target[];
  private readonly isMarked: (t: Target) => boolean;
  private recovery = 0;
  /** Nhát chém đang vung mạnh gấp mấy lần đòn thường. */
  private power = 1;
  /** Số giây nữa thì nhát chém đang vung chạm tới; undefined là không vung. */
  private landing: number | undefined;
  /** Đang nhảy vọt qua đầu kẻ địch, đáp xuống là chém. */
  private pouncing = false;
  /** Những kẻ đang giơ đòn về phía khôi lỗi; hạ đòn xuống là nó trúng. */
  private readonly menaces = new Set<Target>();
  /** Số giây kể từ lần cuối đánh trúng ai hoặc bị ai đánh. */
  private quiet = Infinity;

  /** targetsNow trả về mọi thứ đánh được lúc này; yêu thú đến rồi đi nên phải hỏi lại mỗi lần. isMarked là còn dấu quét thần thức hay không. */
  constructor(me: Cultivator, targetsNow: () => Target[], isMarked: (t: Target) => boolean = () => false) {
    this.me = me;
    this.isMarked = isMarked;
    this.targetsNow = targetsNow;
    this.lock = new TargetLock(me, targetsNow);
    this.pets = new Handler({
      me,
      lock: this.lock,
      emit: (...effects) => void this.effects.push(...effects),
      within: (range, from) => this.within(range, from),
      strike: (target, damage) => this.strike(target, damage),
      chill: (target, pace, seconds) => this.chill(target, pace, seconds),
    });
    this.secret = new SecretArts({
      me,
      lock: this.lock,
      emit: (...effects) => void this.effects.push(...effects),
      within: (range, from) => this.within(range, from),
      inRing: (centre, radius) => this.inRing(centre, radius),
      strike: (target, damage) => this.strike(target, damage),
      chill: (target, pace, seconds) => this.chill(target, pace, seconds),
    });
  }

  /** Làm một kẻ chậm lại vì lạnh; đang bị uy áp đè nặng hơn thì thôi. */
  private chill(target: Target, pace: number, seconds: number): void {
    const now = this.burdens.get(target);
    if (!now || now.cold || (!now.kneel && now.pace > pace)) this.burdens.set(target, { kneel: false, cold: true, pace, left: seconds });
  }

  /** Có đòn pháp bảo nào còn đang diễn ra không. */
  get striking(): boolean {
    return [this.blade, this.gourd, this.cyclone, this.seal, this.array, this.shell, this.casket, this.painting, this.beam].some((s) => s !== undefined) || this.shades.length > 0;
  }

  /** Gắn một kỹ năng đã biết vào ô; đang đánh nhau hay kỹ năng ở ô đó còn chờ hồi thì chưa đổi được. */
  assign(slot: number, id: ArtId): AssignFailure | undefined {
    if (this.quiet < QUIET_SECONDS) return 'fighting';
    const from = ART_SLOTS.findIndex((s) => artOf(s, this.me)?.id === id);
    if ([slot, from].some((s) => s >= 0 && this.cooldowns[ART_SLOTS[s]] > 0)) return 'cooldown';
    return this.me.assign(slot, id) ? undefined : 'unknown';
  }

  /** Đang là màn sương của Hoá Vụ. */
  get misty(): boolean {
    return this.me.misty;
  }

  /** Chuyển sang vận bộ công pháp khác; cũng phải yên một lúc và mọi kỹ năng đã hồi. */
  practise(technique: Technique): AssignFailure | PractiseFailure | undefined {
    const block = this.me.practiseBlock(technique);
    if (block) return block;
    if (this.quiet < QUIET_SECONDS) return 'fighting';
    if (ART_SLOTS.some((s) => this.cooldowns[s] > 0)) return 'cooldown';
    return this.me.practise(technique) ? undefined : 'unknown';
  }

  /** Gương trăng đang chiếu, đang đợi người lái chùm sáng. */
  get shining(): boolean {
    return this.beam !== undefined && this.beam.closing === undefined;
  }

  /** Vừa đánh nhau xong, chưa kịp thở. */
  get fighting(): boolean {
    return this.quiet < QUIET_SECONDS;
  }

  get targets(): Target[] {
    return this.targetsNow();
  }

  /** Sát thương một đòn thường, để vẽ Phản Chấn đã tích được nhiều hay ít. */
  get blow(): number {
    return this.me.attackPower;
  }

  /** Số giây Nhiên Huyết còn cháy, để vẽ. */
  get burning(): number {
    return this.me.burning;
  }

  /** Số giây Niết Bàn còn lại, để vẽ. */
  get nirvana(): number {
    return this.me.nirvana;
  }

  /** Những gì đòn của người chơi chạm tới được: người không gây sự thì đòn bỏ qua, trừ khi đã quyết ra tay. */
  private get prey(): Target[] {
    return this.targets.filter((t) => isOpen(t) && this.lock.harms(t));
  }

  /**
   * Người chơi bấm đánh: khoá kẻ gần nhất nếu chưa khoá ai, bước tới rồi chém. Quanh đây không có ai thì chém vào không khí.
   * Đang khoá một người không gây sự thì lần đầu chưa đánh, chỉ trả về người đó để hỏi lại; ấn lần nữa mới ra tay.
   */
  press(): Target | undefined {
    if (this.me.guarding) return undefined;
    const spared = this.lock.confirm();
    if (spared) return spared;
    this.strikeOut();
    return undefined;
  }

  private strikeOut(): void {
    const { painting, lock } = this;
    if (painting && !lock.target) {
      const drawn = this.prey.filter((t) => !t.peaceful && this.isInked(t)).sort((a, b) => apart(a, this.me.body) - apart(b, this.me.body))[0];
      if (drawn) lock.hold(drawn);
    }
    if (lock.seize()) {
      this.flit();
      lock.engage(() => this.attack());
    }
    else this.attack();
  }

  /** Vung kiếm về phía đang quay mặt. Trả về false nếu chưa vung được. */
  attack(power = 1): boolean {
    const { me } = this;
    if (this.recovery > 0 || me.body.dashing || !me.swing()) return false;
    this.recovery = ATTACK_SECONDS;
    this.power = power;
    this.landing = STRIKE_DELAY;
    this.effects.push({ kind: 'slash', x: me.body.x, y: me.body.y, left: me.body.facingLeft });
    this.loose();
    return true;
  }

  /** Dùng một kỹ năng công pháp hay đòn pháp bảo. aim là nơi người chơi đang chỉ; đã khoá ai thì đòn đánh hướng về kẻ đó. */
  useArt(slot: ArtSlot, aim?: Point): ArtFailure | undefined {
    const { me } = this;
    const art = moveOf(slot, me);
    if (!art || lockReason(slot, me) || me.dead) return 'locked';
    if (isAway(slot, me)) return 'away';
    if (isGrounded(slot, me)) return 'flying';
    if (this.cooldowns[slot] > 0) return 'cooldown';
    const cost = manaCost(art, me);
    if (me.mana < cost) return 'mana';
    const sense = ('sense' in art && art.sense) || 0;
    if (sense && (me.sense.blocked || me.sense.energy < sense)) return 'sense';
    if (((art.id === 'ambush' && me.hiding) || art.id === 'flurry') && this.lock.seize() && !this.lock.inReach()) {
      if (me.guarding) me.setGuard(false);
      // Tới nơi mới chém, lúc đó mới tính linh lực.
      this.lock.engage(() => {
        this.useArt(slot);
        return true;
      });
      return undefined;
    }
    const failure = this.perform(art.id, aim);
    if (failure) return failure;
    me.mana -= cost;
    if (sense) me.sense.spend(sense);
    this.cooldowns[slot] = art.cooldown;
    return undefined;
  }

  private perform(id: ArtId | StrikeId | 'blink' | 'press', aim: Point | undefined): ArtFailure | undefined {
    const { me } = this;
    const { body } = me;
    const prey = this.lock.target;
    const forward = (prey ? prey.x < body.x : body.facingLeft) ? -1 : 1;
    /** Lướt và thuấn di mà không chỉ đâu: tránh xa kẻ đang khoá, không khoá ai thì ra trước mặt. */
    const away = prey ? this.awayFrom(prey) : { x: body.x + forward * BLINK_RETREAT, y: body.y };
    /** Thứ bay ra từ tay thì ngắm giữa thân, thứ lướt trên đất thì ngắm chân. */
    const chest = prey ? { x: prey.x, y: prey.y - prey.height / 2 } : aim;
    const foot = prey ?? aim;
    const here = { x: body.x, y: body.y };
    if (isSecret(id)) return this.secret.perform(id, chest, foot, forward);
    switch (id) {
      case 'heal': {
        if (me.health >= me.maxHealth && !me.venom) return 'full-health';
        me.venom = 0;
        this.effects.push({ kind: 'heal', ...here, amount: me.heal(me.maxHealth * HEAL_SHARE) });
        return undefined;
      }
      case 'bind': {
        const caught = this.within(BIND_RANGE).filter((t) => t.bind);
        if (!caught.length) return 'no-target';
        me.cast(forward);
        for (const t of caught) {
          t.bind!(BIND_SECONDS);
          this.effects.push({ kind: 'vines', x: t.x, y: t.y });
        }
        return undefined;
      }
      case 'feign':
        me.playDead(FEIGN_SECONDS);
        return undefined;
      case 'firebolt': {
        const from = { x: body.x, y: body.y - HAND };
        const [dx, dy] = this.towards(from, chest);
        me.cast(dx);
        this.bolts.push({ ...from, dx, dy, left: BOLT_RANGE, damage: me.attackPower * BOLT_POWER });
        return undefined;
      }
      case 'flames':
        me.cast(forward);
        this.flames = FLAMES_SECONDS;
        return undefined;
      case 'blast':
        me.cast(forward);
        this.effects.push({ kind: 'blast', ...here });
        for (const t of this.within(BLAST_RANGE)) this.strike(t, me.attackPower * BLAST_POWER);
        return undefined;
      case 'dash':
        if (!me.dash(body.destination ?? aim ?? away, DASH_LENGTH)) return 'no-room';
        this.effects.push({ kind: 'dust', ...here });
        return undefined;
      case 'decoy':
        me.stopMeditating();
        this.decoy = { ...here, facingLeft: body.facingLeft, left: DECOY_SECONDS };
        this.effects.push({ kind: 'dust', ...here });
        return undefined;
      case 'ambush':
        if (!me.hiding) return 'not-hidden';
        this.lock.face();
        return this.attack(AMBUSH_POWER) ? undefined : 'cooldown';
      case 'flurry':
        if (me.body.dashing) return 'cooldown';
        me.halt();
        me.cast(forward);
        this.landing = undefined;
        this.flurry = { left: FLURRY_CUTS, wait: 0 };
        this.recovery = (FLURRY_CUTS - 1) * FLURRY_BEAT + FLURRY_REST;
        return undefined;
      case 'recoil':
        me.cast(forward);
        this.recoil = { left: RECOIL_SECONDS, stored: 0 };
        return undefined;
      case 'detonate': {
        const marked = [...this.brands].filter(([t]) => isOpen(t) && apart(t, here) <= DETONATE_RANGE + t.girth);
        if (!marked.length) return 'no-brand';
        me.cast(forward);
        for (const [t, { count }] of marked) {
          this.brands.delete(t);
          this.effects.push({ kind: 'brand-burst', x: t.x, y: t.y - t.height / 2, count });
          this.strike(t, me.attackPower * DETONATE_POWER * count);
        }
        return undefined;
      }
      case 'ignite': {
        const failure = me.ignite();
        if (failure) return failure;
        me.cast(forward);
        this.effects.push({ kind: 'burst', x: here.x, y: here.y - HAND });
        return undefined;
      }
      case 'puppet': {
        me.cast(forward);
        this.menaces.clear();
        this.puppet = { ...this.beside(forward), facingLeft: forward < 0, left: PUPPET_SECONDS, blocks: PUPPET_BLOCKS, wait: 0.5, swung: Infinity, travelled: 0 };
        this.effects.push({ kind: 'dust', x: this.puppet.x, y: this.puppet.y });
        return undefined;
      }
      case 'colossus':
        me.cast(forward);
        this.colossus = { left: COLOSSUS_SECONDS, age: 0, swung: Infinity, blows: [] };
        this.effects.push({ kind: 'toll', ...here, reach: COLOSSUS_REACH });
        return undefined;
      case 'nirvana':
        if (body.dashing || body.lift > 0) return 'cooldown';
        // Đang chém dở thì bỏ, kẻo nhát kế làm tắt sen lửa.
        this.flurry = this.landing = undefined;
        me.bloom();
        return undefined;
      case 'mindblade': {
        const marked = this.within(MIND_RANGE).filter((t) => this.isMarked(t));
        if (!marked.length) return 'no-mark';
        me.cast(forward);
        for (const t of marked) {
          this.effects.push({ kind: 'mind-cut', x: t.x, y: t.y, height: t.height });
          this.strike(t, me.attackPower * MIND_POWER);
        }
        return undefined;
      }
      case 'vault': {
        const beyond = prey && { x: prey.x + forward * (REACH + prey.girth - VAULT_MARGIN), y: prey.y };
        if (!me.vault(beyond ?? aim ?? { x: body.x + forward * VAULT_AHEAD, y: body.y }, VAULT_LENGTH)) return 'no-room';
        this.landing = undefined;
        this.pouncing = prey !== undefined;
        this.effects.push({ kind: 'dust', ...here });
        return undefined;
      }
      case 'blink':
        if (!me.blink(aim ?? body.destination ?? away)) return 'no-room';
        this.effects.push({ kind: 'blink', x: here.x, y: here.y - body.altitude }, { kind: 'blink', x: body.x, y: body.y - body.altitude });
        return undefined;
      case 'press':
        return this.bearDown();
      case 'sword-flight': {
        const from = this.hand;
        const [dx, dy] = this.towards(from, chest);
        me.cast(dx);
        this.blade = { ...from, dx, dy, left: BLADE_RANGE, damage: me.treasurePower * BLADE_POWER, struck: new Set() };
        return undefined;
      }
      case 'gale': {
        const [dx, dy] = this.towards(here, foot);
        me.cast(dx);
        this.effects.push({ kind: 'gust', ...here, dx, dy });
        for (const t of this.within(GUST_RANGE)) {
          const away = apart(t, here);
          // Đứng chồng lên người thì hướng nào cũng trúng.
          const [ux, uy] = away > OVERLAP ? [(t.x - here.x) / away, (t.y - here.y) / away] : [dx, dy];
          if (ux * dx + uy * dy < GUST_SPREAD) continue;
          this.strike(t, me.treasurePower * GUST_POWER);
          t.shove?.(ux * GUST_PUSH, uy * GUST_PUSH, GUST_DAZE);
        }
        return undefined;
      }
      case 'devour':
        me.cast(forward);
        this.gourd = { x: body.x + forward * 18, y: body.y, facingLeft: forward < 0, left: GOURD_SECONDS, damage: me.treasurePower * GOURD_POWER, range: GOURD_RANGE, swallow: 0 };
        return undefined;
      case 'sword-rain': {
        const from = this.hand;
        const [dx, dy] = this.towards(from, chest);
        me.cast(dx);
        const near = this.within(SHADE_SEEK).sort((a, b) => Number(b === prey) - Number(a === prey) || apart(a, here) - apart(b, here));
        const count = SHADES + this.natalLevel - 1;
        for (let i = 0; i < count; i++) {
          // Xoè ra rồi mới chụm về phía yêu thú.
          const angle = Math.atan2(dy, dx) + (i / (count - 1) - 0.5) * 1.8;
          this.shades.push({ ...from, dx: Math.cos(angle), dy: Math.sin(angle), left: SHADE_RANGE, damage: this.natalAttack * SHADE_POWER, prey: near[i % near.length] });
        }
        return undefined;
      }
      case 'cyclone': {
        const [dx, dy] = this.towards(here, foot);
        me.cast(dx);
        this.cyclone = { x: body.x + dx * 24, y: body.y + dy * 24, dx, dy, left: CYCLONE_SECONDS, damage: this.natalAttack * CYCLONE_POWER };
        return undefined;
      }
      case 'swallow':
        me.cast(forward);
        this.gourd = { x: body.x + forward * 18, y: body.y, facingLeft: forward < 0, left: SWALLOW_SECONDS, damage: this.natalAttack * SWALLOW_POWER, range: SWALLOW_RANGE, swallow: SWALLOW_HEALTH };
        return undefined;
      case 'crush':
      case 'landslide': {
        const spot = this.spotNear(foot, SEAL_RANGE, SEAL_AHEAD, forward);
        me.cast(spot.x - body.x || forward);
        const grand = id === 'landslide';
        this.seal = grand
          ? { ...spot, grand, radius: LANDSLIDE_RADIUS, damage: this.natalAttack * LANDSLIDE_POWER, daze: LANDSLIDE_DAZE, slams: LANDSLIDE_SLAMS, landed: false, left: SEAL_FALL }
          : { ...spot, grand, radius: CRUSH_RADIUS, damage: me.treasurePower * CRUSH_POWER, daze: CRUSH_DAZE, slams: 1, landed: false, left: SEAL_FALL };
        return undefined;
      }
      case 'thunder-array':
      case 'thunder-storm': {
        const spot = this.spotNear(foot, ARRAY_RANGE, ARRAY_AHEAD, forward);
        me.cast(spot.x - body.x || forward);
        const storm = id === 'thunder-storm';
        const radius = storm ? STORM_RADIUS : ARRAY_RADIUS;
        const count = storm ? 5 : 3;
        const flags = Array.from({ length: count }, (_, i) => {
          const angle = -Math.PI / 2 + (i / count) * Math.PI * 2;
          return { x: spot.x + Math.cos(angle) * radius, y: spot.y + Math.sin(angle) * radius * SQUASH };
        });
        this.array = { ...spot, radius, damage: storm ? this.natalAttack * STORM_POWER : me.treasurePower * ARRAY_POWER, bolts: storm ? 2 : 1, beats: storm ? STORM_BEATS : ARRAY_BEATS, wait: ARRAY_OPENING, age: 0, flags };
        return undefined;
      }
      case 'bronze-guard':
        me.cast(forward);
        this.shell = { left: SHELL_SECONDS, blocks: SHELL_BLOCKS, most: SHELL_BLOCKS, age: 0, rung: Infinity, burst: me.treasurePower * SHELL_POWER, wave: 0 };
        return undefined;
      case 'great-bell':
        me.cast(forward);
        this.shell = { left: GREAT_SECONDS, blocks: GREAT_BLOCKS, most: GREAT_BLOCKS, age: 0, rung: Infinity, burst: this.natalAttack * GREAT_POWER, wave: this.natalAttack * GREAT_WAVE };
        return undefined;
      case 'seven-stars':
      case 'nine-stars': {
        me.cast(forward);
        const nine = id === 'nine-stars';
        const power = nine ? this.natalAttack : me.treasurePower;
        this.casket = { x: body.x - forward * 26, y: body.y - 3, nine, count: nine ? 9 : 7, damage: power * (nine ? NINE_POWER : SEVEN_POWER), finale: power * (nine ? NINE_FINALE : SEVEN_FINALE), radius: nine ? NINE_RADIUS : SEVEN_RADIUS, age: 0, wait: 0, shots: [], mark: here };
        return undefined;
      }
      case 'unfold':
      case 'endless-land': {
        const spot = this.spotNear(foot, PAINTING_RANGE, PAINTING_AHEAD, forward);
        me.cast(spot.x - body.x || forward);
        const vast = id === 'endless-land';
        const power = vast ? this.natalAttack : me.treasurePower;
        this.painting = { ...spot, vast, halfWidth: vast ? 119 : 93, halfHeight: vast ? 70 : 57, from: this.hand, age: 0, sealed: PAINTING_OPENING + (vast ? VAST_SECONDS : PAINTING_SECONDS), bite: power * (vast ? VAST_BITE_POWER : BITE_POWER), stamp: power * (vast ? VAST_STAMP_POWER : STAMP_POWER), wait: PAINTING_OPENING + BITE_BEAT / 2, bites: [], flits: [] };
        return undefined;
      }
      case 'moonlight':
      case 'moon-glory': {
        me.halt();
        me.cast(foot ? foot.x - body.x || forward : forward);
        const full = id === 'moon-glory';
        const beats = (full ? GLORY_SECONDS : MOONLIGHT_SECONDS) / BEAM_BEAT;
        const first = foot ?? { x: body.x + forward * PAINTING_AHEAD, y: body.y };
        this.beam = { ...first, full, stand: here, aloft: me.flying, reach: full ? GLORY_REACH : MOONLIGHT_REACH, width: full ? GLORY_WIDTH : MOONLIGHT_WIDTH, damage: full ? this.natalAttack * GLORY_POWER : me.treasurePower * MOONLIGHT_POWER, age: 0, beats, most: beats, wait: BEAM_BEAT };
        Object.assign(this.beam, this.reachable(this.beam, first));
        return undefined;
      }
    }
  }

  /** Uy áp: dồn thần thức đè kẻ đang khoá, chưa khoá ai thì kẻ gần nhất. */
  private bearDown(): ArtFailure | undefined {
    const { me, lock } = this;
    const prey = lock.seize(PRESS_RANGE);
    if (!prey) return 'no-target';
    if (!lock.harms(prey)) return 'peaceful';
    if (apart(prey, me.body) > PRESS_RANGE + prey.girth) return 'too-far';
    if (prey.rank === undefined) return 'no-will';
    me.cast(prey.x - me.body.x);
    this.quiet = 0;
    const force = pressureOn(STAGES.indexOf(me.stage), prey.rank, prey.mighty ?? false);
    const over = { x: prey.x, y: prey.y - prey.height / 2 };
    // Bị đè là biết có người, và ảo ảnh thì tan ngay.
    if (prey.phantom) prey.exposed?.(false);
    else prey.hurt(0);
    if (prey.down) return undefined;
    if (force.kind === 'backlash') {
      const { x, y } = me.body;
      const amount = me.backfire(BACKLASH, BACKLASH_SPARES);
      this.effects.push({ kind: 'note', x, y, text: 'Phản phệ!' }, { kind: 'hurt', x, y, amount }, { kind: 'burst', x, y: y - HAND });
      return undefined;
    }
    const kneel = force.kind === 'kneel';
    if (kneel) prey.shove?.(0, 0, force.seconds);
    this.burdens.set(prey, { kneel, pace: kneel ? 1 : force.pace, left: force.seconds });
    this.effects.push({ kind: 'note', ...over, text: kneel ? 'Quỵ!' : 'Nặng chân' }, { kind: 'quake', x: prey.x, y: prey.y, reach: 18 + prey.girth });
    return undefined;
  }

  /** Chỗ pháp bảo rời tay và quay về; đang bay thì ở trên cao. */
  private get hand(): Point {
    const { x, y, altitude } = this.me.body;
    return { x, y: y - HAND - altitude };
  }

  private get natalLevel(): number {
    return this.me.natal ? natalLevel(this.me.natal) : 1;
  }

  /** Sức đánh khi dùng pháp bảo bản mệnh. */
  private get natalAttack(): number {
    return this.me.treasurePower * NATAL_POWER[this.natalLevel - 1];
  }

  /** Chỗ đặt ấn hay cắm trận: nơi đang chỉ, xa quá tầm thì kéo lại; không chỉ đâu thì ra trước mặt. */
  private spotNear(aim: Point | undefined, range: number, ahead: number, forward: number): Point {
    const { body } = this.me;
    if (!aim) return { x: body.x + forward * ahead, y: body.y };
    const share = Math.min(1, range / (apart(aim, body) || 1));
    return { x: body.x + (aim.x - body.x) * share, y: body.y + (aim.y - body.y) * share };
  }

  /** Hướng từ from tới chỗ đang chỉ, dài 1; không chỉ đâu thì ra trước mặt, đang bay thì chếch xuống đất. */
  private towards(from: Point, aim: Point | undefined): [number, number] {
    const { body, flying } = this.me;
    if (!aim && flying && from.y < body.y) aim = { x: body.x + (body.facingLeft ? -ALOFT_REACH : ALOFT_REACH), y: body.y - HAND };
    const away = aim ? apart(aim, from) : 0;
    return aim && away ? [(aim.x - from.x) / away, (aim.y - from.y) / away] : [this.me.body.facingLeft ? -1 : 1, 0];
  }

  /** Một chỗ ở phía ngược lại với p, đủ xa cho cả lướt lẫn thuấn di. */
  private awayFrom(p: Point): Point {
    const { body } = this.me;
    const distance = apart(p, body);
    const [ux, uy] = distance ? [(body.x - p.x) / distance, (body.y - p.y) / distance] : [body.facingLeft ? 1 : -1, 0];
    return { x: body.x + ux * BLINK_RETREAT, y: body.y + uy * BLINK_RETREAT };
  }

  /** Mục tiêu còn đứng trong bán kính range quanh một chỗ, mặc định là quanh người chơi. */
  private within(range: number, from: Point = this.me.body): Target[] {
    return this.prey.filter((t) => apart(t, from) <= range + t.girth);
  }

  /** Như within, nhưng theo vòng tròn nhìn nghiêng vẽ trên đất. */
  private inRing({ x, y }: Point, radius: number): Target[] {
    return this.prey.filter((t) => Math.hypot(t.x - x, (t.y - y) / SQUASH) <= radius + t.girth);
  }

  update(seconds: number): void {
    const { me } = this;
    for (const slot of ['art1', 'art2', 'art3', 'strike', 'blink', 'press'] as const) this.cooldowns[slot] = Math.max(0, this.cooldowns[slot] - seconds);
    this.flames = Math.max(0, this.flames - seconds);
    if (this.decoy && (this.decoy.left -= seconds) <= 0) this.decoy = undefined;
    this.recovery = Math.max(0, this.recovery - seconds);
    this.riposte = Math.max(0, this.riposte - seconds);
    this.quiet += seconds;
    const rank = STAGES.indexOf(me.stage);
    for (const t of this.targets) {
      const { x, y, facingLeft } = me.body;
      const blow = t.update(seconds * this.paceOf(t), { x, y, facingLeft, stealth: me.dead ? 0 : me.stealth, aloft: me.flying, rank, lure: this.lureFor(t) });
      this.batter(t);
      if (blow && !me.dead) this.suffer(blow, t);
      if (t.signs?.length) this.effects.push(...t.signs.splice(0));
    }
    this.lock.update(seconds);
    this.moveBolts(seconds);
    // Ngự pháp bảo bay lên thì nó phải về dưới chân; ngự không thì cứ để nó đánh.
    if (me.dead || (me.flying && !me.soaring)) this.blade = this.gourd = undefined;
    if (me.dead) {
      this.flurry = this.recoil = this.puppet = this.colossus = undefined;
      this.brands.clear();
      this.burdens.clear();
      this.secret.clear();
      this.pouncing = false;
      this.shades.length = 0;
      this.cyclone = this.seal = this.array = this.shell = this.casket = this.painting = this.beam = undefined;
    }
    this.moveBlade(seconds);
    this.moveShades(seconds);
    this.moveCyclone(seconds);
    this.drawIn(seconds);
    this.dropSeal(seconds);
    this.callThunder(seconds);
    this.holdShell(seconds);
    this.guideSwords(seconds);
    this.unrollPainting(seconds);
    this.shine(seconds);
    this.slashOn(seconds);
    this.holdRecoil(seconds);
    this.fadeBrands(seconds);
    for (const [t, burden] of this.burdens) if ((burden.left -= seconds) <= 0 || t.down) this.burdens.delete(t);
    this.movePuppet(seconds);
    this.moveColossus(seconds);
    this.secret.update(seconds);
    this.pets.update(seconds);
    if (this.pouncing && !me.body.dashing) {
      this.pouncing = false;
      this.recovery = 0;
      this.lock.face();
      this.attack(VAULT_POWER);
    }
    if (this.landing === undefined) return;
    // Bước đi, đỡ hay lướt giữa chừng là bỏ nhát chém.
    if (me.dead || !me.body.swinging) {
      this.landing = undefined;
      return;
    }
    this.landing -= seconds;
    if (this.landing > 0) return;
    this.landing = undefined;
    this.cut(this.power);
  }

  /** Lưỡi kiếm chạm tới: trúng một kẻ trước mặt, hoặc tất cả nếu công pháp cho phép. Né xong mà chém trúng thì mạnh thêm một lần. */
  private cut(power: number): void {
    const { me, colossus } = this;
    if (colossus) {
      colossus.swung = 0;
      colossus.blows.push({ wait: COLOSSUS_BEAT, damage: me.attackPower * me.slashShare * power * COLOSSUS_POWER, facingLeft: me.body.facingLeft });
    }
    const ahead = this.inFront();
    if (!ahead.length) return;
    const full = me.attackPower * me.slashShare * power * (this.riposte > 0 ? me.riposte : 1);
    this.riposte = 0;
    for (const t of me.sweeping ? ahead : ahead.slice(0, 1)) {
      this.strike(t, full);
      this.brand(t);
    }
  }

  /** Nhát chém vừa trúng để lại một kiếm ấn; đủ số thì nổ, lan sang kẻ đứng sát. */
  private brand(t: Target): void {
    const most = this.me.brandsToBurst;
    if (!most || !isOpen(t)) return;
    const count = (this.brands.get(t)?.count ?? 0) + 1;
    if (count < most) {
      this.brands.set(t, { count, left: BRAND_SECONDS });
      return;
    }
    this.brands.delete(t);
    this.effects.push({ kind: 'brand-burst', x: t.x, y: t.y - t.height / 2, count });
    for (const near of this.within(BRAND_RANGE, t)) this.strike(near, this.me.attackPower * BRAND_POWER);
  }

  private fadeBrands(seconds: number): void {
    for (const [t, brand] of this.brands) if ((brand.left -= seconds) <= 0 || t.down) this.brands.delete(t);
  }

  /** Chỗ đứng được ngay cạnh người, ưu tiên phía trước mặt. */
  private beside(forward: number): Point {
    const { body } = this.me;
    const spots = [forward, -forward].map((side) => ({ x: body.x + side * 16, y: body.y }));
    return spots.find((p) => body.isOpen(p.x, p.y)) ?? { x: body.x, y: body.y };
  }

  /** Thứ kẻ địch này đang đuổi theo thay cho người: bóng giả thì lừa được tất cả, khôi lỗi chỉ lừa kẻ ở gần nó hơn, và có kẻ vốn nhắm người khác. */
  private lureFor(t: Target): Point | undefined {
    const { puppet } = this;
    if (this.decoy || t.peaceful) return this.decoy;
    const away = puppet ? apart(t, puppet) : Infinity;
    return puppet && away <= PUPPET_LURE + t.girth && away < apart(t, this.me.body) ? puppet : t.quarry;
  }

  /** Kẻ đang giơ đòn về phía khôi lỗi mà hạ đòn xuống thì khôi lỗi trúng một đòn. */
  private batter(t: Target): void {
    const { puppet, menaces } = this;
    if (!puppet) return;
    if (t.down || t.dazed) menaces.delete(t);
    else if (t.threat > 0) {
      if (this.lureFor(t) === puppet) menaces.add(t);
    } else if (menaces.delete(t)) {
      this.effects.push({ kind: 'dust', x: puppet.x, y: puppet.y - HAND });
      puppet.blocks -= t.mighty ? PUPPET_MIGHTY : 1;
    }
  }

  /** Khôi lỗi đi thẳng tới kẻ đang khoá, không thì kẻ gần nhất, và chém theo nhịp; không có ai thì theo bên người. */
  private movePuppet(seconds: number): void {
    const { puppet } = this;
    if (!puppet) return;
    const { body } = this.me;
    puppet.left -= seconds;
    puppet.wait -= seconds;
    puppet.swung += seconds;
    if (puppet.left <= 0 || puppet.blocks <= 0) {
      this.effects.push({ kind: 'burst', x: puppet.x, y: puppet.y - HAND });
      this.puppet = undefined;
      this.menaces.clear();
      return;
    }
    if (apart(puppet, body) > PUPPET_LEASH) Object.assign(puppet, this.beside(body.facingLeft ? -1 : 1));
    const near = this.within(PUPPET_SEEK).filter((t) => !t.peaceful || t === this.lock.target);
    const foe = near.find((t) => t === this.lock.target && !t.ward?.length) ?? near.sort((a, b) => Number(!!a.ward?.length) - Number(!!b.ward?.length) || apart(a, puppet) - apart(b, puppet))[0];
    const reach = foe ? REACH + foe.girth : 0;
    // Đứng khác phía với người, để kẻ địch bị kẹp giữa.
    const side = foe && body.x > foe.x ? -1 : 1;
    const spot = foe ? { x: foe.x + side * (reach - VAULT_MARGIN), y: foe.y } : { x: body.x + (body.facingLeft ? 18 : -18), y: body.y };
    const away = apart(puppet, spot);
    if (away > (foe ? 1 : 6)) {
      const step = Math.min(away, PUPPET_SPEED * seconds);
      const next = { x: puppet.x + ((spot.x - puppet.x) / away) * step, y: puppet.y + ((spot.y - puppet.y) / away) * step };
      if (Math.abs(spot.x - puppet.x) > 1) puppet.facingLeft = spot.x < puppet.x;
      if (body.isOpen(next.x, next.y)) {
        Object.assign(puppet, next);
        puppet.travelled += step;
      }
    }
    if (!foe || puppet.wait > 0 || Math.abs(foe.x - puppet.x) > reach || Math.abs(foe.y - puppet.y) > SWEEP) return;
    puppet.wait = PUPPET_BEAT;
    puppet.swung = 0;
    puppet.facingLeft = foe.x < puppet.x;
    this.effects.push({ kind: 'slash', x: puppet.x, y: puppet.y, left: puppet.facingLeft });
    this.strike(foe, this.me.attackPower * PUPPET_POWER);
  }

  /** Pháp Tướng chém theo từng nhát của người, muộn hơn một nhịp, trúng mọi kẻ trong vùng rộng trước mặt. */
  private moveColossus(seconds: number): void {
    const { colossus } = this;
    if (!colossus) return;
    const { x, y } = this.me.body;
    colossus.left -= seconds;
    colossus.age += seconds;
    colossus.swung += seconds;
    for (const blow of [...colossus.blows]) {
      if ((blow.wait -= seconds) > 0) continue;
      colossus.blows.splice(colossus.blows.indexOf(blow), 1);
      const spot = { x: x + (blow.facingLeft ? -COLOSSUS_AHEAD : COLOSSUS_AHEAD), y };
      this.effects.push({ kind: 'giant-slash', ...spot, left: blow.facingLeft, reach: COLOSSUS_REACH });
      for (const t of this.inRing(spot, COLOSSUS_REACH)) this.strike(t, blow.damage);
    }
    if (colossus.left <= 0 && !colossus.blows.length) this.colossus = undefined;
  }

  /** Liên Trảm: cứ một nhịp một nhát, giữa hai nhát thì áp sát kẻ đang khoá. Người chơi làm việc khác là thôi. */
  private slashOn(seconds: number): void {
    const { flurry, me, lock } = this;
    if (!flurry) return;
    const { body } = me;
    if (me.flying || me.guarding || me.spirit || me.meditating || body.destination || body.dashing || body.lift > 0) {
      this.flurry = undefined;
      return;
    }
    lock.face();
    const step = FLURRY_SPEED * seconds;
    const foe = lock.target;
    if (foe) {
      const gap = Math.max(0, Math.abs(foe.x - body.x) - (REACH + foe.girth) / 2);
      const off = Math.abs(foe.y - body.y) > SWEEP / 2 ? foe.y - body.y : 0;
      body.nudge(Math.sign(foe.x - body.x) * Math.min(step, gap), Math.max(-step, Math.min(step, off)));
    } else body.nudge((body.facingLeft ? -step : step) / 2, 0);
    if ((flurry.wait -= seconds) > 0) return;
    me.swing();
    this.effects.push({ kind: 'slash', x: body.x, y: body.y, left: body.facingLeft });
    this.loose();
    this.cut(FLURRY_POWER);
    flurry.wait += FLURRY_BEAT;
    if (--flurry.left <= 0) this.flurry = undefined;
  }

  /** Phản Chấn: hết giờ thì dội mọi thứ đã tích ra xung quanh. */
  private holdRecoil(seconds: number): void {
    const { recoil, me } = this;
    if (!recoil || (recoil.left -= seconds) > 0) return;
    this.recoil = undefined;
    const { x, y } = me.body;
    this.effects.push({ kind: 'toll', x, y, reach: RECOIL_RANGE });
    const damage = Math.min(me.attackPower * RECOIL_MOST, me.attackPower * RECOIL_BASE + recoil.stored * RECOIL_SHARE);
    for (const t of this.inRing({ x, y }, RECOIL_RANGE)) {
      const away = apart(t, { x, y }) || 1;
      this.strike(t, damage);
      t.shove?.(((t.x - x) / away) * RECOIL_PUSH, ((t.y - y) / away) * RECOIL_PUSH, RECOIL_DAZE);
    }
  }

  /** Người chơi chịu một đòn: đang trên không thì né, có chuông úp thì chuông đỡ, đang đỡ thì nhẹ đi và không trúng độc. */
  private suffer(blow: Blow, from: Target): void {
    const { me } = this;
    const here = { x: me.body.x, y: me.body.y };
    if (me.misty) {
      // Khe nứt hay vũng độc đều lọt qua màn sương.
      if (blow.damage && !blow.seeps) {
        this.effects.push({ kind: 'dodged', ...here });
        from.onLanding?.('dodged', 0);
      }
      return;
    }
    if (blow.warp && me.body.lift < DODGE_LIFT && !me.nirvana && me.warp(blow.warp)) this.effects.push({ kind: 'blink', ...here }, { kind: 'blink', x: me.body.x, y: me.body.y });
    if (blow.warp && !blow.damage) return;
    if (blow.web) this.effects.push({ kind: 'web', x: from.x, y: from.y - from.height * 0.5, dx: here.x - from.x, dy: here.y - me.body.lift - HAND - from.y + from.height * 0.5 });
    if (blow.sky && !blow.dive) this.effects.push({ kind: 'breath', x: from.x, y: from.y - from.height * 0.7, dx: here.x - from.x, dy: here.y - me.body.altitude - HAND - from.y + from.height * 0.7, frost: blow.frost });
    if (me.body.lift + (blow.sky && me.flying ? 0 : me.body.altitude) >= DODGE_LIFT) {
      this.effects.push({ kind: 'dodged', ...here });
      if (me.riposte > 1) this.riposte = RIPOSTE_SECONDS;
      if (me.hasVirtue('swift')) for (const slot of Object.keys(this.cooldowns) as ArtSlot[]) this.cooldowns[slot] = Math.max(0, this.cooldowns[slot] - VIRTUES.swift.seconds);
      from.onLanding?.('dodged', 0);
      return;
    }
    if (this.shell && !blow.seeps) {
      this.shell.blocks--;
      this.shell.rung = 0;
      this.effects.push({ kind: 'chime', ...here });
      from.onLanding?.('guarded', 0);
      if (this.flames) this.strike(from, me.attackPower);
      return;
    }
    const full = blow.damage * this.secret.armour;
    const damage = from.lethal ? full : Math.min(full, me.health - me.maxHealth * SPARED_HEALTH);
    if (damage <= 0) return;
    this.quiet = 0;
    this.pets.sic(from);
    if (this.recoil && !blow.seeps) this.recoil.stored += damage;
    if (me.parrying && !blow.seeps) {
      this.effects.push({ kind: 'parried', ...here });
      from.onLanding?.('guarded', 0);
      from.shove?.(0, 0, PARRY_DAZE);
      if (this.flames) this.strike(from, me.attackPower);
      return;
    }
    if (me.unharmed) {
      if (!blow.seeps) {
        this.effects.push({ kind: 'lotus', ...here });
        from.onLanding?.('guarded', 0);
      }
      return;
    }
    const guarded = me.guarding;
    this.lastFoe = from.name;
    const through = this.secret.absorb(damage);
    if (!through) {
      this.effects.push({ kind: 'frost-nova', x: here.x, y: here.y - HAND, reach: 14 });
      from.onLanding?.('guarded', 0);
      return;
    }
    const amount = me.takeHit(through);
    if (me.unharmed) this.effects.push({ kind: 'defied', ...here });
    this.effects.push({ kind: guarded ? 'blocked' : 'hurt', ...here, amount });
    from.onLanding?.(guarded ? 'guarded' : 'hit', amount);
    if (guarded && !blow.seeps && me.hasVirtue('thorns')) this.strike(from, (through - amount) * VIRTUES.thorns.share);
    if (blow.web && !guarded) me.snare(blow.web);
    if (blow.drag && !guarded) me.drag(from, blow.drag);
    if (blow.venom && !guarded) me.poison(blow.venom);
    if (this.flames && !blow.seeps) this.strike(from, me.attackPower);
  }

  /** Những kẻ ở ngay trước mặt và trong tầm kiếm; kẻ đang khoá đứng đầu, rồi tới kẻ gần nhất. */
  private inFront(): Target[] {
    const { body } = this.me;
    const ahead = (t: Target) => (body.facingLeft ? body.x - t.x : t.x - body.x);
    return this.prey
      .filter((t) => ahead(t) >= -OVERLAP - t.girth && ahead(t) <= REACH + t.girth && Math.abs(t.y - body.y) <= SWEEP)
      .sort((a, b) => Number(b === this.lock.target) - Number(a === this.lock.target) || apart(a, body) - apart(b, body));
  }

  /** Mọi sát thương người chơi gây ra đều qua đây, nên tương khắc ngũ hành chỉ tính ở một chỗ này. */
  private strike(target: Target, damage: number): number {
    const keen = overcomes(this.me.strikeElement, target.element);
    const weak = this.me.hasVirtue('execute') && target.health < target.maxHealth * VIRTUES.execute.below;
    const full = damage * (keen ? 1 + OVERCOME : 1) * (weak ? 1 + VIRTUES.execute.more : 1);
    const standing = !target.down;
    const amount = target.hurt(full);
    this.quiet = 0;
    this.pets.sic(target);
    if (standing && target.down && target.lethal && !target.phantom) this.reward();
    if (amount) this.effects.push({ kind: 'hit', x: target.x, y: target.y, amount, dulled: amount < full, keen });
    // Gỗ đá và ảo ảnh thì không có máu mà hút.
    if (this.me.leech && !this.me.dead && target.lethal && !target.phantom && this.me.heal(amount * this.me.leech) > 0) this.effects.push({ kind: 'leech', x: target.x, y: target.y - target.height / 2 });
    return amount;
  }

  /** Vừa hạ được một kẻ: Bích Thiềm Bội trả lại khí huyết và linh lực. */
  private reward(): void {
    const { me } = this;
    if (me.dead || !me.hasVirtue('siphon')) return;
    me.heal(me.maxHealth * VIRTUES.siphon.share);
    me.mana = Math.min(me.maxMana, me.mana + me.maxMana * VIRTUES.siphon.share);
    this.effects.push({ kind: 'leech', x: me.body.x, y: me.body.y - HAND });
  }

  /** Phi kiếm bay ra hết tầm rồi quay về tay; mỗi lượt trúng mỗi mục tiêu một lần. */
  private moveBlade(seconds: number): void {
    const { blade } = this;
    if (!blade) return;
    const { hand } = this;
    // Chia nhỏ quãng bay như Hoả Đạn.
    const steps = Math.ceil((BLADE_SPEED * seconds) / 4);
    const step = (BLADE_SPEED * seconds) / steps;
    for (let i = 0; i < steps; i++) {
      if (blade.left <= 0) {
        const away = apart(hand, blade);
        if (away <= step) {
          this.blade = undefined;
          return;
        }
        blade.dx = (hand.x - blade.x) / away;
        blade.dy = (hand.y - blade.y) / away;
      } else if ((blade.left -= step) <= 0) blade.struck.clear();
      blade.x += blade.dx * step;
      blade.y += blade.dy * step;
      for (const t of this.prey) {
        if (blade.struck.has(t) || apart(blade, { x: t.x, y: t.y - t.height / 2 }) > BLADE_RADIUS + t.girth) continue;
        blade.struck.add(t);
        this.strike(t, blade.damage);
      }
    }
  }

  /** Bóng kiếm lượn về phía con mồi; con mồi gục rồi thì tìm con khác gần đó, không có thì bay thẳng. */
  private moveShades(seconds: number): void {
    for (const s of [...this.shades]) {
      if (s.prey?.down) s.prey = this.within(SHADE_SEEK / 2, s).sort((a, b) => apart(a, s) - apart(b, s))[0];
      const steps = Math.ceil((SHADE_SPEED * seconds) / 4);
      const step = (SHADE_SPEED * seconds) / steps;
      const { prey } = s;
      let hit = false;
      for (let i = 0; i < steps && !hit; i++) {
        if (prey) {
          const heading = Math.atan2(s.dy, s.dx);
          const turn = Math.atan2(prey.y - prey.height / 2 - s.y, prey.x - s.x) - heading;
          const most = (SHADE_TURN * seconds) / steps;
          const angle = heading + Math.max(-most, Math.min(most, Math.atan2(Math.sin(turn), Math.cos(turn))));
          s.dx = Math.cos(angle);
          s.dy = Math.sin(angle);
        }
        s.x += s.dx * step;
        s.y += s.dy * step;
        hit = prey !== undefined && !prey.hidden && apart(s, { x: prey.x, y: prey.y - prey.height / 2 }) <= BLADE_RADIUS + prey.girth;
      }
      s.left -= SHADE_SPEED * seconds;
      if (hit) this.strike(prey!, s.damage);
      if (hit || s.left <= 0) this.shades.splice(this.shades.indexOf(s), 1);
    }
  }

  /** Cơn lốc chạy thẳng, thứ gì lọt vào thì bị cuốn theo. */
  private moveCyclone(seconds: number): void {
    const { cyclone } = this;
    if (!cyclone) return;
    const beats = Math.ceil(cyclone.left / CYCLONE_BEAT);
    cyclone.left -= seconds;
    cyclone.x += cyclone.dx * CYCLONE_SPEED * seconds;
    cyclone.y += cyclone.dy * CYCLONE_SPEED * seconds;
    this.haul(cyclone, CYCLONE_RANGE, CYCLONE_PULL * seconds, Math.ceil(Math.max(0, cyclone.left) / CYCLONE_BEAT) < beats ? cyclone.damage : 0);
    if (cyclone.left <= 0) this.cyclone = undefined;
  }

  /** Kéo mọi thứ trong tầm về phía tâm; damage khác 0 thì gây sát thương luôn. Trả về những thứ bị kéo. */
  private haul(centre: Point, range: number, length: number, damage: number): Target[] {
    const caught = this.within(range, centre);
    for (const t of caught) {
      const away = apart(centre, t);
      const pull = Math.min(length, Math.max(0, away - 8)) / (away || 1);
      t.shove?.((centre.x - t.x) * pull, (centre.y - t.y) * pull, 0.2);
      if (damage) this.strike(t, damage);
    }
    return caught;
  }

  /** Hồ lô kéo mọi thứ ở gần về miệng, cứ một nhịp lại bào một ít khí huyết. */
  private drawIn(seconds: number): void {
    const { gourd } = this;
    if (!gourd) return;
    const beats = Math.ceil(gourd.left / GOURD_BEAT);
    gourd.left -= seconds;
    const beat = Math.ceil(Math.max(0, gourd.left) / GOURD_BEAT) < beats;
    for (const t of this.haul(gourd, gourd.range, GOURD_PULL * seconds, beat ? gourd.damage : 0)) {
      if (t.down || t.mighty || !t.lethal || t.health >= t.maxHealth * gourd.swallow || apart(gourd, t) > SWALLOW_MOUTH) continue;
      this.effects.push({ kind: 'note', x: t.x, y: t.y, text: 'Thu!' });
      t.hurt(t.health);
    }
    if (gourd.left <= 0) this.gourd = undefined;
  }

  /** Ấn rơi xuống, đè mọi thứ trong vòng; Sơn Băng thì nhấc lên nện tiếp, nhích theo kẻ đang khoá. */
  private dropSeal(seconds: number): void {
    const { seal } = this;
    if (!seal) return;
    const prey = this.lock.target;
    if (seal.slams && seal.landed && prey && isOpen(prey)) {
      const away = apart(prey, seal);
      const step = Math.min(away, LANDSLIDE_CHASE * seconds) / (away || 1);
      seal.x += (prey.x - seal.x) * step;
      seal.y += (prey.y - seal.y) * step;
    }
    seal.left -= seconds;
    if (seal.left > 0) return;
    if (!seal.slams) {
      this.seal = undefined;
      return;
    }
    seal.landed = true;
    this.effects.push({ kind: 'quake', x: seal.x, y: seal.y, reach: seal.radius * 1.5 });
    for (const t of this.inRing(seal, seal.radius)) {
      this.strike(t, seal.damage);
      t.shove?.(0, 0, seal.daze);
    }
    seal.left += --seal.slams ? SEAL_GAP : SEAL_REST;
  }

  /** Mỗi nhịp sét đánh kẻ đang khoá trước, rồi tới kẻ gần tâm trận; kẻ được trận che thì để sau cùng vì đánh không ăn thua. */
  private callThunder(seconds: number): void {
    const { array } = this;
    if (!array) return;
    array.age += seconds;
    array.wait -= seconds;
    if (array.wait > 0) return;
    if (!array.beats) {
      this.array = undefined;
      return;
    }
    const order = (t: Target) => (t.ward?.length ? 2 : t === this.lock.target ? 0 : 1);
    for (const t of this.inRing(array, array.radius).sort((a, b) => order(a) - order(b) || apart(a, array) - apart(b, array)).slice(0, array.bolts)) {
      this.effects.push({ kind: 'lightning', x: t.x, y: t.y });
      this.strike(t, array.damage);
    }
    array.wait += --array.beats ? 1 : ARRAY_CLOSING;
  }

  /** Chuông đi theo người, bản mệnh thì mỗi giây ngân một vòng sóng; đỡ đủ đòn hay hết giờ thì vỡ. */
  private holdShell(seconds: number): void {
    const { shell } = this;
    if (!shell) return;
    const { x, y } = this.me.body;
    const tolls = Math.floor(shell.age);
    shell.age += seconds;
    shell.rung += seconds;
    shell.left -= seconds;
    if (shell.blocks > 0 && shell.left > 0) {
      if (!shell.wave || Math.floor(shell.age) === tolls) return;
      this.effects.push({ kind: 'toll', x, y, reach: SHELL_REACH });
      for (const t of this.inRing({ x, y }, SHELL_REACH)) this.strike(t, shell.wave);
      return;
    }
    this.shell = undefined;
    this.effects.push({ kind: 'shatter', x, y });
    for (const t of this.inRing({ x, y }, SHELL_REACH)) {
      const away = apart(t, { x, y }) || 1;
      this.strike(t, shell.burst);
      t.shove?.(((t.x - x) / away) * SHELL_PUSH, ((t.y - y) / away) * SHELL_PUSH, SHELL_DAZE);
    }
  }

  /** Phóng một thanh kiếm sao vào kẻ đang khoá, không thì kẻ gần nhất. Không có ai trong tầm thì giữ kiếm lại. */
  private loose(): boolean {
    const { casket, me } = this;
    if (!casket || casket.age < CASKET_OPENING || casket.fading !== undefined || casket.shots.length >= casket.count) return false;
    const near = this.within(SWORD_SEEK);
    const prey = near.find((t) => t === this.lock.target) ?? near.sort((a, b) => Number(!!a.ward?.length) - Number(!!b.ward?.length) || apart(a, me.body) - apart(b, me.body))[0];
    if (!prey) return false;
    casket.shots.push({ from: { x: me.body.x, y: me.body.y - me.body.altitude }, since: casket.age, prey, age: 0 });
    return true;
  }

  /** Kiếm sao: từng thanh bay trúng, đủ cả thì hợp lại giáng xuống chỗ kẻ trúng sau cùng. */
  private guideSwords(seconds: number): void {
    const { casket } = this;
    if (!casket) return;
    casket.age += seconds;
    for (const shot of casket.shots) {
      const flying = shot.age < SWORD_FLIGHT;
      shot.age += seconds;
      if (!flying || shot.age < SWORD_FLIGHT) continue;
      casket.mark = { x: shot.prey.x, y: shot.prey.y };
      if (isOpen(shot.prey)) this.strike(shot.prey, casket.damage);
    }
    if (casket.fading !== undefined) {
      casket.fading += seconds;
      if (casket.fading >= CASKET_FADE) this.casket = undefined;
      return;
    }
    if (casket.merging === undefined) {
      const last = casket.shots.at(-1);
      if (casket.shots.length === casket.count && last!.age >= SWORD_FLIGHT) casket.merging = 0;
      else if (casket.age >= CASKET_SECONDS && !(last && last.age < SWORD_FLIGHT)) casket.fading = 0;
      else if (this.me.flying && (casket.wait -= seconds) <= 0 && this.loose()) casket.wait = SWORD_GAP;
      return;
    }
    const falling = casket.merging < STAR_FALL;
    casket.merging += seconds;
    const { prey } = casket.shots.at(-1)!;
    if (falling && isOpen(prey)) casket.mark = { x: prey.x, y: prey.y };
    if (falling && casket.merging >= STAR_FALL) for (const t of this.inRing(casket.mark, casket.radius)) this.strike(t, casket.finale);
    if (casket.merging >= STAR_FALL + STAR_REST) this.casket = undefined;
  }

  /** Đang bị vẽ vào trong tranh: đi chậm, ra đòn chậm. */
  isInked(t: Point): boolean {
    const { painting } = this;
    return painting !== undefined && painting.age >= PAINTING_OPENING && painting.age < painting.sealed && Math.abs(t.x - painting.x) <= painting.halfWidth && Math.abs(t.y - painting.y) <= painting.halfHeight;
  }

  /** Thời gian của t trôi nhanh chậm thế nào: trong tranh hay dưới uy áp thì chậm, dính cả hai thì lấy cái nặng hơn. */
  private paceOf(t: Target): number {
    if (t.down) return 1;
    const inked = t.peaceful || !this.isInked(t) ? 1 : t.mighty ? PAINTING_PACE_MIGHTY : PAINTING_PACE;
    return Math.min(inked, this.burdens.get(t)?.pace ?? 1);
  }

  /** Kẻ đang khoá ở trong tranh mà chưa vừa tầm kiếm thì hiện ra ngay cạnh nó. */
  private flit(): void {
    const { painting, lock, me } = this;
    const prey = lock.target;
    if (!painting || !prey || !this.isInked(prey) || lock.inReach() || me.flying || me.spirit || apart(prey, me.body) > FLIT_RANGE) return;
    const from = { x: me.body.x, y: me.body.y };
    const side = from.x < prey.x ? -1 : 1;
    const beside = REACH + prey.girth - 8;
    if (!me.warp({ x: prey.x + side * beside, y: prey.y }) && !me.warp({ x: prey.x - side * beside, y: prey.y })) return;
    painting.flits.push({ from, to: { x: me.body.x, y: me.body.y }, age: 0 });
  }

  /** Tranh trải ra, rồng cắn từng nhịp, cuối cùng triện son đóng xuống. */
  private unrollPainting(seconds: number): void {
    const { painting } = this;
    if (!painting) return;
    const before = painting.age;
    painting.age += seconds;
    for (const mark of [...painting.bites, ...painting.flits]) mark.age += seconds;
    painting.bites = painting.bites.filter((b) => b.age < INK_SECONDS);
    painting.flits = painting.flits.filter((f) => f.age < INK_SECONDS);
    const drawn = () => this.prey.filter((t) => Math.abs(t.x - painting.x) <= painting.halfWidth && Math.abs(t.y - painting.y) <= painting.halfHeight);
    if (painting.age < painting.sealed) {
      painting.wait -= seconds;
      if (painting.wait > 0) return;
      painting.wait += BITE_BEAT;
      for (const t of drawn()) {
        painting.bites.push({ x: t.x, y: t.y - t.height * 0.4, age: 0 });
        this.strike(t, painting.bite);
      }
      return;
    }
    if (before < painting.sealed) {
      for (const t of drawn()) {
        this.strike(t, painting.stamp);
        t.shove?.(0, 0, STAMP_DAZE);
      }
    }
    if (painting.age >= painting.sealed + PAINTING_REST) this.painting = undefined;
  }

  /** Chỗ chùm sáng rọi tới được, nếu người chơi chỉ vào to. */
  private reachable({ stand, reach }: Moonbeam, to: Point): Point {
    const share = Math.min(1, reach / (apart(to, stand) || 1));
    return { x: stand.x + (to.x - stand.x) * share, y: stand.y + (to.y - stand.y) * share };
  }

  /** Gương treo ở đâu. */
  get mirror(): Point {
    const { x, y, altitude } = this.me.body;
    return { x, y: y - MIRROR_LIFT - altitude };
  }

  /** Chùm sáng dời theo con trỏ và rọi trúng mọi thứ trên đường; người động đậy là tắt. */
  private shine(seconds: number): void {
    const { beam, me } = this;
    if (!beam) return;
    const { body } = me;
    beam.age += seconds;
    if (beam.closing !== undefined) {
      beam.closing += seconds;
      if (beam.closing >= BEAM_CLOSING) this.beam = undefined;
      return;
    }
    if (body.destination || body.dashing || (body.lift > 0 && beam.age > BEAM_OPENING) || body.swinging > 0 || body.sitting || body.lying || me.guarding || me.flying !== beam.aloft || apart(body, beam.stand) > BEAM_STEADY) {
      beam.closing = 0;
      // Bị ép phải né thì không mất trắng: phần chưa chiếu trừ bớt vào lúc chờ hồi.
      this.cooldowns.strike *= 1 - BEAM_RETURN * (beam.beats / beam.most);
      return;
    }
    const prey = this.lock.target;
    const goal = this.reachable(beam, this.aim ?? (prey ? { x: prey.x, y: prey.y - prey.height * 0.3 } : beam));
    const away = apart(goal, beam);
    const step = Math.min(1, seconds * 10, (BEAM_SPEED * seconds) / (away || 1));
    beam.x += (goal.x - beam.x) * step;
    beam.y += (goal.y - beam.y) * step;
    if (Math.abs(beam.x - body.x) > 2) body.facingLeft = beam.x < body.x;
    if (beam.age < BEAM_OPENING) return;
    beam.wait -= seconds;
    if (beam.wait > 0) return;
    beam.wait += BEAM_BEAT;
    const { mirror } = this;
    const [dx, dy] = [beam.x - mirror.x, beam.y - mirror.y];
    /** Điểm này cách chùm sáng bao xa. */
    const off = (x: number, y: number) => {
      const along = Math.max(0, Math.min(1, ((x - mirror.x) * dx + (y - mirror.y) * dy) / (dx * dx + dy * dy || 1)));
      return Math.hypot(x - mirror.x - dx * along, y - mirror.y - dy * along);
    };
    for (const t of this.prey) {
      if (![0, 0.5, 1].some((share) => off(t.x, t.y - t.height * share) <= beam.width + t.girth * 0.5)) continue;
      if (t.phantom) this.effects.push({ kind: 'note', x: t.x, y: t.y, text: 'Ảo ảnh tan' });
      this.strike(t, beam.damage);
    }
    if (!--beam.beats) beam.closing = 0;
  }

  /** Cầu lửa trúng thứ đầu tiên chạm phải, bay hết tầm thì tắt. */
  private moveBolts(seconds: number): void {
    for (const b of [...this.bolts]) {
      const distance = Math.min(b.left, BOLT_SPEED * seconds);
      // Chia nhỏ quãng bay để không nhảy qua mục tiêu khi khung hình chậm.
      const steps = Math.ceil(distance / 4);
      let hit: Target | undefined;
      for (let i = 0; i < steps && !hit; i++) {
        b.x += (b.dx * distance) / steps;
        b.y += (b.dy * distance) / steps;
        hit = this.prey.find((t) => apart(b, { x: t.x, y: t.y - t.height / 2 }) <= BOLT_RADIUS + t.girth);
      }
      b.left -= distance;
      if (!hit && b.left > 0) continue;
      this.bolts.splice(this.bolts.indexOf(b), 1);
      this.effects.push({ kind: 'burst', x: b.x, y: b.y });
      if (hit) this.strike(hit, b.damage);
    }
  }
}
