/**
 * Hiệu ứng đột phá lên cảnh giới mới: hào quang Trúc Cơ, thiên kiếp Kim Đan, tâm ma và pháp tướng Nguyên Anh.
 * Chỉ để nhìn, không ảnh hưởng luật chơi. Vẽ lên hai mặt, một ở sau và một ở trước nhân vật.
 */
import type { GateKind, GreatGate } from '../sim/breakthrough.ts';
import { SOUL_SPRITE } from './characterSprites.ts';
import { grain, PixelPaint } from './pixelPaint.ts';

/** Lần đột phá đang diễn ra, của người chơi hay của người khác: cửa ải nào, đã xung quan mấy lần. */
export interface Ordeal {
  readonly kind: GateKind;
  readonly strokes: { readonly length: number };
}

/** Khung vẽ, và chỗ chân nhân vật trong khung. */
export const SCENE = { width: 360, height: 330, footX: 180, footY: 205 };
/** Hiệu ứng thành công dài bao nhiêu giây. */
export const LASTING: Record<GreatGate, number> = { major: 5, core: 6, soul: 8.2 };
/** Thất bại thì mây tan, tâm ma ập vào trong chừng này giây. */
const FAILING = 1.2;
/** Giữa đám mây kiếp, nơi tia sét bắt đầu; cao hơn nữa thì các bảng ở đầu màn hình che mất. */
const CLOUD_Y = SCENE.footY - 116;
const DEMONS_PER_CHARGE = 3;

const { footX: CX, footY: CY } = SCENE;
const GOLD = ['#fff3c4', '#ffd25e', '#e0a030'] as const;
const BLUE = ['#e8f6ff', '#86c5ff', '#3f7fe0'] as const;
const DEMON = ['....ddd....', '...ddddd...', '..ddddddd..', '..dderder..', '..ddddddd..', '.d.ddmmd.d.', 'ddddddddddd', 'd.ddddddd.d', '...ddddd...', '...dddd....', '....ddd....', '.....dd....', '......d....'];

const clamp = (v: number) => Math.max(0, Math.min(1, v));
const ease = (v: number) => clamp(v) ** 2 * (3 - 2 * clamp(v));
/** Đi được bao nhiêu phần từ lúc a tới lúc b. */
const part = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
/** Số lẻ cố định theo n, để hạt không nhảy lung tung giữa các khung hình. */
const rnd = (n: number) => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};

/** Màu mây kiếp từ tối tới sáng, và khi bị lôi quang hắt vào. */
const STORM = ['#1a162b', '#272139', '#39324f', '#504968', '#6f688a', '#958eae'];
const LIT = ['#2c2455', '#43387f', '#6353b8', '#8a7bff', '#b9afff', '#f0ecff'];
/** Từng cụm mây: xa mắt mây bao nhiêu, xoay nhanh chậm, cao thấp, to nhỏ. */
const PUFFS = [
  { count: 16, reach: 128, size: 12, speed: 0.1, rise: 3 },
  { count: 15, reach: 98, size: 18, speed: 0.16, rise: -1 },
  { count: 12, reach: 68, size: 20, speed: 0.22, rise: -6 },
  { count: 9, reach: 38, size: 19, speed: 0.3, rise: -12 },
  { count: 4, reach: 12, size: 16, speed: 0.38, rise: -22 },
].flatMap(({ count, reach, size, speed, rise }, ring) => Array.from({ length: count }, (_, i) => {
  const seed = ring * 50 + i;
  return { seed, speed, angle: ((i + rnd(seed) * 0.6) / count) * Math.PI * 2, reach: reach * (0.9 + rnd(seed + 11) * 0.25), size: size * (0.8 + rnd(seed + 23) * 0.45), rise: rise + (rnd(seed + 31) - 0.5) * 8 };
}));

/** Lôi quang ở mắt mây hắt tới điểm này bao nhiêu: gần thì sáng rực, xa thì chỉ ám tím. */
const glowAt = (x: number, y: number, energy: number) => energy * (1.55 - Math.hypot(x - CX, (y - CLOUD_Y - 14) * 1.6) / 68);

