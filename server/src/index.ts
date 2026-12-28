/** Máy chủ tài khoản: đăng nhập, giữ mỗi người một bản lưu, và Thiên Khung Bảng. Không hiểu nội dung bản lưu. */
import { verifyGoogle } from './google.ts';
import { carve, carvedBy, erase, isHero, readFeat, readStele } from './stele.ts';

/** Phần của D1 được dùng ở đây, để khỏi kéo cả bộ kiểu của Workers vào chung với kiểu của trình duyệt. */
interface Statement {
  bind(...values: (string | number | null)[]): Statement;
  first<T>(): Promise<T | null>;
  run(): Promise<unknown>;
}
export interface Database {
  prepare(sql: string): Statement;
  batch(statements: Statement[]): Promise<{ results: unknown[] }[]>;
}
export interface Env {
  DB: Database;
  ALLOWED_ORIGINS: string;
  GOOGLE_CLIENT_ID: string;
  /** Chỉ đặt khi chạy trên máy phát triển: cho đăng nhập thử không cần Google. */
  DEV_LOGIN?: string;
}
interface Session {
  token_hash: string;
  user_id: string;
  sent: string | null;
}

const SESSION_DAYS = 180;
const DAY = 86_400_000;
/** D1 nhận tối đa 2 MB mỗi hàng; bản lưu nặng nhất chừng 0,4 MB. */
const MAX_SAVE = 1_000_000;
const MAX_LOGIN = 10_000;
const MAX_FEAT = 1000;

const hex = (bytes: ArrayBuffer) => [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, '0')).join('');
const hash = async (text: string) => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)));
const reply = (status: number, body: unknown = {}) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
const isLocal = (host: string) => host === 'localhost' || host === '127.0.0.1' || host === '[::1]';

/** Đọc phần thân, dừng ngay khi quá dài; undefined là quá dài. */
async function readBody(request: Request, limit: number): Promise<string | undefined> {
  if (Number(request.headers.get('Content-Length')) > limit) return undefined;
  if (!request.body) return '';
  const reader = request.body.pipeThrough(new TextDecoderStream()).getReader();
  let text = '';
  for (;;) {
    const { done, value } = await reader.read();
    if (done) return text;
    text += value;
    if (text.length > limit) {
      await reader.cancel();
      return undefined;
    }
  }
}

async function login(request: Request, env: Env, url: URL, now: number): Promise<Response> {
  const body = await readBody(request, MAX_LOGIN);
  if (body === undefined) return reply(413);
  let who;
  if (url.pathname === '/dev-login') {
    if (!env.DEV_LOGIN || !isLocal(url.hostname)) return reply(404);
    who = { subject: `dev:${body}`, email: `${body}@thu` };
  } else {
    who = await verifyGoogle(body, env.GOOGLE_CLIENT_ID, now);
  }
  if (!who) return reply(401);
  await env.DB.prepare('INSERT INTO users (id, subject, created_at) VALUES (?, ?, ?) ON CONFLICT (subject) DO NOTHING').bind(crypto.randomUUID(), who.subject, now).run();
  const user = await env.DB.prepare('SELECT id FROM users WHERE subject = ?').bind(who.subject).first<{ id: string }>();
  const token = hex(crypto.getRandomValues(new Uint8Array(32)).buffer);
  await env.DB.batch([
    env.DB.prepare('DELETE FROM sessions WHERE user_id = ? AND expires_at <= ?').bind(user!.id, now),
    env.DB.prepare('INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)').bind(await hash(token), user!.id, now + SESSION_DAYS * DAY),
  ]);
  return reply(200, { token, email: who.email });
}

async function readCloud(env: Env, me: Session): Promise<Response> {
  const save = await env.DB.prepare('SELECT text, revision, writer, updated_at FROM saves WHERE user_id = ?').bind(me.user_id).first<{ text: string | null; revision: number; writer: string; updated_at: number }>();
  return reply(200, {
    text: save?.text ?? null,
    revision: save?.revision ?? 0,
    updatedAt: save?.updated_at ?? 0,
    mine: save?.writer === me.token_hash,
    sent: me.sent,
    carved: await carvedBy(env.DB, me.user_id),
  });
}

