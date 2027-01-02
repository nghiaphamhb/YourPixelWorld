/**
 * Một con yêu thú: lảng vảng quanh tổ, thấy người thì đuổi, ra đòn có báo trước, bỏ cuộc thì về tổ.
 * Cách đánh riêng của từng loài khai báo ở `manner` trong `species.ts`, xử lý trong `hunt` và `release`.
 */
import type { ElementId } from './beastSouls.ts';
import type { Blow, Effect, Foe, Landing, Omen, Target } from './combat.ts';
import { stageById, STAGES } from './cultivation.ts';
import type { Point } from './navigator.ts';
import { CHIEF, type Species } from './species.ts';
import { hash2 } from '../world/noise.ts';

type Mood = 'roam' | 'chase' | 'windup' | 'dash' | 'flee' | 'return';
/** Đòn đang lấy đà. */
type Move = 'strike' | 'charge' | 'web' | 'erupt' | 'dive' | 'flash';

/** Đuổi xa tổ quá chừng này thì thôi. */
const LEASH = 420;
/** Người ra xa quá mấy lần tầm nhìn thì mất dấu. */
const LOSE_FACTOR = 2;
const ROAM_RADIUS = 60;
const ROAM_PACE = 0.35;
const FLEE_SECONDS = 5;
const FLEE_HEALTH = 0.25;
/** Lúc chạy trốn thì đã bị thương nên chậm hơn người. */
const FLEE_PACE = 0.72;
const RETURN_SECONDS = 12;
const RETURN_HEALING = 0.15;
/** Lệch hàng dọc không quá chừng này thì mới ra đòn, để người chơi cũng với tới nó. */
const LEVEL = 6;
/** Đòn vẫn trúng nếu người chỉ lùi thêm chừng này. */
const LUNGE = 6;
const ALARM_SECONDS = 0.9;
/** Còn hiện dáng ra đòn bao lâu sau khi đòn tới. */
const FOLLOW_THROUGH = 0.28;
/** Đòn nhắm theo người tới khi chỉ còn chừng này giây thì chốt hướng. */
const AIM_LOCK = 0.35;
const CHARGE_SPEED = 270;
const DIVE_SPEED = 360;
/** Lao sượt qua người trong chừng này thì vẫn trúng. */
const BRUSH = 4;
/** Lượn quanh người ở khoảng cách này lúc chờ tới lượt. */
const SWARM_ORBIT = 58;
const DIVE_ORBIT = 92;
/** Chạy ngầm dưới đất nhanh hơn, và không quá chừng này giây. */
const BURROW_PACE = 1.7;
const BURROW_SECONDS = 4;
/** Người ở gần hơn chừng này thì không chớp, cứ đánh thẳng. */
const FLASH_FROM = 60;
/** Nhát thứ hai tới nhanh hơn nhát đầu. */
const SECOND_WINDUP = 0.42;
const MIRAGE_RING = 74;
/** Ảo ảnh bị quét tan thì con thật choáng chừng này. */
const EXPOSED_DAZE = 1.6;
/** Yêu thú kém hơn một cảnh giới bị sóng thần thức quét trúng thì choáng chừng này giây. */
const SCANNED_DAZE = 1;
/** Đang nhắm người khác mà bị người chơi đánh thì quay sang người chơi chừng này giây. */
const PROVOKED = 4;
/** Hết chuyện thì bỏ chạy tản ra chừng này giây. */
const SCATTER_SECONDS = 14;
/** Đầu đàn mạnh hơn đồng loại chừng này bậc. */
export const CHIEF_RANKS = 3;

const apart = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

/** Một cú lao đang chạy: còn bao xa, theo hướng nào, đã chạm ai chưa. */
interface Dash {
  dx: number;
  dy: number;
  left: number;
  struck: boolean;
  /** Người chơi có thật sự chịu đòn không, kể cả khi đỡ. */
  landed: boolean;
}

