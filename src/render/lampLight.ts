/** Quầng sáng ấm quanh đèn và trước cửa nhà lúc trời tối. */
import { Container, Sprite, Texture } from 'pixi.js';
import type { Building } from '../world/buildings.ts';
import type { Camera } from './camera.ts';

const WARM = 0xffb85c;
const COLD = 0x78c8ff;
const EERIE = 0xb765ec;
/** Bán kính quầng, độ cao tâm quầng so với chân, độ sáng, và màu nếu không phải màu lửa. */
type Glow = [radius: number, lift: number, strength: number, tint?: number];
/** Sạp treo đầy đèn lồng sáng hơn sạp thường. */
const LANTERN_STALL: Glow = [60, 26, 0.45];
const GLOWS: Partial<Record<Building['kind'], Glow>> = {
  lantern: [44, 12, 0.5],
  house: [46, 8, 0.36],
  pagoda: [78, 16, 0.36],
  auction: [110, 18, 0.45],
  stall: [34, 8, 0.35],
  hall: [110, 14, 0.36],
  cauldron: [48, 8, 0.5],
  gatehouse: [90, 30, 0.34],
  cave: [52, 14, 0.45],
  crystal: [56, 22, 0.5, COLD],
  waystone: [46, 24, 0.55, COLD],
  abode: [64, 16, 0.4],
  sword: [80, 60, 0.3, COLD],
  campfire: [70, 10, 0.5],
  shrine: [36, 14, 0.4],
  resthouse: [56, 34, 0.4],
  brazier: [54, 20, 0.5, EERIE],
};
/** Quầng cũng có pixel: vẽ nhỏ rồi phóng to. */
const PIXELS = 32;
const STEPS = 7;

function haloTexture(): Texture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = PIXELS;
  const image = new ImageData(PIXELS, PIXELS);
  for (let y = 0; y < PIXELS; y++) {
    for (let x = 0; x < PIXELS; x++) {
      const far = Math.hypot(x + 0.5 - PIXELS / 2, y + 0.5 - PIXELS / 2) / (PIXELS / 2);
      const bright = Math.round(Math.max(0, 1 - far) ** 1.5 * STEPS) / STEPS;
      image.data.set([255, 255, 255, bright * 255], (y * PIXELS + x) * 4);
    }
  }
  canvas.getContext('2d')!.putImageData(image, 0, 0);
  const texture = Texture.from(canvas);
  texture.source.scaleMode = 'nearest';
  return texture;
}

export class LampLight {
  readonly container = new Container();
  private readonly halos: { sprite: Sprite; radius: number; building: Building }[] = [];

  constructor(buildings: Building[]) {
    const texture = haloTexture();
    for (const building of buildings) {
      const { kind, x, y, goods } = building;
      const glow = goods === 'lanterns' ? LANTERN_STALL : GLOWS[kind];
      if (!glow) continue;
      const [radius, lift, strength, tint = WARM] = glow;
      const sprite = new Sprite({ texture, anchor: 0.5, blendMode: 'add', alpha: strength, tint });
      sprite.position.set(x, y - lift);
      sprite.width = radius * 2;
      sprite.height = radius * 1.5;
      this.container.addChild(sprite);
      this.halos.push({ sprite, radius, building });
    }
  }

  /** lamps từ 0 tới 1, như Sky.lamps. */
  update(camera: Camera, lamps: number): void {
    this.container.visible = lamps > 0;
    if (!lamps) return;
    this.container.alpha = lamps;
    const halfWidth = camera.viewWidth / camera.zoom / 2;
    const halfHeight = camera.viewHeight / camera.zoom / 2;
    for (const { sprite, radius, building } of this.halos) {
      // Nhà đổ nát thì không đèn đóm gì.
      sprite.visible = !building.worn && Math.abs(sprite.x - camera.x) < halfWidth + radius && Math.abs(sprite.y - camera.y) < halfHeight + radius;
    }
  }
}
