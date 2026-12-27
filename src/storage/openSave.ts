/** Lúc mở game: so bản lưu trên máy với bản trên mạng rồi chọn bản để chơi tiếp. */
import type { CloudSave, Remote } from './cloud.ts';
import type { SaveSlot } from './saveSlot.ts';

export type Verdict = 'same' | 'local' | 'cloud' | 'clear' | 'ask';

/**
 * localHash là mã băm của bản trên máy, gone là nhân vật ở máy này đã chết hoặc bị bỏ mà có thể chưa kịp báo.
 * Chỉ hỏi người chơi khi chọn bản nào cũng làm mất tiến trình của bản kia.
 */
export function compareSaves(local: string | null, localHash: string | undefined, gone: boolean, remote: Remote): Verdict {
  if (remote.text === local) return 'same';
  // Máy này ghi lần cuối, nên bản trên máy chỉ có thể mới hơn.
  if (remote.mine) return local !== null ? 'local' : gone ? 'clear' : 'cloud';
  if (local === null) return 'cloud';
  // Máy khác đã chơi tiếp từ đúng bản này.
  if (localHash !== undefined && localHash === remote.sent) return 'cloud';
  return remote.text === null ? 'local' : 'ask';
}

/** Trả về câu cần báo cho người chơi, nếu có. Xong thì slot giữ đúng bản để chơi tiếp. */
export async function openSave(
  slot: SaveSlot,
  cloud: CloudSave,
  readable: (text: string) => boolean,
  ask: (local: string, remote: string, updatedAt: number) => Promise<'local' | 'cloud'>,
): Promise<string | undefined> {
  if (!cloud.signedIn) return undefined;
  const remote = await cloud.open();
  if (remote === 'signed-out') return 'Phiên đăng nhập đã hết hạn, hãy đăng nhập lại để lưu lên mạng';
  if (remote === 'offline') return 'Không nối được máy chủ, đang chơi bằng bản lưu trên máy này';
  if (remote.text !== null && !readable(remote.text)) {
    cloud.stop('Bản lưu trên mạng không đọc được, có thể do bản game này đã cũ');
    return 'Không đọc được bản lưu trên mạng. Hãy tải lại trang để lấy bản game mới';
  }
  let local = slot.read();
  if (local !== null && !readable(local)) {
    slot.setAside();
    local = null;
  }
  let verdict = compareSaves(local, local === null ? undefined : await hashOf(local), cloud.gone, remote);
  if (verdict === 'ask') {
    verdict = await ask(local!, remote.text!, remote.updatedAt);
    slot.keepSpare(verdict === 'local' ? remote.text! : local!);
  }
  if (verdict === 'clear') await cloud.clear(true);
  if (verdict !== 'cloud') return undefined;
  if (remote.text === null) {
    if (local === null) return undefined;
    slot.keepSpare(local);
    slot.remove();
    return 'Nhân vật này đã kết thúc ở một máy khác';
  }
  if (slot.write(remote.text)) cloud.stop('Trình duyệt không cho lưu trên máy này');
  return 'Đã tải nhân vật từ tài khoản';
}

/** Trình duyệt chỉ cho băm ở trang https hoặc localhost; không băm được thì coi như có thay đổi chưa gửi. */
async function hashOf(text: string): Promise<string | undefined> {
  if (!globalThis.crypto?.subtle) return undefined;
  const bytes = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)));
  return [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('');
}
