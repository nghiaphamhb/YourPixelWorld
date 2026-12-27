/** Nhớ là người chơi cũ đã được báo về bố trí phím mới. */
const KEY = 'your-pixel-world.keys';
/** Đổi phím lần nữa thì tăng số này. */
const LAYOUT = '2';

/** Trả về true đúng một lần cho mỗi bố trí phím. */
export function isLayoutNew(): boolean {
  try {
    if (localStorage.getItem(KEY) === LAYOUT) return false;
    localStorage.setItem(KEY, LAYOUT);
    return true;
  } catch {
    // Không nhớ được thì thôi báo, kẻo lần nào mở game cũng báo.
    return false;
  }
}