export class Beast implements Target {
  readonly species: Species;
  /** Mã của tổ, để nhớ con nào đã bị hạ. */
  readonly key: string;
  readonly chief: boolean;
  readonly lethal = true;
  x: number;
  y: number;
  health: number;
  facingLeft = false;
  moving = false;
  travelled = 0;
  /** Số giây còn hiện dấu vừa phát hiện ra người. */
  alarm = 0;
  /** Số giây còn bị trói chân. */
  bound = 0;
  /** Số giây còn choáng vì bị xô, bị hút hay húc hụt: không đi, không đánh được. */
  dazed = 0;
  /** Số giây đã nằm xuống. */
  fallen = 0;
  /** Đang chui dưới đất: không đánh trúng được. */
  hidden = false;
  /** Số giây còn giữ dáng ra đòn. */
  striking = 0;
  /** Những gì vừa xảy ra cần vẽ; Combat lấy đi. */
  signs: Effect[] = [];
  /** Ảo ảnh của nó đang ở ngoài. */
  images: Beast[] = [];
  /** Con thật, nếu đây chỉ là ảo ảnh. */
  readonly master: Beast | undefined;

  /** Người nó bị dụ tới để hại, không phải người chơi. */
  victim: Point | undefined;
  private provoked = 0;
  private mood: Mood = 'roam';
  private move: Move = 'strike';
  /** Số giây còn lại của việc đang làm, và cả quãng lấy đà dài bao nhiêu. */
  private timer = 0;
  private span = 1;
  private rest = 0;
  /** Bao lâu nữa mới dùng lại được cách đánh riêng. */
  private knack = 0;
  /** Số giây còn đậu lại sau khi bổ nhào. */
  private perched = 0;
  /** Còn mấy nhát nữa trong chuỗi. */
  private combo = 0;
  /** Đang vòng sang bên kia người. */
  private crossing = false;
  private dash: Dash | undefined;
  /** Chỗ đòn sẽ giáng xuống. */
  private mark: Point = { x: 0, y: 0 };
  private turns = 0;
  private hasFled = false;
  private goal: Point;
  private readonly lair: Point;
  /** Đi đôi thì mỗi con giữ một bên: -1 là bên trái người, 1 là bên phải, 0 là bên nào gần. */
  private readonly side: number;
  private readonly canStand: (x: number, y: number) => boolean;

  constructor(species: Species, key: string, lair: Point, side: number, canStand: (x: number, y: number) => boolean, chief = false, master?: Beast) {
    this.species = species;
    this.key = key;
    this.lair = lair;
    this.side = side;
    this.canStand = canStand;
    this.chief = chief;
    this.master = master;
    this.x = lair.x;
    this.y = lair.y;
    this.goal = lair;
    this.health = this.maxHealth;
  }

  get rank(): number {
    return STAGES.indexOf(stageById(this.species.stage)) + (this.chief ? CHIEF_RANKS : 0);
  }

  get element(): ElementId | undefined {
    return this.species.soul?.element;
  }

  get name(): string {
    const { name, epithet } = this.species;
    return epithet ? `${name} ${epithet}` : this.chief ? `${name} đầu đàn` : name;
  }

  get maxHealth(): number {
    return this.species.health * (this.chief ? CHIEF.health : 1);
  }

  get girth(): number {
    return this.species.girth * this.size;
  }

  get height(): number {
    return this.species.height * this.size;
  }

  get down(): boolean {
    return this.health <= 0;
  }

  get phantom(): boolean {
    return this.master !== undefined;
  }

  /** Phần thời gian báo trước còn lại, từ 1 về 0; 0 là không ra đòn. */
  get threat(): number {
    return this.mood === 'windup' ? this.timer / this.span : 0;
  }

  /** Đang bám theo hoặc đánh người. */
  get hostile(): boolean {
    return !this.down && (this.mood === 'chase' || this.mood === 'windup' || this.mood === 'dash');
  }

  /** Không để ý tới ai: đang lảng vảng, hoặc đã về tới tổ. */
  get idle(): boolean {
    return !this.down && this.mood === 'roam';
  }

  get quarry(): Point | undefined {
    return this.provoked > 0 ? undefined : this.victim;
  }

  /** Đang lao tới. */
  get rushing(): boolean {
    return this.dash !== undefined;
  }

