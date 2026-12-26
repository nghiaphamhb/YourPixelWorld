/**
 * Một tu sĩ: thân phận, chỉ số, tu vi, tuổi thọ và các kỹ năng đang dùng.
 * Gói cả thân xác (Character) và thần thức (SpiritSense) để các kỹ năng không giẫm lên nhau.
 */
import type { Character } from './character.ts';
import { STAGES, type SpiritRoot, type Stage, type Stats } from './cultivation.ts';
import type { Point } from './navigator.ts';
import type { SpiritSense } from './spiritSense.ts';

export const DAYS_PER_YEAR = 365;
/** Bình thường một phút thật là một ngày; ngồi thiền thì mỗi giây là 5 ngày. */
const DAYS_PER_SECOND = 1 / 60;
export const MEDITATION_DAYS_PER_SECOND = 5;

/** Thần thức còn lại bao nhiêu phần khi liễm tức và khi thiền định. */
export const HIDING_SENSE = 0.5;
export const MEDITATION_SENSE = 0.35;
/** Liễm tức thì đi chậm còn chừng này. */
export const HIDING_PACE = 0.5;
/** Linh lực mỗi giây. */
const HIDING_MANA = 2;
const MANA_RECOVERY = 1;
const MEDITATION_RECOVERY = 6;
/** Phần khí huyết hồi mỗi ngày trong game. */
const HEALING_PER_DAY = 0.02;

export interface Identity {
  name: string;
  origin: string;
  age: number;
  root: SpiritRoot;
  stats: Stats;
}

export type MeditationBlock = 'dead' | 'peak' | 'no-qi';

export type CultivatorEvent = 'advanced' | 'peak' | 'sense-drained' | 'mana-drained' | 'died';

export class Cultivator {
  name: string;
  readonly origin: string;
  readonly root: SpiritRoot;
  readonly stats: Stats;
  readonly body: Character;
  readonly sense: SpiritSense;
  ageDays: number;
  /** Tu vi đã tích trong bậc hiện tại. */
  progress = 0;
  health: number;
  mana: number;

  private current: Stage;
  private sitting = false;
  private veiled = false;
  private readonly qiAt: (x: number, y: number) => number;

  constructor(identity: Identity, stage: Stage, body: Character, sense: SpiritSense, qiAt: (x: number, y: number) => number) {
    this.name = identity.name;
    this.origin = identity.origin;
    this.root = identity.root;
    this.stats = identity.stats;
    this.ageDays = identity.age * DAYS_PER_YEAR;
    this.body = body;
    this.sense = sense;
    this.qiAt = qiAt;
    this.current = stage;
    sense.setStage(stage);
    sense.multiplier = identity.stats.soul / 10;
    this.health = this.maxHealth;
    this.mana = this.maxMana;
    this.applyPosture();
  }

  get stage(): Stage {
    return this.current;
  }

  /** Đặt thẳng bậc tu vi, bắt đầu lại từ đầu bậc đó. */
  setStage(stage: Stage): void {
    this.current = stage;
    this.progress = 0;
    this.sense.setStage(stage);
    this.health = this.maxHealth;
    this.mana = this.maxMana;
    if (stage.need === undefined) this.stopMeditating();
    if (!this.maxMana) this.setHiding(false);
  }

  get maxHealth(): number {
    return 60 + this.stats.bone * 4 + this.current.level * 12;
  }

  /** Phàm nhân chưa có linh lực. */
  get maxMana(): number {
    return this.current.level ? 40 + this.current.level * 10 : 0;
  }

  get age(): number {
    return this.ageDays / DAYS_PER_YEAR;
  }

  get dead(): boolean {
    return this.health <= 0 || this.age >= this.current.lifespan;
  }

  get meditating(): boolean {
    return this.sitting;
  }

  get hiding(): boolean {
    return this.veiled;
  }

  /** Linh khí ở chỗ đang đứng; đồng cỏ thường là 1. */
  get qi(): number {
    return this.qiAt(this.body.x, this.body.y);
  }

