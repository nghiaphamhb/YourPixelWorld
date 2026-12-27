/** Phím tắt bấm một lần. Mỗi khoá là KeyboardEvent.code để không phụ thuộc bộ gõ. */
import { isTyping } from './typing.ts';

/** Space đang dùng để bấm một nút được chọn bằng phím Tab. */
const isPressing = (e: KeyboardEvent) =>
  e.code === 'Space' && e.target instanceof HTMLButtonElement && e.target.matches(':focus-visible');

export function attachHotkeys(actions: Record<string, () => void>): void {
  window.addEventListener('keydown', (e) => {
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || isTyping(e) || isPressing(e)) return;
    const action = actions[e.code];
    if (!action) return;
    e.preventDefault();
    action();
  });
}