export class AscentScene {
  readonly back = new PixelPaint(SCENE.width, SCENE.height);
  readonly front = new PixelPaint(SCENE.width, SCENE.height);
  /** Trời tối lại quanh thiên kiếp và tâm ma, 0 tới 1. */
  gloom = 0;

  /** Chỗ đã có mây trong lần vẽ này. */
  private readonly covered = new Uint8Array(SCENE.width * SCENE.height);
  private clock = 0;
  private kind: GreatGate | undefined;
  private phase: 'trial' | 'won' | 'lost' | undefined;
  /** Số giây của giai đoạn đang diễn ra. */
  private age = 0;
  private strokes = 0;
  /** Lúc xung quan gần nhất, tính theo clock; mỗi lần là một đạo sét. */
  private struckAt = -9;
  /** Sét kiếp đã giáng mấy lần từ lúc mở game, để biết lúc nào vừa có thêm một đạo. */
  bolts = 0;
  /** Lúc từng tâm ma hiện ra, tính theo clock. */
  private demons: number[] = [];
  private onDone: (() => void) | undefined;

  get busy(): boolean {
    return this.phase !== undefined || this.gloom > 0;
  }

  /** Đang chiếu cảnh thành công: nhân vật ngồi yên cho tới khi người chơi làm việc khác. */
  get triumphant(): boolean {
    return this.phase === 'won';
  }

  /** Sắc trời đang phủ xuống. */
  get shadow(): readonly [number, number, number] {
    return this.kind === 'soul' ? [0.66, 0.64, 0.72] : [0.58, 0.59, 0.68];
  }

  /** Đột phá thành công; done được gọi một lần khi chiếu xong. */
  celebrate(kind: GreatGate, done: () => void): void {
    this.onDone = done;
    if (this.kind === 'core' && kind === 'core') this.strike();
    this.kind = kind;
    this.enter('won');
  }

  /** Bỏ hiệu ứng đang chiếu, không gọi done. */
  cancel(): void {
    this.phase = undefined;
    this.onDone = undefined;
  }

  /** Gọi sau khi đã nhận mọi sự kiện của bước này, để không nhầm thành công với thất bại. */
  tick(seconds: number, trial: Ordeal | undefined): void {
    this.clock += seconds;
    this.age += seconds;
    if (trial && trial.kind !== 'minor') this.follow(trial.kind, trial);
    else if (this.phase === 'trial') {
      // Đạo sét cuối cùng vẫn đánh xuống dù thành hay bại.
      this.strike();
      this.enter('lost');
    }
    if (this.phase === 'lost' && this.age >= FAILING) this.phase = undefined;
    if (this.phase === 'won' && this.age >= LASTING[this.kind!]) {
      const done = this.onDone;
      this.cancel();
      done?.();
    }
    const dark = this.phase === 'trial' ? this.kind !== 'major' : this.phase === 'won' && this.kind === 'core' && this.age < 4.4;
    this.gloom = clamp(this.gloom + (dark ? seconds / 1.2 : -seconds / (this.kind === 'soul' ? 0.7 : 1.3)));
  }

  private follow(kind: GreatGate, trial: Ordeal): void {
    if (this.phase !== 'trial') {
      this.kind = kind;
      this.onDone = undefined;
      this.strokes = 0;
      this.struckAt = -9;
      this.demons = [];
      this.enter('trial');
    }
    if (trial.strokes.length > this.strokes) {
      this.strokes = trial.strokes.length;
      this.strike();
    }
    // Mỗi lần vận khí thêm một tốp tâm ma.
    if (kind === 'soul') while (this.demons.length < (this.strokes + 1) * DEMONS_PER_CHARGE) this.demons.push(this.clock + (this.demons.length % DEMONS_PER_CHARGE) * 0.35);
  }

  /** Chỉ kết đan mới có sét; cửa ải khác thì đây chỉ là lúc linh khí loé lên. */
  private strike(): void {
    this.struckAt = this.clock;
    if (this.kind === 'core') this.bolts++;
  }

  private enter(phase: 'trial' | 'won' | 'lost'): void {
    this.phase = phase;
    this.age = 0;
  }

