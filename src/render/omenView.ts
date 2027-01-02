/** Điềm có người độ kiếp ở ngoài màn hình: chân trời phía đó thỉnh thoảng loé lên, và một mũi tên chỉ hướng. */
import { Container, Graphics } from 'pixi.js';
import type { Camera } from './camera.ts';
import type { ActorView } from './mapView.ts';

export const OMEN_COLOR = '#b9a2ff';
/** Cứ chừng này giây loé một lần, mỗi lần loé chừng này giây. */
const EVERY = 2.4;
const FLASH = 0.22;
/** Mũi tên nằm trên một vòng bầu dục giữa màn hình, tránh các bảng ở mép. */
const ACROSS = 0.34;
const DOWN = 0.27;
/** Màn hình thấp thì chừa chừng này pixel cho thanh kỹ năng. */
const BAR = 128;

export class OmenView implements ActorView {
  readonly body = new Container();
  readonly marks = new Graphics();

  private readonly at: () => { x: number; y: number } | undefined;
  private readonly isStill: () => boolean;

  constructor(at: () => { x: number; y: number } | undefined, isStill: () => boolean) {
    this.at = at;
    this.isStill = isStill;
  }

  update(camera: Camera): void {
    const { marks } = this;
    const at = this.at();
    marks.clear();
    if (!at) return;
    const { viewWidth: w, viewHeight: h } = camera;
    const [x, y] = camera.toScreen(at.x, at.y);
    if (x > 0 && y > 0 && x < w && y < h) return;
    const away = Math.hypot(x - w / 2, y - h / 2);
    const [ux, uy] = [(x - w / 2) / away, (y - h / 2) / away];
    const time = performance.now() / 1000;
    const lit = !this.isStill() && time % EVERY < FLASH;
    if (lit) {
      // Loé ở mép màn hình phía đó, càng ra rìa càng sáng.
      const edge = Math.min(Math.abs(w / 2 / (ux || 1e-6)), Math.abs(h / 2 / (uy || 1e-6)));
      const [ex, ey] = [w / 2 + ux * edge, h / 2 + uy * edge];
      for (const [radius, alpha] of [[0.34, 0.1], [0.22, 0.16], [0.11, 0.26]]) marks.circle(ex, ey, Math.max(w, h) * radius).fill({ color: OMEN_COLOR, alpha });
    }
    const ring = 1 / Math.hypot(ux / (w * ACROSS), uy / (uy > 0 ? Math.min(h * DOWN, Math.max(60, h / 2 - BAR)) : h * DOWN));
    const point = (along: number, side: number) => [w / 2 + ux * (ring + along) - uy * side, h / 2 + uy * (ring + along) + ux * side];
    marks.poly([...point(15, 0), ...point(-8, 11), ...point(-3, 0), ...point(-8, -11)]).fill(lit ? '#ffffff' : OMEN_COLOR).stroke({ color: '#1a162b', width: 2 });
    // Tia sét nhỏ bên trong mũi tên, để khác với mũi tên của thần thức.
    const [cx, cy] = point(-24, 0);
    marks.poly([cx + 2, cy - 10, cx - 6, cy + 2, cx - 1, cy + 2, cx - 3, cy + 10, cx + 6, cy - 3, cx + 1, cy - 3, cx + 5, cy - 10]).fill(lit ? '#ffffff' : '#ffd25e').stroke({ color: '#1a162b', width: 1 });
  }
}
