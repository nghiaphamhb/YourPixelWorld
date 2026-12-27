/** Thêm và bỏ hình theo một danh sách thay đổi liên tục, như yêu thú hay linh thảo quanh người chơi. */
import type { ActorView, MapView } from './mapView.ts';

export interface PooledView extends ActorView {
  destroy(): void;
}

export class ActorPool<T> {
  private readonly views = new Map<T, PooledView>();
  private readonly mapView: MapView;
  private readonly makeView: (thing: T) => PooledView;

  constructor(mapView: MapView, makeView: (thing: T) => PooledView) {
    this.mapView = mapView;
    this.makeView = makeView;
  }

  sync(things: readonly T[]): void {
    const present = new Set(things);
    for (const [thing, view] of this.views) {
      if (present.has(thing)) continue;
      this.mapView.removeActor(view);
      view.destroy();
      this.views.delete(thing);
    }
    for (const thing of present) {
      if (this.views.has(thing)) continue;
      const view = this.makeView(thing);
      this.views.set(thing, view);
      this.mapView.addActor(view);
    }
  }
}