  /** Vẽ lại hai mặt; still là người chơi bật giảm chuyển động, chỉ còn quầng sáng đứng yên. */
  draw(still: boolean): void {
    this.back.clear();
    this.front.clear();
    const { kind, phase, age } = this;
    if (still) {
      if (phase === 'won') this.halo(this.back, CX, CY - 7, 60, 0.9, 0, kind === 'soul' ? BLUE : GOLD);
      return;
    }
    if (kind === 'core') {
      // Mây vẽ sau để che gốc tia sét.
      this.bolt(this.strokes * 17 + 5, this.clock - this.struckAt);
      this.cloud(ease(this.gloom));
    }
    if (phase === 'trial') this.gather(kind === 'major' ? '#ffd25e' : kind === 'core' ? '#8fe3d0' : '#86c5ff');
    if (kind === 'soul' && phase !== undefined) this.haunt();
    if (phase !== 'won') return;
    if (kind === 'major') this.drawFoundation(age);
    else if (kind === 'core') this.drawCore(age);
    else this.drawSoul(age);
  }

  /** Hào quang vàng toả ra, sóng sáng lan trên mặt đất. */
  private drawFoundation(s: number): void {
    const { back } = this;
    const on = part(s, 0, 0.5) * (1 - part(s, 4.2, 5));
    for (const delay of [0, 0.45, 0.9]) {
      const q = part(s, delay, delay + 1.1);
      if (q > 0 && q < 1) this.ring(back, CX, CY - 1, 8 + q * 105, 2.2, GOLD[delay ? 1 : 0], 1 - q, 0.5);
    }
    this.halo(back, CX, CY - 7, Math.round(22 + 50 * ease(s / 0.7) + 3 * Math.sin(s * 3)), on * 1.15, s * 1.2, GOLD);
    this.motes(46, [GOLD[0], GOLD[1]], on, 60);
  }

  /** Linh lực xoáy về cô đọng thành viên đan, rồi viên đan đi vào đan điền. */
  private drawCore(s: number): void {
    const { back, front } = this;
    const top = CY - 34;
    if (s > 0.7 && s < 3.6) {
      const tight = 1 - part(s, 0.7, 3.5) * 0.35;
      for (let i = 0; i < 150; i++) {
        if (rnd(i + 5) > part(s, 0.7, 1.3)) continue;
        const q = (s * 0.55 + rnd(i)) % 1;
        const reach = (95 * (1 - q) ** 1.3 + 3) * tight;
        const angle = rnd(i + 40) * 0.5 + Math.floor(rnd(i + 9) * 4) * 1.571 + q * 5.2 + s * 0.4;
        back.dot(CX + Math.cos(angle) * reach, top + Math.sin(angle) * reach * 0.62, q > 0.75 ? '#fff3c4' : q > 0.4 ? '#8fe3d0' : '#4fb8a8', q > 0.6 ? 2 : 1);
      }
    }
    if (s > 1.3 && s < 4.7) {
      const down = ease(part(s, 3.7, 4.6));
      const size = Math.max(1, Math.round(5 * ease(part(s, 1.3, 3.3)) - 2 * down));
      const y = Math.round(top + (CY - 5 - top) * down);
      this.halo(front, CX, y, size * 3 + 4, 0.8, s * 3, GOLD);
      for (let j = -size; j <= size; j++) {
        for (let i = -size; i <= size; i++) if (Math.hypot(i, j) <= size + 0.3) front.dot(CX + i, y + j, i + j < -size * 0.6 ? '#fffbe6' : i + j > size * 0.7 ? '#c98a2e' : '#ffd25e');
      }
    }
    if (s > 4.6) this.settle(part(s, 4.6, 5.8), s, '#ffd25e');
  }