  /** Giữ dáng ra đòn, để vẽ. */
  get lunging(): boolean {
    return this.dash !== undefined || this.striking > 0 || (this.isShelled && this.isOpen);
  }

  /** Chim đang đậu dưới đất. */
  get settled(): boolean {
    return this.perched > 0 && !this.down;
  }

  /** Chỗ đòn sắp giáng xuống, vẽ trên mặt đất; đòn đánh thẳng vào người thì không có. */
  get omen(): Omen | undefined {
    if (this.mood !== 'windup') return undefined;
    const { manner } = this.species;
    const { x, y } = this.mark;
    if (this.move === 'charge') return { kind: 'lane', x: this.x, y: this.y, dx: x - this.x, dy: y - this.y, width: this.girth + BRUSH };
    if ((this.move === 'erupt' || this.move === 'dive') && (manner?.kind === 'burrow' || manner?.kind === 'dive')) return { kind: 'ring', x, y, radius: manner.radius * this.size };
    return undefined;
  }

  private get size(): number {
    return this.chief ? CHIEF.size : 1;
  }

  private get reach(): number {
    return this.species.reach * this.size;
  }

  private get isShelled(): boolean {
    return this.species.manner?.kind === 'shell';
  }

  /** Mai đang hở: vừa ra đòn xong, đang choáng, hoặc chưa kịp thu mình. */
  private get isOpen(): boolean {
    return this.rest > 0 || this.dazed > 0;
  }

  /** Số cố định từ 0 tới 1 của riêng con này. */
  private whim(salt: number): number {
    return hash2(Math.floor(this.lair.x) + this.key.length * 7 + this.key.charCodeAt(this.key.length - 1), Math.floor(this.lair.y), salt);
  }

  /** Trả về sát thương thật sự phải chịu. */
  hurt(amount: number): number {
    if (this.down || this.hidden) return 0;
    if (this.master) {
      this.vanish();
      return 0;
    }
    const { manner } = this.species;
    const dealt = manner?.kind === 'shell' && !this.isOpen ? amount * manner.share : amount;
    this.health = Math.max(0, this.health - dealt);
    this.provoked = PROVOKED;
    if (this.down) {
      this.calm('roam');
      this.moving = false;
      return dealt;
    }
    if (this.species.timid && !this.hasFled && this.health < this.maxHealth * FLEE_HEALTH) {
      this.hasFled = true;
      this.calm('flee', FLEE_SECONDS);
    } else if (this.mood === 'roam' || this.mood === 'return') {
      this.startChase();
    }
    return dealt;
  }

  bind(seconds: number): void {
    this.bound = Math.max(this.bound, seconds);
  }

  shove(dx: number, dy: number, daze: number): void {
    if (this.down) return;
    this.dazed = Math.max(this.dazed, daze);
    this.dash = undefined;
    if (this.mood === 'windup' || this.mood === 'dash') this.mood = 'chase';
    const steps = Math.ceil(Math.hypot(dx, dy) / 3);
    for (let i = 0; i < steps; i++) if (!this.slide(dx / steps, dy / steps)) return;
  }

  /** Sóng thần thức quét trúng: ảo ảnh tan và con thật choáng, đang chui dưới đất thì phải trồi lên, kém hẳn người quét thì choáng. */
  exposed(stun: boolean): void {
    if (this.down) return;
    if (this.master) {
      this.master.dazed = Math.max(this.master.dazed, EXPOSED_DAZE);
      this.vanish();
      return;
    }
    if (this.hidden) {
      this.hidden = false;
      this.mood = 'chase';
      this.rest = this.species.rest;
      if (this.species.manner?.kind === 'burrow') this.knack = this.species.manner.every;
      this.signs.push({ kind: 'dust', x: this.x, y: this.y });
    }
    if (stun) this.shove(0, 0, SCANNED_DAZE);
  }

  /** Combat báo lại đòn vừa rồi thế nào: trúng, bị đỡ, hay bị né. */
  onLanding(landing: Landing, amount: number): void {
    if (this.dash) this.dash.landed = landing !== 'dodged';
    const { manner } = this.species;
    if (manner?.kind === 'swarm' && landing === 'hit') this.health = Math.min(this.maxHealth, this.health + amount * manner.drain);
  }

