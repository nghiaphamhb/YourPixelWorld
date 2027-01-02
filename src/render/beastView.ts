/** Vẽ yêu thú, linh thú, boss và trụ trận. Ngoài thần thức thì sương mù đã che kín, ở đây không cần xét. */
import { Container, Sprite, Texture } from 'pixi.js';
import type { Beast } from '../sim/beast.ts';
import type { Boss } from '../sim/boss.ts';
import { Companion } from '../sim/pet.ts';
import { Pillar } from '../sim/pillar.ts';
import type { PooledView } from './actorPool.ts';
import { POSES, type Pose } from './beasts/brush.ts';
import { beastSprite, bossSprite, moundSprite, petSprite, pillarSprite, type BeastSprite } from './beastSprites.ts';
import type { Camera } from './camera.ts';
import type { CoverTest } from './characterView.ts';
import type { Shape } from './outline.ts';

const GAIT: Pose[] = ['stepA', 'pass', 'stepB', 'pass'];
const STRIDE = 8;
/** Loài bay thì đập cánh cả khi đứng một chỗ. */
const WINGED = new Set<string>(['bat', 'eagle']);
const FLAP_MS = 130;
/** Sau cây hay nhà thì chỉ còn thấp thoáng, nhưng con đang đuổi mình thì phải thấy rõ hơn. */
const COVERED_ALPHA = 0.3;
const COVERED_ALPHA_HOSTILE = 0.7;
const SHADOW = 0x16283f;
const SHADOW_ALPHA = 0.32;
const FADE_SECONDS = 2;
const INKED = 0x7f8f96;
/** Đứng yên thì cứ chừng này khung hình mới xét lại xem có bị che không, vì ô đất có thể vừa vẽ xong. */
const RECHECK_FRAMES = 20;

/** Những gì cần biết để vẽ một con. */
type Creature = Pick<Beast, 'x' | 'y' | 'girth' | 'facingLeft' | 'moving' | 'travelled' | 'threat' | 'lunging' | 'hostile' | 'down' | 'fallen'> & Partial<Pick<Beast, 'hidden' | 'settled'>> & { asleep?: boolean; lift?: number };

export class BeastView implements PooledView {
  readonly body: Sprite;
  readonly marks = new Container();
  shape: Shape | undefined;

  private readonly beast: Creature;
  private readonly winged: boolean;
  /** Boss ẩn mình là biến mất hẳn, còn yêu thú thì chui dưới đất, vẫn thấy đụn cát. */
  private readonly vanishes: boolean;
  private readonly isCovered: CoverTest;
  private readonly isInked: () => boolean;
  private readonly sprite: BeastSprite;
  private readonly canvas = document.createElement('canvas');
  private readonly texture: Texture;
  private readonly still = matchMedia('(prefers-reduced-motion: reduce)');
  /** Chừa chỗ phía trên cho loài nhảy lên cao. */
  private readonly headroom: number;
  private placed = '';
  private drawn = '';
  private frames = 0;
  /** Dáng của boss tốn công vẽ: vẽ dần lúc còn ở ngoài màn hình, để khỏi khựng giữa trận. */
  private readonly unready: Pose[];

  /** isInked: đang bị vẽ vào Giang Sơn Đồ, cả con ngả màu mực. */
  constructor(beast: Beast | Boss | Pillar | Companion, isCovered: CoverTest, isInked: () => boolean = () => false) {
    this.beast = beast;
    this.isInked = isInked;
    this.isCovered = isCovered;
    const isBoss = 'design' in beast;
    const isPillar = beast instanceof Pillar;
    this.sprite = isBoss ? bossSprite(beast.design.id) : isPillar ? pillarSprite(beast.kind) : beast instanceof Companion ? petSprite(beast.kind, beast.tame) : beastSprite(beast.species.id, beast.chief);
    this.winged = !isBoss && !isPillar && WINGED.has(beast.species.id);
    this.vanishes = isBoss;
    this.unready = isBoss ? [...POSES] : [];
    const rows = this.sprite.rows('stand');
    this.canvas.width = rows[0].length;
    this.headroom = isBoss ? beast.headroom : 0;
    this.canvas.height = rows.length + this.headroom;
    this.texture = Texture.from(this.canvas);
    this.texture.source.scaleMode = 'nearest';
    this.body = new Sprite(this.texture);
  }

