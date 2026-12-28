/** Chuột, cảm ứng và bàn phím điều khiển khung nhìn. */
import type { Camera } from '../render/camera.ts';
import { isTyping } from './typing.ts';

/** Di chuyển quá số pixel này thì là kéo, không phải bấm. */
const DRAG_SLOP = 6;
const KEY_STEP = 60;

const ARROWS: Record<string, [number, number]> = {
  ArrowLeft: [1, 0],
  ArrowRight: [-1, 0],
  ArrowUp: [0, 1],
  ArrowDown: [0, -1],
};

export interface ControlEvents {
  onChange(): void;
  /** Người chơi tự kéo bản đồ đi chỗ khác. */
  onPan(): void;
  /** Bấm vào một điểm màn hình. */
  onTap(x: number, y: number, touch: boolean): void;
  /** Con trỏ đang ở trên một điểm màn hình. */
  onHover(x: number, y: number): void;
  /** Đang lái một thứ theo con trỏ hay ngón tay, nên kéo thì không dời bản đồ. */
  isSteering(): boolean;
}

export function attachControls(view: HTMLElement, camera: Camera, events: ControlEvents): void {
  const pointers = new Map<number, [number, number]>();
  let travelled = 0;

  const position = (e: MouseEvent): [number, number] => {
    const r = view.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  };

  view.addEventListener('pointerdown', (e) => {
    view.setPointerCapture(e.pointerId);
    if (pointers.size === 0) travelled = 0;
    else travelled = Infinity; // ngón thứ hai: chụm để zoom, không tính là bấm
    pointers.set(e.pointerId, position(e));
    if (events.isSteering()) events.onHover(...position(e));
  });

  view.addEventListener('pointermove', (e) => {
    const now = position(e);
    const before = pointers.get(e.pointerId);
    if (before) {
      const dx = now[0] - before[0];
      const dy = now[1] - before[1];
      travelled += Math.hypot(dx, dy);
      const other = [...pointers].find(([id]) => id !== e.pointerId)?.[1];
      if (other) {
        const spread = Math.hypot(now[0] - other[0], now[1] - other[1]);
        const spreadBefore = Math.hypot(before[0] - other[0], before[1] - other[1]);
        camera.panBy(dx / 2, dy / 2);
        camera.zoomAt(Math.max(1, spread) / Math.max(1, spreadBefore), (now[0] + other[0]) / 2, (now[1] + other[1]) / 2);
        events.onChange();
      } else if (travelled > DRAG_SLOP && !events.isSteering()) {
        camera.panBy(dx, dy);
        events.onPan();
        events.onChange();
      }
      pointers.set(e.pointerId, now);
    }
    events.onHover(...now);
  });

  view.addEventListener('pointerup', (e) => {
    pointers.delete(e.pointerId);
    if (travelled <= DRAG_SLOP) events.onTap(...position(e), e.pointerType === 'touch');
  });
  view.addEventListener('pointercancel', (e) => pointers.delete(e.pointerId));

  view.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      const pixels = e.deltaMode === WheelEvent.DOM_DELTA_LINE ? e.deltaY * 33 : e.deltaY;
      camera.zoomAt(Math.exp(-pixels * 0.0015), ...position(e));
      events.onChange();
    },
    { passive: false },
  );

  window.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || isTyping(e)) return;
    const arrow = ARROWS[e.key];
    if (arrow) {
      camera.panBy(arrow[0] * KEY_STEP, arrow[1] * KEY_STEP);
      events.onPan();
    }
    else if (e.key === '+' || e.key === '=') camera.zoomAt(1.4);
    else if (e.key === '-') camera.zoomAt(1 / 1.4);
    else return;
    e.preventDefault();
    events.onChange();
  });
}
