/** Mọi tiếng trong game, tính từ nhạc cụ ở `synth.ts`. Độ to đặt ở số thứ hai của `level`, số càng gần 0 càng to. */
import { blank, dice, drift, fall, Filter, flute, hiss, lerp, level, pink, pluck, RATE, room, seamless, size, strike, swell, TAU, thump, type Curve, type Dice, type Partial, type Stereo, type Wave } from './synth.ts';

const { sin, exp, tanh, min, max, floor, pow } = Math;

// Ngũ cung: hò, xự, xang, xê, cống (rê, mi, son, la, si).
const SCALE = [0, 2, 5, 7, 9];
const note = (n: number) => 146.83 * pow(2, (SCALE[((n % 5) + 5) % 5] + 12 * floor(n / 5)) / 12);
/** Các tiếng ngân của chuông đồng, mỗi tiếng tách đôi cho rung nhẹ. */
const bronze = (hz: number, long: number): Partial[] => [[0.5, 0.5, 1], [1, 0.8, 0.72], [1.19, 0.5, 0.5], [1.5, 0.3, 0.4], [2, 0.7, 0.36], [2.52, 0.28, 0.22], [2.67, 0.22, 0.2], [3.02, 0.25, 0.16], [4.17, 0.18, 0.09], [5.43, 0.1, 0.06]].flatMap(([r, a, d]) => [[hz * r, a * 0.6, d * long], [hz * r + 0.45 + r * 0.2, a * 0.4, d * long * 0.9]]);

