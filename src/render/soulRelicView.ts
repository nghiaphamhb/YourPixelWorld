/** Đưa cảnh ra đòn của pháp bảo Nguyên Anh lên bản đồ: một mặt nằm sát đất, một mặt phủ trên mọi người. */
import { BufferImageSource, Container, Sprite, Texture } from 'pixi.js';
import type { LightPaint } from './lightPaint.ts';
import type { ActorView } from './mapView.ts';
import { SKY } from './mountView.ts';
import type { SoulRelicScene } from './soulRelicScene.ts';

export class SoulRelicView implements ActorView {
  readonly body: Sprite;
  readonly marks = new Container();

  private readonly scene: SoulRelicScene;
  private readonly paint: LightPaint;
  private readonly source: BufferImageSource;

  constructor(scene: SoulRelicScene, layer: 'ground' | 'front') {
    this.scene = scene;
    this.paint = scene[layer];
    const { bytes, size } = this.paint;
    // Mặt vẽ đã nhân sẵn độ đục, nên nạp thẳng bộ nhớ chứ không qua canvas: canvas sẽ làm mất phần ánh sáng cộng dồn.
    this.source = new BufferImageSource({ resource: new Uint8Array(bytes.buffer), width: size, height: size, format: 'rgba8unorm', alphaMode: 'premultiplied-alpha', scaleMode: 'nearest' });
    this.body = new Sprite(new Texture({ source: this.source }));
    // Sát đất thì nằm dưới cả vũng độc, để tranh không che mất chỗ phải tránh.
    this.body.zIndex = layer === 'ground' ? -2 : SKY + 3;
    this.body.visible = false;
  }

  update(): void {
    const { body, paint } = this;
    body.visible = this.scene.busy && paint.used;
    if (!body.visible) return;
    body.position.set(paint.left - 0.5, paint.top - 0.5);
    this.source.update();
  }
}
