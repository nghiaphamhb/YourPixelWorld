/** Vẽ yêu thú. Ngoài thần thức thì sương mù đã che kín, ở đây không cần xét. */
import { Container, Sprite, Texture } from 'pixi.js';
import type { Beast } from '../sim/beast.ts';
import type { Wilds } from '../sim/wilds.ts';
import { BEAST_SPRITES } from './beastSprites.ts';
import type { CoverTest } from './characterView.ts';
import type { ActorView, MapView } from './mapView.ts';
import type { Shape } from './outline.ts';

const STRIDE = 7;
/** Sau cây hay nhà thì chỉ còn thấp thoáng, nhưng con đang đuổi mình thì phải thấy rõ hơn. */
const COVERED_ALPHA = 0.3;
const COVERED_ALPHA_HOSTILE = 0.7;
const FADE_SECONDS = 2;

class BeastView implements ActorView {
  readonly body: Sprite;
  readonly marks = new Container();
  shape: Shape | undefined;

  private readonly beast: Beast;
  private readonly isCovered: CoverTest;
  private readonly canvas = document.createElement('canvas');
  private readonly texture: Texture;
  private drawn = '';

  constructor(beast: Beast, isCovered: CoverTest) {
    this.beast = beast;
    this.isCovered = isCovered;
    const [rows] = BEAST_SPRITES[beast.species.id].walk;
    this.canvas.width = rows[0].length;
    this.canvas.height = rows.length;
    this.texture = Texture.from(this.canvas);
    this.texture.source.scaleMode = 'nearest';
    this.body = new Sprite(this.texture);
  }

  update(): void {
    const { beast, body, canvas } = this;
    const left = Math.floor(beast.x) - Math.floor(canvas.width / 2);
    const foot = Math.floor(beast.y);
    // Gục thì nằm ngửa rồi mờ dần.
    body.scale.y = beast.down ? -1 : 1;
    body.position.set(left, beast.down ? foot + 1 : foot - canvas.height + 1);
    body.zIndex = beast.y;
    body.alpha = beast.down ? Math.max(0, 1 - beast.fallen / FADE_SECONDS) : 1;
    this.draw(left, foot);
  }

  destroy(): void {
    this.body.destroy();
    this.marks.destroy();
    this.texture.destroy(true);
  }

  private draw(left: number, foot: number): void {
    const { beast, canvas } = this;
    const { walk, strike, colors } = BEAST_SPRITES[beast.species.id];
    const step = beast.moving ? Math.floor(beast.travelled / STRIDE) % walk.length : 0;
    const rows = beast.threat ? strike : walk[step];
    const width = canvas.width;
    this.shape = beast.down ? undefined : { at: beast, rows, flipped: beast.facingLeft, left, top: foot - rows.length + 1 };
    const covered = rows.flatMap((row, j) => [...row].map((_, i) => this.isCovered(left + i, foot - rows.length + 1 + j, foot)));
    const key = `${beast.threat ? 'strike' : step}|${beast.facingLeft}|${beast.hostile}|${covered.map(Number).join('')}`;
    if (key === this.drawn) return;
    this.drawn = key;
    const ctx = canvas.getContext('2d')!;
    ctx.clearRect(0, 0, width, canvas.height);
    rows.forEach((row, j) => {
      for (let i = 0; i < width; i++) {
        const color = colors[row[beast.facingLeft ? width - 1 - i : i]];
        if (!color) continue;
        ctx.globalAlpha = covered[j * width + i] ? (beast.hostile ? COVERED_ALPHA_HOSTILE : COVERED_ALPHA) : 1;
        ctx.fillStyle = `#${color}`;
        ctx.fillRect(i, j, 1, 1);
      }
    });
    this.texture.source.update();
  }
}

/** Thêm và bỏ hình theo những con đang có trong Wilds. */
export class Herd {
  private readonly views = new Map<Beast, BeastView>();
  private readonly wilds: Wilds;
  private readonly mapView: MapView;
  private readonly isCovered: CoverTest;

  constructor(wilds: Wilds, mapView: MapView, isCovered: CoverTest) {
    this.wilds = wilds;
    this.mapView = mapView;
    this.isCovered = isCovered;
  }

  sync(): void {
    const { beasts } = this.wilds;
    for (const [beast, view] of this.views) {
      if (beasts.includes(beast)) continue;
      this.mapView.removeActor(view);
      view.destroy();
      this.views.delete(beast);
    }
    for (const beast of beasts) {
      if (this.views.has(beast)) continue;
      const view = new BeastView(beast, this.isCovered);
      this.views.set(beast, view);
      this.mapView.addActor(view);
    }
  }
}