  /** Hào quang hất văng tâm ma, linh khí tụ thành dòng, pháp tướng hiện ra rồi thu lại thành nguyên anh. */
  private drawSoul(s: number): void {
    const { back, front } = this;
    const pull = part(s, 0.6, 1.2) * (1 - part(s, 2.5, 3));
    const grow = ease(part(s, 2.6, 3.7));
    const shrink = ease(part(s, 4.9, 5.9));
    this.halo(back, CX, CY - (s > 2.6 && s < 4.9 ? 22 : 10), Math.round(18 + 70 * ease(s / 0.8) - 44 * shrink - 52 * ease(pull)), 0.95 * (1 - part(s, 7.1, 8)), s, BLUE);
    for (const delay of [0, 0.25]) {
      const q = part(s, delay, delay + 0.9);
      if (q > 0 && q < 1) this.ring(back, CX, CY - 5, 6 + q * 150, 3.5, BLUE[delay ? 1 : 0], 1.1 - q, 0.62);
    }
    if (s > 0.6 && s < 2.7) {
      this.streams(s, part(s, 0.6, 1.45), part(s, 2, 2.65));
      const q = (s * 1.8) % 1;
      this.ring(back, CX, CY - 5, 26 * (1 - q) + 4, 1.4, BLUE[0], pull * q, 0.6);
    }
    if (s > 2.6 && s < 5.9) this.giant(Math.round(CY + 2 - shrink * 26), Math.max(12, Math.round(14 + 82 * grow - 84 * shrink)), clamp(grow * 1.4));
    if (s > 2.6) this.motes(30, [BLUE[0], BLUE[1]], 1 - part(s, 6.3, 7.3), 80);
    if (s >= 5.9 && s < 7.1) {
      const down = ease(part(s, 6.3, 7.1));
      this.halo(front, CX, Math.round(CY - 29 + down * 22), 13, 0.7, s * 2, GOLD);
      const { rows, colors } = SOUL_SPRITE;
      // Chìm dần vào người từ chân lên đầu.
      const left = rows.slice(0, Math.max(3, rows.length - Math.round(down * 8)));
      const foot = Math.round(CY - 24 + down * 16);
      left.forEach((row, j) => [...row].forEach((c, i) => colors[c] && front.dot(CX - 4 + i, foot - left.length + 1 + j, `#${colors[c]}`)));
    }
    if (s > 7) this.settle(part(s, 7, 8.1), s, BLUE[1]);
  }

  /** Vừa nhập vào người: một vòng sáng toả ra, đan điền còn sáng. */
  private settle(q: number, time: number, color: string): void {
    this.ring(this.back, CX, CY - 5, 4 + q * 48, 2, color, 1 - q, 0.6);
    this.halo(this.back, CX, CY - 5, 20, 1 - q, time, GOLD);
    if (q < 1) this.front.dot(CX - 1, CY - 5, '#fff3c4', 2, 2);
  }

  /** Lúc vận khí: đốm sáng từ xung quanh bay vào người. */
  private gather(color: string): void {
    for (let i = 0; i < 16; i++) {
      const q = (this.clock * 0.8 + rnd(i)) % 1;
      const angle = rnd(i + 20) * Math.PI * 2;
      this.back.dot(CX + Math.cos(angle) * 34 * (1 - q), CY - 7 + Math.sin(angle) * 20 * (1 - q), color);
    }
  }

  private motes(count: number, colors: readonly [string, string], power: number, rise: number): void {
    for (let i = 0; i < count; i++) {
      if (rnd(i + 90) > power) continue;
      const q = (this.clock * 0.45 + rnd(i)) % 1;
      this.back.dot(CX + (rnd(i + 7) - 0.5) * 70 * (1 - q * 0.3), CY - 4 - q * rise, colors[q < 0.5 ? 0 : 1], 1, rnd(i + 3) > 0.6 ? 2 : 1);
    }
  }

  /** Quầng sáng có tia, đậm ở giữa, tan dần bằng chấm. */
  private halo(paint: PixelPaint, cx: number, cy: number, radius: number, power: number, spin: number, colors: readonly [string, string, string]): void {
    if (power <= 0) return;
    for (let y = -radius; y <= radius; y++) {
      for (let x = -radius; x <= radius; x++) {
        const d = Math.hypot(x, y) / radius;
        if (d >= 1) continue;
        const ray = 0.55 + 0.45 * Math.cos(Math.atan2(y, x) * 12 + spin);
        const band = d + (grain(cx + x + 2, cy + y + 1) - 0.5) * 0.34 + (1 - ray) * 0.1;
        paint.mist(cx + x, cy + y, colors[band < 0.2 ? 0 : band < 0.58 ? 1 : 2], (1 - d) * (1 - d * 0.35) * (0.45 + 0.75 * ray) * power);
      }
    }
  }

