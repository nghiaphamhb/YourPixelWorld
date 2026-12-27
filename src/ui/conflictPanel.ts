/** Hỏi người chơi giữ bản lưu nào khi máy này và tài khoản có hai nhân vật khác nhau. */
import { stageById } from '../sim/cultivation.ts';
import { DAYS_PER_YEAR } from '../sim/cultivator.ts';
import { readSave } from '../sim/saveGame.ts';
import { element } from './hud.ts';

export function askWhichSave(local: string, remote: string, updatedAt: number): Promise<'local' | 'cloud'> {
  const screen = element('#conflict');
  const describe = (text: string) => {
    const save = readSave(text);
    return `${save.name}, ${stageById(save.stage).name}, ${Math.floor(save.ageDays / DAYS_PER_YEAR)} tuổi`;
  };
  element('#conflict-local small').textContent = describe(local);
  element('#conflict-cloud small').textContent = `${describe(remote)}. Lưu lúc ${new Date(updatedAt).toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'short' })}`;
  screen.hidden = false;
  return new Promise((resolve) => {
    for (const side of ['local', 'cloud'] as const) {
      element(`#conflict-${side}`).addEventListener('click', () => {
        screen.remove();
        resolve(side);
      });
    }
  });
}
