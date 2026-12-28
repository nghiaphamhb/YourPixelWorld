-- Thiên Khung Bảng: mỗi nhân vật người chơi tự khắc tên là một dòng. Đứng riêng với bản lưu, nhân vật chết thì dòng vẫn còn.
CREATE TABLE steles (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  -- Mã riêng của nhân vật, do game đặt.
  hero TEXT NOT NULL,
  -- Tên do người chơi tự điền, công khai.
  name TEXT NOT NULL,
  -- Bậc cao nhất nhân vật từng đạt, và thước đo sức mạnh của nó để xếp hạng.
  stage TEXT NOT NULL,
  level REAL NOT NULL,
  progress REAL NOT NULL,
  -- Tuổi lúc đạt bậc đó, tính bằng năm.
  age REAL NOT NULL,
  carved_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, hero)
);
CREATE INDEX steles_by_order ON steles(level DESC, progress DESC, age, carved_at);

-- Bảng ranks và cột users.listed thôi dùng nhưng để nguyên, vì máy chủ bản cũ còn chạy trong lúc đăng bản mới.
-- Không chuyển tên cũ sang đây: người bật nó được hứa là tắt hay chết thì tên bị gỡ, nên phải để họ tự khắc lại.
