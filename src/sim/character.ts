/** Một người đi bộ trên bản đồ. (x, y) là vị trí bàn chân, tính bằng pixel bản đồ. */
import type { Navigator, Point } from './navigator.ts';

/** Pixel bản đồ mỗi giây trên đất bằng. */
export const WALK_SPEED = 60;
const DASH_SPEED = 420;
/** Nhảy vọt: chậm hơn lướt nhưng bay cao, và bật cao chừng này pixel. */
const VAULT_SPEED = 260;
export const VAULT_HEIGHT = 20;
/** Một nhát chém kéo dài chừng này giây. */
export const SWING_SECONDS = 0.3;
/** Một cú nhảy: thời gian trên không, độ cao tính bằng pixel, và nghỉ sau khi chạm đất. */
const JUMP_SECONDS = 0.5;
const JUMP_HEIGHT = 12;
const JUMP_REST = 0.4;
/** Độ cao khi phi hành, và số pixel lên xuống mỗi giây. */
export const FLIGHT_HEIGHT = 26;
const CLIMB_SPEED = 60;
/** Thuấn di gần hơn chừng này thì không đáng. */
const SHORTEST_BLINK = 16;

export class Character {
  x: number;
  y: number;
  facingLeft = false;
  /** Tổng quãng đường đã đi, dùng để chọn khung hình bước chân. */
  travelled = 0;

  /** Hệ số tốc độ đi. */
  pace = 1;
  /** Dáng để vẽ; luật chơi nằm ở Cultivator. */
  sitting = false;
  veiled = false;
  guarding = false;
  lying = false;
  /** Phi hành thì ngồi thay vì đứng. */
  seated = false;
  /** Số giây còn bị trói chân: không bước đi, không nhảy được; lướt đi thì đứt tơ. */
  rooted = 0;
  /** Số giây còn lại của nhát chém đang ra. */
  swinging = 0;
  /** Tốc độ bay; undefined là đang ở dưới đất. Trên không thì đi thẳng, không vướng gì. */
  flight: number | undefined;
  /** Đang cách mặt đất bao nhiêu pixel vì phi hành. */
  altitude = 0;

  /** Số giây đã trôi từ lúc bật nhảy; undefined là đã nghỉ xong. */
  private jumped: number | undefined;
  private dashTo: Point | undefined;
  /** Quãng đường của cú nhảy vọt đang diễn ra; undefined là lướt thường. */
  private vaulting: number | undefined;
  private route: Point[] = [];
  private readonly navigator: Navigator;
  private readonly costAt: (x: number, y: number) => number;

  constructor(start: Point, navigator: Navigator, costAt: (x: number, y: number) => number) {
    this.x = start.x;
    this.y = start.y;
    this.navigator = navigator;
    this.costAt = costAt;
  }

  /** Nơi đang đi tới, hoặc undefined nếu đang đứng yên. */
  get destination(): Point | undefined {
    return this.route.at(-1);
  }

  /** Bắt đầu đi; trả về nơi sẽ dừng lại, có thể khác điểm yêu cầu nếu bị biển chặn. */
  walkTo(target: Point): Point {
    if (this.flight !== undefined) {
      const end = this.navigator.clamp(target);
      this.route = [end];
      return end;
    }
    const { points, end } = this.navigator.findRoute(this, target);
    this.route = points;
    this.swinging = 0;
    return end;
  }

  /** Đi thẳng tới một điểm biết chắc là không vướng gì, khỏi tìm đường. */
  stroll(to: Point): void {
    this.route = [to];
  }

  stop(): void {
    this.route = [];
    this.swinging = 0;
  }

  /** Nguyên anh: một thân nhỏ bay ra từ chỗ này, đi thẳng qua mọi thứ. */
  split(speed: number): Character {
    const soul = new Character(this, this.navigator, this.costAt);
    soul.facingLeft = this.facingLeft;
    soul.flight = speed;
    return soul;
  }

  /** Hiện ra ngay ở phía to, không xa quá length; dưới đất thì lùi về chỗ đứng được. Trả về false nếu không có chỗ. */
  blink(to: Point, length: number): boolean {
    const distance = Math.hypot(to.x - this.x, to.y - this.y);
    for (let far = Math.min(length, distance); far >= SHORTEST_BLINK; far -= 4) {
      const spot = this.navigator.clamp({ x: this.x + ((to.x - this.x) / distance) * far, y: this.y + ((to.y - this.y) / distance) * far });
      if (this.flight === undefined && this.costAt(spot.x, spot.y) <= 0) continue;
      this.stop();
      this.rooted = 0;
      this.dashTo = undefined;
      if (Math.abs(to.x - this.x) > 1) this.facingLeft = to.x < this.x;
      this.x = spot.x;
      this.y = spot.y;
      this.travelled += far;
      return true;
    }
    return false;
  }

