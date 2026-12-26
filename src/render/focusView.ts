/** Đưa khung nhìn ra xa để thấy cả cánh quạt thần thức, rồi trả về như cũ khi thôi tập trung. */
import type { SpiritSense } from '../sim/spiritSense.ts';
import type { Camera } from './camera.ts';

/** Khoảng trống giữa hai đầu cánh quạt và mép màn hình, tính bằng pixel thế giới. */
const ROOM = 60;
/** Zoom vừa mắt khi thần thức là 240; thần thức rộng hơn thì lùi ra. */
const NEAR_ZOOM = 3;
const NEAR_RANGE = 240;

export const comfortableZoom = (range: number) => Math.min(NEAR_ZOOM, NEAR_ZOOM * Math.sqrt(NEAR_RANGE / range));

export class FocusView {
  /** Zoom trước khi tập trung; undefined khi không tập trung. */
  private before: number | undefined;

  /** Trả về true nếu đang điều khiển khung nhìn. */
  update(camera: Camera, sense: SpiritSense, eye: { x: number; y: number }): boolean {
    if (!sense.blend) {
      if (this.before === undefined) return false;
      camera.centerOn(eye.x, eye.y, this.before);
      this.before = undefined;
      return true;
    }
    this.before ??= camera.zoom;
    const t = sense.blend * sense.blend * (3 - 2 * sense.blend);
    const wide = Math.min(this.before, Math.min(camera.viewWidth, camera.viewHeight) / (sense.fullFan + 2 * ROOM));
    const lead = (sense.fullFan / 2) * t;
    camera.centerOn(
      eye.x + Math.cos(sense.angle) * lead,
      eye.y + Math.sin(sense.angle) * lead,
      this.before * (wide / this.before) ** t,
    );
    return true;
  }
}
