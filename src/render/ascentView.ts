/** Đưa hiệu ứng đột phá lên bản đồ, đi theo nhân vật: một ảnh ở sau lưng, một ảnh ở trước mặt. */
import { Container, Sprite, Texture } from 'pixi.js';
import type { AscentScene } from './ascentScene.ts';
import { SCENE } from './ascentScene.ts';
import type { ActorView } from './mapView.ts';
import type { PixelPaint } from './pixelPaint.ts';

export class AscentView implements ActorView {
  readonly body: Sprite;
  readonly marks = new Container();

  private readonly scene: AscentScene;
  private readonly paint: PixelPaint;
  private readonly at: { x: number; y: number };
  private readonly inFront: boolean;
  private readonly isShown: () => boolean;
  private readonly canvas = document.createElement('canvas');
  private readonly texture: Texture;

  constructor(scene: AscentScene, layer: 'back' | 'front', at: { x: number; y: number }, isShown: () => boolean = () => true) {
    this.isShown = isShown;
    this.scene = scene;
    this.paint = scene[layer];
    this.at = at;
    this.inFront = layer === 'front';
    this.canvas.width = SCENE.width;
    this.canvas.height = SCENE.height;
    this.texture = Texture.from(this.canvas);
    this.texture.source.scaleMode = 'nearest';
    this.body = new Sprite(this.texture);
    this.body.visible = false;
  }

  update(): void {
    const { at, body, canvas, paint } = this;
    body.visible = this.scene.busy && paint.used && this.isShown();
    if (!body.visible) return;
    body.zIndex = at.y + (this.inFront ? 0.5 : -0.5);
    body.position.set(at.x - SCENE.footX - 0.5, at.y - SCENE.footY - 0.5);
    canvas.getContext('2d')!.putImageData(new ImageData(paint.bytes, SCENE.width, SCENE.height), 0, 0);
    this.texture.source.update();
  }
}
