/**
 * Cất thứ để lại trong quãng giữa hai đời nhân vật: những ngôi mộ, và tông môn đã lập. Bản lưu bị xoá khi chết nên chúng phải nằm riêng;
 * nhân vật mới vừa lưu lần đầu thì chúng đã nằm trong bản lưu đó, và chỗ này được dọn.
 */
const drawer = (key: string) => ({
  read(): string | null {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  },
  write(text: string): void {
    try {
      localStorage.setItem(key, text);
    } catch {
      // Không cất được thì đời sau không có gì, nhân vật vẫn chết như thường.
    }
  },
  clear(): void {
    try {
      localStorage.removeItem(key);
    } catch {
      // Không vào được bộ nhớ thì cũng không có gì để dọn.
    }
  },
});

export const heirlooms = drawer('your-pixel-world.tombs');
/** Tông môn của đời trước. */
export const estate = drawer('your-pixel-world.sect');
