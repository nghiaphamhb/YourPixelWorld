/** Bảng xếp hạng: chỉ có người đã tự bật hiện tên và nhân vật còn sống. */
import { STAGES } from '../../src/sim/cultivation.ts';
import type { Database } from './index.ts';

const TOP = 10;
const MAX_NAME = 20;
/** Công pháp và Diên Thọ Đan cộng thêm thọ nguyên, không vượt quá chừng này năm. */
const EXTRA_YEARS = 100;

interface Entry {
  name: string;
  stage: string;
  level: number;
  progress: number;
  age: number;
}
type Row = Entry & { user_id: string };

const between = (v: unknown, max: number): v is number => typeof v === 'number' && v >= 0 && v <= max;

/** Số liệu do trình duyệt gửi nên có thể bị sửa; ở đây chỉ loại được thứ không thể có. */
export function readEntry(text: string): (Entry & { join: boolean }) | undefined {
  let sent;
  try {
    sent = JSON.parse(text) as Record<string, unknown> | null;
  } catch {
    return undefined;
  }
  const stage = STAGES.find((s) => s.id === sent?.stage);
  if (!sent || !stage || typeof sent.name !== 'string' || !between(sent.progress, stage.need) || !between(sent.age, stage.lifespan + EXTRA_YEARS)) return undefined;
  // Bỏ ký tự vô hình và ký tự đảo chiều chữ, kẻo một cái tên làm rối cả bảng.
  const name = sent.name.replace(/\p{C}/gu, '').replace(/\s+/g, ' ').trim();
  if (!name || name.length > MAX_NAME) return undefined;
  return { name, stage: stage.id, level: stage.level, progress: sent.progress, age: sent.age, join: sent.join === true };
}

/** Chỉ ghi khi người chơi đã bật, nhân vật còn sống, và đây là phiên đang giữ quyền ghi bản lưu. */
export async function writeRank(db: Database, userId: string, session: string, { name, stage, level, progress, age, join }: Entry & { join: boolean }): Promise<void> {
  if (join) await db.prepare('UPDATE users SET listed = 1 WHERE id = ?').bind(userId).run();
  await db
    .prepare(
      `INSERT INTO ranks (user_id, name, stage, level, progress, age)
       SELECT ?1, ?2, ?3, ?4, ?5, ?6
       WHERE EXISTS (SELECT 1 FROM users WHERE id = ?1 AND listed = 1)
         AND EXISTS (SELECT 1 FROM saves WHERE user_id = ?1 AND writer = ?7 AND text IS NOT NULL)
       ON CONFLICT (user_id) DO UPDATE SET name = excluded.name, stage = excluded.stage, level = excluded.level, progress = excluded.progress, age = excluded.age`,
    )
    .bind(userId, name, stage, level, progress, age, session)
    .run();
}

export async function leaveRanks(db: Database, userId: string): Promise<void> {
  await db.batch([db.prepare('UPDATE users SET listed = 0 WHERE id = ?').bind(userId), db.prepare('DELETE FROM ranks WHERE user_id = ?').bind(userId)]);
}

/** Mười người đứng đầu, và chỗ của người đang hỏi nếu người đó có tên trong bảng. Không trả mã người dùng ra ngoài. */
export async function readRanks(db: Database, userId: string | undefined) {
  const show = ({ name, stage, progress, age }: Entry) => {
    const { name: title, need } = STAGES.find((s) => s.id === stage)!;
    // Bỏ phần "(sơ kỳ)" cho vừa một dòng; đã có số tầng rồi.
    return { name, title: title.replace(/ \(.*/, ''), percent: Math.floor((progress / need) * 100), age: Math.floor(age) };
  };
  const [{ results }] = await db.batch([db.prepare('SELECT * FROM ranks ORDER BY level DESC, progress DESC, age, user_id LIMIT ?').bind(TOP)]);
  const rows = results as Row[];
  const top = rows.map((row, i) => ({ place: i + 1, mine: row.user_id === userId, ...show(row) }));
  if (!userId || top.some((row) => row.mine)) return { top };
  const me = await db.prepare('SELECT * FROM ranks WHERE user_id = ?').bind(userId).first<Row>();
  if (!me) return { top };
  const ahead = await db
    .prepare('SELECT COUNT(*) AS n FROM ranks WHERE (-level, -progress, age, user_id) < (-?1, -?2, ?3, ?4)')
    .bind(me.level, me.progress, me.age, userId)
    .first<{ n: number }>();
  return { top, me: { place: ahead!.n + 1, mine: true, ...show(me) } };
}