/** Tiếng ngắn: gỗ, thép, dây đàn, hơi gió. Mỗi hàm tính ra một tiếng. */
export const VOICES = {
  swing() {
    const out = blank(0.34), rnd = dice(11);
    hiss(out, 0, 0.24, rnd, { env: (t) => swell(t, 0.24, 0.42), hz: (t) => 600 + 2700 * swell(t, 0.26, 0.45), q: 1.3 });
    hiss(out, 0.03, 0.18, rnd, { env: (t) => swell(t, 0.18, 0.4), hz: 5200, q: 0.8, gain: 0.3 });
    strike(out, 0.06, [[2910, 1, 0.07], [4330, 0.7, 0.05], [6150, 0.5, 0.035]], 0.025);
    return level(room(out, { time: 0.4, wet: 0.05, tail: 0.15 }), -24);
  },
  hit() {
    const out = blank(0.42), rnd = dice(12);
    hiss(out, 0, 0.05, rnd, { env: (t) => swell(t, 0.05, 0.7), hz: 3200, gain: 0.5 });
    thump(out, 0.03, 210, 58, 0.028, 0.075, 1.1);
    hiss(out, 0.03, 0.2, rnd, { env: fall(0.035), hz: (t) => 2600 * exp(-t / 0.05) + 350, kind: 'low', gain: 1.5 });
    for (let i = 0; i < 7; i++) hiss(out, 0.035 + rnd() * 0.07, 0.02, rnd, { env: fall(0.004), hz: 1500 + rnd() * 2500, q: 2, gain: 0.5 });
    strike(out, 0.03, [[1870, 1, 0.03], [3120, 0.6, 0.02]], 0.08);
    return level(room(out, { time: 0.35, wet: 0.06, tail: 0.1 }), -18);
  },
  block() {
    const out = blank(0.55), rnd = dice(13);
    hiss(out, 0, 0.02, rnd, { env: fall(0.003), hz: 3000, kind: 'high', gain: 0.9 });
    strike(out, 0, [[523, 0.8, 0.06], [1130, 1, 0.09], [1874, 0.8, 0.11], [2790, 0.55, 0.08], [3985, 0.35, 0.05], [5420, 0.2, 0.03]], 0.3);
    thump(out, 0, 180, 85, 0.02, 0.06, 0.7);
    return level(room(out, { time: 0.5, wet: 0.09, tail: 0.2 }), -18);
  },
  parry() {
    const out = blank(1.5), rnd = dice(14);
    hiss(out, 0, 0.02, rnd, { env: fall(0.0025), hz: 4500, kind: 'high', gain: 0.8 });
    strike(out, 0, [[1318, 1, 0.5], [1322.5, 0.8, 0.45], [2637, 0.5, 0.34], [3580, 0.45, 0.26], [3588, 0.35, 0.24], [4890, 0.25, 0.14], [6740, 0.14, 0.07]], 0.3);
    thump(out, 0, 240, 90, 0.02, 0.07, 0.6);
    return level(room(out, { time: 1.3, wet: 0.16, tail: 0.5 }), -17);
  },
  hurt() {
    const out = blank(0.5), rnd = dice(15);
    thump(out, 0, 150, 52, 0.04, 0.11, 0.85);
    hiss(out, 0, 0.3, rnd, { env: fall(0.05), hz: 900, q: 0.7, gain: 2.6 });
    strike(out, 0, [[212, 0.7, 0.07], [391, 0.5, 0.05], [655, 0.3, 0.03]], 0.9);
    return level(room(out, { time: 0.3, wet: 0.05, tail: 0.1 }), -18);
  },
  dodge() {
    const out = blank(0.5), rnd = dice(16);
    hiss(out, 0, 0.03, rnd, { env: fall(0.01), hz: 700, kind: 'low', gain: 0.8 });
    hiss(out, 0.02, 0.3, rnd, { env: (t) => swell(t, 0.3, 0.35), hz: (t) => lerp(350, 1500, t / 0.22), q: 0.9 });
    thump(out, 0.33, 110, 60, 0.02, 0.035, 0.45);
    hiss(out, 0.33, 0.08, rnd, { env: fall(0.016), hz: 900, kind: 'low', gain: 0.5 });
    return level(room(out, { time: 0.3, wet: 0.04, tail: 0.1 }), -24);
  },
  scan() {
    const out = blank(2.2), rnd = dice(17);
    strike(out, 0, [[392, 1, 0.8], [393.6, 0.8, 0.8], [1062, 0.45, 0.45], [1066, 0.35, 0.42], [2000, 0.16, 0.2]], 0.4);
    hiss(out, 0.02, 1.2, rnd, { env: (t) => swell(t, 1.2, 0.4), hz: (t) => 500 * pow(9, t / 1.2), q: 3, gain: 0.5 });
    strike(out, 0.05, [[1, 1, 0.5]], 0.14, (t) => 392 * pow(2, min(1, t / 0.9)));
    return level(room(out, { time: 2.2, wet: 0.26, tail: 0.8 }), -21);
  },
  thunder() {
    const out = blank(4.2), rnd = dice(18), sky = drift(rnd, 9), body = new Filter(), noise = pink(rnd);
    hiss(out, 0, 0.3, rnd, { env: fall(0.03), hz: 250, kind: 'high', gain: 1.3 });
    for (let i = 0; i < 34; i++) {
      const at = pow(rnd(), 1.7) * 0.5;
      hiss(out, at, 0.08, rnd, { env: fall(0.003 + rnd() * 0.012), hz: 900 + rnd() * 4200, q: 0.7, gain: (0.4 + rnd()) * exp(-at / 0.25) });
    }
    thump(out, 0.01, 95, 34, 0.09, 0.45, 1.1);
    for (let i = 0; i < out.length; i++) {
      const t = i / RATE;
      const roll = exp(-t / 1.15) * (0.35 + 0.9 * pow(sky(t), 2) * 2) * min(1, t / 0.03);
      out[i] += body.run(noise(), 90 + 900 * exp(-t / 0.5), 0.8).low * roll * 2.6;
    }
    for (let i = 0; i < out.length; i++) out[i] = tanh(out[i] * 1.1);
    return level(room(out, { time: 2.4, wet: 0.16, damp: 0.6, tail: 0.6 }), -14, { fadeOut: 0.6 });
  },
  bell() {
    const out = blank(6), rnd = dice(19);
    hiss(out, 0, 0.1, rnd, { env: fall(0.015), hz: 1300, kind: 'low', gain: 0.8 });
    thump(out, 0, 200, 110, 0.02, 0.05, 0.5);
    strike(out, 0, bronze(220, 2.3), 0.3);
    return level(room(out, { time: 2, wet: 0.14, tail: 0.5 }), -18, { fadeOut: 1 });
  },
  rise() {
    const out = blank(3.6), rnd = dice(20);
    let at = 0;
    for (let n = 2; n <= 14; n++) {
      pluck(out, at, note(n), rnd, { ring: 1.2, bright: 0.7, gain: 0.5 + n * 0.03 });
      at += 0.075 - n * 0.0025;
    }
    for (const n of [5, 8, 10, 15]) pluck(out, at + 0.05, note(n), rnd, { ring: 2.6, bright: 0.6, gain: 0.75 });
    strike(out, at + 0.05, bronze(293.66, 1.2), 0.11);
    hiss(out, at - 0.3, 1.6, rnd, { env: (t) => swell(t, 1.6, 0.25), hz: (t) => 2500 + 3500 * (t / 1.6), q: 1.5, gain: 0.08 });
    return level(room(out, { time: 2.4, wet: 0.2, tail: 0.6 }), -18, { fadeOut: 0.8 });
  },
  fail() {
    const out = blank(2.4), rnd = dice(21);
    pluck(out, 0, note(3), rnd, { ring: 0.9, bright: 0.9, gain: 1, bend: (t) => lerp(1, 0.55, t / 0.35) });
    hiss(out, 0, 0.05, rnd, { env: fall(0.006), hz: 2500, gain: 0.5 });
    strike(out, 0.14, [[92, 1, 0.6], [97.5, 0.9, 0.55], [151, 0.6, 0.4], [219, 0.5, 0.3], [233, 0.4, 0.28], [347, 0.3, 0.16], [518, 0.2, 0.09]], 0.42, (t) => 1 - 0.1 * min(1, t / 1.2));
    thump(out, 0.14, 120, 40, 0.05, 0.2, 0.7);
    return level(room(out, { time: 1.6, wet: 0.14, damp: 0.55, tail: 0.4 }), -18, { fadeOut: 0.4 });
  },
  pickup() {
    const out = blank(0.75), rnd = dice(22);
    pluck(out, 0, note(13), rnd, { ring: 0.5, bright: 0.55, gain: 0.8 });
    pluck(out, 0.075, note(15), rnd, { ring: 0.7, bright: 0.55 });
    return level(room(out, { time: 0.8, wet: 0.1, tail: 0.2 }), -24);
  },
  click() {
    const out = blank(0.14), rnd = dice(23);
    strike(out, 0, [[790, 1, 0.018], [1240, 0.5, 0.012], [2380, 0.3, 0.006]], 0.6);
    hiss(out, 0, 0.01, rnd, { env: fall(0.0015), hz: 2000, gain: 0.5 });
    return level(out, -30);
  },
  roar() {
    const out = blank(1.9), rnd = dice(24), mouth = [new Filter(), new Filter(), new Filter()], wobble = drift(rnd, 30);
    let phase = 0;
    for (let i = 0; i < out.length; i++) {
      const t = i / RATE;
      const open = swell(t, 1.9, 0.3);
      phase = (phase + (52 + 46 * open + 14 * wobble(t)) / RATE) % 1;
      const air = rnd() * 2 - 1;
      const throat = (pow(1 - phase, 3) * 2 - 0.5) * (0.65 + 0.35 * sin(TAU * 27 * t)) + air * (0.25 + 0.35 * open);
      const voice = mouth[0].run(throat, 300 + 330 * open, 3.5).band * 1.2 + mouth[1].run(throat, 800 + 620 * open, 4).band * 0.9 + mouth[2].run(throat, 2500, 2.5).band * 0.35;
      out[i] = tanh(voice * 2.2) * pow(min(1, t / 0.09), 2) * pow(min(1, (1.9 - t) / 0.9), 1.4);
    }
    return level(room(out, { time: 1.2, wet: 0.12, damp: 0.5, tail: 0.4 }), -18, { fadeOut: 0.2 });
  },
};

