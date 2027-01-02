/**
 * Cất những ngôi mộ trong quãng giữa hai đời nhân vật. Bản lưu bị xoá khi chết nên mộ phải nằm riêng;
 * nhân vật mới vừa lưu lần đầu thì mộ đã nằm trong bản lưu đó, và chỗ này được dọn.
 */
const KEY = 'your-pixel-world.tombs';

export const heirlooms = {
  read(): string | null {
    try {
      return localStorage.getItem(KEY);
    } catch {
      return null;
    }
  },
  write(text: string): void {
    try {
      localStorage.setItem(KEY, text);
    } catch {
      // Không cất được thì đời sau không có mộ, nhân vật vẫn chết như thường.
    }
  },
  clear(): void {
    try {
      localStorage.removeItem(KEY);
    } catch {
      // Không vào được bộ nhớ thì cũng không có gì để dọn.
    }
  },
};
