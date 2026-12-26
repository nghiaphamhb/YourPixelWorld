/** Kỹ năng giữ phím hoặc giữ nút, thả ra là thôi. */
import { isTyping } from './typing.ts';

export function attachHold(button: HTMLElement, code: string, onStart: () => void, onEnd: () => void): void {
  let byKey = false;
  let pointer: number | undefined;

  window.addEventListener('keydown', (e) => {
    if (e.code !== code || e.repeat || byKey || e.ctrlKey || e.metaKey || e.altKey || isTyping(e)) return;
    byKey = true;
    onStart();
  });
  const releaseKey = () => {
    if (!byKey) return;
    byKey = false;
    onEnd();
  };
  window.addEventListener('keyup', (e) => {
    if (e.code === code) releaseKey();
  });
  window.addEventListener('blur', releaseKey);

  button.addEventListener('pointerdown', (e) => {
    if (pointer !== undefined) return;
    button.setPointerCapture(e.pointerId);
    pointer = e.pointerId;
    onStart();
  });
  const letGo = (e: PointerEvent) => {
    if (e.pointerId !== pointer) return;
    pointer = undefined;
    onEnd();
  };
  button.addEventListener('pointerup', letGo);
  button.addEventListener('pointercancel', letGo);
  button.addEventListener('contextmenu', (e) => e.preventDefault());
}
