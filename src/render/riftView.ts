/** Khe nứt hư không: một vết rách dựng đứng, xoáy sáng bên trong; hai khe cùng cặp thì cùng màu. */
import { Container, Sprite, Texture } from 'pixi.js';
import type { Rift } from '../sim/boss.ts';
import { hash2 } from '../world/noise.ts';
import type { PooledView } from './actorPool.ts';
import type { Camera } from './camera.ts';

/** Màu của từng cặp: viền tối, viền sáng, rồi ba màu của xoáy. */
const COLORS = [
  { rim: '#2a1450', edge: '#f0d0ff', swirl: ['#6a2ab0', '#a04be0', '#e6b8ff'] },
  { rim: '#10284e', edge: '#d8f4ff', swirl: ['#1f5fb0', '#3f9be8', '#a8e0ff'] },
];
const WIDTH = 25;
const HEIGHT = 40;
const FRAMES = 6;
const FRAME_MS = 110;
/** Mở ra lúc đầu, khép lại lúc cuối; tính bằng giây. */
const OPENING = 0.3;
const CLOSING = 1.4;
/** Vẽ sẵn mấy cỡ cho lúc mở và khép. */
const STEPS = 6;

const cache = new Map<string, Texture>();

/** Một khe ở độ mở open, từ 1 tới STEPS. */
function tear(pair: number, open: number, frame: number): Texture {
  const key = `${pair}|${open}|${frame}`;
  const known = cache.get(key);
  if (known) return known;
  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const ctx = canvas.getContext('2d')!;
  const { rim, edge, swirl } = COLORS[pair % COLORS.length];
  const [cx, cy] = [(WIDTH - 1) / 2, (HEIGHT - 1) / 2];
  const half = (open / STEPS) * (cx - 0.5);
  for (let j = 0; j < HEIGHT; j++) {
    const v = (j - cy) / cy;
    // Nhọn ở hai đầu, mép lởm chởm.
    const reach = half * (1 - Math.abs(v) ** 1.7) + (hash2(j >> 1, pair, 81) - 0.5) * 2.4 * (1 - Math.abs(v));
    for (let i = 0; i < WIDTH; i++) {
      const d = reach - Math.abs(i - cx);
      if (d < 0) continue;
      const angle = Math.atan2(v * 12, i - cx);
      const spin = Math.sin(angle * 2 + Math.hypot(i - cx, v * 12) * 0.7 - (frame / FRAMES) * Math.PI * 2);
      ctx.fillStyle = d < 1.2 ? rim : d < 2.4 ? edge : spin > 0.55 ? swirl[2] : spin > -0.2 ? swirl[1] : swirl[0];
      ctx.fillRect(i, j, 1, 1);
    }
  }
  const texture = Texture.from(canvas);
  texture.source.scaleMode = 'nearest';
  cache.set(key, texture);
  return texture;
}

export class RiftView implements PooledView {
  readonly body = new Sprite();
  readonly marks = new Container();
  private readonly rift: Rift;
  private readonly still = matchMedia('(prefers-reduced-motion: reduce)');
  private readonly bornLeft: number;

  constructor(rift: Rift) {
    this.rift = rift;
    this.bornLeft = rift.left;
    this.body.position.set(Math.floor(rift.x) - Math.floor(WIDTH / 2), Math.floor(rift.y) - HEIGHT + 4);
    this.body.zIndex = rift.y;
  }

  update(_camera: Camera): void {
    const { rift } = this;
    const share = Math.min(1, (this.bornLeft - rift.left) / OPENING, 0.2 + (rift.left / CLOSING) * 0.8);
    const frame = this.still.matches ? 0 : Math.floor(performance.now() / FRAME_MS) % FRAMES;
    this.body.texture = tear(rift.pair, Math.max(1, Math.ceil(share * STEPS)), frame);
  }

  destroy(): void {
    this.body.destroy();
    this.marks.destroy();
  }
}