  update(seconds: number, foe: Foe): Blow | undefined {
    this.moving = false;
    if (this.down) {
      this.fallen += seconds;
      this.images = [];
      return undefined;
    }
    this.alarm = Math.max(0, this.alarm - seconds);
    this.bound = Math.max(0, this.bound - seconds);
    this.provoked = Math.max(0, this.provoked - seconds);
    this.striking = Math.max(0, this.striking - seconds);
    this.images = this.images.filter((image) => !image.down);
    if (this.master) {
      this.health = this.master.health;
    }
    if (this.dazed > 0) {
      this.dazed = Math.max(0, this.dazed - seconds);
      return undefined;
    }
    this.rest = Math.max(0, this.rest - seconds);
    this.knack = Math.max(0, this.knack - seconds);
    this.perched = Math.max(0, this.perched - seconds);
    const { species } = this;
    const prey: Point = foe.lure ?? foe;
    const distance = apart(this, prey);
    const stealth = foe.lure ? 1 : foe.aloft && !species.sky ? 0 : foe.stealth;

    switch (this.mood) {
      case 'roam':
        if (distance <= species.sight * stealth) this.startChase();
        else this.roam(seconds);
        return undefined;
      case 'chase':
        if (distance > species.sight * LOSE_FACTOR * stealth || apart(this, this.lair) > LEASH) this.giveUp();
        else this.hunt(prey, foe, distance, seconds);
        return undefined;
      case 'windup':
        // Con mồi vừa giả chết thì thôi không đánh nữa.
        if (!stealth) {
          this.giveUp();
          return undefined;
        }
        this.timer -= seconds;
        if (this.timer > AIM_LOCK) this.aim(prey);
        return this.timer > 0 ? undefined : this.release(foe, prey, distance);
      case 'dash':
        return this.rush(foe, seconds);
      case 'flee':
        this.timer -= seconds;
        if (this.timer <= 0) this.giveUp();
        else {
          const away = distance || 1;
          this.stepTo({ x: this.x + ((this.x - foe.x) / away) * 50, y: this.y + ((this.y - foe.y) / away) * 50 }, species.speed * FLEE_PACE * seconds);
        }
        return undefined;
      case 'return':
        this.timer -= seconds;
        this.health = Math.min(this.maxHealth, this.health + this.maxHealth * RETURN_HEALING * seconds);
        this.stepTo(this.lair, species.speed * 0.8 * seconds);
        if (this.timer <= 0 || apart(this, this.lair) < 20) {
          this.calm('roam');
          this.hasFled = false;
        }
        return undefined;
    }
  }

  /** Bị đánh động ngay trong tổ thì đuổi luôn, không cần nhìn thấy người. */
  rouse(): void {
    if (!this.down) this.startChase();
  }

  /** Hết thứ để nhắm: bỏ chạy tản ra, không đánh ai nữa. */
  scatter(): void {
    this.victim = undefined;
    if (this.down) return;
    this.hasFled = true;
    this.calm('flee', SCATTER_SECONDS);
  }

  private startChase(): void {
    this.calm('chase');
    this.alarm = ALARM_SECONDS;
    // Cả đàn không lao vào cùng lúc.
    if (this.species.manner?.kind === 'swarm') this.rest = this.whim(54) * this.species.rest;
  }

  private giveUp(): void {
    this.calm('return', RETURN_SECONDS);
  }

  /** Chuyển sang việc khác, bỏ dở đòn đang ra. */
  private calm(mood: Mood, timer = 0): void {
    this.mood = mood;
    this.timer = timer;
    this.dash = undefined;
    this.combo = 0;
    this.hidden = false;
    if (mood !== 'chase') this.images = [];
  }

  /** Ảo ảnh tan đi. */
  private vanish(): void {
    this.health = 0;
    this.signs.push({ kind: 'dust', x: this.x, y: this.y });
    this.master?.signs.push(...this.signs);
    this.signs = [];
  }