/**
 * Chỉ nhận khi phiên này là phiên ghi lần cuối, hoặc đã đọc đúng bản mới nhất.
 * Nhờ vậy hai máy cùng mở thì máy mở sau giữ quyền ghi, máy cũ bị từ chối.
 */
async function writeCloud(env: Env, me: Session, base: number, text: string | null, now: number): Promise<Response> {
  const [written] = await env.DB.batch([
    env.DB.prepare(
      `INSERT INTO saves (user_id, text, revision, writer, updated_at) VALUES (?1, ?2, 1, ?3, ?4)
       ON CONFLICT (user_id) DO UPDATE SET text = excluded.text, revision = saves.revision + 1, writer = excluded.writer, updated_at = excluded.updated_at
       WHERE saves.writer = excluded.writer OR saves.revision = ?5
       RETURNING revision`,
    ).bind(me.user_id, text, me.token_hash, now, base),
    env.DB.prepare('UPDATE sessions SET sent = ?1 WHERE token_hash = ?2 AND EXISTS (SELECT 1 FROM saves WHERE user_id = ?3 AND writer = ?2)').bind(text === null ? '' : await hash(text), me.token_hash, me.user_id),
  ]);
  const row = written.results[0] as { revision: number } | undefined;
  return row ? reply(200, { revision: row.revision }) : reply(409);
}

async function route(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);
  const now = Date.now();
  if (request.method === 'POST' && (url.pathname === '/login' || url.pathname === '/dev-login')) return login(request, env, url, now);

  const token = /^Bearer ([0-9a-f]{64})$/.exec(request.headers.get('Authorization') ?? '')?.[1];
  const me = token ? await env.DB.prepare('SELECT token_hash, user_id, sent FROM sessions WHERE token_hash = ? AND expires_at > ?').bind(await hash(token), now).first<Session>() : null;
  // Ai cũng xem được Thiên Khung Bảng, đăng nhập rồi thì thấy thêm các dòng của mình.
  if (request.method === 'GET' && url.pathname === '/stele') return reply(200, await readStele(env.DB, me?.user_id, now));
  if (!me) return reply(401);

  switch (`${request.method} ${url.pathname}`) {
    case 'GET /save':
      return readCloud(env, me);
    case 'PUT /save': {
      const text = await readBody(request, MAX_SAVE);
      if (text === undefined) return reply(413);
      const base = Number(url.searchParams.get('base') ?? -1);
      if (!text || !Number.isInteger(base)) return reply(400);
      return writeCloud(env, me, base, text, now);
    }
    case 'DELETE /save': {
      const base = Number(url.searchParams.get('base') ?? -1);
      return Number.isInteger(base) ? writeCloud(env, me, base, null, now) : reply(400);
    }
    case 'PUT /stele': {
      const text = await readBody(request, MAX_FEAT);
      if (text === undefined) return reply(413);
      const feat = readFeat(text);
      if (!feat) return reply(400);
      if (typeof feat === 'string') return reply(422, { why: feat });
      const outcome = await carve(env.DB, me.user_id, me.token_hash, feat, now);
      if (outcome === 'full') return reply(422, { why: 'Tài khoản này đã khắc quá nhiều tên, hãy xoá bớt một dòng cũ' });
      return reply(outcome === 'ok' ? 200 : 409);
    }
    case 'DELETE /stele': {
      const hero = url.searchParams.get('hero');
      if (!isHero(hero)) return reply(400);
      await erase(env.DB, me.user_id, hero);
      return reply(200);
    }
    case 'POST /logout':
      await env.DB.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(me.token_hash).run();
      return reply(200);
  }
  return reply(404);
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const origin = request.headers.get('Origin') ?? '';
    const allowed = env.ALLOWED_ORIGINS.split(',').includes(origin);
    let response;
    if (request.method === 'OPTIONS') {
      response = new Response(null, { status: 204 });
    } else {
      try {
        response = await route(request, env);
      } catch (error) {
        console.error(error);
        response = reply(500);
      }
    }
    response.headers.set('Vary', 'Origin');
    if (allowed) {
      response.headers.set('Access-Control-Allow-Origin', origin);
      response.headers.set('Access-Control-Allow-Methods', 'GET, PUT, POST, DELETE');
      response.headers.set('Access-Control-Allow-Headers', 'Authorization');
      response.headers.set('Access-Control-Max-Age', '86400');
    }
    return response;
  },
};
