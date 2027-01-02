/**
 * Vẽ một nhân vật lên bản đồ. Phần bị cây hay nhà phía trước che vẫn hiện mờ,
 * để người chơi không mất dấu nhân vật trong rừng.
 */
import { Graphics, Sprite, Texture } from 'pixi.js';
import { SWING_SECONDS, VAULT_HEIGHT, type Character } from '../sim/character.ts';
import type { Camera } from './camera.ts';
import type { CharacterSprite } from './characterSprites.ts';
import type { ActorView } from './mapView.ts';
import { SKY } from './mountView.ts';
import type { Shape } from './outline.ts';
import { hash2 } from '../world/noise.ts';

/** Kiểm tra pixel (x, y) có bị vật thể che, với người đứng ở hàng footY. */
export type CoverTest = (x: number, y: number, footY: number) => boolean;

const STRIDE = 5;
const COVERED_ALPHA = 0.5;
/** Độ rõ khi liễm tức. */
const VEILED_ALPHA = 0.55;
/** Bóng dưới chân: từng hàng, từ dưới lên, trải từ đâu tới đâu so với giữa người. Luôn ngả sang phải. */
const SHADOW = [[-4, 8], [-6, 10], [-5, 9]];
/** Đốm linh khí bay quanh người khi ngồi thiền. */
const MOTES = 10;

/** Dấu trên đầu: mũi tên cho người chơi, dấu chấm than cho người có chuyện muốn nói. */
export type HeadMark = 'player' | 'talk' | undefined;

const tallOf = ({ idle }: CharacterSprite) => idle.length - idle.findIndex((row) => /[^.]/.test(row));

export class CharacterView implements ActorView {
  /** Đặt trong lớp bản đồ, trên ảnh vật thể. */
  readonly body: Sprite;
  /** Đặt trong lớp màn hình: mũi tên trên đầu và dấu nơi đến. */
  readonly marks = new Graphics();
  shape: Shape | undefined;
  /** Vẫn vẽ dáng ngồi dù đã đứng dậy, chừng nào còn đứng yên: vừa đột phá xong, hiệu ứng còn đang chiếu. */
  isRapt: () => boolean = () => false;

  private readonly character: Character;
  private readonly isCovered: CoverTest;
  private sprite: CharacterSprite;
  private readonly headMark: () => HeadMark;
  private readonly width: number;
  private readonly height: number;
  /** Từ đỉnh đầu tới chân, không kể khoảng trống phía trên hình. */
  private tall: number;
  private readonly canvas = document.createElement('canvas');
  private readonly texture: Texture;
  private readonly still = matchMedia('(prefers-reduced-motion: reduce)');
  private drawn = '';

  constructor(character: Character, isCovered: CoverTest, sprite: CharacterSprite, headMark: () => HeadMark) {
    this.headMark = headMark;
    this.character = character;
    this.isCovered = isCovered;
    this.sprite = sprite;
    this.height = sprite.idle.length;
    this.tall = tallOf(sprite);
    this.width = sprite.idle[0].length;
    this.canvas.width = this.width;
    // Chừa chỗ phía trên cho lúc nhảy; bóng đổ vẫn nằm ở hàng cuối.
    this.canvas.height = this.height + VAULT_HEIGHT;
    this.texture = Texture.from(this.canvas);
    this.texture.source.scaleMode = 'nearest';
    this.body = new Sprite(this.texture);
  }

  /** Đổi dáng vẻ; mọi hình người cùng một khung nên không phải làm lại mặt vẽ. */
  wear(sprite: CharacterSprite): void {
    this.sprite = sprite;
    this.tall = tallOf(sprite);
    this.drawn = '';
  }

  update(camera: Camera): void {
    const { x, y, facingLeft, destination, lift, altitude } = this.character;
    const footX = facingLeft ? this.width - 1 - this.sprite.footX : this.sprite.footX;
    this.body.zIndex = altitude > 0 ? SKY + 1 : y;
    this.body.position.set(x - footX - 0.5, y - altitude - this.canvas.height + 0.5);
    if (this.character.lying) {
      // Xoay một phần tư vòng nên pixel vẫn thẳng hàng; lưng nằm sát mặt đất.
      this.body.angle = 90;
      this.body.position.set(Math.floor(x) + this.canvas.height - this.height / 2, Math.floor(y) - footX - 7);
    } else this.body.angle = 0;
    this.body.alpha = this.character.veiled ? VEILED_ALPHA : 1;
    this.draw(Math.floor(x) - footX, Math.floor(y));

    this.marks.clear();
    const [sx, sy] = camera.toScreen(x, y - this.tall - lift - altitude);
    const mark = this.headMark();
    if (mark === 'player') {
      this.marks.poly([sx - 6, sy - 13, sx + 6, sy - 13, sx, sy - 5]).fill('#ffcf6b').stroke({ color: '#16283f', width: 1.5 });
    } else if (mark === 'talk') {
      this.marks.rect(sx - 5, sy - 26, 10, 24).fill('#16283f');
      this.marks.rect(sx - 3, sy - 24, 6, 13).rect(sx - 3, sy - 9, 6, 5).fill('#ffcf6b');
    }
    if (this.character.sitting) this.drawMotes(camera, x, y);
    // Chỉ người chơi mới có dấu nơi đến.
    if (destination && mark === 'player') {
      const [dx, dy] = camera.toScreen(destination.x, destination.y);
      this.marks.ellipse(dx, dy, 9, 6).stroke({ color: '#16283f', width: 4 });
      this.marks.ellipse(dx, dy, 9, 6).stroke({ color: '#ffcf6b', width: 2 });
    }
  }