  /** Lấy đà cho một đòn. */
  private prepare(move: Move, prey: Point, seconds = this.species.windup): void {
    this.mood = 'windup';
    this.move = move;
    this.timer = this.span = seconds;
    this.aim(prey);
  }

  /** Đòn giáng xuống một chỗ thì ngắm theo người cho tới khi chốt. */
  private aim(prey: Point): void {
    const { manner } = this.species;
    if (this.move === 'erupt') this.mark = { x: this.x, y: this.y };
    else if (this.move === 'charge' && manner?.kind === 'charge') {
      const away = apart(this, prey) || 1;
      this.mark = { x: this.x + ((prey.x - this.x) / away) * manner.length, y: this.y + ((prey.y - this.y) / away) * manner.length };
    } else this.mark = { x: prey.x, y: prey.y };
    if (this.move !== 'erupt') this.facingLeft = prey.x < this.x;
  }

  /** Đang đuổi: dùng cách đánh riêng nếu được, không thì lại gần rồi ra đòn. */
  private hunt(prey: Point, foe: Foe, distance: number, seconds: number): void {
    const { manner, speed } = this.species;
    const ready = !this.bound && !this.rest;
    switch (manner?.kind) {
      case 'charge':
        if (ready && distance <= this.reach) return this.prepare('charge', prey);
        // Nghỉ thì đứng thở; xa quá thì chạy lại.
        if (distance > this.reach * 0.7) this.stepTo(prey, speed * seconds);
        this.facingLeft = prey.x < this.x;
        return;
      case 'web':
        if (ready && !this.knack && distance > this.reach && distance <= manner.range) return this.prepare('web', prey);
        break;
      case 'shell':
        // Càng còn cắm dưới đất.
        if (this.rest) return;
        break;
      case 'swarm':
        if (this.rest) return this.circle(prey, SWARM_ORBIT * (0.8 + this.whim(56) * 0.5), seconds);
        break;
      case 'burrow':
        if (this.hidden) {
          this.timer -= seconds;
          this.stepTo(prey, speed * BURROW_PACE * seconds);
          if (distance < 6 || this.timer <= 0 || this.bound) this.prepare('erupt', prey);
          return;
        }
        if (ready && !this.knack && distance > this.reach) {
          this.hidden = true;
          this.timer = BURROW_SECONDS;
          this.signs.push({ kind: 'dust', x: this.x, y: this.y });
          return;
        }
        break;
      case 'dive':
        if (this.perched) {
          this.facingLeft = prey.x < this.x;
          return;
        }
        if (ready && distance <= this.reach) return this.prepare('dive', prey);
        return this.circle(prey, DIVE_ORBIT, seconds);
      case 'mirage':
        if (!this.master && !this.knack && !this.images.length) return this.split(prey, manner.images, manner.every);
        break;
      case 'flash':
        if (ready && !this.knack && distance > FLASH_FROM && distance <= manner.range && !foe.lure) return this.prepare('flash', prey, 0.55);
        break;
    }
    this.approach(prey, seconds);
  }

