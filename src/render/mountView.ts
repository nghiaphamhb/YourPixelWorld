/** Vẽ pháp bảo dưới chân người đang phi hành, vệt gió phía sau và bóng đổ trên mặt đất. */
import { Graphics, Sprite, Texture } from 'pixi.js';
import type { Character } from '../sim/character.ts';
import { FLIGHT_HEIGHT } from '../sim/character.ts';
import type { Cultivator } from '../sim/cultivator.ts';
import type { TreasureId } from '../sim/items.ts';
import type { Camera } from './camera.ts';
import type { ActorView } from './mapView.ts';
import { TREASURE_SPRITES } from './treasureSprites.ts';

/** Người và pháp bảo trên không nằm trên mọi thứ khác. */
export const SKY = 1_000_000;

export class MountView implements ActorView {
  readonly body = new Sprite();
  readonly marks = new Graphics();

  private readonly me: Cultivator;
  private readonly rider: Character;
  private readonly textures = new Map<TreasureId, Texture>();

  constructor(me: Cultivator) {
    this.me = me;
    this.rider = me.body;
  }

  update(camera: Camera): void {
    const { me, rider } = this;
    const { altitude, facingLeft, x, y } = rider;
    const { treasure } = me;
    this.marks.clear();
    this.body.visible = treasure !== undefined && altitude > 0;
    if (!treasure || !this.body.visible) return;
    const { rows, deck } = TREASURE_SPRITES[treasure.id];
    const width = rows[0].length;
    this.body.texture = this.textureOf(treasure.id);
    this.body.zIndex = SKY;
    // Cất cánh thì hiện dần từ dưới chân.
    this.body.alpha = Math.min(1, altitude / 8);
    this.body.scale.x = facingLeft ? -1 : 1;
    const left = x - 0.5 - Math.floor(width / 2);
    const top = y + 0.5 - altitude - deck;
    this.body.position.set(facingLeft ? left + width : left, top);

    const size = Math.max(1, camera.zoom);
    const share = altitude / FLIGHT_HEIGHT;
    const [sx, sy] = camera.toScreen(x + 2, y);
    this.marks.ellipse(sx, sy, 8 * size, 3 * size).fill({ color: '#16283f', alpha: 0.35 * share });
    if (!rider.destination || !me.flying) return;
    // Vệt gió kéo ngược hướng đi.
    const back = facingLeft ? 1 : -1;
    for (let i = 0; i < 9; i++) {
      const phase = (rider.travelled / 26 + i / 9) % 1;
      const [px, py] = camera.toScreen(x + back * (width / 2 + phase * 26), y - altitude - 2 + (i % 4) * 2);
      this.marks.rect(px, py, size * 3, size).fill({ color: i % 2 ? '#d8f6ff' : '#8cf2e0', alpha: (1 - phase) * 0.8 });
    }
  }

  private textureOf(id: TreasureId): Texture {
    const known = this.textures.get(id);
    if (known) return known;
    const { rows, colors } = TREASURE_SPRITES[id];
    const canvas = document.createElement('canvas');
    canvas.width = rows[0].length;
    canvas.height = rows.length;
    const ctx = canvas.getContext('2d')!;
    rows.forEach((row, j) =>
      [...row].forEach((c, i) => {
        if (!colors[c]) return;
        ctx.fillStyle = `#${colors[c]}`;
        ctx.fillRect(i, j, 1, 1);
      }),
    );
    const texture = Texture.from(canvas);
    texture.source.scaleMode = 'nearest';
    this.textures.set(id, texture);
    return texture;
  }
}
