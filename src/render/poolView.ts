/** Vũng độc đọng trên đất, hay đám lửa trên lôi đài: nằm dưới mọi người, sủi bọt hoặc bốc lửa, sắp tàn thì co lại. */
import { Container, Sprite, Texture } from 'pixi.js';
import type { Pool } from '../sim/combat.ts';
import { hash2 } from '../world/noise.ts';
import type { PooledView } from './actorPool.ts';
import type { Camera } from './camera.ts';

const VENOM = { rim: '#2c5a2a', deep: '#5fae2c', slime: '#86cf38', shine: '#d8ff86', bubble: '#f2ffc4' };
const FIRE = { rim: '#5a1a0c', deep: '#b8381a', slime: '#e8602a', shine: '#ffb14a', bubble: '#fff3c4' };
const FRAMES = 4;
const FRAME_MS = 260;
/** Loang ra lúc đầu, co lại lúc cuối; tính bằng giây. */
const SPREAD = 0.25;
const DRYING = 2;
/** Vẽ sẵn mấy cỡ cho lúc co giãn. */
const STEPS = 5;

const cache = new Map<string, Texture>();

/** Một vũng ở một cỡ; shape đổi hình mép, frame đổi chỗ bọt. */
function puddle(radius: number, shape: number, frame: number, fire: boolean): Texture {
  const key = `${radius}|${shape}|${frame}|${fire}`;
  const COLORS = fire ? FIRE : VENOM;
  const known = cache.get(key);
  if (known) return known;
  const half = Math.ceil(radius) + 2;
  const canvas = document.createElement('canvas');
  canvas.width = half * 2 + 1;
  canvas.height = Math.ceil(half * 1.6) + 1;
  const ctx = canvas.getContext('2d')!;
  const middle = (canvas.height - 1) / 2;
  const depth = (i: number, j: number) => {
    const [a, b] = [i - half, (j - middle) / 0.8];
    const angle = Math.atan2(b, a);
    const wobble = Math.sin(angle * 3 + shape) * 0.05 + Math.sin(angle * 5 + shape * 2.3) * 0.05;
    return radius * (0.92 + wobble) - Math.hypot(a, b);
  };
  for (let j = 0; j < canvas.height; j++) {
    for (let i = 0; i < canvas.width; i++) {
      const d = depth(i, j);
      if (d < 0) continue;
      const swirl = Math.sin(i * 0.35 + shape) + Math.sin(j * 0.6 + i * 0.12 + shape);
      ctx.fillStyle = d < 1.6 ? COLORS.rim : d < 3 ? COLORS.shine : swirl > 1 ? COLORS.slime : COLORS.deep;
      // Vệt sáng chỉ ở mép trên bên trái.
      if (d >= 1.6 && d < 3 && i - half + (j - middle) > -radius * 0.4) ctx.fillStyle = COLORS.slime;
      ctx.fillRect(i, j, 1, 1);
    }
  }
  if (fire) {
    // Lưỡi lửa liếm lên, cao thấp theo khung hình.
    for (let n = 0; n < radius * 0.9; n++) {
      const i = Math.round(half + (hash2(n, shape, 73) - 0.5) * radius * 1.6);
      const j = Math.round(middle + (hash2(n, shape, 74) - 0.4) * radius * 1.2);
      if (depth(i, j) < 2) continue;
      const tall = 3 + Math.floor(hash2(n, frame, 75) * 7);
      for (let up = 0; up < tall; up++) {
        ctx.fillStyle = up > tall * 0.7 ? COLORS.slime : up > tall * 0.35 ? COLORS.shine : COLORS.bubble;
        ctx.fillRect(i - (up < tall * 0.5 ? 1 : 0), j - up, up < tall * 0.5 ? 3 : 1, 1);
      }
    }
  }
  const bubbles = fire ? 0 : Math.round(radius / 5);
  for (let n = 0; n < bubbles; n++) {
    const age = (frame + n) % FRAMES;
    const i = Math.round(half + (hash2(n, shape, 71) - 0.5) * radius * 1.3);
    const j = Math.round(middle + (hash2(n, shape, 72) - 0.5) * radius);
    if (depth(i, j) < 5 || age === 3) continue;
    ctx.fillStyle = COLORS.rim;
    ctx.fillRect(i - age, j - age, age * 2 + 1, age * 2 + 1);
    ctx.fillStyle = COLORS.bubble;
    ctx.fillRect(i - Math.max(0, age - 1), j - Math.max(0, age - 1), age || 1, age || 1);
  }
  const texture = Texture.from(canvas);
  texture.source.scaleMode = 'nearest';
  cache.set(key, texture);
  return texture;
}

export class PoolView implements PooledView {
  readonly body = new Sprite();
  readonly marks = new Container();
  private readonly pool: Pool;
  private readonly seed: number;
  private readonly still = matchMedia('(prefers-reduced-motion: reduce)');
  private readonly bornLeft: number;

  constructor(pool: Pool) {
    this.pool = pool;
    this.bornLeft = pool.left;
    this.seed = Math.floor(hash2(Math.floor(pool.x), Math.floor(pool.y), 70) * 6);
    // Dưới chân mọi thứ, kể cả thứ đứng phía trên bản đồ.
    this.body.zIndex = -1;
    this.body.anchor.set(0.5);
  }

  update(_camera: Camera): void {
    const { pool, body } = this;
    const share = Math.min(1, (this.bornLeft - pool.left) / SPREAD, 0.35 + (pool.left / DRYING) * 0.65);
    const step = Math.max(1, Math.ceil(share * STEPS));
    const frame = this.still.matches ? 0 : Math.floor(performance.now() / FRAME_MS + this.seed) % FRAMES;
    body.texture = puddle(Math.round((pool.radius * step) / STEPS), this.seed, frame, pool.matter === 'fire');
    body.position.set(Math.floor(pool.x), Math.floor(pool.y));
  }

  destroy(): void {
    this.body.destroy();
    this.marks.destroy();
  }
}