  private ring(paint: PixelPaint, cx: number, cy: number, radius: number, width: number, color: string, density: number, flat: number): void {
    const reach = Math.ceil(radius + width);
    for (let y = -Math.ceil(reach * flat); y <= reach * flat; y++) {
      for (let x = -reach; x <= reach; x++) if (Math.abs(Math.hypot(x, y / flat) - radius) < width) paint.mist(cx + x, cy + y, color, density);
    }
  }

  /** Mây kiếp: từng cụm mây tròn xoay quanh mắt mây, cụm phía trước che cụm phía sau; lôi quang ở mắt mây hắt sáng vào trong. */
  private cloud(power: number): void {
    if (power <= 0) return;
    const t = this.clock;
    const since = t - this.struckAt;
    const flash = since < 0.5 ? 1 - since / 0.5 : 0;
    // Càng nhiều lần xung quan thì lôi quang tích càng đậm; kết đan xong thì tắt dần.
    const charge = this.phase === 'trial' ? 0.3 + this.strokes * 0.1 + 0.08 * Math.sin(t * 2.6) : 0;
    const puffs = PUFFS.map((p) => {
      const angle = p.angle + t * p.speed;
      // Lúc tụ thì từ ngoài cuộn vào, lúc tan thì giãn ra.
      const reach = p.reach + (1 - power) * (20 + p.reach * 0.35);
      return { ...p, x: Math.round(CX + Math.cos(angle) * reach), y: Math.round(CLOUD_Y + p.rise + Math.sin(angle) * reach * 0.2), depth: Math.sin(angle) * p.reach - p.rise * 2, size: p.size * (0.45 + 0.55 * power) * (1 + 0.05 * Math.sin(t * 0.9 + p.seed)) };
    }).sort((p, q) => q.depth - p.depth);
    // Vẽ từ cụm gần nhất: chỗ nào đã có mây thì cụm sau khỏi tính, nhanh gấp mấy lần vẽ đè.
    this.covered.fill(0);
    const energy = Math.min(1, charge * power + flash);
    for (const puff of puffs) this.puff(puff, power, energy);
    this.hollow(power, energy);
    if (this.phase === 'trial' && power > 0.9) this.crackle(t);
  }

  /** Lòng mây tối, lót sau các cụm để khe hở giữa chúng không lộ mặt đất. */
  private hollow(power: number, energy: number): void {
    for (let j = -24; j <= 24; j++) {
      for (let i = -96; i <= 96; i++) {
        const [px, py] = [CX + i, CLOUD_Y + j];
        const d = Math.hypot(i / 96, j / 24);
        if (d >= 1 || this.covered[py * SCENE.width + px]) continue;
        const glow = glowAt(px, py, energy) + (grain(px, py) - 0.5) * 0.3;
        this.front.mist(px, py, glow > 0.9 ? LIT[3] : glow > 0.55 ? LIT[1] : glow > 0.3 ? LIT[0] : STORM[0], (power * 1.5 - 0.5) * Math.min(1.1, (1 - d) * 5));
      }
    }
  }

