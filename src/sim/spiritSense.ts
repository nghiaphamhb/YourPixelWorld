/**
 * Thần thức: phạm vi nhìn thấy quanh nhân vật, là một vòng tròn. Quét thì một làn sóng toả ra xa hơn,
 * soi rõ những chỗ nó đi qua rồi tan. Mọi khoảng cách tính bằng pixel thế giới.
 */
import type { Stage } from './cultivation.ts';

/** Tầm mắt thường, ai cũng có. */
export const EYESIGHT = 120;
/** Sóng thần thức đi xa gấp mấy lần tầm nhìn, và tốn bao nhiêu thần thức. */
export const WAVE_REACH = 2.5;
export const WAVE_COST = 25;
/** Sóng lan ra, giữ nguyên, rồi tan trong chừng này giây. */
export const SPREAD_SECONDS = 0.9;
const HOLD_SECONDS = 0.6;
const FADE_SECONDS = 1;
/** Thứ bị sóng quét trúng thì giữ dấu chừng này giây. */
export const MARK_SECONDS = 20;

export const MAX_ENERGY = 100;
const RECOVER = 5;
/** Phải hồi tới mức này mới xuất khiếu lại được sau khi cạn. */
const REUSE_ENERGY = 25;
/** Tốc độ co giãn khi đổi tư thế. */
const SCALE_SPEED = 2;

/** Bề rộng dải mờ ở rìa một vòng nhìn bán kính radius. */
export const fadeOf = (radius: number) => Math.min(100, radius * 0.35);

/** Độ rõ tối thiểu để coi là nhìn thấy. */
export const VISIBLE = 0.3;

/** Vùng nhìn thấy quanh một điểm. */
export interface Vision {
  /** Ngoài khoảng cách này chắc chắn không thấy gì. */
  readonly reach: number;
  /** Độ rõ từ 0 tới 1 ở vị trí lệch (dx, dy) so với người nhìn. */
  clarityAt(dx: number, dy: number): number;
}

const unit = (v: number) => Math.max(0, Math.min(1, v));

export class SpiritSense implements Vision {
  /** Hệ số từ thuộc tính, công pháp, đan dược. */
  multiplier = 1;
  /** Phần thần thức được dùng theo tư thế: liễm tức, thiền định; phạm vi co giãn dần tới mức này. */
  scale = 1;
  energy = MAX_ENERGY;
  /** Nguyên anh ở ngoài thì tốn chừng này mỗi giây, và không hồi. */
  drain = 0;
  /** Hệ số tốc độ hồi, từ công pháp. */
  recovery = 1;
  /** Đã phóng bao nhiêu làn sóng, để biết thứ nào đã bị làn này quét qua. */
  waves = 0;

  private stage: Stage;
  private scaled = 1;
  private exhausted = false;
  /** Làn sóng gần nhất: đã phóng được bao lâu, và đi xa nhất tới đâu. */
  private wave: { age: number; far: number } | undefined;

  constructor(stage: Stage) {
    this.stage = stage;
  }

  get stageId(): string {
    return this.stage.id;
  }

  setStage(stage: Stage): void {
    this.stage = stage;
    if (!stage.sense) this.wave = undefined;
  }

  /** Bán kính vòng nhìn quanh người. */
  get range(): number {
    return Math.max(EYESIGHT, this.stage.sense * this.multiplier) * this.scaled;
  }

  /** Sóng còn đang lan ra. */
  get spreading(): boolean {
    return this.wave !== undefined && this.wave.age < SPREAD_SECONDS;
  }

  /** Sóng còn soi sáng, kể cả lúc đang tan. */
  get waving(): boolean {
    return this.light > 0;
  }

  /** Đầu sóng đang ở cách người bao xa; 0 là không có sóng. */
  get front(): number {
    return this.wave && this.light ? this.wave.far * unit(this.wave.age / SPREAD_SECONDS) : 0;
  }

  /** Sóng còn sáng mấy phần, từ 1 về 0. */
  get light(): number {
    return this.wave ? unit((SPREAD_SECONDS + HOLD_SECONDS + FADE_SECONDS - this.wave.age) / FADE_SECONDS) : 0;
  }

  get reach(): number {
    return Math.max(this.range, this.front);
  }

  /** Trong khoảng này thì người, yêu thú, cây cỏ phải có mặt: nơi đang thấy, và nơi còn dấu của làn sóng vừa rồi. */
  get span(): number {
    return Math.max(this.range, this.wave?.far ?? 0);
  }

  /** Vì sao không dùng được thần thức lúc này; undefined nếu được. */
  get blocked(): 'no-sense' | 'exhausted' | undefined {
    if (!this.stage.sense) return 'no-sense';
    return this.exhausted ? 'exhausted' : undefined;
  }

  /** Đủ thần thức để phóng một làn sóng. */
  get ready(): boolean {
    return !this.blocked && this.energy >= WAVE_COST;
  }

  /** Phóng một làn sóng ra xung quanh; trả về false nếu không được. */
  pulse(): boolean {
    if (!this.ready || this.waving) return false;
    this.energy -= WAVE_COST;
    this.waves++;
    this.wave = { age: 0, far: this.range * WAVE_REACH };
    return true;
  }

  /** Trả chừng này thần thức cho một kỹ năng; trả về false nếu không đủ. */
  spend(amount: number): boolean {
    if (this.blocked || this.energy < amount) return false;
    this.energy -= amount;
    return true;
  }

  /** Trả về true nếu vùng nhìn thấy vừa thay đổi. */
  update(seconds: number): boolean {
    const { scaled, waving } = this;
    const change = this.scale - scaled;
    this.scaled += Math.sign(change) * Math.min(Math.abs(change), SCALE_SPEED * seconds);
    if (this.drain) {
      this.energy = Math.max(0, this.energy - this.drain * seconds);
      if (!this.energy) this.exhausted = true;
    } else {
      this.energy = Math.min(MAX_ENERGY, this.energy + RECOVER * this.recovery * seconds);
      if (this.energy >= REUSE_ENERGY) this.exhausted = false;
    }
    if (this.wave) {
      this.wave.age += seconds;
      if (this.wave.age > SPREAD_SECONDS + MARK_SECONDS) this.wave = undefined;
    }
    return waving || this.scaled !== scaled;
  }

  // Shader trong src/render/fog.ts tính lại đúng công thức này; sửa thì sửa cả hai.
  clarityAt(dx: number, dy: number): number {
    const distance = Math.hypot(dx, dy);
    const { front, light, range } = this;
    const circle = unit((range - distance) / fadeOf(range));
    return front ? Math.max(circle, light * unit((front - distance) / fadeOf(front))) : circle;
  }
}
