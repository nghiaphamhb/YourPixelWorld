/** Phím tắt bấm một lần. Mỗi khoá là KeyboardEvent.code để không phụ thuộc bộ gõ. */
import { isTyping } from './typing.ts';

export function attachHotkeys(actions: Record<string, () => void>): void {
  window.addEventListener('keydown', (e) => {
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || isTyping(e)) return;
    const action = actions[e.code];
    if (!action) return;
    e.preventDefault();
    action();
  });
}