  destroy(): void {
    this.body.destroy();
    this.marks.destroy();
    this.texture.destroy(true);
  }

  /** Linh khí tụ lại: các đốm từ xung quanh bay vào người. */
  private drawMotes(camera: Camera, x: number, y: number): void {
    const time = this.still.matches ? 0 : performance.now() / 2600;
    const size = Math.max(1, Math.round(camera.zoom));
    for (let i = 0; i < MOTES; i++) {
      const life = (time + i / MOTES) % 1;
      const angle = hash2(i, Math.floor(time + i / MOTES), 7) * Math.PI * 2;
      const reach = (1 - life) * 30 + 4;
      const [sx, sy] = camera.toScreen(x + Math.cos(angle) * reach, y - 9 + Math.sin(angle) * reach * 0.7);
      this.marks.rect(Math.round(sx), Math.round(sy), size, size).fill({ color: i % 3 ? '#8cf2e0' : '#ffd25e', alpha: Math.sin(life * Math.PI) });
    }
  }

  /** Vẽ lại khung hình khi bước chân, hướng nhìn hoặc phần bị che thay đổi. */
  private draw(left: number, footY: number): void {
    const { altitude, destination, facingLeft, flight, guarding, lift, seated, sitting, swinging, travelled } = this.character;
    const { idle, walk, sit, guard, strike, colors } = this.sprite;
    const step = Math.floor(travelled / STRIDE) % walk.length;
    const swing = swinging > SWING_SECONDS * 0.6 ? 0 : strike.length - 1;
    const aloft = altitude > 0;
    const rapt = !destination && !guarding && swinging <= 0 && lift <= 0 && !aloft && this.isRapt();
    const [pose, rows] = sitting || rapt || (aloft && seated)
      ? ['sit', sit]
      : guarding
        ? ['guard', guard]
        : swinging > 0
          ? [`strike${swing}`, strike[swing]]
          : lift > 0
            ? ['jump', walk[1 % walk.length]]
            : destination && flight === undefined && !aloft
              ? [`walk${step}`, walk[step]]
              : ['idle', idle];
    /** Hàng trên cùng của người, và hàng chân, trong khung vẽ. */
    const top = VAULT_HEIGHT - Math.round(lift);
    const ground = this.canvas.height - 1;
    this.shape = { at: this.character, rows, flipped: facingLeft, left, top: footY - ground + top - Math.round(altitude) };
    // Trên không thì không gì che được, và bóng do MountView vẽ.
    const isCovered = (i: number, j: number) => !aloft && this.isCovered(left + i, footY - ground + j, footY);
    const { width } = this;
    const sideOf = (i: number) => (facingLeft ? width - 1 - i : i);
    /** Những pixel của người đang bị che, và những pixel bóng thấy được. */
    let hidden = '';
    rows.forEach((row, j) => {
      for (let i = 0; i < width; i++) if (row[sideOf(i)] !== '.') hidden += isCovered(i, top + j) ? '1' : '0';
    });
    const shade: [number, number][] = [];
    if (!aloft && !this.character.lying) {
      const middle = sideOf(this.sprite.footX);
      SHADOW.forEach(([from, to], up) => {
        for (let i = middle + from; i <= middle + to; i++) if (!isCovered(i, ground - up)) shade.push([i, ground - up]);
      });
    }
    const key = `${top}|${shade.join()}|${pose}|${facingLeft}|${hidden}`;
    if (key === this.drawn) return;
    this.drawn = key;

    const ctx = this.canvas.getContext('2d')!;
    ctx.clearRect(0, 0, width, this.canvas.height);
    ctx.globalAlpha = 0.35;
    ctx.fillStyle = '#16283f';
    for (const [i, j] of shade) ctx.fillRect(i, j, 1, 1);
    let seen = 0;
    rows.forEach((row, j) => {
      for (let i = 0; i < width; i++) {
        const letter = row[sideOf(i)];
        if (letter === '.') continue;
        ctx.globalAlpha = hidden[seen++] === '1' ? COVERED_ALPHA : 1;
        ctx.fillStyle = `#${colors[letter]}`;
        ctx.clearRect(i, top + j, 1, 1);
        ctx.fillRect(i, top + j, 1, 1);
      }
    });
    this.texture.source.update();
  }
}