/** Đặt một tiếng lẻ vào lúc at, lệch trái (0) hay phải (1). */
type Put = (at: number, pan: number, draw: (out: Wave) => void) => void;

/** Dựng một tiếng nền hai kênh: wash(t, kênh) là phần nền liên tục, add thêm các tiếng lẻ. */
function bed(len: number, target: number, seed: number, wash: (rnd: Dice, side: number) => Curve, add?: (rnd: Dice, put: Put, full: number) => void): Stereo {
  const full = len + 2;
  const channel = (side: number) => {
    const ch = blank(full), run = wash(dice(seed + side * 7), side);
    for (let i = 0; i < ch.length; i++) ch[i] = run(i / RATE);
    return ch;
  };
  const out: Stereo = [channel(0), channel(1)];
  add?.(dice(seed + 99), (at, pan, draw) => {
    const one = blank(3);
    draw(one);
    const from = size(at);
    for (let i = 0; i < one.length && from + i < out[0].length; i++) {
      out[0][from + i] += one[i] * Math.cos((pan * Math.PI) / 2);
      out[1][from + i] += one[i] * sin((pan * Math.PI) / 2);
    }
  }, full);
  return level(seamless(out, len), target, { loop: true });
}
const wind = (rnd: Dice, { low = 380, swing = 420, leaves = 0.1 } = {}): Curve => {
  const gust = drift(rnd), noise = pink(rnd), a = new Filter(), b = new Filter();
  return (t) => {
    const g = gust(t), n = noise();
    return a.run(n, low + swing * g, 0.6).band * 1.3 * (0.35 + 0.65 * g) + b.run(rnd() * 2 - 1, 4200, 0.6).band * g * g * leaves;
  };
};

