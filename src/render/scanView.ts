/** Màu của dấu thần thức, và mũi tên chỉ về những thứ có dấu mà đang ở ngoài màn hình. */
import { Container, Graphics } from 'pixi.js';
import type { MarkKind, Scan } from '../sim/scan.ts';
import type { Camera } from './camera.ts';
import type { ActorView } from './mapView.ts';

export const MARK_COLORS: Record<MarkKind, string> = { weak: '#7ddc6a', even: '#ffd25e', strong: '#ff3b30', herb: '#74e0e0' };
/** Nhiều dấu quá thì chỉ chỉ về chừng này kẻ gần nhất, và chừng này cây gần nhất. */
const MOST_FOES = 8;
const MOST_HERBS = 3;
/** Mũi tên nằm trên một vòng bầu dục giữa màn hình, tránh các bảng ở mép. */
const ACROSS = 0.4;
const DOWN = 0.32;

export class ScanView implements ActorView {
  readonly body = new Container();
  readonly marks = new Graphics();

  private readonly scan: Scan;

  constructor(scan: Scan) {
    this.scan = scan;
  }

  update(camera: Camera): void {
    const { marks, scan } = this;
    const { viewWidth, viewHeight } = camera;
    marks.clear();
    const outside = [...scan.marks].flatMap(([thing, { kind }]) => {
      const [x, y] = camera.toScreen(thing.x, thing.y);
      if (x > 0 && y > 0 && x < viewWidth && y < viewHeight) return [];
      return { dx: x - viewWidth / 2, dy: y - viewHeight / 2, kind };
    });
    outside.sort((a, b) => Math.hypot(a.dx, a.dy) - Math.hypot(b.dx, b.dy));
    const isHerb = (o: { kind: MarkKind }) => o.kind === 'herb';
    for (const { dx, dy, kind } of [...outside.filter(isHerb).slice(0, MOST_HERBS), ...outside.filter((o) => !isHerb(o)).slice(0, MOST_FOES)]) {
      const away = Math.hypot(dx, dy);
      const [ux, uy] = [dx / away, dy / away];
      const [cx, cy] = [viewWidth / 2, viewHeight / 2];
      const ring = 1 / Math.hypot(ux / (viewWidth * ACROSS), uy / (viewHeight * DOWN));
      const point = (along: number, side: number) => [cx + ux * (ring + along) - uy * side, cy + uy * (ring + along) + ux * side];
      marks.poly([...point(10, 0), ...point(-6, 8), ...point(-2, 0), ...point(-6, -8)]).fill(MARK_COLORS[kind]).stroke({ color: '#16283f', width: 2 });
    }
  }
}
