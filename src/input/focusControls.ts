/** Giữ phím Space hoặc giữ nút để tập trung thần thức; con trỏ hoặc ngón tay chỉ hướng. */
import { isTyping } from './typing.ts';

/** Kéo khỏi chỗ đặt ngón quá số pixel này mới tính là chỉ hướng. */
const AIM_SLOP = 10;

export interface FocusEvents {
  /** angle là undefined nếu chưa chỉ hướng nào. */
  onFocus(angle: number | undefined): void;
  onAim(angle: number): void;
  onRelease(): void;
}

export function attachFocusControls(view: HTMLElement, button: HTMLElement, events: FocusEvents): void {
  /** Hướng từ giữa màn hình tới con trỏ, nơi nhân vật đứng khi bắt đầu tập trung. */
  let pointer: number | undefined;
  let byKey = false;

  window.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch') return;
    const r = view.getBoundingClientRect();
    pointer = Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2);
    if (byKey) events.onAim(pointer);
  });

  /** Space đang dùng để bấm một nút khác. */
  const isPressing = (e: KeyboardEvent) =>
    e.target instanceof HTMLButtonElement && e.target !== button && e.target.matches(':focus-visible');
  window.addEventListener('keydown', (e) => {
    if (e.code !== 'Space' || e.ctrlKey || e.metaKey || e.altKey || isTyping(e) || isPressing(e)) return;
    e.preventDefault();
    if (e.repeat || byKey) return;
    byKey = true;
    events.onFocus(pointer);
  });
  const releaseKey = () => {
    if (!byKey) return;
    byKey = false;
    events.onRelease();
  };
  window.addEventListener('keyup', (e) => {
    if (e.code !== 'Space' || !byKey) return;
    e.preventDefault();
    releaseKey();
  });
  window.addEventListener('blur', releaseKey);

  let held: { id: number; x: number; y: number } | undefined;
  button.addEventListener('pointerdown', (e) => {
    if (held) return;
    button.setPointerCapture(e.pointerId);
    held = { id: e.pointerId, x: e.clientX, y: e.clientY };
    events.onFocus(undefined);
  });
  button.addEventListener('pointermove', (e) => {
    if (e.pointerId !== held?.id) return;
    const dx = e.clientX - held.x;
    const dy = e.clientY - held.y;
    if (Math.hypot(dx, dy) > AIM_SLOP) events.onAim(Math.atan2(dy, dx));
  });
  const letGo = (e: PointerEvent) => {
    if (e.pointerId !== held?.id) return;
    held = undefined;
    events.onRelease();
  };
  button.addEventListener('pointerup', letGo);
  button.addEventListener('pointercancel', letGo);
  button.addEventListener('contextmenu', (e) => e.preventDefault());
}