  update(camera: Camera): void {
    const { beast, body, canvas, sprite } = this;
    const ahead = this.unready.pop();
    if (ahead) sprite.rows(ahead);
    const [sx, sy] = camera.toScreen(beast.x, beast.y);
    const margin = canvas.width * camera.zoom;
    body.visible = sx > -margin && sy > -margin && sx < camera.viewWidth + margin && sy < camera.viewHeight + margin && !(this.vanishes && beast.hidden);
    this.shape = undefined;
    if (!body.visible) return;
    const { facingLeft } = beast;
    const middle = facingLeft ? canvas.width - 1 - sprite.footX : sprite.footX;
    const left = Math.floor(beast.x) - middle;
    const foot = Math.floor(beast.y);
    body.position.set(left, foot - canvas.height + 1);
    body.zIndex = beast.y;
    body.alpha = beast.down ? Math.max(0, 1 - beast.fallen / FADE_SECONDS) : 1;

    body.tint = this.isInked() ? INKED : 0xffffff;

    const { source, pose } = this.pose();
    const rows = source.rows(pose);
    /** Hình nằm ở đâu trong khung: đụn cát nhỏ hơn con vật, chim đậu thì hạ xuống tới đất. */
    const inset = middle - (facingLeft ? rows[0].length - 1 - source.footX : source.footX);
    const sunk = beast.settled ? blankBelow(rows) : 0;
    const lift = Math.min(this.headroom, Math.round(beast.lift ?? 0));
    const top = canvas.height - rows.length + sunk - lift;
    if (!beast.down) this.shape = { at: beast, rows, flipped: facingLeft, left: left + inset, top: foot - canvas.height + 1 + top };
    const place = `${pose}|${beast.hidden}|${sunk - lift}|${facingLeft}|${beast.hostile}|${left}|${foot}`;
    if (place === this.placed && ++this.frames % RECHECK_FRAMES) return;
    this.placed = place;
    this.draw(rows, source, inset, top, middle, left, foot, `${pose}|${beast.hidden}|${sunk - lift}|${facingLeft}|${beast.hostile}`);
  }

  destroy(): void {
    this.body.destroy();
    this.marks.destroy();
    this.texture.destroy(true);
  }

  private pose(): { source: BeastSprite; pose: Pose } {
    const { beast, sprite } = this;
    const step = GAIT[Math.floor(beast.travelled / STRIDE) % GAIT.length];
    if (beast.down) return { source: sprite, pose: 'down' };
    if (beast.hidden) return { source: moundSprite(), pose: step };
    if (beast.threat) return { source: sprite, pose: 'windup' };
    if (beast.lunging) return { source: sprite, pose: 'strike' };
    if (beast.asleep) return { source: sprite, pose: 'down' };
    // Đang nhảy thì duỗi chân.
    if (beast.lift) return { source: sprite, pose: 'pass' };
    // Đậu lại thì xếp cánh.
    if (beast.settled) return { source: sprite, pose: 'stepB' };
    if (this.winged) return { source: sprite, pose: this.still.matches ? 'stand' : GAIT[Math.floor(performance.now() / FLAP_MS) % GAIT.length] };
    return { source: sprite, pose: beast.moving ? step : 'stand' };
  }

  private draw(rows: string[], { colors }: BeastSprite, inset: number, top: number, middle: number, left: number, foot: number, look: string): void {
    const { beast, canvas } = this;
    const { width, height } = canvas;
    const above = foot - height + 1;
    /** Vị trí trong khung, màu, và có phải là bóng không. */
    const pixels: { at: number; color: number; shade: boolean; covered: boolean }[] = [];
    let hidden = '';
    const add = (i: number, j: number, color: number, shade: boolean) => {
      if (i < 0 || j < 0 || i >= width || j >= height) return;
      const covered = this.isCovered(left + i, above + j, foot);
      hidden += covered ? '1' : '0';
      pixels.push({ at: (j * width + i) * 4, color, shade, covered });
    };
    if (!beast.down && !beast.hidden) {
      // Bóng ngả sang phải, rộng theo thân.
      const half = Math.round(beast.girth);
      [[-half + 2, half + 3], [-half, half + 6], [-half + 2, half + 4]].forEach(([from, to], up) => {
        for (let i = from; i <= to; i++) add(middle + i, height - 1 - up, SHADOW, true);
      });
    }
    rows.forEach((row, j) => {
      for (let i = 0; i < row.length; i++) {
        const letter = row[beast.facingLeft ? row.length - 1 - i : i];
        if (letter !== '.') add(inset + i, top + j, parseInt(colors[letter], 16), false);
      }
    });
    const key = `${look}|${hidden}`;
    if (key === this.drawn) return;
    this.drawn = key;
    const image = new ImageData(width, height);
    const faint = beast.hostile ? COVERED_ALPHA_HOSTILE : COVERED_ALPHA;
    for (const { at, color, shade, covered } of pixels) {
      if (shade && covered) continue;
      image.data[at] = color >> 16;
      image.data[at + 1] = (color >> 8) & 255;
      image.data[at + 2] = color & 255;
      image.data[at + 3] = 255 * (shade ? SHADOW_ALPHA : covered ? faint : 1);
    }
    canvas.getContext('2d')!.putImageData(image, 0, 0);
    this.texture.source.update();
  }
}

/** Số hàng trống dưới hình của loài bay. */
function blankBelow(rows: string[]): number {
  let blank = 0;
  while (blank < rows.length && !/[^.]/.test(rows[rows.length - 1 - blank])) blank++;
  return blank;
}
