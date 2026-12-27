/** Phím tắt bấm một lần. Mỗi khoá là KeyboardEvent.code để không phụ thuộc bộ gõ. */
import { isTyping } from './typing.ts';

/** Nút canh lúc, ghi sẵn phím của nó trong index.html: phải ăn ngay lúc ấn xuống. Để trình duyệt tự bấm thì nó đợi tới lúc nhả phím. */
const isTimed = (e: KeyboardEvent) => e.target instanceof HTMLButtonElement && e.target.dataset.hotkey === e.code;
/** Space đang dùng để bấm một nút được chọn bằng phím Tab. */
const isPressing = (e: KeyboardEvent) =>
  e.code === 'Space' && e.target instanceof HTMLButtonElement && !isTimed(e) && e.target.matches(':focus-visible');

export function attachHotkeys(actions: Record<string, () => void>): void {
  // Giữ phím thì keydown lặp lại, và nhả phím thì trình duyệt bấm nút lần nữa: chặn cả hai.
  const holdBack = (e: KeyboardEvent) => {
    if (isTimed(e)) e.preventDefault();
  };
  window.addEventListener('keyup', holdBack);
  window.addEventListener('keydown', (e) => {
    holdBack(e);
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || isTyping(e) || isPressing(e)) return;
    const action = actions[e.code];
    if (!action) return;
    e.preventDefault();
    action();
  });
}
