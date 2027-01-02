/**
 * Vạn Thú Yêu Hoàng, boss cuối, ba giai đoạn. Vồ trước mặt, quất bốn đuôi lần lượt, gọi bóng thú chạy ngang sân thành hàng chỉ chừa một khe.
 * Còn hai phần ba máu thì dậm đất cho vòng ngọc hoả lan ra, và nhả yêu đan: đập vỡ kịp thì nó choáng, không kịp thì nó nuốt lại mà hồi máu.
 * Còn một phần ba máu thì ngọc hoả rơi xuống chỗ người, và uy áp dồn hai nhịp: ra xa rồi phải vào sát ngay.
 */
import type { ElementId } from './beastSouls.ts';
import { apart, Boss, FOLLOW_THROUGH } from './boss.ts';
import type { Foe, Landing, Omen } from './combat.ts';
import type { Point } from './navigator.ts';
import { Pillar } from './pillar.ts';

type Move = 'claw' | 'tails' | 'tide' | 'pearl' | 'stomp' | 'decree' | 'molt';
/** Một số cho từng giai đoạn. */
type Triple = [number, number, number];

/** Bài đánh của từng giai đoạn, lặp lại từ đầu khi hết, để người chơi học được. */
const PATTERNS: Move[][] = [
  ['claw', 'tails', 'claw', 'tide'],
  ['pearl', 'claw', 'tide', 'stomp', 'claw', 'tails'],
  ['decree', 'claw', 'pearl', 'tails', 'tide', 'stomp', 'claw'],
];
/** Số giây báo trước của từng đòn. Gọi bóng thú và nhả đan thì chưa đánh ai. */
const WINDUP: Record<Move, number> = { claw: 0.85, tails: 1.1, tide: 0.9, pearl: 0.9, stomp: 1.15, decree: 1.5, molt: 1.9 };
/** Nghỉ sau từng đòn, theo giai đoạn. */
const REST: Record<Move, Triple> = { claw: [1.3, 1.1, 0.9], tails: [1.4, 1.2, 1], tide: [1.4, 1.2, 1], pearl: [1, 0.8, 0.8], stomp: [2, 2, 1.8], decree: [2, 2, 1.6], molt: [2, 2, 2] };
/** Sát thương so với một cú vồ. */
const POWER = { claw: 1, tail: 0.85, herd: 1, stomp: 1.1, wave: 0.75, decree: 1.2, ember: 0.6, molt: 1.4 };

const CLAW_AHEAD = 46;
const CLAW_RADIUS = 38;
/** Đuổi mãi không tới gần được thì đổi đòn. */
const CHASE_SECONDS = 3;
/** Vồ, dậm liền mấy lần theo giai đoạn. */
const COMBO: Partial<Record<Move, Triple>> = { claw: [1, 2, 2], stomp: [1, 2, 3] };
/** Giữa hai lần liền nhau. Hai cú dậm phải cách nhau hơn 0,9 giây, vì một cú nhảy kể cả lúc nghỉ chân mất chừng đó. */
const RECOIL = 0.25;
const AGAIN: Partial<Record<Move, number>> = { claw: 0.65, stomp: 1 };

/** Bốn đuôi xoè ra phía người, quất từ bên này sang bên kia, đuôi sau trễ hơn đuôi trước. */
const TAIL_FAN = [-0.66, -0.22, 0.22, 0.66];
const TAIL_LENGTH = 175;
const TAIL_WIDTH = 13;
const TAIL_BEAT = 0.24;
/** Quất cả bốn mà không trúng ai thì đuôi cắm xuống đất, rút chưa ra. */
const STUCK = 2.2;

/** Bóng thú chạy ngang sân: mỗi lượt chín hàng khít nhau, trừ một hàng trống ngay cạnh hàng của người. */
const SURGES: Triple = [1, 2, 3];
const SURGE_SPAN: Triple = [1.75, 1.55, 1.4];
const ROWS = 4;
const ROW_WIDTH = 42;
const ROW_LENGTH = 400;
/** Hướng chạy của từng lượt. */
const HEADINGS = [0, Math.PI, 0.4, Math.PI - 0.4, -0.4, Math.PI + 0.4];

const STOMP_RADIUS = 56;
/** Nhanh gấp đôi người đi bộ, nên phải nhảy chứ chạy không thoát. */
const WAVE_SPEED = 124;
const WAVE_REACH = 290;

