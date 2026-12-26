/** Một người đi bộ trên bản đồ. (x, y) là vị trí bàn chân, tính bằng pixel bản đồ. */
import type { Navigator, Point } from './navigator.ts';

/** Pixel bản đồ mỗi giây trên đất bằng. */
const WALK_SPEED = 60;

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
    const { points, end } = this.navigator.findRoute(this, target);
    this.route = points;
    return end;
  }

  stop(): void {
    this.route = [];
  }

  update(seconds: number): void {
    while (seconds > 0 && this.route.length) {
      const next = this.route[0];
      const dx = next.x - this.x;
      const dy = next.y - this.y;
      const distance = Math.hypot(dx, dy);
      if (Math.abs(dx) > 0.5) this.facingLeft = dx < 0;
      const speed = (WALK_SPEED * this.pace) / Math.max(1, this.costAt(this.x, this.y));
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
