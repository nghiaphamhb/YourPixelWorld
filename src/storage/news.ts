/** Thông báo cập nhật của game: tải `public/news.json`, và nhớ người chơi đã đọc tới đâu. */
const KEY = 'your-pixel-world.news';

export interface News {
  /** Mã riêng, đã đăng thì không đổi, vì máy người chơi nhớ theo nó. */
  id: string;
  /** Ngày đăng, dạng 2026-12-29. */
  date: string;
  title: string;
  lines: string[];
}

/** Danh sách xếp mới trước cũ sau; những tin đứng trước tin đã đọc gần nhất là chưa đọc. */
export function unreadOf(news: readonly News[], seen: string | undefined): News[] {
  const at = news.findIndex((n) => n.id === seen);
  return at < 0 ? [...news] : news.slice(0, at);
}

/** Trả về undefined nếu không tải được, ví dụ lúc mất mạng. */
export async function fetchNews(): Promise<News[] | undefined> {
  try {
    // Luôn hỏi lại máy chủ xem có bản mới không, đừng dùng bản trình duyệt cất sẵn.
    const response = await fetch(`${import.meta.env.BASE_URL}news.json`, { cache: 'no-cache' });
    return response.ok ? ((await response.json()) as News[]) : undefined;
  } catch {
    return undefined;
  }
}

export function readSeen(): string | undefined {
  try {
    return localStorage.getItem(KEY) ?? undefined;
  } catch {
    return undefined;
  }
}

export function rememberSeen(id: string): void {
  try {
    localStorage.setItem(KEY, id);
  } catch {
    // Không nhớ được thì lần sau mở game lại báo là chưa đọc.
  }
}