  /** Một cụm mây: khối tròn sần, sáng ở trên bên trái, tối ở bụng. */
  private puff({ x, y, size, seed, reach, depth }: { x: number; y: number; size: number; seed: number; reach: number; depth: number }, power: number, energy: number): void {
    const most = Math.ceil(size * 1.13);
    const thin = part(reach, 100, 150) * 0.75;
    const shade = clamp((depth + 110) / 220) * 1.1 - 0.5;
    for (let j = -Math.ceil(most * 0.8); j <= most * 0.8; j++) {
      for (let i = -most; i <= most; i++) {
        const px = x + i;
        const py = y + j;
        if (px < 0 || px >= SCENE.width || py < 0 || this.covered[py * SCENE.width + px]) continue;
        const v = j / 0.8;
        const far = Math.sqrt(i * i + v * v);
        if (far > most) continue;
        const angle = Math.atan2(v, i);
        const edge = size * (1 + 0.07 * Math.sin(angle * 5 + seed) + 0.06 * Math.sin(angle * 8 - seed * 2));
        const d = far / edge;
        if (d >= 1) continue;
        const noise = (grain(px, py) - 0.5) * 0.6;
        // Sáng như một quả cầu; cụm càng lùi ra sau và càng thấp thì càng khuất.
        const light = ((-0.42 * i - 0.72 * v) / edge + 0.55 * Math.sqrt(1 - d * d)) * 3.5 + 0.45 + shade - (py - CLOUD_Y) * 0.035;
        const glow = glowAt(px, py, energy);
        const lit = glow + noise * 0.35 > 0.3;
        const ramp = lit ? LIT : STORM;
        const tone = Math.max(0, Math.min(STORM.length - 1, Math.round((lit ? light * 0.65 + glow * 2.6 - 0.9 : light) + noise)));
        // Rìa ngoài của cả đám tan dần bằng chấm.
        if (power * 1.1 - thin * (0.35 + d * 0.65) <= grain(px, py) + 0.03) continue;
        this.front.dot(px, py, ramp[tone]);
        this.covered[py * SCENE.width + px] = 1;
      }
    }
  }

  /** Tia điện nhỏ chạy trên mặt mây, mỗi lúc một chỗ. */
  private crackle(time: number): void {
    const beat = Math.floor(time / 0.55);
    const age = time / 0.55 - beat;
    if (age > 0.3) return;
    let x = CX + (rnd(beat) - 0.5) * 150;
    let y = CLOUD_Y + (rnd(beat + 0.5) - 0.3) * 26;
    const way = rnd(beat + 3) > 0.5 ? 1 : -1;
    for (let n = 0; n < 5; n++) {
      const [dx, dy] = [way * (4 + rnd(beat * 7 + n) * 5), (rnd(beat * 5 + n) - 0.5) * 12];
      for (let k = 0; k < 9; k++) this.front.dot(x + (dx * k) / 9, y + (dy * k) / 9, age < 0.15 ? '#fdfbff' : '#a99cff');
      x += dx;
      y += dy;
    }
  }

  /** Một đạo thiên lôi từ mây đánh xuống đỉnh đầu; age là số giây từ lúc đánh. */
  private bolt(seed: number, age: number): void {
    if (age < 0 || age > 0.42) return;
    const { front, back } = this;
    const shown = clamp(age / 0.06);
    const fade = 1 - part(age, 0.18, 0.42);
    const top = CLOUD_Y + 8;
    const end = CY - 21;
    let x = CX + (rnd(seed) - 0.5) * 50;
    let y = top;
    const points: [number, number][] = [[x, y]];
    while (y < end) {
      y = Math.min(end, y + 7 + rnd(seed + points.length) * 7);
      const q = (y - top) / (end - top);
      x = y >= end ? CX : x + (CX - x) * q * 0.6 + (rnd(seed * 3 + points.length) - 0.5) * 20 * (1 - q * 0.6);
      points.push([x, y]);
    }
    const line = ([ax, ay]: [number, number], [bx, by]: [number, number], width: number, color: string) => {
      const steps = Math.ceil(Math.max(Math.abs(bx - ax), Math.abs(by - ay)));
      for (let i = 0; i <= steps; i++) {
        const py = Math.round(ay + ((by - ay) * i) / steps);
        if ((py - top) / (end - top) > shown) continue;
        for (let k = 0; k < width; k++) front.mist(Math.round(ax + ((bx - ax) * i) / steps) - (width >> 1) + k, py, color, fade * 1.1);
      }
    };
    for (let i = 1; i < points.length; i++) line(points[i - 1], points[i], 7, '#8a7bff');
    for (let i = 1; i < points.length; i++) {
      line(points[i - 1], points[i], 3, '#fdfbff');
      if (i % 3 !== 1 || i >= points.length - 2) continue;
      const side = rnd(seed + i) > 0.5 ? 1 : -1;
      const [px, py] = points[i];
      line([px, py], [px + side * 9, py + 8], 2, '#c9c0ff');
      line([px + side * 9, py + 8], [px + side * 13, py + 17], 1, '#a99cff');
    }
    if (shown < 1) return;
    this.ring(back, CX, CY - 1, 5 + age * 70, 1.6, '#c9c0ff', fade, 0.5);
    for (let i = 0; i < 14; i++) {
      const angle = rnd(seed + i) * Math.PI;
      const reach = age * (50 + 60 * rnd(i + 4));
      front.dot(CX + Math.cos(angle) * reach, CY - 4 - Math.sin(angle) * reach * 0.7 + age * age * 70, i % 2 ? '#fdfbff' : '#8a7bff', 1, 2);
    }
  }