/** Tiếng nền theo nơi, lặp mãi được. */
export const PLACES = {
  forest: () => bed(16, -33, 51, (rnd) => wind(rnd, { leaves: 0.07 }), (rnd, put, full) => {
    for (let at = 0.6; at < full - 1.5; at += 1.1 + rnd() * 2.4) {
      const pan = rnd(), far = 0.3 + rnd() * 0.7;
      if (rnd() < 0.6) {
        const base = 2900 + rnd() * 1300, count = 2 + floor(rnd() * 4), dip = rnd() < 0.5 ? 1 : -1;
        put(at, pan, (out) => {
          for (let n = 0; n < count; n++) {
            const from = size(n * 0.13), len = 0.07 + rnd() * 0.03;
            let phase = 0;
            for (let i = 0; i < size(len); i++) {
              const t = i / RATE;
              phase += (base + dip * 900 * (t / len - 0.5) + 250 * sin(TAU * 38 * t)) / RATE;
              out[from + i] += sin(TAU * phase) * swell(t, len, 0.3) * 0.085 * far;
            }
          }
        });
      } else put(at, pan, (out) => {
        flute(out, 0, 2250 + rnd() * 250, 0.16, rnd, 0.09 * far, 0.94);
        flute(out, 0.3, 1850 + rnd() * 150, 0.3, rnd, 0.085 * far, 1.04);
      });
    }
  }),
  night: () => bed(16, -35, 61, (rnd) => wind(rnd, { low: 300, swing: 200, leaves: 0.015 }), (rnd, put, full) => {
    [[4150, 0.62, 0.2, 0.05], [4620, 0.79, 0.8, 0.038], [4890, 0.91, 0.55, 0.024]].forEach(([hz, every, pan, gain], who) => {
      for (let at = 0.1 + who * 0.17; at < full - 1; at += every * (0.94 + rnd() * 0.12)) {
        if (rnd() < 0.08) at += 1 + rnd();
        put(at, pan, (out) => {
          for (let n = 0; n < 4; n++) for (let i = 0, from = size(n * 0.032); i < size(0.02); i++) out[from + i] += sin(TAU * hz * (i / RATE)) * swell(i / RATE, 0.02) * gain * (0.6 + n * 0.13);
        });
      }
    });
    for (const at of [5.2, 12.1]) put(at, 0.7, (out) => {
      flute(out, 0, 392, 0.32, rnd, 0.045, 0.9);
      flute(out, 0.55, 370, 0.7, rnd, 0.045, 1.03);
    });
  }),
  stream: () => bed(12, -32, 71, (rnd) => {
    const noise = pink(rnd), a = new Filter(), b = new Filter(), flow = drift(rnd, 2);
    return (t) => {
      const n = noise();
      return a.run(n, 420 + 160 * flow(t), 0.6).band * 0.6 + b.run(n, 1500 + 700 * flow(t + 9), 0.7).band * 0.45;
    };
  }, (rnd, put, full) => {
    const drops = blank(full), other = blank(full);
    for (let n = 0; n < full * 34; n++) {
      const hz = 420 * pow(5, rnd()), decay = 0.008 + rnd() * 0.022, lift = 1 + rnd() * 6;
      strike(rnd() < 0.5 ? drops : other, rnd() * (full - 0.3), [[hz, pow(rnd(), 3) * 0.24, decay]], 1, (t) => 1 + t * lift);
    }
    for (const [ch, pan] of [[drops, 0.25], [other, 0.75]] as const) for (let at = 0; at < full; at += 3) put(at, pan, (out) => out.set(ch.subarray(size(at), min(ch.length, size(at) + out.length))));
  }),
  wind: () => bed(16, -32, 81, (rnd) => {
    const noise = pink(rnd), a = new Filter(), b = new Filter(), c = new Filter(), gust = drift(rnd, 1.3), pitch = drift(rnd, 1.9);
    return (t) => {
      const g = gust(t), hz = 360 + 480 * pitch(t) * (0.5 + 0.5 * g), w = noise();
      return b.run(w, hz, 11).band * (0.15 + 1.5 * g * g) + c.run(w, hz * 1.93, 9).band * g * g * 0.7 + a.run(w, 340 + 420 * g, 0.6).band * (0.25 + 0.5 * g);
    };
  }),
  cursed: () => bed(16, -31, 91, (rnd, side) => {
    const hum = [[55, 0.5], [58.2 + side * 0.3, 0.35], [82.1, 0.22], [116.9 + side * 0.5, 0.16], [155.6, 0.14], [233.1, 0.08]].map(([hz, a]) => [hz, a, drift(rnd, 1.6), rnd() * TAU] as const);
    const whisper = new Filter(), low = new Filter(), mouth = drift(rnd, 22), gust = drift(rnd, 2);
    return (t) => {
      let v = 0;
      for (const [hz, a, move, p] of hum) v += sin(TAU * hz * t + p) * a * (0.3 + 0.7 * move(t));
      const n = rnd() * 2 - 1;
      return v * 0.3 + whisper.run(n, 1300 + 1500 * mouth(t), 3.5).band * pow(mouth(t + 3), 3) * gust(t) * 0.6 + low.run(n, 180, 0.8).low * 0.25;
    };
  }, (rnd, put) => {
    for (const at of [1.4, 1.95, 7.1, 7.65, 12.9, 13.45]) put(at, 0.5, (out) => thump(out, 0, 78, 38, 0.05, 0.22, at % 1 > 0.5 ? 0.24 : 0.36));
    for (const at of [3.8, 10.2]) put(at, rnd(), (out) => {
      for (let i = 0; i < out.length; i++) {
        const t = i / RATE;
        out[i] = (sin(TAU * 466 * t) + 0.7 * sin(TAU * 493.5 * t) + 0.3 * sin(TAU * 1241 * t)) * pow(swell(t, 2.8, 0.85), 2) * 0.035;
      }
    });
  }),
};

