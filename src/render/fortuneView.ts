/** Viền linh quang quanh chỗ còn cơ duyên. Cảnh vật do mặt đất vẽ sẵn, ở đây chỉ vẽ viền; hưởng rồi thì viền tắt. */
import { Container, Sprite, Texture } from 'pixi.js';
import type { Place } from '../sim/fortunes.ts';
import type { ActorView } from './mapView.ts';
import type { Camera } from './camera.ts';
import type { CoverTest } from './characterView.ts';
import { buildingStamp } from './detail/buildingStamps.ts';
import { NONE } from './detail/stamp.ts';
import { outlineCells } from './outline.ts';

/** Khuất sau cây thì mờ đi nhưng vẫn tìm ra được. */
const COVERED_ALPHA = 0.5;
const GLOW = '#fff3c4';
const GLOW_ALPHA = 0.85;

/** Cỡ hình của vật chính, để biết nhấp có trúng không. */
export function sizeOf({ building }: Place): { width: number; height: number } {
  const { width, height } = buildingStamp(building);
  return { width, height };
}

export class FortuneView implements ActorView {
  readonly body = new Sprite();
  readonly marks = new Container();

  private readonly place: Place;
  private readonly isCovered: CoverTest;
  /** Màu viền lúc này; undefined là không còn gì để hưởng. */
  private readonly glow: () => string | undefined;
  private canvas: HTMLCanvasElement | undefined;
  private cells: [number, number][] = [];
  private left = 0;
  private top = 0;
  private drawn = '';

  constructor(place: Place, isCovered: CoverTest, tint: () => string | undefined, isLeft: () => boolean) {
    this.place = place;
    this.isCovered = isCovered;
    this.glow = () => (isLeft() ? (tint() ?? GLOW) : undefined);
    this.body.zIndex = place.y;
  }

  update(camera: Camera): void {
    const color = this.glow();
    const [sx, sy] = camera.toScreen(this.place.x, this.place.y);
    const margin = 160 * camera.zoom;
    this.body.visible = color !== undefined && sx > -margin && sy > -margin && sx < camera.viewWidth + margin && sy < camera.viewHeight + margin;
    if (color && this.body.visible) this.draw(color);
  }

  /** Chỉ dựng hình khi lần đầu lại gần. */
  private prepare(): HTMLCanvasElement {
    const stamp = buildingStamp(this.place.building);
    const rows = Array.from({ length: stamp.height }, (_, j) => Array.from({ length: stamp.width }, (_, i) => (stamp.get(i, j) === NONE ? '.' : '#')).join(''));
    this.cells = outlineCells(rows, 1);
    this.left = Math.floor(this.place.x) - stamp.footX;
    this.top = this.place.y - stamp.height + 1;
    const canvas = document.createElement('canvas');
    canvas.width = stamp.width + 2;
    canvas.height = stamp.height + 2;
    this.body.texture = Texture.from(canvas);
    this.body.texture.source.scaleMode = 'nearest';
    this.body.position.set(this.left - 1, this.top - 1);
    return canvas;
  }

  /** Vẽ lại khi đổi màu, hoặc phần bị che đổi vì mặt đất quanh đó vừa hiện ra. */
  private draw(color: string): void {
    const canvas = (this.canvas ??= this.prepare());
    const covered = this.cells.map(([i, j]) => this.isCovered(this.left + i, this.top + j, this.place.y));
    const key = color + covered.map(Number).join('');
    if (key === this.drawn) return;
    this.drawn = key;
    const ctx = canvas.getContext('2d')!;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = color;
    this.cells.forEach(([i, j], n) => {
      ctx.globalAlpha = GLOW_ALPHA * (covered[n] ? COVERED_ALPHA : 1);
      ctx.fillRect(i + 1, j + 1, 1, 1);
    });
    this.body.texture.source.update();
  }
}