  /** Tu vi tích được mỗi ngày nếu ngồi thiền ở đây. */
  get gainPerDay(): number {
    return (this.qi * this.root.speed * this.stats.wit) / 10;
  }

  /** Vì sao không ngồi thiền được lúc này; undefined nếu được. */
  get meditationBlock(): MeditationBlock | undefined {
    if (this.dead) return 'dead';
    if (this.current.need === undefined) return 'peak';
    return this.qi > 0 ? undefined : 'no-qi';
  }

  meditate(): boolean {
    if (this.meditationBlock) return false;
    this.body.stop();
    this.sense.release();
    this.veiled = false;
    this.sitting = true;
    this.applyPosture();
    return true;
  }

  stopMeditating(): void {
    this.sitting = false;
    this.applyPosture();
  }

  /** Bật hoặc tắt liễm tức; trả về false nếu không đủ linh lực để bật. */
  setHiding(on: boolean): boolean {
    if (on && (this.dead || this.mana < HIDING_MANA)) return false;
    if (on) this.sitting = false;
    this.veiled = on;
    this.applyPosture();
    return true;
  }

  /** Tập trung thần thức về một hướng; phải đứng yên và thôi thiền. */
  focus(angle: number): boolean {
    if (this.dead || !this.sense.focus(angle)) return false;
    this.body.stop();
    this.stopMeditating();
    return true;
  }

  /** Bước đi là mất tập trung và thôi thiền. Trả về nơi sẽ dừng. */
  walkTo(target: Point): Point {
    if (this.dead) return this.body;
    this.sense.release();
    this.stopMeditating();
    return this.body.walkTo(target);
  }

  /** visionChanged là true nếu vùng nhìn thấy vừa thay đổi. */
  update(seconds: number): { visionChanged: boolean; events: CultivatorEvent[] } {
    const events: CultivatorEvent[] = [];
    if (this.dead) return { visionChanged: false, events };
    this.body.update(seconds);

    const days = seconds * (this.sitting ? MEDITATION_DAYS_PER_SECOND : DAYS_PER_SECOND);
    this.ageDays += days;
    this.health = Math.min(this.maxHealth, this.health + this.maxHealth * HEALING_PER_DAY * days);
    if (this.veiled) {
      this.mana = Math.max(0, this.mana - HIDING_MANA * seconds);
      if (!this.mana) {
        this.setHiding(false);
        events.push('mana-drained');
      }
    } else {
      this.mana = Math.min(this.maxMana, this.mana + (this.sitting ? MEDITATION_RECOVERY : MANA_RECOVERY) * seconds);
    }

    if (this.sitting) this.gain(this.gainPerDay * days, events);

    const wasFocusing = this.sense.focusing;
    const visionChanged = this.sense.update(seconds);
    if (wasFocusing && this.sense.blocked === 'exhausted') events.push('sense-drained');
    if (this.sense.focusing) this.body.facingLeft = Math.cos(this.sense.angle) < 0;

    if (this.dead) {
      this.body.stop();
      this.sense.release();
      this.stopMeditating();
      this.setHiding(false);
      events.push('died');
    }
    return { visionChanged, events };
  }

  /** Cộng tu vi; đủ thì lên bậc, phần dư chuyển sang bậc sau. */
  private gain(amount: number, events: CultivatorEvent[]): void {
    this.progress += amount;
    while (this.current.need !== undefined && this.progress >= this.current.need) {
      const rest = this.progress - this.current.need;
      this.setStage(STAGES[STAGES.indexOf(this.current) + 1]);
      events.push('advanced');
      if (this.current.need === undefined) events.push('peak');
      else this.progress = rest;
    }
  }

  private applyPosture(): void {
    this.sense.scale = this.sitting ? MEDITATION_SENSE : this.veiled ? HIDING_SENSE : 1;
    this.body.pace = (this.stats.agility / 10) * (this.veiled ? HIDING_PACE : 1);
    this.body.sitting = this.sitting;
    this.body.veiled = this.veiled;
  }
}
