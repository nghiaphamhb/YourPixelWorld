-- 1 là người chơi đã tự bật hiện tên trên bảng xếp hạng. Còn đúng khi chơi nhân vật mới.
ALTER TABLE users ADD COLUMN listed INTEGER NOT NULL DEFAULT 0;

-- Nhân vật đang sống của những người đã bật. Đây là phần công khai, ai cũng đọc được.
CREATE TABLE ranks (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  -- Mã bậc tu vi, và thước đo sức mạnh của nó để xếp hạng.
  stage TEXT NOT NULL,
  level REAL NOT NULL,
  progress REAL NOT NULL,
  -- Tuổi, tính bằng năm.
  age REAL NOT NULL
);
CREATE INDEX ranks_by_order ON ranks(level DESC, progress DESC, age);
