/** Chữ trên cột chỉ đường, chỉ hiện khi người chơi đứng gần. Nơi chưa tới thì chữ trên ván đã mờ, không đọc được. */
import { Container } from 'pixi.js';
import type { Signpost } from '../world/signposts.ts';
import type { Camera } from './camera.ts';
import { makeLabel, type ActorView } from './mapView.ts';

const LEAST_ZOOM = 1;
/** Cột cao chừng này pixel bản đồ. */
const TOP = 36;
const LINE = 17;

export class SignView implements ActorView {
  readonly body = new Container();
  readonly marks = new Container();
  private readonly post: Signpost;
  private readonly isNear: () => boolean;
  private readonly isKnown: (site: Signpost['arms'][number]['site']) => boolean;
  private readonly lines;

  constructor(post: Signpost, isNear: () => boolean, isKnown: (site: Signpost['arms'][number]['site']) => boolean) {
    this.post = post;
    this.isNear = isNear;
    this.isKnown = isKnown;
    this.lines = post.arms.map(() => {
      const label = makeLabel('', '#ffe9b0');
      label.scale.set(0.8);
      this.marks.addChild(label);
      return label;
    });
  }

  destroy(): void {
    this.body.destroy();
    this.marks.destroy({ children: true });
  }

  update(camera: Camera): void {
    this.marks.visible = camera.zoom >= LEAST_ZOOM && this.isNear();
    if (!this.marks.visible) return;
    const [x, y] = camera.toScreen(this.post.x, this.post.y - TOP);
    this.post.arms.forEach(({ site, arrow, metres }, i) => {
      const text = `${arrow} ${this.isKnown(site) ? site.name : 'chữ mờ, không đọc được'} · ${metres.toLocaleString('vi')} mét`;
      if (this.lines[i].text !== text) this.lines[i].text = text;
      this.lines[i].position.set(x, y - LINE * (this.post.arms.length - i) + 4);
    });
  }
}
