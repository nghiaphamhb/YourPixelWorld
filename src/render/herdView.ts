/** Bầy bóng thú Vạn Thú Yêu Hoàng gọi chạy ngang sân: bóng ngọc trong suốt của các loài, mỗi hàng một con. Vùng trúng đòn do boss lo. */
import { Container, Sprite, Texture } from 'pixi.js';
import type { SpeciesId } from '../sim/species.ts';
import { beastSprite } from './beastSprites.ts';
import type { Pose } from './beasts/brush.ts';
import type { Camera } from './camera.ts';

/** Một con đang chạy: đầu và cuối đường, và đã chạy được bao nhiêu phần. */
export interface Runner {
  x: number;
  y: number;
  dx: number;
  dy: number;
  share: number;
}

const KINDS: SpeciesId[] = ['boar', 'leopard', 'wolf', 'fox', 'bear'];
const GAIT: Pose[] = ['stepA', 'pass', 'stepB', 'pass'];
const STRIDE = 16;
const TONES = [0x143a5a, 0x1f6f8a, 0x2fb0a0, 0x7af0d0, 0xe8fff6];

const cache = new Map<string, { texture: Texture; footX: number }>();

function ghost(id: SpeciesId, pose: Pose): { texture: Texture; footX: number } {
  const key = `${id}|${pose}`;
  const known = cache.get(key);
  if (known) return known;
  const sprite = beastSprite(id);
  const rows = sprite.rows(pose);
  const canvas = document.createElement('canvas');
  canvas.width = rows[0].length;
  canvas.height = rows.length;
  const ctx = canvas.getContext('2d')!;
  rows.forEach((row, j) =>
    [...row].forEach((letter, i) => {
      if (letter === '.') return;
      const color = parseInt(sprite.colors[letter], 16);
      const light = (0.3 * (color >> 16) + 0.6 * ((color >> 8) & 255) + 0.1 * (color & 255)) / 255;
      ctx.fillStyle = `#${TONES[Math.min(4, Math.floor(light * 6))].toString(16).padStart(6, '0')}`;
      ctx.fillRect(i, j, 1, 1);
    }),
  );
  const texture = Texture.from(canvas);
  texture.source.scaleMode = 'nearest';
  const made = { texture, footX: sprite.footX };
  cache.set(key, made);
  return made;
}

export class HerdView {
  readonly body = new Container();
  private readonly sprites: Sprite[] = [];
  private readonly unready = KINDS.flatMap((id) => (['stepA', 'pass', 'stepB'] as const).map((pose) => ({ id, pose })));

  /** Vẽ dần từng hình trong lúc vùng đỏ mới báo, để khỏi khựng khi cả bầy hiện ra. */
  warm(): void {
    const next = this.unready.pop();
    if (next) ghost(next.id, next.pose);
  }

  update(camera: Camera, runners: readonly Runner[]): void {
    while (this.sprites.length < runners.length) this.sprites.push(this.body.addChild(new Sprite()));
    this.sprites.forEach((sprite, i) => {
      const runner = runners[i];
      sprite.visible = runner !== undefined;
      if (!runner) return;
      const { x, y, dx, dy, share } = runner;
      const run = share * Math.hypot(dx, dy);
      const { texture, footX } = ghost(KINDS[i % KINDS.length], GAIT[Math.floor(run / STRIDE + i) % GAIT.length]);
      const flip = dx < 0 ? -1 : 1;
      sprite.texture = texture;
      sprite.anchor.set((footX + 0.5) / texture.width, 1);
      const [sx, sy] = camera.toScreen(x + dx * share, y + dy * share + 4);
      sprite.position.set(sx, sy);
      sprite.scale.set(camera.zoom * flip, camera.zoom);
      sprite.alpha = 0.85 * Math.min(1, share * 6, (1 - share) * 5);
    });
  }
}
