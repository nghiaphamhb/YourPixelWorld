/** Đưa Pháp Tướng lên bản đồ: đứng ngay sau lưng người chơi, vung kiếm theo từng nhát chém. */
import { Container, Sprite, Texture } from 'pixi.js';
import { COLOSSUS_BEAT, type Combat } from '../sim/combat.ts';
import { COLOSSUS, colossusImage, SWING_FRAMES } from './colossusArt.ts';
import type { ActorView } from './mapView.ts';

/** Hiện ra rồi tan trong chừng này giây, qua mấy nấc thưa dày. */
const FADE_SECONDS = 0.5;
const FADES = 5;
/** Chém xuống rồi giữ thế chừng này giây mới giơ kiếm lên lại. */
const HOLD_SECONDS = 0.18;

/** Vẽ một lần rồi nhớ lại. */
const textures = new Map<number, Texture>();
function textureOf(frame: number, fade: number): Texture {
  const key = frame * FADES + fade - 1;
  const known = textures.get(key);
  if (known) return known;
  const { bytes } = colossusImage(frame, fade / FADES);
  const canvas = document.createElement('canvas');
  canvas.width = COLOSSUS.width;
  canvas.height = COLOSSUS.height;
  canvas.getContext('2d')!.putImageData(new ImageData(bytes, COLOSSUS.width, COLOSSUS.height), 0, 0);
  const texture = Texture.from(canvas);
  texture.source.scaleMode = 'nearest';
  textures.set(key, texture);
  return texture;
}

export class ColossusView implements ActorView {
  readonly body = new Sprite();
  readonly marks = new Container();
  private readonly combat: Combat;
  private readonly at: { x: number; y: number; facingLeft: boolean };

  constructor(combat: Combat, at: { x: number; y: number; facingLeft: boolean }) {
    this.combat = combat;
    this.at = at;
    this.body.visible = false;
  }

  update(): void {
    const { at, body, combat } = this;
    const { colossus } = combat;
    body.visible = colossus !== undefined;
    if (!colossus) return;
    const { swung, age } = colossus;
    const frame = swung < COLOSSUS_BEAT ? Math.min(SWING_FRAMES - 2, Math.floor((swung / COLOSSUS_BEAT) * (SWING_FRAMES - 1))) : swung < COLOSSUS_BEAT + HOLD_SECONDS ? SWING_FRAMES - 1 : 0;
    const shown = Math.min(1, age / FADE_SECONDS, Math.max(0, colossus.left) / FADE_SECONDS);
    body.texture = textureOf(frame, Math.max(1, Math.ceil(shown * FADES)));
    body.zIndex = at.y - 0.5;
    body.scale.x = at.facingLeft ? -1 : 1;
    body.position.set(Math.round(at.x) + (at.facingLeft ? COLOSSUS.footX + 0.5 : -COLOSSUS.footX - 0.5), Math.round(at.y) - COLOSSUS.footY - 0.5);
  }
}