/** Yêu đan: máu so với máu của boss, lơ lửng bao lâu, vỡ thì boss choáng bao lâu, nuốt lại thì hồi bao nhiêu phần máu. */
const PEARL_SHARE = 0.07;
const PEARL_SECONDS: Triple = [14, 14, 13];
const PEARL_AWAY = 105;
const SHATTERED = 4.5;
const SWALLOWED = 0.06;

/** Uy áp: nhịp đầu dồn quanh thân, nhịp sau dồn cả vòng ngoài. */
const DECREE_RADIUS = 92;
const DECREE_EYE = 56;
const DECREE_REACH = 210;
const DECREE_BEAT = 1.3;
const MOLT_RADIUS = 100;

const EMBERS = 7;
const EMBER_EVERY = 0.8;
const EMBER_SPAN = 1.15;
const EMBER_RADIUS = 25;
const PHASE_ELEMENTS: readonly ElementId[] = ['moc', 'hoa', 'tho'];
const DEEP_GLOOM = [0.5, 0.42, 0.62] as const;

export class BeastEmperor extends Boss<Move> {
  /** Đang ở giai đoạn thứ mấy, tính từ 0. */
  stage: 0 | 1 | 2 = 0;
  private combo = 0;
  private chased = 0;
  private aimed: Point = { x: 0, y: 0 };
  /** Phải đứng yên chừng này giây nữa: đuôi chưa thu về, uy áp chưa dồn xong. */
  private planted = 0;
  /** Còn mấy đuôi chưa quất xuống. */
  private tails = 0;
  private judged = false;
  private scathed = false;
  /** Còn mấy lượt bóng thú, bao giờ tới lượt sau. */
  private surges = 0;
  private surgeWait = 0;
  private surged = 0;
  private pearl: Pillar | undefined;
  private pearlLeft = 0;
  private embers = 0;
  private emberWait = 0;

  /** Mỗi giai đoạn một hệ: lúc đầu là Mộc, có ngọc hoả thì thành Hoả, cuối cùng là Thổ. */
  override get element(): ElementId {
    return PHASE_ELEMENTS[this.stage];
  }

  override get gloom(): readonly [number, number, number] {
    return this.stage === 2 ? DEEP_GLOOM : super.gloom;
  }

  protected get aim(): Omen | undefined {
    const { x, y, move } = this;
    if (move === 'claw') return { kind: 'ring', ...this.aimed, radius: CLAW_RADIUS };
    const radius = { stomp: STOMP_RADIUS, decree: DECREE_RADIUS, molt: MOLT_RADIUS, tails: 0, tide: 0, pearl: 0 }[move];
    return radius ? { kind: 'ring', x, y, radius } : undefined;
  }

  override onLanding(landing: Landing): void {
    if (this.judged && landing !== 'dodged') this.scathed = true;
  }

  protected rouse(): void {
    this.signs.push({ kind: 'howl', x: this.x, y: this.y });
    this.stage = 0;
    // Gầm gọi bóng thú trước, để người lỡ bước còn kịp lui và thấy khe trống nằm ở đâu.
    this.begin('tide', 1.4);
  }

  protected hunt(seconds: number, prey: Point): void {
    if (this.planted > 0) return;
    if (this.combo) {
      if (this.rest > 0) return;
      this.combo--;
      return this.prepare(this.move, prey, AGAIN[this.move]);
    }
    if (this.stage < 2 && !this.surges && this.health <= (this.maxHealth * (2 - this.stage)) / 3) return this.prepare('molt', prey);
    const spot = { x: prey.x + (this.x < prey.x ? -CLAW_AHEAD : CLAW_AHEAD), y: prey.y };
    const near = apart(this, spot) < 8;
    if (!near) this.stepTo(spot, this.speed * (this.rest > 0 ? 0.5 : 1) * seconds);
    this.facingLeft = prey.x < this.x;
    if (this.rest > 0) return;
    const pattern = PATTERNS[this.stage];
    const next = pattern[this.turn % pattern.length];
    if (next === 'claw' && !near) {
      this.chased += seconds;
      if (this.chased < CHASE_SECONDS) return;
      this.turn++;
      this.chased = 0;
      return;
    }
    this.chased = 0;
    this.turn++;
    // Đan còn lơ lửng thì chưa nhả nữa.
    if (next === 'pearl' && this.pearl) return;
    this.combo = (COMBO[next]?.[this.stage] ?? 1) - 1;
    this.prepare(next, prey);
  }

  private prepare(move: Move, prey: Point, seconds = WINDUP[move]): void {
    this.begin(move, seconds);
    this.facingLeft = prey.x < this.x;
    // Vồ ngay trước mặt, không ngắm theo người.
    this.aimed = { x: this.x + (this.facingLeft ? -CLAW_AHEAD : CLAW_AHEAD), y: this.y };
    if (move === 'tails') this.fan(prey, seconds);
  }

