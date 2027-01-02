/**
 * Tìm đường đi bộ trên bản đồ bằng A*, tính trên lưới thô CELL×CELL pixel.
 * Đường ưu tiên đất dễ đi, tránh hẳn chỗ có độ khó 0 (biển, dung nham, nhà).
 */
export interface Point {
  x: number;
  y: number;
}

export interface Route {
  /** Các điểm cần đi qua, không gồm điểm xuất phát. */
  points: Point[];
  /** Nơi sẽ dừng lại: điểm được yêu cầu, hoặc chỗ gần nhất đi bộ tới được. */
  end: Point;
}

/** Đủ nhỏ để lọt qua khe 32 pixel giữa hai căn nhà. */
const CELL = 16;

/** Độ khó của ô vuông size×size có góc trên trái ở (x, y); 0 nếu có chỗ không đi được. */
export type AreaCost = (x: number, y: number, size: number) => number;
const STEPS = [
  [1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1],
  [1, 1, Math.SQRT2], [-1, 1, Math.SQRT2], [1, -1, Math.SQRT2], [-1, -1, Math.SQRT2],
];

export class Navigator {
  private readonly cols: number;
  private readonly rows: number;
  /** Độ khó của từng ô; 0 nếu ô chạm chỗ không đi được. */
  private readonly cost: Float32Array;
  /** Số hiệu vùng đất liền nhau của từng ô, để biết ngay có đi tới được không. */
  private readonly area: Int32Array;
  /** Bảng nháp của lần tìm đường, dùng lại cho khỏi cấp phát cả thế giới mỗi cú nhấp; chỉ dọn những ô đã đụng tới. */
  private readonly spent: Float32Array;
  private readonly previous: Int32Array;
  private readonly done: Uint8Array;
  /** Chỗ không ai tự đáp xuống được, như đảo bí cảnh. */
  readonly isSealed: (x: number, y: number) => boolean;

  constructor(width: number, height: number, areaCost: AreaCost, isSealed: (x: number, y: number) => boolean = () => false) {
    this.isSealed = isSealed;
    this.cols = Math.floor(width / CELL);
    this.rows = Math.floor(height / CELL);
    this.cost = new Float32Array(this.cols * this.rows);
    this.area = new Int32Array(this.cols * this.rows);
    this.spent = new Float32Array(this.cols * this.rows).fill(Infinity);
    this.previous = new Int32Array(this.cols * this.rows);
    this.done = new Uint8Array(this.cols * this.rows);
    for (let i = 0; i < this.cost.length; i++) {
      this.cost[i] = areaCost((i % this.cols) * CELL, Math.floor(i / this.cols) * CELL, CELL);
    }
    this.markAreas();
  }

  findRoute(from: Point, to: Point): Route {
    const start = this.nearestCell(from, () => true);
    if (start < 0) return { points: [], end: from };
    const goal = this.nearestCell(to, (i) => this.area[i] === this.area[start]);
    const end = this.cellAt(to) === goal ? to : this.center(goal);
    const cells = this.search(start, goal).map((i) => this.center(i));
    // Thay tâm ô đầu và cuối bằng đúng điểm đang đứng và điểm cần tới.
    const path = [from, ...cells.slice(1, -1), end];
    return { points: this.straighten(path), end };
  }

  /** Kéo một điểm vào trong thế giới. */
  clamp(p: Point): Point {
    const within = (v: number, cells: number) => Math.max(1, Math.min(cells * CELL - 1, v));
    return { x: within(p.x, this.cols), y: within(p.y, this.rows) };
  }

  /** Chỗ đứng được gần nhất, trừ nơi bị phong: chính ô đang ở trên, hoặc tâm ô trống gần nhất. */
  nearestGround(p: Point): Point {
    const cell = this.nearestCell(p, (i) => {
      const { x, y } = this.center(i);
      return !this.isSealed(x, y);
    });
    return cell < 0 || cell === this.cellAt(p) ? { x: p.x, y: p.y } : this.center(cell);
  }

  /** Đi bộ từ a tới b được không. b phải nằm trong ô đi được; a thì lấy ô gần nhất. */
  joined(a: Point, b: Point): boolean {
    const goal = this.cellAt(b);
    if (goal < 0 || !this.cost[goal]) return false;
    const start = this.nearestCell(a, () => true);
    return start >= 0 && this.area[start] === this.area[goal];
  }

  private markAreas(): void {
    let next = 0;
    for (let seed = 0; seed < this.cost.length; seed++) {
      if (!this.cost[seed] || this.area[seed]) continue;
      this.area[seed] = ++next;
      const stack = [seed];
      while (stack.length) {
        const i = stack.pop()!;
        for (const [dx, dy] of STEPS) {
          const j = this.neighbor(i, dx, dy);
          if (j < 0 || this.area[j]) continue;
          this.area[j] = next;
          stack.push(j);
        }
      }
    }
  }

