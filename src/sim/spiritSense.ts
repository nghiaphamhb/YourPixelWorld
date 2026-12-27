/**
 * Thần thức: phạm vi nhìn thấy quanh nhân vật. Bình thường là vòng tròn; khi tập trung thì
 * dồn về một phía thành cánh quạt cùng diện tích, còn quanh người chỉ thấy sát thân.
 * Mọi khoảng cách tính bằng pixel thế giới, góc tính bằng radian, 0 là hướng đông.
 */
import type { Stage } from './cultivation.ts';

/** Tầm mắt thường, ai cũng có. */
export const EYESIGHT = 120;
/** Khi tập trung thì chỉ còn biết chừng này quanh người, khoảng 5 mét. */
export const FOCUS_RADIUS = 40;
/** Góc mở của cánh quạt. */
export const FAN_ANGLE = Math.PI / 3;
/** Cánh quạt xa gấp mấy lần vòng tròn để diện tích bằng nhau. */
export const FAN_REACH = Math.sqrt((2 * Math.PI) / FAN_ANGLE);
/** Mép cánh quạt mờ dần trong chừng này pixel. */
export const FAN_EDGE = 40;
/** Viền cánh quạt gợn ra vào nhiều nhất chừng này lần tầm xa: hai cạnh bên và đầu xa. */
export const SIDE_WAVE = 0.035;
export const TIP_WAVE = 0.03;

export const MAX_ENERGY = 100;
const DRAIN = 12.5;
const RECOVER = 5;
/** Phải hồi tới mức này mới tập trung lại được sau khi cạn. */
const REUSE_ENERGY = 25;
const EXTEND_SECONDS = 0.5;
const RETRACT_SECONDS = 0.3;
/** Tốc độ co giãn khi đổi tư thế. */
const SCALE_SPEED = 2;
/** Tốc độ xoay cánh quạt. */
const TURN_SPEED = 3.5;

/** Bề rộng dải mờ ở rìa một vòng nhìn bán kính radius. */
export const fadeOf = (radius: number) => Math.min(100, radius * 0.35);

/** Vùng nhìn thấy quanh một điểm. */
/** Độ rõ tối thiểu để coi là nhìn thấy. */
export const VISIBLE = 0.3;

export interface Vision {
  /** Ngoài khoảng cách này chắc chắn không thấy gì. */
  readonly reach: number;
  /** Độ rõ từ 0 tới 1 ở vị trí lệch (dx, dy) so với người nhìn. */
  clarityAt(dx: number, dy: number): number;
}

const unit = (v: number) => Math.max(0, Math.min(1, v));
/** Đưa góc về khoảng -π..π. */
const wrap = (a: number) => a - 2 * Math.PI * Math.round(a / (2 * Math.PI));

export class SpiritSense implements Vision {
  /** Hệ số từ thuộc tính, công pháp, đan dược. */
  multiplier = 1;
  /** Phần thần thức được dùng theo tư thế: liễm tức, thiền định; phạm vi co giãn dần tới mức này. */
  scale = 1;
  energy = MAX_ENERGY;
  /** Nguyên anh ở ngoài thì tốn chừng này mỗi giây, và không hồi. */
  drain = 0;
  /** Hướng cánh quạt đang chỉ. */
  angle = 0;
  /** 0 là vòng tròn bình thường, 1 là đã dồn hết vào cánh quạt. */
  blend = 0;

  /** Thời gian của gợn sóng ở viền; đứng yên nếu still. */
  phase = 0;
  still = false;

  private stage: Stage;
  private scaled = 1;
  private aim = 0;
  private active = false;
  private exhausted = false;

  constructor(stage: Stage) {
    this.stage = stage;
  }

  get stageId(): string {
    return this.stage.id;
  }

  setStage(stage: Stage): void {
    this.stage = stage;
    if (!stage.sense) this.release();
  }

  get focusing(): boolean {
    return this.active;
  }

