/** Tên của người đứng yên trên bản đồ, và tên tiệm phía trên sạp nếu người đó bán hàng. */
import { Container } from 'pixi.js';
import type { Camera } from './camera.ts';
import { makeLabel, type ActorView } from './mapView.ts';

/** Thu nhỏ quá mức này thì ẩn, vì chữ sẽ to hơn cả người. */
const LEAST_ZOOM = 1;
/** Nóc sạp cao hơn chân người bán chừng này pixel bản đồ. */
const STALL_TOP = 48;

export class NamePlate implements ActorView {
  readonly body = new Container();
  readonly marks = new Container();
  private readonly at: { x: number; y: number };
  private readonly isSeen: () => boolean;
  private readonly name;
  private readonly shop;

  constructor(at: { x: number; y: number }, isSeen: () => boolean, name: string, shop?: string) {
    this.at = at;
    this.isSeen = isSeen;
    this.name = makeLabel(name, '#ffffff');
    this.name.scale.set(0.75);
    this.marks.addChild(this.name);
    if (shop) {
      this.shop = makeLabel(shop, '#ffcf6b');
      this.shop.scale.set(0.85);
      this.marks.addChild(this.shop);
    }
  }

  destroy(): void {
    this.body.destroy();
    this.marks.destroy({ children: true });
  }

  update(camera: Camera): void {
    this.marks.visible = camera.zoom >= LEAST_ZOOM && this.isSeen();
    if (!this.marks.visible) return;
    const [x, y] = camera.toScreen(this.at.x, this.at.y);
    this.name.position.set(x, y + 12);
    this.shop?.position.set(x, y - STALL_TOP * camera.zoom - 12);
  }
}
