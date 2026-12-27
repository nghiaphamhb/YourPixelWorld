/** Cất bản lưu trong trình duyệt (localStorage). Mỗi máy, mỗi trình duyệt một bản. */
const KEY = 'your-pixel-world.save';
/** Bản lưu không đọc được thì chuyển sang đây thay vì mất hẳn. */
const BROKEN_KEY = `${KEY}.broken`;
/** Bản không được chọn khi máy này và tài khoản khác nhau, giữ lại phòng khi chọn nhầm. */
const SPARE_KEY = `${KEY}.spare`;

export type SaveProblem = 'unavailable' | 'other-tab';

export class SaveSlot {
  /** Nội dung lần cuối tab này đọc hoặc ghi; khác với bản đang cất là có tab khác đã ghi. */
  private last: string | null = null;
  private stopped = false;

  read(): string | null {
    try {
      this.last = localStorage.getItem(KEY);
    } catch {
      return null;
    }
    return this.last;
  }

  /** Trả về lý do nếu không lưu được; mỗi lý do chỉ báo một lần rồi thôi lưu. */
  write(text: string): SaveProblem | undefined {
    if (this.stopped) return undefined;
    try {
      if (localStorage.getItem(KEY) !== this.last) {
        this.stopped = true;
        return 'other-tab';
      }
      localStorage.setItem(KEY, text);
      this.last = text;
      return undefined;
    } catch {
      this.stopped = true;
      return 'unavailable';
    }
  }

  keepSpare(text: string): void {
    try {
      localStorage.setItem(SPARE_KEY, text);
    } catch {
      // Hết chỗ thì đành thôi, bản được chọn quan trọng hơn.
    }
  }

  /** Xoá bản lưu và thôi lưu cho tới khi tải lại trang. */
  clear(): void {
    this.stopped = true;
    this.remove();
  }

  /** Xoá bản lưu, vẫn lưu tiếp được. */
  remove(): void {
    try {
      localStorage.removeItem(KEY);
      this.last = null;
    } catch {
      // Không vào được bộ nhớ thì cũng không có gì để xoá.
    }
  }

  /** Để riêng bản lưu hỏng, rồi cho phép bắt đầu bản mới. */
  setAside(): void {
    if (this.last === null) return;
    try {
      localStorage.setItem(BROKEN_KEY, this.last);
      localStorage.removeItem(KEY);
      this.last = null;
    } catch {
      this.stopped = true;
    }
  }
}