  /** Tâm ma lởn vởn quanh người; thành công thì bị hất văng, thất bại thì ập vào. */
  private haunt(): void {
    const { clock, age, phase } = this;
    this.demons.forEach((born, i) => {
      let density = part(clock, born, born + 0.7) * 0.95;
      let reach = 46 + 14 * Math.sin(clock * 1.1 + i * 2) - this.strokes * 4;
      if (phase === 'won') {
        const flung = Math.max(0, age - 0.12);
        reach += ease(flung / 0.9) * 150;
        density *= 1 - part(flung, 0.35, 0.9);
      } else if (phase === 'lost') {
        reach *= 1 - ease(age / 0.8);
        density *= 1 - part(age, 0.6, 1.1);
      }
      if (density <= 0) return;
      const angle = (i % 3) * 2.094 + Math.floor(i / 3) * 0.7 + clock * 0.45 + Math.sin(clock * 0.9 + i) * 0.12;
      const depth = Math.sin(angle) * reach * 0.58;
      this.demon(depth > 0 ? this.front : this.back, Math.round(CX + Math.cos(angle) * reach), Math.round(CY - 10 + depth + Math.sin(clock * 3 + i) * 2), Math.cos(angle) > 0, density, clock * 5 + i);
    });
  }

  private demon(paint: PixelPaint, x: number, y: number, flipped: boolean, density: number, sway: number): void {
    DEMON.forEach((row, j) => {
      const drift = j > 7 ? Math.round(Math.sin(sway + j * 0.8) * (j - 7) * 0.35) : 0;
      [...row].forEach((c, i) => {
        if (c === '.') return;
        const px = x + (flipped ? 10 - i : i) - 5 + drift;
        const py = y + j - 7;
        if (c === 'e' || c === 'r') density > 0.35 && paint.dot(px, py, c === 'e' ? '#ff5a4a' : '#b02a3a');
        else paint.mist(px, py, c === 'm' ? '#0f0a1c' : j < 3 ? '#7a62b0' : j < 8 ? '#4a3a78' : '#6a54a0', density);
      });
    });
  }

  /** Linh khí từ bốn phía chảy thành dòng, uốn vào người; head là đầu dòng, tail là đuôi dòng. */
  private streams(time: number, head: number, tail: number): void {
    const { back } = this;
    const cy = CY - 7;
    for (let i = 0; i < 8; i++) {
      const start = i * 0.785 + 0.2;
      const radius = 150 + rnd(i + 60) * 30;
      const late = rnd(i + 30) * 0.22;
      const reached = clamp((head - late) / (1 - late));
      const far = (s: number) => radius * (1 - s) ** 1.15 + 2;
      for (let n = 0; n < 230; n++) {
        const s = n / 230;
        if (s > reached || s < tail) continue;
        const angle = start + s * 1.9 + Math.sin(s * 7 - time * 3 + i) * 0.09;
        const width = (1.2 + 3.6 * Math.sin(Math.min(1, s * 1.15) * Math.PI) ** 0.8) * Math.min(1, (reached - s) * 9 + 0.25);
        const wave = Math.sin(s * 30 - time * 16 + i * 2);
        for (let k = -width; k <= width; k++) {
          const edge = Math.abs(k) / width;
          back.mist(CX + Math.cos(angle) * (far(s) + k), cy + Math.sin(angle) * (far(s) * 0.66 + k * 0.8), edge < 0.3 && wave > -0.2 ? BLUE[0] : edge < 0.65 ? (wave > 0.3 ? '#8fe3d0' : BLUE[1]) : BLUE[2], (1.15 - edge * 0.75) * (0.35 + s * 1.6));
        }
      }
      for (let k = 0; k < 7; k++) {
        const s = (time * 0.7 + rnd(i * 9 + k)) % 1;
        if (s > reached || s < tail) continue;
        const angle = start + s * 1.9 + (rnd(i + k * 5) - 0.5) * 0.35;
        back.dot(CX + Math.cos(angle) * far(s), cy + Math.sin(angle) * far(s) * 0.66, k % 2 ? BLUE[0] : '#8fe3d0');
      }
    }
  }