  /** Bốn đường đuôi hiện ra cùng lúc, quất xuống lần lượt: bước vào chỗ đuôi vừa quất là yên. */
  private fan(prey: Point, seconds: number): void {
    const heading = Math.atan2(prey.y - this.y, prey.x - this.x);
    const side = this.turn % 2 ? 1 : -1;
    TAIL_FAN.forEach((turn, i) => {
      const angle = heading + turn * side;
      this.plant({ kind: 'lane', x: this.x, y: this.y, dx: Math.cos(angle) * TAIL_LENGTH, dy: Math.sin(angle) * TAIL_LENGTH, width: TAIL_WIDTH }, seconds + i * TAIL_BEAT, POWER.tail);
    });
    this.tails = TAIL_FAN.length;
    this.scathed = false;
  }

  protected release(foe: Foe, prey: Point): number {
    const { move, aim, stage, x, y } = this;
    this.mood = 'fight';
    this.rest = this.combo ? RECOIL : REST[move][stage];
    this.striking = FOLLOW_THROUGH;
    const hit = this.catches(aim, foe);
    switch (move) {
      case 'claw':
        this.signs.push({ kind: 'maul', ...this.aimed, left: this.facingLeft });
        break;
      case 'tails':
        this.planted = this.striking = TAIL_BEAT * TAIL_FAN.length;
        return 0;
      case 'tide':
        this.signs.push({ kind: 'howl', x, y });
        this.surges = SURGES[stage];
        this.surgeWait = 0;
        this.rest += this.surges * SURGE_SPAN[stage];
        return 0;
      case 'pearl':
        this.spit(prey);
        return 0;
      case 'stomp':
        this.pound(STOMP_RADIUS);
        this.send(WAVE_REACH, WAVE_SPEED, POWER.wave, hit);
        break;
      case 'decree':
        this.pound(DECREE_RADIUS);
        this.planted = DECREE_BEAT;
        this.rest += DECREE_BEAT;
        this.plant({ kind: 'band', x, y, radius: DECREE_REACH, width: DECREE_REACH - DECREE_EYE }, DECREE_BEAT, POWER.decree);
        break;
      case 'molt':
        this.enraged = true;
        this.stage = stage ? 2 : 1;
        this.turn = 0;
        this.signs.push({ kind: 'howl', x, y });
        this.pound(MOLT_RADIUS);
        if (this.stage === 2) this.kindle(REST.molt[2]);
        break;
    }
    return hit ? this.design.damage * POWER[move] : 0;
  }

  protected act(): number {
    this.mood = 'fight';
    return 0;
  }

  private pound(reach: number): void {
    this.signs.push({ kind: 'quake', x: this.x, y: this.y, reach, matter: 'jade' });
  }

  /** Một lượt bóng thú lấy chỗ người đang đứng làm giữa; hàng trống nằm ngay bên này hoặc bên kia. */
  private surge(prey: Point): void {
    const heading = HEADINGS[this.surged % HEADINGS.length];
    // Bên trống đổi theo nhịp không đều, để không đoán trước được.
    const gap = [1, -1, -1, 1, 1, 1, -1][this.surged++ % 7];
    const [ux, uy] = [Math.cos(heading), Math.sin(heading)];
    for (let row = -ROWS; row <= ROWS; row++) {
      if (row === gap) continue;
      const [cx, cy] = [prey.x - uy * row * ROW_WIDTH, prey.y + ux * row * ROW_WIDTH];
      this.plant({ kind: 'lane', x: cx - (ux * ROW_LENGTH) / 2, y: cy - (uy * ROW_LENGTH) / 2, dx: ux * ROW_LENGTH, dy: uy * ROW_LENGTH, width: ROW_WIDTH / 2 }, SURGE_SPAN[this.stage], POWER.herd, undefined, 'herd');
    }
  }

  /** Nhả yêu đan ra phía bên kia sân, xa chỗ người đứng. */
  private spit(prey: Point): void {
    const { lair } = this;
    const across = Math.atan2(lair.y - prey.y, lair.x - prey.x);
    const spots = Array.from({ length: 12 }, (_, i) => across + Math.ceil(i / 2) * (i % 2 ? 0.52 : -0.52)).map((a) => ({ x: Math.round(lair.x + Math.cos(a) * PEARL_AWAY), y: Math.round(lair.y + Math.sin(a) * PEARL_AWAY * 0.8) }));
    // Phải với tới được từ cả hai bên.
    const at = spots.find((p) => [-24, 0, 24].every((dx) => this.canStand(p.x + dx, p.y))) ?? lair;
    this.pearl = new Pillar(at, Math.round(this.maxHealth * PEARL_SHARE), 'pearl');
    this.pearlLeft = PEARL_SECONDS[this.stage];
    this.pillars.push(this.pearl);
    this.signs.push({ kind: 'gleam', x: this.x, y: this.y - this.height * 0.6, dx: at.x - this.x, dy: at.y - 12 - (this.y - this.height * 0.6) });
    if (this.stage === 2) this.kindle(1);
  }