  /** Hết quãng lấy đà: đòn tới. */
  private release(foe: Foe, prey: Point, distance: number): Blow | undefined {
    const { species } = this;
    const { manner } = species;
    const damage = species.damage * (this.chief ? CHIEF.damage : 1);
    this.mood = 'chase';
    this.striking = FOLLOW_THROUGH;
    switch (this.move) {
      case 'charge':
      case 'dive': {
        const length = apart(this, this.mark) || 1;
        this.mood = 'dash';
        this.dash = { dx: (this.mark.x - this.x) / length, dy: (this.mark.y - this.y) / length, left: length, struck: false, landed: false };
        return undefined;
      }
      case 'web':
        if (manner?.kind !== 'web') return undefined;
        this.knack = manner.every;
        this.rest = 0.3;
        return foe.lure || distance > manner.range + this.girth ? undefined : { damage: damage * 0.25, web: manner.hold };
      case 'erupt':
        if (manner?.kind !== 'burrow') return undefined;
        this.hidden = false;
        this.knack = manner.every;
        this.rest = species.rest;
        this.signs.push({ kind: 'dust', x: this.x, y: this.y });
        this.facingLeft = prey.x < this.x;
        return foe.lure || distance > manner.radius * this.size ? undefined : { damage, venom: species.venom };
      case 'flash': {
        if (manner?.kind !== 'flash') return undefined;
        this.knack = manner.every;
        // Hiện ra sau lưng; sau lưng là tường thì hiện ra trước mặt.
        const back = foe.facingLeft ? 1 : -1;
        const spot = [back, -back].map((side) => ({ x: prey.x + side * (this.reach - 8), y: prey.y })).find((p) => this.canStand(p.x, p.y));
        if (!spot) return undefined;
        this.signs.push({ kind: 'blink', x: this.x, y: this.y }, { kind: 'blink', ...spot });
        this.x = spot.x;
        this.y = spot.y;
        this.striking = 0;
        this.combo = 1;
        this.prepare('strike', prey);
        return undefined;
      }
      case 'strike': {
        const hit = !foe.lure && distance <= this.reach + LUNGE;
        if (this.combo) {
          this.combo--;
          this.prepare('strike', prey, SECOND_WINDUP);
        } else this.rest = species.rest;
        // Ảo ảnh cắn thì chỉ có hơi lạnh, rồi tan.
        if (this.master) {
          this.vanish();
          return undefined;
        }
        // Mồi nhử chịu đòn thay; người đã ra khỏi tầm thì đòn hụt.
        return hit ? { damage, venom: species.venom, sky: species.sky, frost: species.frost } : undefined;
      }
    }
  }

  /** Đang lao: đụng vào người thì trúng một lần, húc hụt thì choáng, bổ nhào xong thì đậu lại. */
  private rush(foe: Foe, seconds: number): Blow | undefined {
    const { dash, species } = this;
    const { manner } = species;
    if (!dash) {
      this.mood = 'chase';
      return undefined;
    }
    const diving = manner?.kind === 'dive';
    let move = Math.min(dash.left, (diving ? DIVE_SPEED : CHARGE_SPEED) * seconds);
    const damage = species.damage * (this.chief ? CHIEF.damage : 1);
    let blow: Blow | undefined;
    let blocked = this.bound > 0;
    while (move > 0.01 && !blocked) {
      const step = Math.min(3, move);
      move -= step;
      dash.left -= step;
      const x = this.x + dash.dx * step;
      const y = this.y + dash.dy * step;
      // Chim thì bay qua được mọi thứ, chỉ cần chỗ đậu.
      if (!diving && !this.canStand(x, y)) blocked = true;
      else {
        this.x = x;
        this.y = y;
        this.travelled += step;
        this.moving = true;
      }
      if (!diving && !dash.struck && !foe.lure && !foe.aloft && foe.stealth && apart(this, foe) <= this.girth + BRUSH) {
        dash.struck = true;
        blow = { damage };
      }
    }
    if (dash.left > 0.01 && !blocked) return blow;
    if (diving && !foe.lure && foe.stealth && apart(this, foe) <= manner.radius * this.size) blow = { damage, sky: true, dive: true };
    this.mood = 'chase';
    this.rest = species.rest;
    this.striking = FOLLOW_THROUGH;
    if (diving) {
      this.perched = manner.perch;
      this.signs.push({ kind: 'dust', x: this.x, y: this.y });
    } else if (manner?.kind === 'charge' && !dash.landed && !blow) this.dazed = manner.daze;
    this.dash = undefined;
    return blow;
  }

  /** Tách ra thành mấy con giống hệt, đứng quanh người; con thật ở chỗ nào thì không đoán được. */
  private split(prey: Point, count: number, every: number): void {
    this.knack = every;
    const start = this.whim(61 + this.turns) * Math.PI * 2;
    const spots = Array.from({ length: count + 1 }, (_, i) => {
      const angle = start + (i / (count + 1)) * Math.PI * 2;
      return { x: prey.x + Math.cos(angle) * MIRAGE_RING, y: prey.y + Math.sin(angle) * MIRAGE_RING };
    }).filter((p) => this.canStand(p.x, p.y));
    this.turns++;
    const own = spots.shift();
    if (!own) return;
    this.signs.push({ kind: 'dust', x: this.x, y: this.y }, { kind: 'dust', ...own });
    this.x = own.x;
    this.y = own.y;
    this.images = spots.map((spot, i) => {
      const image = new Beast(this.species, `${this.key}~${i}`, spot, 0, this.canStand, this.chief, this);
      image.health = this.health;
      image.mood = 'chase';
      image.rest = this.whim(62 + i) * 1.2;
      this.signs.push({ kind: 'dust', ...spot });
      return image;
    });
  }

