/** Số ngẫu nhiên cố định theo seed: cùng seed luôn ra cùng bản đồ. */
export interface Noise {
  /** Số kế tiếp trong [0, 1). Thứ tự gọi ảnh hưởng tới kết quả. */
  random(): number;
  /** Giá trị trong [0, 1), phụ thuộc duy nhất vào số nguyên i. */
  hash(i: number): number;
  value(x: number, y: number): number;
  fbm(x: number, y: number, octaves: number): number;
}

export function createNoise(seed: string): Noise {
  let s = 2166136261;
  for (const c of seed) s = Math.imul(s ^ c.charCodeAt(0), 16777619);

  const random = () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  const table = new Float32Array(65536);
  for (let i = 0; i < table.length; i++) table[i] = random();

  const value = (x: number, y: number) => {
    const a = ((x + 4096) | 0) - 4096;
    const b = ((y + 4096) | 0) - 4096;
    let u = x - a;
    let v = y - b;
    u *= u * (3 - 2 * u);
    v *= v * (3 - 2 * v);
    const x0 = a & 255;
    const x1 = (a + 1) & 255;
    const y0 = (b & 255) << 8;
    const y1 = ((b + 1) & 255) << 8;
    return (
      (table[x0 + y0] * (1 - u) + table[x1 + y0] * u) * (1 - v) +
      (table[x0 + y1] * (1 - u) + table[x1 + y1] * u) * v
    );
  };

  const fbm = (x: number, y: number, octaves: number) => {
    let sum = 0;
    let amplitude = 0.5;
    let total = 0;
    while (octaves--) {
      sum += amplitude * value(x, y);
      total += amplitude;
      amplitude *= 0.5;
      x = x * 2 + 17.3;
      y = y * 2 + 9.1;
    }
    return sum / total;
  };

  return { random, hash: (i) => table[i & 65535], value, fbm };
}

/** Số trong [0, 1) phụ thuộc duy nhất vào ô (x, y) và salt; không lặp lại theo chu kỳ như hash. */
export function hash2(x: number, y: number, salt: number): number {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(salt, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1103515245);
  h = Math.imul(h ^ (h >>> 15), 2246822519);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
