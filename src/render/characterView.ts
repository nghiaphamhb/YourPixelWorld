/**
 * Vẽ một nhân vật lên bản đồ. Phần bị cây hay nhà phía trước che vẫn hiện mờ,
 * để người chơi không mất dấu nhân vật trong rừng.
 */
import { Graphics, Sprite, Texture } from 'pixi.js';
import type { Character } from '../sim/character.ts';
import type { Camera } from './camera.ts';
import type { CharacterSprite } from './characterSprites.ts';

/** Kiểm tra pixel (x, y) có bị vật thể che, với người đứng ở hàng footY. */
export type CoverTest = (x: number, y: number, footY: number) => boolean;

const STRIDE = 5;
const COVERED_ALPHA = 0.5;

export class CharacterView {
  /** Đặt trong lớp bản đồ, trên ảnh vật thể. */
  readonly body: Sprite;
  /** Đặt trong lớp màn hình: mũi tên trên đầu và dấu nơi đến. */
  readonly marks = new Graphics();

  private readonly character: Character;
  private readonly isCovered: CoverTest;
  private readonly sprite: CharacterSprite;
  private readonly width: number;
  private readonly height: number;
  private readonly canvas = document.createElement('canvas');
  private readonly texture: Texture;
  private drawn = '';

  constructor(character: Character, isCovered: CoverTest, sprite: CharacterSprite) {
    this.character = character;
    this.isCovered = isCovered;
    this.sprite = sprite;
    this.height = sprite.idle.length;
    this.width = sprite.idle[0].length;
    this.canvas.width = this.width;
    this.canvas.height = this.height;
    this.texture = Texture.from(this.canvas);
    this.texture.source.scaleMode = 'nearest';
    this.body = new Sprite(this.texture);
  }

  update(camera: Camera): void {
    const { x, y, facingLeft, destination } = this.character;
    const footX = facingLeft ? this.width - 1 - this.sprite.footX : this.sprite.footX;
    this.body.position.set(x - footX - 0.5, y - this.height + 0.5);
    this.draw(Math.floor(x) - footX, Math.floor(y));

    this.marks.clear();
    const [sx, sy] = camera.toScreen(x, y - this.height);
    this.marks.poly([sx - 6, sy - 13, sx + 6, sy - 13, sx, sy - 5]).fill('#ffcf6b').stroke({ color: '#16283f', width: 1.5 });
    if (destination) {
      const [dx, dy] = camera.toScreen(destination.x, destination.y);
      this.marks.ellipse(dx, dy, 9, 6).stroke({ color: '#16283f', width: 4 });
      this.marks.ellipse(dx, dy, 9, 6).stroke({ color: '#ffcf6b', width: 2 });
    }
  }

  /** Vẽ lại khung hình khi bước chân, hướng nhìn hoặc phần bị che thay đổi. */
  private draw(left: number, footY: number): void {
    const { destination, facingLeft, travelled } = this.character;
    const { idle, walk, colors } = this.sprite;
    const frame = destination ? Math.floor(travelled / STRIDE) % walk.length : -1;
    const rows = frame < 0 ? idle : walk[frame];
    const covered = rows.flatMap((row, j) =>
      [...row].map((_, i) => this.isCovered(left + i, footY - this.height + 1 + j, footY)),
    );
    const key = `${frame}|${facingLeft}|${covered.map(Number).join('')}`;
    if (key === this.drawn) return;
    this.drawn = key;

    const ctx = this.canvas.getContext('2d')!;
    ctx.clearRect(0, 0, this.width, this.height);
    // Bóng đổ luôn ngả sang phải, không lật theo nhân vật.
    ctx.globalAlpha = 0.35;
    ctx.fillStyle = '#16283f';
    for (let i = 2; i < this.width; i++) {
      const p = (this.height - 1) * this.width + i;
      if (!covered[p]) ctx.fillRect(i, this.height - 1, 1, 1);
    }
    for (let j = 0; j < this.height; j++) {
      for (let i = 0; i < this.width; i++) {
        const color = colors[rows[j][facingLeft ? this.width - 1 - i : i]];
        if (!color) continue;
        ctx.globalAlpha = covered[j * this.width + i] ? COVERED_ALPHA : 1;
        ctx.fillStyle = `#${color}`;
        ctx.clearRect(i, j, 1, 1);
        ctx.fillRect(i, j, 1, 1);
      }
    }
    this.texture.source.update();
  }
}
