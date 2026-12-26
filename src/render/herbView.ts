/** Vẽ một cây linh thảo. Ngoài thần thức thì sương mù đã che kín, ở đây không cần xét. */
import { Container, Sprite, Texture } from 'pixi.js';
import type { Herb } from '../sim/herbs.ts';
import type { PooledView } from './actorPool.ts';
import type { Camera } from './camera.ts';
import type { CoverTest } from './characterView.ts';
import { HERB_SPRITES } from './herbSprites.ts';
import { outlineCells, type Shape } from './outline.ts';

/** Khuất sau cây thì mờ đi nhưng vẫn tìm ra được. */
const COVERED_ALPHA = 0.55;
/** Viền linh quang, để không lẫn với hoa cỏ thường. Khung vẽ rộng hơn hình một ô mỗi phía. */
const GLOW = 'fff3c4';
const GLOW_ALPHA = 0.85;

export class HerbView implements PooledView {
  readonly body: Sprite;
  readonly marks = new Container();
  shape: Shape | undefined;

  private readonly herb: Herb;
  private readonly isCovered: CoverTest;
  private readonly canvas = document.createElement('canvas');
  private readonly texture: Texture;
  private readonly outline: Shape;
  private drawn = '';

  constructor(herb: Herb, isCovered: CoverTest) {
    this.herb = herb;
    this.isCovered = isCovered;
    const { rows } = HERB_SPRITES[herb.species.id];
    this.canvas.width = rows[0].length + 2;
    this.canvas.height = rows.length + 2;
    this.texture = Texture.from(this.canvas);
    this.texture.source.scaleMode = 'nearest';
    this.body = new Sprite(this.texture);
    const left = herb.x - Math.floor(rows[0].length / 2);
    const top = herb.y - rows.length + 1;
    this.body.position.set(left - 1, top - 1);
    this.body.zIndex = herb.y;
    this.outline = { at: herb, rows, flipped: false, left, top };
  }

  update(camera: Camera): void {
    const [sx, sy] = camera.toScreen(this.herb.x, this.herb.y);
    const margin = 10 * camera.zoom;
    const shown = sx > -margin && sy > -margin && sx < camera.viewWidth + margin && sy < camera.viewHeight + margin;
    this.body.visible = shown;
    this.shape = shown ? this.outline : undefined;
    if (shown) this.draw();
  }

  destroy(): void {
    this.body.destroy();
    this.marks.destroy();
    this.texture.destroy(true);
  }

  /** Chỉ vẽ lại khi mặt đất quanh đó vừa hiện ra và phần bị che đổi. */
  private draw(): void {
    const { rows, left, top } = this.outline;
    const { colors } = HERB_SPRITES[this.herb.species.id];
    const glow = outlineCells(rows, 1).map(([i, j]) => ({ i, j, color: GLOW, alpha: GLOW_ALPHA }));
    const plant = rows.flatMap((row, j) => [...row].map((c, i) => ({ i, j, color: colors[c], alpha: 1 }))).filter((p) => p.color);
    const pixels = [...glow, ...plant].map((p) => ({ ...p, covered: this.isCovered(left + p.i, top + p.j, this.herb.y) }));
    const key = pixels.map((p) => Number(p.covered)).join('');
    if (key === this.drawn) return;
    this.drawn = key;
    const ctx = this.canvas.getContext('2d')!;
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    for (const { i, j, color, alpha, covered } of pixels) {
      ctx.globalAlpha = alpha * (covered ? COVERED_ALPHA : 1);
      ctx.fillStyle = `#${color}`;
      ctx.fillRect(i + 1, j + 1, 1, 1);
    }
    this.texture.source.update();
  }
}
