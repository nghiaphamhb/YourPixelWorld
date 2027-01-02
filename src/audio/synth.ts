/**
 * Nhạc cụ và đồ vật bằng tính toán: gõ, gảy, thổi, gió, tiếng vang. Không dùng file âm thanh nào.
 * Chạy được trong luồng nền lẫn Node. Thời gian tính bằng giây, cao độ bằng Hz.
 */
export const RATE = 44100;
/** Một kênh tiếng; giá trị trong khoảng -1 tới 1. */
export type Wave = Float32Array<ArrayBuffer>;
export type Stereo = [left: Wave, right: Wave];
export type Dice = () => number;
/** Một số đổi theo thời gian, nhận số giây từ lúc bắt đầu. */
export type Curve = (t: number) => number;
/** Một tiếng ngân: tần số, độ to, tắt dần trong mấy giây. */
export type Partial = readonly [hz: number, amp: number, decay: number];

export const TAU = Math.PI * 2;
const { sin, cos, exp, tan, tanh, abs, min, max, floor, round, pow } = Math;

/** Số ngẫu nhiên cố định theo hạt giống, để lần nào mở game tiếng cũng như nhau. */
export function dice(seed: number): Dice {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const size = (s: number) => round(s * RATE);
export const blank = (s: number): Wave => new Float32Array(size(s));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * min(1, max(0, t));
/** Hình chuông: lên rồi xuống trong một quãng, peak là chỗ cao nhất (0–1). */
export const swell = (t: number, len: number, peak = 0.5) => {
  const p = t / len;
  if (p <= 0 || p >= 1) return 0;
  return pow(sin((Math.PI / 2) * (p < peak ? p / peak : (1 - p) / (1 - peak))), 2);
};

/** Bộ lọc dời được tần số trong lúc chạy mà không lạo xạo. */
export class Filter {
  low = 0;
  band = 0;
  high = 0;
  private a = 0;
  private b = 0;

  run(x: number, hz: number, q = 0.7): this {
    const g = tan((Math.PI * min(hz, RATE * 0.45)) / RATE);
    const k = 1 / q;
    const v1 = (this.a + g * (x - this.b)) / (1 + g * (g + k));
    const v2 = this.b + g * v1;
    this.a = 2 * v1 - this.a;
    this.b = 2 * v2 - this.b;
    this.low = v2;
    this.band = v1 * k;
    this.high = x - k * v1 - v2;
    return this;
  }
}
/** Tiếng ồn hồng: trầm nhiều hơn cao, giống gió và nước. */
export function pink(rnd: Dice): () => number {
  let a = 0, b = 0, c = 0;
  return () => {
    const w = rnd() * 2 - 1;
    a = 0.99765 * a + w * 0.099046;
    b = 0.963 * b + w * 0.2965164;
    c = 0.57 * c + w * 1.0526913;
    return (a + b + c + w * 0.1848) * 0.25;
  };
}
/** Mốc mỗi giây của `drift`. */
const DRIFT_STEPS = 400;
/** Trồi sụt chậm, từ 0 tới 1. Chậm nên chỉ tính ở từng mốc rồi nối thẳng giữa hai mốc, khỏi tính lại ở mỗi mẫu tiếng. */
export function drift(rnd: Dice, speed = 1): Curve {
  const waves = [0.07, 0.13, 0.23].map((hz) => [hz * speed * (0.8 + rnd() * 0.4), rnd() * TAU]);
  const marks: number[] = [];
  const mark = (n: number) => (marks[n] ??= 0.5 + waves.reduce((sum, [hz, p]) => sum + sin((TAU * hz * n) / DRIFT_STEPS + p), 0) / 6);
  return (t) => {
    const n = floor(t * DRIFT_STEPS);
    return lerp(mark(n), mark(n + 1), t * DRIFT_STEPS - n);
  };
}

/** Vật cứng bị gõ: nhiều tiếng ngân chồng lên nhau, mỗi tiếng [tần số, độ to, tắt trong mấy giây]. */
export function strike(out: Wave, at: number, partials: readonly Partial[], gain = 1, glide: Curve = () => 1): void {
  for (const [hz, amp, decay] of partials) {
    let phase = 0;
    const from = size(at), count = min(out.length - from, size(decay * 7));
    for (let i = 0; i < count; i++) {
      const t = i / RATE;
      phase += (hz * glide(t)) / RATE;
      out[from + i] += sin(TAU * phase) * amp * gain * exp(-t / decay) * min(1, t / 0.0008, (count - i) / 660);
    }
  }
}
/** Cú nện trầm: tần số tụt nhanh. */
export function thump(out: Wave, at: number, from: number, to: number, drop: number, decay: number, gain: number): void {
  strike(out, at, [[1, 1, decay]], gain, (t) => to + (from - to) * exp(-t / drop));
}
/** Hơi, gió, tiếng xé: ồn trắng qua bộ lọc. env, hz nhận số giây. */
export function hiss(out: Wave, at: number, len: number, rnd: Dice, { env, hz, q = 0.8, kind = 'band', gain = 1 }: { env: Curve; hz: number | Curve; q?: number; kind?: 'low' | 'band' | 'high'; gain?: number }): void {
  const filter = new Filter();
  const from = size(at), count = min(out.length - from, size(len));
  for (let i = 0; i < count; i++) {
    const t = i / RATE;
    out[from + i] += filter.run(rnd() * 2 - 1, typeof hz === 'function' ? hz(t) : hz, q)[kind] * env(t) * gain;
  }
}
/** Bật lên ngay rồi tắt dần. */
export const fall = (decay: number): Curve => (t) => exp(-t / decay) * min(1, t / 0.0005);

/** Dây đàn gảy. bend(t) nhân vào cao độ, để nhấn và rung dây. */
export function pluck(out: Wave, at: number, hz: number, rnd: Dice, { ring = 1.6, bright = 0.5, gain = 1, bend = () => 1 }: { ring?: number; bright?: number; gain?: number; bend?: Curve } = {}): void {
  const span = 4096, line = new Float32Array(span);
  const period = RATE / hz, soft = 0.5 - bright * 0.42;
  let last = 0;
  const pick: number[] = [];
  for (let i = 0; i < period; i++) pick.push((last = lerp(rnd() * 2 - 1, last, 0.75 - bright * 0.6)));
  const mean = pick.reduce((a, b) => a + b, 0) / pick.length;
  const spot = round(period * 0.17);
  for (let i = 0; i < pick.length; i++) line[i] = pick[i] - mean - (pick[(i + pick.length - spot) % pick.length] - mean) * 0.8;
  const loss = pow(10, -3 / (hz * ring));
  let held = 0, write = pick.length;
  const body = new Filter(), from = size(at), count = min(out.length - from, size(ring * 1.3));
  for (let i = 0; i < count; i++) {
    const t = i / RATE;
    const back = max(2, period / bend(t) - soft);
    const pos = write - back, whole = floor(pos), part = pos - whole;
    const raw = line[whole & (span - 1)] * (1 - part) + line[(whole + 1) & (span - 1)] * part;
    const next = (raw * (1 - soft) + held * soft) * loss;
    held = raw;
    line[write++ & (span - 1)] = next;
    out[from + i] += (next + body.run(next, 260, 1.2).band * 0.5) * gain * min(1, (count - i) / 900);
  }
}
/** Sáo trúc: vài hoạ âm, rung dần, lẫn hơi thở. */
export function flute(out: Wave, at: number, hz: number, len: number, rnd: Dice, gain = 1, scoop = 0.97): void {
  const breath = new Filter();
  const from = size(at), count = min(out.length - from, size(len + 0.25));
  let phase = 0;
  for (let i = 0; i < count; i++) {
    const t = i / RATE;
    const env = min(1, t / 0.09) * (t > len ? max(0, 1 - (t - len) / 0.25) : 1) * (0.85 + 0.15 * sin(TAU * 0.6 * t));
    const shake = 1 + 0.006 * min(1, max(0, t - 0.3) / 0.5) * sin(TAU * 5.1 * t);
    phase += (hz * shake * lerp(scoop, 1, t / 0.08)) / RATE;
    const tone = sin(TAU * phase) + 0.28 * sin(TAU * 2 * phase) + 0.16 * sin(TAU * 3 * phase) + 0.04 * sin(TAU * 4 * phase);
    out[from + i] += (tone * 0.5 + breath.run(rnd() * 2 - 1, hz * 1.02, 6).band * (0.22 + 0.5 * exp(-t / 0.05))) * env * env * gain;
  }
}

/** Vang trong phòng hay thung lũng: tám đường trễ trộn vào nhau. */
export function room(dry: Wave, { time, wet, damp = 0.35, tail }: { time: number; wet: number; damp?: number; tail: number }): Stereo {
  const total = dry.length + size(tail);
  const out: Stereo = [new Float32Array(total), new Float32Array(total)];
  const lines = [1123, 1327, 1559, 1801, 2011, 2269, 2521, 2833].map((n) => ({ buf: new Float32Array(n), at: 0, lp: 0, loss: pow(10, (-3 * n) / RATE / time) }));
  for (let i = 0; i < total; i++) {
    const x = dry[i] ?? 0;
    let sum = 0, left = 0, right = 0;
    for (let n = 0; n < 8; n++) {
      const d = lines[n];
      d.lp += (d.buf[d.at] - d.lp) * (1 - damp);
      sum += d.lp;
      if (n & 1) right += d.lp; else left += d.lp;
    }
    for (let n = 0; n < 8; n++) {
      const d = lines[n];
      d.buf[d.at] = (d.lp - sum / 4) * d.loss + x * 0.5;
      if (++d.at === d.buf.length) d.at = 0;
    }
    out[0][i] = x + left * wet;
    out[1][i] = x + right * wet;
  }
  return out;
}

/** Độ to tai nghe thấy, tính gần đúng, lấy quãng to nhất. */
export function loudness(channels: readonly Wave[], span = 0.2): number {
  const win = min(size(span), channels[0].length);
  const power = new Float64Array(channels[0].length);
  for (const ch of channels) {
    const low = new Filter(), high = new Filter();
    for (let i = 0; i < ch.length; i++) {
      const x = low.run(ch[i], 70).high;
      const y = x + 0.58 * high.run(x, 1500).high;
      power[i] += (y * y) / channels.length;
    }
  }
  let sum = 0, best = 0;
  for (let i = 0; i < power.length; i++) {
    sum += power[i] - (i >= win ? power[i - win] : 0);
    best = max(best, sum / win);
  }
  return 10 * Math.log10(best + 1e-12);
}
/** Đưa về độ to đã định, đỉnh nào vượt thì bẻ cong chứ không cắt cụt. */
export function level(sound: Wave | Stereo, target: number, { loop = false, fadeOut = 0.02 } = {}): Stereo {
  const pair: Stereo = sound instanceof Float32Array ? [sound, sound.slice()] : sound;
  const gain = pow(10, (target - loudness(pair, loop ? 3 : 0.2)) / 20);
  const end = size(fadeOut);
  for (const ch of pair)
    for (let i = 0; i < ch.length; i++) {
      const x = ch[i] * gain, m = abs(x);
      ch[i] = (m < 0.6 ? x : Math.sign(x) * (0.6 + 0.35 * tanh((m - 0.6) / 0.35))) * (loop ? 1 : min(1, (ch.length - 1 - i) / end));
    }
  return pair;
}
/** Nối đuôi vào đầu để nghe lặp mãi không thấy chỗ nối. */
export function seamless(channels: Stereo, len: number, blend = 2): Stereo {
  const count = size(len), over = size(blend);
  const join = (ch: Wave) => {
    const out = ch.slice(0, count);
    for (let i = 0; i < over; i++) out[i] = ch[i] * sin((Math.PI / 2) * (i / over)) + ch[count + i] * cos((Math.PI / 2) * (i / over));
    return out;
  };
  return [join(channels[0]), join(channels[1])];
}
