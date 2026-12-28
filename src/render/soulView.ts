/** Vẽ nguyên anh đang ở ngoài thân xác: một hình nhân nhỏ phát sáng. Lúc thoát xác thì có đồng hồ, mũi tên chỉ linh địa, và cảnh giới của những người chiếm xác được. */
import { Container, Graphics, Sprite, Text, Texture } from 'pixi.js';
import { STAGES } from '../sim/cultivation.ts';
import type { Cultivator } from '../sim/cultivator.ts';
import type { Host } from '../sim/soul.ts';
import type { Camera } from './camera.ts';
import type { ActorView } from './mapView.ts';
import { SKY } from './mountView.ts';
import { MARK_COLORS } from './scanView.ts';
import { SOUL_SPRITE } from './characterSprites.ts';

/** Bay cách mặt đất chừng này pixel, không phụ thuộc độ cao phi hành. */
const HOVER = 8;
/** Mũi tên chỉ linh địa cách nguyên anh chừng này pixel màn hình. */
const ARROW_REACH = 58;
const TRAIL = 14;
/** Cảnh giới viết trên đầu người, cao hơn hình chừng này pixel thế giới. */
const TAG_RISE = 30;

export class SoulView implements ActorView {
  readonly body: Sprite;
  readonly marks = new Container();

  private readonly me: Cultivator;
  private readonly shapes = new Graphics();
  private readonly clock: Text;
  private readonly hosts: () => readonly Host[];
  private readonly tags: Text[] = [];
  private readonly still = matchMedia('(prefers-reduced-motion: reduce)');

  constructor(me: Cultivator, hosts: () => readonly Host[]) {
    this.me = me;
    this.hosts = hosts;
    const { rows, colors } = SOUL_SPRITE;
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
    this.body = new Sprite(texture);
    this.body.visible = false;
    this.clock = new Text({ text: '', style: { fontFamily: 'system-ui, sans-serif', fontSize: 20, fontWeight: '700', fill: '#ffe9b0', stroke: { color: '#16283f', width: 4, join: 'round' } } });
    this.clock.anchor.set(0.5);
    this.marks.addChild(this.shapes, this.clock);
  }

  update(camera: Camera): void {
    const { me, body, shapes, clock } = this;
    const { spirit, haven } = me;
    shapes.clear();
    body.visible = spirit !== undefined;
    clock.visible = me.fleeing;
    this.tagHosts(camera);
    if (!spirit) return;
    const { x, y, facingLeft, destination } = spirit;
    const time = this.still.matches ? 0 : performance.now() / 1000;
    const { rows } = SOUL_SPRITE;
    const width = rows[0].length;
    const lift = HOVER + Math.round(Math.sin(time * 3));
    const left = Math.floor(x) - (width - 1) / 2;
    body.zIndex = SKY + 2;
    body.scale.x = facingLeft ? -1 : 1;
    body.position.set(facingLeft ? left + width : left, Math.floor(y) - lift - rows.length);

    const size = Math.max(1, camera.zoom);
    const dot = (wx: number, wy: number, color: string, alpha: number) => {
      const [sx, sy] = camera.toScreen(wx, wy);
      shapes.rect(sx, sy, size * 1.5, size * 1.5).fill({ color, alpha });
    };
    // Linh quang bay quanh, đang đi thì kéo thành vệt ngược hướng.
    const away = destination ? Math.hypot(destination.x - x, destination.y - y) || 1 : 1;
    const [dx, dy] = destination ? [(destination.x - x) / away, (destination.y - y) / away] : [0, 0];
    for (let i = 0; i < TRAIL; i++) {
      const life = (time * 1.6 + i / TRAIL) % 1;
      const angle = (i / TRAIL) * Math.PI * 2 + time * 2;
      const spread = destination ? 4 : 10;
      dot(x + Math.cos(angle) * spread - dx * (7 + life * 40), y - lift - 4 + Math.sin(angle) * spread * 0.7 - dy * (7 + life * 40), i % 3 ? '#ffa82e' : '#3fc9b4', destination ? 1 - life : Math.sin(life * Math.PI));
    }
    const [gx, gy] = camera.toScreen(x + 1, y);
    shapes.ellipse(gx, gy, 5 * size, 2 * size).fill({ color: '#16283f', alpha: 0.3 });
    if (destination) {
      const [ex, ey] = camera.toScreen(destination.x, destination.y);
      shapes.ellipse(ex, ey, 9, 6).stroke({ color: '#16283f', width: 4 }).ellipse(ex, ey, 9, 6).stroke({ color: '#ffcf6b', width: 2 });
    }
    if (!me.fleeing) return;
    if (me.resistance) {
      // Đang giằng co: linh quang siết quanh kẻ kia.
      const spin = time * 5;
      for (let i = 0; i < 18; i++) dot(x + Math.cos(spin + i * 0.7) * 11, y - 20 + i * 1.2 + Math.sin(spin + i * 0.7) * 3, i % 2 ? '#ffcf6b' : '#ff7a5a', 0.9);
    }

    const [cx, cy] = camera.toScreen(x, y - lift - 4);
    clock.text = `${Math.ceil(me.escapeLeft)}`;
    clock.position.set(cx, cy - 10 * size - 14);
    if (!haven) return;
    const angle = Math.atan2(haven.y - y, haven.x - x);
    const point = (reach: number, side: number): [number, number] => [cx + Math.cos(angle) * reach - Math.sin(angle) * side, cy + Math.sin(angle) * reach + Math.cos(angle) * side];
    shapes.poly([...point(ARROW_REACH + 24, 0), ...point(ARROW_REACH, 15), ...point(ARROW_REACH + 6, 0), ...point(ARROW_REACH, -15)]).fill('#74d3b0').stroke({ color: '#16283f', width: 2 });
  }

  /** Lúc thoát xác, ghi cảnh giới trên đầu từng người: chiếm ai là mang tu vi của người đó. */
  private tagHosts(camera: Camera): void {
    const hosts = this.hosts();
    const mine = STAGES.indexOf(this.me.stage);
    while (this.tags.length < hosts.length) {
      const tag = new Text({ text: '', style: { fontFamily: 'system-ui, sans-serif', fontSize: 13, fontWeight: '700', fill: '#ffffff', stroke: { color: '#16283f', width: 4, join: 'round' } } });
      tag.anchor.set(0.5, 1);
      this.tags.push(tag);
      this.marks.addChild(tag);
    }
    this.tags.forEach((tag, i) => {
      const host = hosts[i];
      tag.visible = host !== undefined;
      if (!host) return;
      const text = Number.isFinite(host.rank) ? STAGES[host.rank].name.replace(/ \(.*/, '') : 'Cao nhân, không nhập được';
      if (tag.text !== text) tag.text = text;
      tag.tint = MARK_COLORS[host.rank > mine ? 'strong' : host.rank < mine ? 'weak' : 'even'];
      const [sx, sy] = camera.toScreen(host.x, host.y - TAG_RISE);
      tag.position.set(Math.round(sx), Math.round(sy));
    });
  }
}