  /** Pháp tướng: người ngồi khổng lồ, dựng từ hình khối ở đúng cỡ cần vẽ nên không phải phóng to hình. */
  private giant(foot: number, height: number, density: number): void {
    const o = 1.2 / height;
    for (let y = 0; y < height; y++) {
      for (let x = -Math.ceil(height * 0.46); x <= height * 0.46; x++) {
        const u = x / height;
        const v = y / height;
        const limb = limbAt(u, v);
        if (!limb) continue;
        const edge = !limbAt(u - o, v) || !limbAt(u + o, v) || !limbAt(u, v + o) || !limbAt(u, v - o);
        let color = limb === 'hair' ? '#2c58b8' : limb === 'face' ? '#a9d8ff' : limb === 'arm' ? (u < 0 ? '#4d8ae6' : '#2f62c4') : u < -0.02 ? '#5e9cf0' : u < 0.09 ? '#4680dc' : '#3468cc';
        if (limb === 'face' && height > 40) {
          if (Math.abs(v - 0.79) < 0.8 / height && Math.abs(Math.abs(u) - 0.045) < 0.024) color = '#1d3f8f';
          else if (v > 0.86) color = '#2c58b8';
        }
        // Cổ áo chéo và đai lưng.
        if (limb === 'robe' && v > 0.45 && v < 0.67 && Math.abs(Math.abs(u) - (v - 0.45) * 0.45) < 0.9 / height) color = '#e8f6ff';
        if (limb === 'robe' && Math.abs(v - 0.31) < 0.016 && Math.abs(u) < 0.19) color = '#c9ecff';
        if (edge) color = u <= 0.05 ? BLUE[0] : BLUE[1];
        this.back.mist(CX + x, foot - y, color, density * 1.1, edge ? 0.95 : 0.82);
      }
    }
  }
}

const within = (u: number, v: number, cy: number, rx: number, ry: number) => (u / rx) ** 2 + ((v - cy) / ry) ** 2 < 1;

/** Điểm này của pháp tướng là phần nào; u ngang từ giữa ra, v từ chân lên đầu, chiều cao là 1. */
function limbAt(u: number, v: number): 'hair' | 'face' | 'robe' | 'arm' | undefined {
  if (within(u, v, 0.965, 0.045, 0.04) || within(u, v, 0.885, 0.085, 0.055)) return 'hair';
  if (within(u, v, 0.8, 0.105, 0.105) || (Math.abs(u) < 0.045 && v > 0.64 && v < 0.72)) return 'face';
  if (within(u, v, 0.07, 0.44, 0.085) || within(Math.abs(u) - 0.2, v, 0.12, 0.22, 0.08)) return 'robe';
  if (v <= 0.1 || v >= 0.68) return undefined;
  if (Math.abs(u) < (v > 0.6 ? 0.23 - (v - 0.6) * 1.5 : 0.17 + (v - 0.1) * 0.12)) return 'robe';
  return v > 0.16 && v < 0.62 && Math.abs(u) < 0.23 + 0.09 * Math.sin(((v - 0.16) / 0.5) * Math.PI) ? 'arm' : undefined;
}