  /** Chỗ đứng được ngay dưới chân, hoặc gần nhất nếu dưới chân là nước, nhà cửa, đảo bí cảnh. */
  get ground(): Point {
    return this.costAt(this.x, this.y) > 0 && !this.navigator.isSealed(this.x, this.y) ? { x: this.x, y: this.y } : this.navigator.nearestGround(this);
  }

  swing(): void {
    this.swinging = SWING_SECONDS;
  }

  /** Bật nhảy tại chỗ hoặc trong lúc đi. Trả về false nếu chưa nhảy tiếp được. */
  jump(): boolean {
    if (this.jumped !== undefined || this.dashing || this.rooted) return false;
    this.jumped = 0;
    return true;
  }

  /** Chân đang cách mặt đất bao nhiêu pixel. */
  get lift(): number {
    if (this.vaulting && this.dashTo) {
      const gone = 1 - Math.hypot(this.dashTo.x - this.x, this.dashTo.y - this.y) / this.vaulting;
      return VAULT_HEIGHT * 4 * gone * (1 - gone);
    }
    const t = (this.jumped ?? JUMP_SECONDS) / JUMP_SECONDS;
    return t < 1 ? JUMP_HEIGHT * 4 * t * (1 - t) : 0;
  }

  get dashing(): boolean {
    return this.dashTo !== undefined;
  }

  /** Lướt thẳng về phía to, dừng trước vật cản. Trả về false nếu bị chặn ngay. */
  dash(to: Point, length: number): boolean {
    const distance = Math.hypot(to.x - this.x, to.y - this.y);
    if (!distance) return false;
    const ux = (to.x - this.x) / distance;
    const uy = (to.y - this.y) / distance;
    let free = 0;
    while (free < length && this.costAt(this.x + ux * (free + 1), this.y + uy * (free + 1)) > 0) free++;
    // Chừa một chút để không dính vào tường.
    if (free < length) free -= 3;
    if (free < 8) return false;
    this.stop();
    if (Math.abs(ux) > 0.1) this.facingLeft = ux < 0;
    this.rooted = 0;
    this.vaulting = undefined;
    this.dashTo = { x: this.x + ux * free, y: this.y + uy * free };
    return true;
  }

  /** Nhảy vọt tới to, không xa quá length; cùng luật chặn đường với lướt. */
  vault(to: Point, length: number): boolean {
    if (this.dashing || this.rooted || !this.dash(to, Math.min(length, Math.hypot(to.x - this.x, to.y - this.y)))) return false;
    this.vaulting = Math.hypot(this.dashTo!.x - this.x, this.dashTo!.y - this.y);
    return true;
  }

  /** Chỗ này có đứng được không. */
  isOpen(x: number, y: number): boolean {
    return this.costAt(x, y) > 0;
  }

  /** Nhích thẳng một đoạn ngắn trong lúc đang ra đòn; vướng thì đứng lại. */
  nudge(dx: number, dy: number): void {
    if (this.rooted || this.costAt(this.x + dx, this.y + dy) <= 0) return;
    this.x += dx;
    this.y += dy;
    this.travelled += Math.hypot(dx, dy);
  }

  update(seconds: number): void {
    this.swinging = Math.max(0, this.swinging - seconds);
    this.rooted = this.flight === undefined ? Math.max(0, this.rooted - seconds) : 0;
    const climb = CLIMB_SPEED * seconds;
    this.altitude = this.flight === undefined ? Math.max(0, this.altitude - climb) : Math.min(FLIGHT_HEIGHT, this.altitude + climb);
    if (this.jumped !== undefined) {
      this.jumped += seconds;
      if (this.jumped >= JUMP_SECONDS + JUMP_REST) this.jumped = undefined;
    }
    if (this.dashTo) {
      const { x, y } = this.dashTo;
      const left = Math.hypot(x - this.x, y - this.y);
      const step = Math.min(left, (this.vaulting ? VAULT_SPEED : DASH_SPEED) * seconds);
      if (step === left) {
        this.x = x;
        this.y = y;
        this.dashTo = this.vaulting = undefined;
      } else {
        this.x += ((x - this.x) / left) * step;
        this.y += ((y - this.y) / left) * step;
      }
      this.travelled += step;
      return;
    }
    if (this.rooted) return;
    while (seconds > 0 && this.route.length) {
      const next = this.route[0];
      const dx = next.x - this.x;
      const dy = next.y - this.y;
      const distance = Math.hypot(dx, dy);
      if (Math.abs(dx) > 0.5) this.facingLeft = dx < 0;
      const speed = this.flight ?? (WALK_SPEED * this.pace) / Math.max(1, this.costAt(this.x, this.y));
      // Mỗi bước tối đa 1 pixel để tốc độ đổi đúng lúc sang loại đất khác.
      const step = Math.min(distance, 1, speed * seconds);
      if (step === distance) {
        this.x = next.x;
        this.y = next.y;
        this.route.shift();
      } else {
        this.x += (dx / distance) * step;
        this.y += (dy / distance) * step;
      }
      this.travelled += step;
      seconds -= step / speed;
    }
  }
}