  /** Lượn vòng quanh người trong lúc chờ. */
  private circle(prey: Point, radius: number, seconds: number): void {
    const way = this.whim(55) < 0.5 ? -1 : 1;
    const angle = Math.atan2(this.y - prey.y, this.x - prey.x) + way * 0.5;
    this.stepTo({ x: prey.x + Math.cos(angle) * radius, y: prey.y + Math.sin(angle) * radius * 0.8 }, this.species.speed * seconds);
  }

  /** Tới đứng ngang hàng cạnh người, đúng bên của mình, rồi lấy đà ra đòn. */
  private approach(prey: Point, seconds: number): void {
    const { species, reach } = this;
    const nearSide = this.x < prey.x ? -1 : 1;
    const side = this.side || nearSide;
    const spot = { x: prey.x + side * (reach - 5), y: prey.y };
    const inReach = () => Math.abs(prey.x - this.x) <= reach && Math.abs(prey.y - this.y) <= LEVEL;
    // Sang bên của mình thì sang hẳn, không đứng đè lên người mà đánh.
    if (side !== nearSide) this.crossing = true;
    if (this.crossing || !inReach()) this.stepTo(spot, species.speed * seconds);
    // Bị vướng không sang được thì đánh từ bên này.
    if (!this.moving || apart(this, spot) < LEVEL) this.crossing = false;
    this.facingLeft = prey.x < this.x;
    if (this.rest || this.crossing || !inReach()) return;
    if (species.manner?.kind === 'flash') this.combo = 1;
    this.prepare('strike', prey);
  }

  /** Đi vài bước quanh tổ rồi đứng nghỉ. */
  private roam(seconds: number): void {
    this.timer -= seconds;
    if (this.timer <= 0) {
      const pick = (salt: number) => hash2(Math.floor(this.lair.x), Math.floor(this.lair.y) + this.turns, salt);
      this.turns++;
      this.timer = 2 + pick(51) * 4;
      const angle = pick(52) * Math.PI * 2;
      const reach = pick(53) * ROAM_RADIUS;
      this.goal = { x: this.lair.x + Math.cos(angle) * reach, y: this.lair.y + Math.sin(angle) * reach };
    }
    if (apart(this, this.goal) > 3) this.stepTo(this.goal, this.species.speed * ROAM_PACE * seconds);
  }

  /** Dời một bước ngắn, vướng thì trượt theo một trục. Trả về false nếu kẹt hẳn. */
  private slide(dx: number, dy: number): boolean {
    const step = Math.hypot(dx, dy);
    const way = [[dx, dy], [Math.sign(dx) * step, 0], [0, Math.sign(dy) * step]].find(([sx, sy]) => (sx || sy) && this.canStand(this.x + sx, this.y + sy));
    if (!way) return false;
    this.x += way[0];
    this.y += way[1];
    return true;
  }

  /** Đi thẳng về phía to, vướng thì trượt theo một trục. */
  private stepTo(to: Point, length: number): void {
    if (this.bound) return;
    let left = Math.min(length, apart(this, to));
    while (left > 0.01) {
      const step = Math.min(left, 3);
      left -= step;
      const distance = apart(this, to);
      if (distance < 0.01) return;
      const dx = ((to.x - this.x) / distance) * step;
      const dy = ((to.y - this.y) / distance) * step;
      if (!this.slide(dx, dy)) return;
      if (Math.abs(dx) > 0.2 * step) this.facingLeft = dx < 0;
      this.travelled += step;
      this.moving = true;
    }
  }
}
