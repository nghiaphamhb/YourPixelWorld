/** Đưa phụ bảo lên bản đồ: mỗi ô một món bay quanh người, và vệt mực của Giang Sơn Đồ nằm sát đất. */
import { Container, Graphics, Sprite, Texture } from 'pixi.js';
import type { Character } from '../sim/character.ts';
import type { TreasureId } from '../sim/items.ts';
import { TRAIL_SECONDS, TRAIL_WIDTH, type InkTrail, type SideRelics } from '../sim/sideRelics.ts';
import { hash2 } from '../world/noise.ts';
import type { Camera } from './camera.ts';
import type { ActorView } from './mapView.ts';
import { SKY } from './mountView.ts';
import { orbitOf, SIDE_SPRITES } from './sideRelicArt.ts';

/** Đang nghỉ thì tối lại; vừa ra tay thì loé lên chừng này giây. */
const RESTING = 0x8a8494;
const FLASH_SECONDS = 0.35;
const COVERED = 0.3;

const textures = new Map<TreasureId, Texture>();
function textureOf(id: TreasureId): Texture {
  const known = textures.get(id);
  if (known) return known;
  const { rows, colors } = SIDE_SPRITES[id];
  const canvas = document.createElement('canvas');
  canvas.width = rows[0].length;
  canvas.height = rows.length;
  const ctx = canvas.getContext('2d')!;
  rows.forEach((row, j) => [...row].forEach((c, i) => {
    if (!colors[c]) return;
    ctx.fillStyle = `#${colors[c]}`;
    ctx.fillRect(i, j, 1, 1);
  }));
  const texture = Texture.from(canvas);
  texture.source.scaleMode = 'nearest';
  textures.set(id, texture);
  return texture;
}

export class SideRelicView implements ActorView {
  readonly body = new Sprite();
  readonly marks = new Graphics();
  private readonly slot: number;
  private readonly side: SideRelics;
  private readonly at: Character;
  private readonly isCovered: (x: number, y: number, footY: number) => boolean;
  private readonly time: () => number;

  /** time là đồng hồ tính bằng giây, đứng yên nếu người chơi bật giảm chuyển động. */
  constructor(slot: number, side: SideRelics, at: Character, isCovered: (x: number, y: number, footY: number) => boolean, time: () => number) {
    this.slot = slot;
    this.side = side;
    this.at = at;
    this.isCovered = isCovered;
    this.time = time;
  }

  update(camera: Camera): void {
    const { side, slot, body, marks, at } = this;
    const { shown } = side;
    const id = shown[slot];
    marks.clear();
    body.visible = id !== undefined;
    if (!id) return;
    const spot = orbitOf(slot, shown.length, at, this.time());
    body.texture = textureOf(id);
    const top = Math.round(spot.y - spot.height - at.altitude - at.lift - body.height / 2);
    body.position.set(Math.round(spot.x - body.width / 2), top);
    body.zIndex = at.altitude > 0 ? SKY + Math.sign(spot.y - at.y) : spot.y;
    body.tint = side.rests[id] ? RESTING : 0xffffff;
    body.alpha = at.altitude === 0 && this.isCovered(Math.floor(spot.x), Math.floor(spot.y - spot.height), at.y) ? COVERED : 1;
    const flash = (side.acted[id] ?? Infinity) / FLASH_SECONDS;
    if (flash >= 1) return;
    const size = Math.max(1, camera.zoom);
    for (let i = 0; i < 12; i++) {
      const angle = (i / 12) * Math.PI * 2;
      const [sx, sy] = camera.toScreen(spot.x + Math.cos(angle) * (5 + flash * 9), top + body.height / 2 + Math.sin(angle) * (5 + flash * 9));
      marks.rect(sx, sy, size, size).fill({ color: i % 2 ? '#ffffff' : '#ffe9a8', alpha: 1 - flash });
    }
  }
}

/** Vẽ vệt mực một lần lúc vừa thuấn di: mép loang lổ, trong có vệt cọ khô. */
function inkTexture({ from, to }: InkTrail): { texture: Texture; left: number; top: number } {
  const edge = TRAIL_WIDTH + 4;
  const [left, top] = [Math.floor(Math.min(from.x, to.x)) - edge, Math.floor(Math.min(from.y, to.y)) - edge];
  const width = Math.ceil(Math.abs(to.x - from.x)) + edge * 2;
  const height = Math.ceil(Math.abs(to.y - from.y)) + edge * 2;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  const image = ctx.createImageData(width, height);
  const [dx, dy] = [to.x - from.x, (to.y - from.y) / 0.8];
  const length = Math.hypot(dx, dy) || 1;
  for (let j = 0; j < height; j++) {
    for (let i = 0; i < width; i++) {
      const [px, py] = [left + i - from.x, (top + j - from.y) / 0.8];
      const along = (px * dx + py * dy) / length;
      const across = (px * dy - py * dx) / length;
      const past = Math.max(0, -along, along - length);
      const reach = Math.hypot(across, past);
      const rough = hash2(Math.floor(along / 5), across > 0 ? 1 : 2, 81) * 8 + Math.sin(along / 17) * 3;
      if (reach > TRAIL_WIDTH - rough) continue;
      // Cọ khô dần về cuối nét thì hở ra những sợi đất.
      if (hash2(Math.floor(across / 2), Math.floor(along / 30), 82) < 0.1 + 0.28 * Math.max(0, along / length)) continue;
      const wash = reach > TRAIL_WIDTH - rough - 3;
      const streak = hash2(Math.floor(across), Math.floor(along / 14), 83);
      const [r, g, b] = wash ? [88, 104, 118] : streak > 0.86 ? [74, 96, 110] : streak > 0.5 ? [36, 46, 58] : [22, 28, 38];
      image.data.set([r, g, b, wash ? 170 : 225], (j * width + i) * 4);
    }
  }
  ctx.putImageData(image, 0, 0);
  const texture = Texture.from(canvas);
  texture.source.scaleMode = 'nearest';
  return { texture, left, top };
}

export class InkTrailView implements ActorView {
  readonly body = new Sprite();
  readonly marks = new Container();
  private readonly side: SideRelics;
  private drawn: InkTrail | undefined;

  constructor(side: SideRelics) {
    this.side = side;
    // Dưới chân mọi thứ.
    this.body.zIndex = -1;
    this.body.visible = false;
  }

  update(): void {
    const { trail } = this.side;
    if (trail !== this.drawn) {
      if (this.drawn) this.body.texture.destroy(true);
      this.body.texture = Texture.EMPTY;
      this.drawn = trail;
      if (trail) {
        const { texture, left, top } = inkTexture(trail);
        this.body.texture = texture;
        this.body.position.set(left, top);
      }
    }
    this.body.visible = trail !== undefined;
    if (trail) this.body.alpha = Math.min(1, trail.left * 1.6, (TRAIL_SECONDS - trail.left) * 8 + 0.3);
  }
}