  private kindle(wait: number): void {
    this.embers = EMBERS;
    this.emberWait = wait;
  }

  protected override tick(seconds: number, prey: Point): void {
    this.judged = false;
    this.planted = Math.max(0, this.planted - seconds);
    if (this.tails < 0) {
      this.tails = 0;
      if (!this.scathed) this.dazed = STUCK;
    }
    this.watchPearl(seconds);
    this.surgeWait = Math.max(0, this.surgeWait - seconds);
    if (this.surges) {
      if (!this.surgeWait) {
        this.surges--;
        // Lượt trước chạy qua hẳn rồi mới báo lượt sau.
        this.surgeWait = SURGE_SPAN[this.stage] + 0.05;
        this.surge(prey);
      }
    }
    // Lúc phải tìm khe trống hay chạy vào sát nó thì ngọc hoả tạm ngưng, kẻo không còn chỗ mà né.
    const pressed = this.surges > 0 || this.surgeWait > 0 || this.planted > 0 || (this.mood === 'windup' && (this.move === 'decree' || this.move === 'tails'));
    if (this.embers && !pressed) {
      this.emberWait -= seconds;
      if (this.emberWait <= 0) {
        this.embers--;
        this.emberWait += EMBER_EVERY;
        this.drop('ember', prey, EMBER_RADIUS, EMBER_SPAN, POWER.ember);
      }
    }
  }

  private watchPearl(seconds: number): void {
    const { pearl } = this;
    if (!pearl) return;
    this.pearlLeft -= seconds;
    if (pearl.down) {
      this.signs.push({ kind: 'quake', x: pearl.x, y: pearl.y, reach: 40, matter: 'jade' });
      this.interrupt();
      this.dazed = SHATTERED;
    } else if (this.pearlLeft <= 0) {
      const healed = Math.min(this.maxHealth - this.health, this.maxHealth * SWALLOWED);
      this.health += healed;
      this.pillars = this.pillars.filter((p) => p !== pearl);
      this.signs.push({ kind: 'gleam', x: pearl.x, y: pearl.y - 12, dx: this.x - pearl.x, dy: this.y - this.height * 0.6 - pearl.y + 12 }, { kind: 'heal', x: this.x, y: this.y - this.height * 0.5, amount: healed });
    } else {
      // Sắp nuốt lại thì đan loé lên.
      if (this.pearlLeft < 3) pearl.charge = 0.1;
      return;
    }
    this.pearl = undefined;
  }

  protected override touchDown(omen: Omen): void {
    if (omen.kind === 'ring') this.signs.push({ kind: 'quake', x: omen.x, y: omen.y, reach: EMBER_RADIUS, matter: 'jade' });
    else if (omen.kind === 'band') this.signs.push({ kind: 'collapse', x: omen.x, y: omen.y, reach: omen.radius, hollow: omen.radius - omen.width, matter: 'jade' });
    else if (omen.kind === 'lane' && omen.width === TAIL_WIDTH) {
      this.signs.push({ kind: 'whip', x: omen.x, y: omen.y, dx: omen.dx, dy: omen.dy });
      this.judged = true;
      // Đuôi cuối đã xuống: khung sau mới biết người có dính không.
      if (--this.tails === 0) this.tails = -1;
    } else if (omen.kind === 'lane') this.signs.push({ kind: 'herd', x: omen.x, y: omen.y, dx: omen.dx, dy: omen.dy });
  }

  /** Bỏ dở mọi đòn đang làm. */
  private interrupt(): void {
    this.mood = 'fight';
    this.clear();
    this.combo = this.tails = this.surges = this.embers = 0;
    this.planted = this.rest = this.striking = this.surgeWait = 0;
  }

  protected override halt(): void {
    super.halt();
    this.combo = this.chased = this.tails = this.surges = this.embers = 0;
    this.planted = this.pearlLeft = this.surgeWait = 0;
    this.judged = this.scathed = false;
    this.pearl = undefined;
    if (!this.down) this.stage = 0;
  }
}
