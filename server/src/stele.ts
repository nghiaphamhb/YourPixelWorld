/** Thiên Khung Bảng: những cái tên người chơi tự khắc, xen với NPC. Dòng đã khắc đứng riêng, nhân vật chết hay bị bỏ thì vẫn còn. */
import { STAGES } from '../../src/sim/cultivation.ts';
import type { Database } from './index.ts';
import { readName } from './names.ts';
import { npcsAt } from './npcs.ts';

const TOP = 50;
/** Mỗi tài khoản khắc được chừng này nhân vật, để một người không phủ kín bảng. */
const MOST_LINES = 10;
/** Công pháp và Diên Thọ Đan cộng thêm thọ nguyên, không vượt quá chừng này năm. */
const EXTRA_YEARS = 100;

interface Feat {
  /** Mã riêng của nhân vật, do game đặt. */
  hero: string;
  stage: string;
  level: number;
  progress: number;
  age: number;
}
type Row = Feat & { user_id: string; name: string };
/** Một dòng gửi cho người xem; không bao giờ có mã người dùng. */
interface Line {
  place: number;
  name: string;
  stage: string;
  npc?: true;
  /** Chỉ có ở dòng của chính người đang hỏi. */
  hero?: string;
}

const between = (v: unknown, max: number): v is number => typeof v === 'number' && v >= 0 && v <= max;
export const isHero = (v: unknown): v is string => typeof v === 'string' && /^[0-9a-z]{2,16}$/.test(v);

/**
 * Số liệu do trình duyệt gửi nên có thể bị sửa; ở đây chỉ loại được thứ không thể có.
 * Có name là khắc tên hoặc sửa tên, không có là chỉ cập nhật tu vi. Trả về chuỗi là lý do từ chối cái tên.
 */
export function readFeat(text: string): (Feat & { name?: string }) | string | undefined {
  let sent;
  try {
    sent = JSON.parse(text) as Record<string, unknown> | null;
  } catch {
    return undefined;
  }
  const stage = STAGES.find((s) => s.id === sent?.stage);
  if (!sent || !stage || !isHero(sent.hero) || !between(sent.progress, stage.need) || !between(sent.age, stage.lifespan + EXTRA_YEARS)) return undefined;
  const feat = { hero: sent.hero, stage: stage.id, level: stage.level, progress: sent.progress, age: sent.age };
  if (sent.name === undefined) return feat;
  if (typeof sent.name !== 'string') return undefined;
  const name = readName(sent.name);
  return 'why' in name ? name.why : { ...feat, name: name.name };
}

/** Chỉ ghi khi đây là phiên đang giữ quyền ghi bản lưu của một nhân vật còn sống. Tu vi chỉ lên chứ không xuống. */
export async function carve(db: Database, userId: string, session: string, { hero, name, stage, level, progress, age }: Feat & { name?: string }, now: number): Promise<'ok' | 'not-writer' | 'full'> {
  const writing = 'EXISTS (SELECT 1 FROM saves WHERE user_id = ?1 AND writer = ?3 AND text IS NOT NULL)';
  if (name !== undefined) {
    const [{ results }] = await db.batch([
      db
        .prepare(
          `INSERT INTO steles (user_id, hero, name, stage, level, progress, age, carved_at)
           SELECT ?1, ?2, ?4, ?5, ?6, ?7, ?8, ?9
           WHERE ${writing}
             AND (EXISTS (SELECT 1 FROM steles WHERE user_id = ?1 AND hero = ?2) OR (SELECT COUNT(*) FROM steles WHERE user_id = ?1) < ?10)
           ON CONFLICT (user_id, hero) DO UPDATE SET name = excluded.name
           RETURNING hero`,
        )
        .bind(userId, hero, session, name, stage, level, progress, age, now, MOST_LINES),
    ]);
    if (!results.length) {
      const held = await db.prepare('SELECT COUNT(*) AS n FROM steles WHERE user_id = ?').bind(userId).first<{ n: number }>();
      return held!.n >= MOST_LINES ? 'full' : 'not-writer';
    }
  }
  await db
    .prepare(`UPDATE steles SET stage = ?4, level = ?5, progress = ?6, age = ?7 WHERE user_id = ?1 AND hero = ?2 AND (level, progress) < (?5, ?6) AND ${writing}`)
    .bind(userId, hero, session, stage, level, progress, age)
    .run();
  return 'ok';
}

export async function erase(db: Database, userId: string, hero: string): Promise<void> {
  await db.prepare('DELETE FROM steles WHERE user_id = ? AND hero = ?').bind(userId, hero).run();
}

/** Mã những nhân vật người này đã khắc. */
export async function carvedBy(db: Database, userId: string): Promise<string[]> {
  const [{ results }] = await db.batch([db.prepare('SELECT hero FROM steles WHERE user_id = ?').bind(userId)]);
  return (results as { hero: string }[]).map((r) => r.hero);
}

/** Năm mươi người đứng đầu, và các dòng của người đang hỏi nằm ngoài số đó. Bằng nhau thì trẻ tuổi hơn đứng trước. */
export async function readStele(db: Database, userId: string | undefined, now: number): Promise<{ top: Line[]; mine: Line[] }> {
  const [first, own] = await db.batch([
    db.prepare('SELECT * FROM steles ORDER BY level DESC, progress DESC, age, carved_at LIMIT ?').bind(TOP),
    db
      .prepare(
        `SELECT s.*, (SELECT COUNT(*) FROM steles o WHERE (-o.level, -o.progress, o.age, o.carved_at) < (-s.level, -s.progress, s.age, s.carved_at)) AS ahead
         FROM steles s WHERE user_id = ? ORDER BY level DESC, progress DESC, age, carved_at`,
      )
      .bind(userId ?? ''),
  ]);
  const npcs = npcsAt(now);
  const show = (row: { name: string; stage: string; hero?: string; user_id?: string }, place: number): Line => ({
    place,
    name: row.name,
    stage: row.stage,
    ...(!row.user_id && { npc: true as const }),
    ...(userId && row.user_id === userId && { hero: row.hero }),
  });
  type Ranked = Omit<Row, 'user_id' | 'hero'> & Partial<Row>;
  const above = (a: Ranked, b: Ranked) => b.level - a.level || b.progress - a.progress || a.age - b.age;
  const all: Ranked[] = [...(first.results as Row[]), ...npcs];
  const top = all.sort(above).slice(0, TOP).map((row, i) => show(row, i + 1));
  const shown = new Set(top.map((line) => line.hero));
  const mine = (own.results as (Row & { ahead: number })[])
    .filter((row) => !shown.has(row.hero))
    .map((row) => show(row, row.ahead + npcs.filter((npc) => above(npc, row) < 0).length + 1));
  return { top, mine };
}