/** Một khúc ngắn đàn tranh và sáo, tự đặt, ngũ cung. */
export function melody(): Stereo {
  const beat = 0.72, out = blank(33 * beat), wind = blank(33 * beat), rnd = dice(101);
  const press = (t: number) => 1 + 0.018 * min(1, max(0, t - 0.12) / 0.15) * (1 + 0.5 * sin(TAU * 5 * t)) * exp(-max(0, t - 0.3) / 0.6);
  const lute = (at: number, n: number, gain: number, bend?: Curve) => pluck(out, at * beat, note(n), rnd, { ring: n < 3 ? 3.2 : 2.2, bright: 0.5, gain, bend });
  for (const [at, n] of [[0, 0], [4, 2], [8, 0], [12, 1], [16, -2], [20, 0], [24, 2], [28, 0]]) {
    lute(at, n, 0.75);
    lute(at + 2, n + 3, 0.4);
  }
  for (const [at, n, bent] of [[0, 5], [1, 8], [1.5, 7], [2, 6, 1], [3, 7], [4, 9], [5, 8], [5.5, 9], [6, 10, 1], [9, 8], [9.5, 9], [13, 11], [13.5, 10], [17, 8, 1], [18.5, 7], [19, 6], [21, 7], [21.5, 8], [25, 9], [25.5, 8], [26, 7, 1], [27, 6], [28, 5], [29, 8], [29.5, 10]] as [number, number, number?][]) lute(at, n, 0.72, bent ? press : undefined);
  for (let i = 0; i < 11; i++) lute(23 + i * 0.075, 15 - i, 0.3);
  for (const [at, n, len] of [[8, 8, 1.9], [10, 9, 0.9], [11, 10, 0.9], [12, 11, 1.9], [14, 10, 0.9], [15, 9, 0.9], [16, 8, 2.8], [19.5, 7, 0.5], [20, 6, 1.4], [21.5, 7, 0.4], [22, 8, 1.8], [24, 10, 1.9], [26, 9, 0.9], [27, 8, 0.9], [28, 5, 3]]) flute(wind, at * beat, note(n), len * beat, rnd, 0.3);
  for (let i = 0; i < out.length; i++) out[i] += wind[i];
  return level(room(out, { time: 2.6, wet: 0.17, tail: 0.5 }), -21, { fadeOut: 2 });
}

export type VoiceId = keyof typeof VOICES;
export type PlaceId = keyof typeof PLACES;
