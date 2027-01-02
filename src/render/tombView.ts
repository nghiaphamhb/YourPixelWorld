/** Vẽ mộ của đời trước, dùng chung hình với mộ tu sĩ ngoài hoang dã. Chưa ai nhận di vật thì có viền linh quang. */
import { Container, Sprite, Texture } from 'pixi.js';
import type { Tomb } from '../sim/legacy.ts';
import type { PooledView } from './actorPool.ts';
import type { Camera } from './camera.ts';
import type { CoverTest } from './characterView.ts';
import { NONE } from './detail/stamp.ts';
import { tomb as drawTomb } from './detail/wildStamps.ts';
import { outlineCells } from './outline.ts';

/** Khuất sau cây thì mờ đi nhưng vẫn tìm ra được. */
const COVERED_ALPHA = 0.55;
const GLOW = 0xfff3c4;
const GLOW_ALPHA = 0.85;

export class TombView implements PooledView {
  readonly body: Sprite;
  readonly marks = new Container();

  private readonly tomb: Tomb;
  private readonly isCovered: CoverTest;
  private readonly canvas = document.createElement('canvas');
  private readonly texture: Texture;
  private readonly stone: { i: number; j: number; color: number; alpha: number }[] = [];
  private readonly glow: { i: number; j: number; color: number; alpha: number }[];
  private readonly left: number;
  private readonly top: number;
  private drawn = '';

  constructor(tomb: Tomb, isCovered: CoverTest) {
    this.tomb = tomb;
    this.isCovered = isCovered;
    const stamp = drawTomb();
    const rows = Array.from({ length: stamp.height }, (_, j) => Array.from({ length: stamp.width }, (_, i) => (stamp.get(i, j) === NONE ? '.' : '#')).join(''));
    for (let j = 0; j < stamp.height; j++) for (let i = 0; i < stamp.width; i++) if (stamp.get(i, j) !== NONE) this.stone.push({ i, j, color: stamp.get(i, j), alpha: 1 });
    this.glow = outlineCells(rows, 1).map(([i, j]) => ({ i, j, color: GLOW, alpha: GLOW_ALPHA }));
    this.canvas.width = stamp.width + 2;
    this.canvas.height = stamp.height + 2;
    this.texture = Texture.from(this.canvas);
    this.texture.source.scaleMode = 'nearest';
    this.body = new Sprite(this.texture);
    this.left = Math.round(tomb.x) - stamp.footX;
    this.top = Math.round(tomb.y) - stamp.height + 1;
    this.body.position.set(this.left - 1, this.top - 1);
    this.body.zIndex = tomb.y;
  }

  update(camera: Camera): void {
    const [sx, sy] = camera.toScreen(this.tomb.x, this.tomb.y);
    const margin = 50 * camera.zoom;
    this.body.visible = sx > -margin && sy > -margin && sx < camera.viewWidth + margin && sy < camera.viewHeight + margin;
    if (this.body.visible) this.draw();
  }

  destroy(): void {
    this.body.destroy();
    this.marks.destroy();
    this.texture.destroy(true);
  }

  /** Chỉ vẽ lại khi di vật vừa được nhận, hoặc phần bị che đổi vì mặt đất quanh đó vừa hiện ra. */
  private draw(): void {
    const pixels = [...(this.tomb.taken ? [] : this.glow), ...this.stone].map((p) => ({ ...p, covered: this.isCovered(this.left + p.i, this.top + p.j, this.tomb.y) }));
    const key = `${this.tomb.taken}${pixels.map((p) => Number(p.covered)).join('')}`;
    if (key === this.drawn) return;
    this.drawn = key;
    const ctx = this.canvas.getContext('2d')!;
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    for (const { i, j, color, alpha, covered } of pixels) {
      ctx.globalAlpha = alpha * (covered ? COVERED_ALPHA : 1);
      ctx.fillStyle = `#${color.toString(16).padStart(6, '0')}`;
      ctx.fillRect(i + 1, j + 1, 1, 1);
    }
    this.texture.source.update();
  }
}
