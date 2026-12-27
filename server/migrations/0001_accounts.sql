-- Chỉ giữ mã Google của người chơi; không giữ email, tên hay mật khẩu.
CREATE TABLE users (
  id TEXT PRIMARY KEY,
  subject TEXT NOT NULL UNIQUE,
  created_at INTEGER NOT NULL
);

-- Mỗi lần đăng nhập trên một trình duyệt là một phiên. Chỉ giữ mã băm của chìa khoá phiên.
CREATE TABLE sessions (
  token_hash TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at INTEGER NOT NULL,
  -- Mã băm của bản lưu cuối cùng nhận từ phiên này; chuỗi rỗng là đã xoá nhân vật, NULL là chưa gửi gì.
  sent TEXT
);
CREATE INDEX sessions_by_user ON sessions(user_id);

CREATE TABLE saves (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  -- NULL là nhân vật đã chết hoặc bị bỏ.
  text TEXT,
  revision INTEGER NOT NULL,
  -- Phiên ghi lần cuối.
  writer TEXT NOT NULL,
  updated_at INTEGER NOT NULL
);