  /** Ô kế bên đi được, hoặc -1. Không cho đi chéo qua góc bị chặn. */
  private neighbor(i: number, dx: number, dy: number): number {
    const x = (i % this.cols) + dx;
    const y = Math.floor(i / this.cols) + dy;
    if (x < 0 || y < 0 || x >= this.cols || y >= this.rows) return -1;
    const j = y * this.cols + x;
    if (!this.cost[j]) return -1;
    if (dx && dy && (!this.cost[i + dx] || !this.cost[j - dx])) return -1;
    return j;
  }

  private cellAt(p: Point): number {
    const x = Math.floor(p.x / CELL);
    const y = Math.floor(p.y / CELL);
    return x < 0 || y < 0 || x >= this.cols || y >= this.rows ? -1 : y * this.cols + x;
  }

  private center(i: number): Point {
    return { x: (i % this.cols) * CELL + CELL / 2, y: Math.floor(i / this.cols) * CELL + CELL / 2 };
  }

  private nearestCell(p: Point, accept: (cell: number) => boolean): number {
    const here = this.cellAt(p);
    if (here >= 0 && this.cost[here] && accept(here)) return here;
    let best = -1;
    let bestDistance = Infinity;
    for (let i = 0; i < this.cost.length; i++) {
      if (!this.cost[i] || !accept(i)) continue;
      const c = this.center(i);
      const d = (c.x - p.x) ** 2 + (c.y - p.y) ** 2;
      if (d < bestDistance) {
        bestDistance = d;
        best = i;
      }
    }
    return best;
  }

  /** A*: trả về các ô từ start tới goal. Hai ô luôn cùng vùng nên luôn có đường. */
  private search(start: number, goal: number): number[] {
    const goalX = goal % this.cols;
    const goalY = Math.floor(goal / this.cols);
    const estimate = (i: number) => {
      const dx = Math.abs((i % this.cols) - goalX);
      const dy = Math.abs(Math.floor(i / this.cols) - goalY);
      return Math.max(dx, dy) + (Math.SQRT2 - 1) * Math.min(dx, dy);
    };
    const { spent, previous, done } = this;
    const touched = [start];
    const open = new Heap();
    spent[start] = 0;
    open.push(start, estimate(start));
    while (open.size) {
      const i = open.pop();
      if (i === goal) break;
      if (done[i]) continue;
      done[i] = 1;
      for (const [dx, dy, length] of STEPS) {
        const j = this.neighbor(i, dx, dy);
        if (j < 0 || done[j]) continue;
        const total = spent[i] + (length * (this.cost[i] + this.cost[j])) / 2;
        if (total >= spent[j]) continue;
        if (spent[j] === Infinity) touched.push(j);
        spent[j] = total;
        previous[j] = i;
        open.push(j, total + estimate(j));
      }
    }
    const path = [goal];
    while (path[path.length - 1] !== start) path.push(previous[path[path.length - 1]]);
    for (const i of touched) {
      spent[i] = Infinity;
      done[i] = 0;
    }
    return path.reverse();
  }

  /** Bỏ các điểm gãy khúc thừa khi đi thẳng cũng không tốn sức hơn. */
  private straighten(path: Point[]): Point[] {
    const result: Point[] = [];
    let anchor = 0;
    while (anchor < path.length - 1) {
      let next = anchor + 1;
      let along = this.lineCost(path[anchor], path[next]);
      while (next + 1 < path.length) {
        along += this.lineCost(path[next], path[next + 1]);
        if (this.lineCost(path[anchor], path[next + 1]) > along * 1.02) break;
        next++;
      }
      result.push(path[next]);
      anchor = next;
    }
    return result;
  }

  /** Công sức đi thẳng từ a tới b; Infinity nếu bị chặn. */
  private lineCost(a: Point, b: Point): number {
    const length = Math.hypot(b.x - a.x, b.y - a.y);
    const steps = Math.max(1, Math.ceil(length));
    let sum = 0;
    for (let k = 0; k <= steps; k++) {
      const c = this.cost[this.cellAt({ x: a.x + ((b.x - a.x) * k) / steps, y: a.y + ((b.y - a.y) * k) / steps })];
      if (!c) return Infinity;
      sum += c;
    }
    return (sum / (steps + 1)) * length;
  }
}

/** Hàng đợi ưu tiên: lấy ra ô có điểm nhỏ nhất. */
class Heap {
  private readonly items: number[] = [];
  private readonly scores: number[] = [];

  get size(): number {
    return this.items.length;
  }

  push(item: number, score: number): void {
    let i = this.items.length;
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (this.scores[parent] <= score) break;
      this.items[i] = this.items[parent];
      this.scores[i] = this.scores[parent];
      i = parent;
    }
    this.items[i] = item;
    this.scores[i] = score;
  }

  pop(): number {
    const top = this.items[0];
    const item = this.items.pop()!;
    const score = this.scores.pop()!;
    const size = this.items.length;
    if (size > 0) {
      let i = 0;
      for (;;) {
        let child = i * 2 + 1;
        if (child >= size) break;
        if (child + 1 < size && this.scores[child + 1] < this.scores[child]) child++;
        if (this.scores[child] >= score) break;
        this.items[i] = this.items[child];
        this.scores[i] = this.scores[child];
        i = child;
      }
      this.items[i] = item;
      this.scores[i] = score;
    }
    return top;
  }
}