  /** Bán kính khi không tập trung. */
  get range(): number {
    return Math.max(EYESIGHT, this.stage.sense * this.multiplier) * this.scaled;
  }

  /** Bán kính vòng tròn quanh người lúc này. */
  get radius(): number {
    return this.range + (FOCUS_RADIUS - this.range) * this.blend;
  }

  /** Tầm xa của cánh quạt khi đã vươn hết. */
  get fullFan(): number {
    return this.range * FAN_REACH;
  }

  /** Tầm xa của cánh quạt lúc này. */
  get fan(): number {
    return this.fullFan * this.blend;
  }

  get reach(): number {
    return Math.max(this.radius, this.fan * (1 + TIP_WAVE));
  }

  /** Vì sao không tập trung được lúc này; undefined nếu được. */
  get blocked(): 'no-sense' | 'exhausted' | undefined {
    if (!this.stage.sense) return 'no-sense';
    return this.exhausted ? 'exhausted' : undefined;
  }

  /** Bắt đầu tập trung về một hướng; trả về false nếu không được. */
  focus(angle: number): boolean {
    if (this.blocked) return false;
    this.aim = angle;
    if (!this.blend) this.angle = angle;
    this.active = true;
    return true;
  }

  aimAt(angle: number): void {
    this.aim = angle;
  }

  release(): void {
    this.active = false;
  }

  /** Trả về true nếu vùng nhìn thấy vừa thay đổi. */
  update(seconds: number): boolean {
    const { angle, blend, scaled } = this;
    const change = this.scale - scaled;
    this.scaled += Math.sign(change) * Math.min(Math.abs(change), SCALE_SPEED * seconds);
    if (this.active || this.drain) {
      this.energy = Math.max(0, this.energy - (this.active ? DRAIN : this.drain) * seconds);
      if (!this.energy) {
        this.exhausted = true;
        this.release();
      }
    } else {
      this.energy = Math.min(MAX_ENERGY, this.energy + RECOVER * seconds);
      if (this.energy >= REUSE_ENERGY) this.exhausted = false;
    }
    this.blend = unit(this.blend + (this.active ? seconds / EXTEND_SECONDS : -seconds / RETRACT_SECONDS));
    if (this.blend && !this.still) this.phase += seconds;
    if (this.active) {
      const turn = wrap(this.aim - this.angle);
      const most = TURN_SPEED * seconds;
      this.angle = wrap(this.angle + Math.max(-most, Math.min(most, turn)));
    }
    return this.blend !== blend || this.angle !== angle || this.scaled !== scaled;
  }

  // Shader trong src/render/fog.ts tính lại đúng công thức này; sửa thì sửa cả hai.
  clarityAt(dx: number, dy: number): number {
    const distance = Math.hypot(dx, dy);
    const circle = unit((this.radius - distance) / fadeOf(this.radius));
    const { fan } = this;
    if (!fan || !distance || distance > this.reach) return circle;
    const { phase } = this;
    const off = wrap(Math.atan2(dy, dx) - this.angle);
    const across = off / (FAN_ANGLE / 2);
    const along = distance / fan;
    const hand = Math.sign(off);
    const sideWave = 0.6 * Math.sin(along * 17 - phase * 2.2 + hand * 1.3) + 0.4 * Math.sin(along * 31 + phase * 1.5 + hand * 2.6);
    const tipWave = 0.6 * Math.sin(across * 7 + phase * 1.7) + 0.4 * Math.sin(across * 13 - phase * 2.3);
    // Khoảng cách tới cạnh bên, đo dọc theo cung tròn. Sát người thì viền ít gợn.
    const side = distance * (FAN_ANGLE / 2 - Math.abs(off)) + fan * SIDE_WAVE * Math.min(1, along * 3) * sideWave;
    const tip = fan * (1 + TIP_WAVE * tipWave) - distance;
    return Math.max(circle, Math.min(unit(tip / fadeOf(fan)), unit(side / Math.min(FAN_EDGE, distance * 0.25))));
  }
}
