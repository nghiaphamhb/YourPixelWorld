import { readdirSync, readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { verifyGoogle } from '../server/src/google.ts';
import worker, { type Database, type Env } from '../server/src/index.ts';
import { readName } from '../server/src/names.ts';
import { NPC_NAMES, npcsAt } from '../server/src/npcs.ts';
import { PEOPLE } from '../src/render/people.ts';
import { stageById } from '../src/sim/cultivation.ts';
import { FOLK } from '../src/sim/folk.ts';
import { CloudSave, type Stele } from '../src/storage/cloud.ts';
import { openSave } from '../src/storage/openSave.ts';
import { SaveSlot } from '../src/storage/saveSlot.ts';

/** D1 giả, chạy trên SQLite thật với đúng file tạo bảng. */
function database(): Database {
  const db = new DatabaseSync(':memory:');
  for (const file of readdirSync('server/migrations').sort()) db.exec(readFileSync(`server/migrations/${file}`, 'utf8'));
  const statement = (sql: string, values: (string | number | null)[] = []) => ({
    bind: (...v: (string | number | null)[]) => statement(sql, v),
    first: async <T>() => (db.prepare(sql).get(...values) as T | undefined) ?? null,
    run: async () => db.prepare(sql).run(...values),
    all: () => ({ results: db.prepare(sql).all(...values) as unknown[] }),
  });
  return {
    prepare: (sql) => statement(sql),
    async batch(list) {
      return list.map((s) => (s as ReturnType<typeof statement>).all());
    },
  };
}

let env: Env;
let online: boolean;
/** Bộ nhớ của từng trình duyệt. */
const useBrowser = (store: Map<string, string>) =>
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
    removeItem: (k: string) => void store.delete(k),
  });
const call = (method: string, path: string, token = '', body?: string, origin = 'http://game') =>
  worker.fetch(new Request(`http://localhost${path}`, { method, body, headers: { Authorization: `Bearer ${token}`, Origin: origin } }), env);
const login = async (name: string) => ((await (await call('POST', '/dev-login', '', name)).json()) as { token: string }).token;
const read = async (token: string) => (await call('GET', '/save', token)).json();

beforeEach(() => {
  online = true;
  env = { DB: database(), ALLOWED_ORIGINS: 'http://game', GOOGLE_CLIENT_ID: 'id', DEV_LOGIN: '1' };
  vi.stubGlobal('fetch', async (url: string, init: RequestInit) => {
    if (!online) throw new TypeError('mất mạng');
    return worker.fetch(new Request(new URL(url, 'http://localhost'), init), env);
  });
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

test('mỗi người chỉ thấy bản lưu của mình, không có chìa khoá thì bị từ chối', async () => {
  const [a, b] = [await login('a'), await login('b')];
  expect((await call('PUT', '/save?base=0', a, 'người A')).status).toBe(200);
  expect(await read(a)).toMatchObject({ text: 'người A', revision: 1, mine: true });
  expect(await read(b)).toMatchObject({ text: null, revision: 0, mine: false });
  expect((await call('GET', '/save')).status).toBe(401);
  expect((await call('GET', '/save', '0'.repeat(64))).status).toBe(401);
  await call('POST', '/logout', a);
  expect((await call('GET', '/save', a)).status).toBe(401);
});

test('máy chưa đọc bản mới nhất thì không ghi đè hay xoá được', async () => {
  const [pc, phone] = [await login('a'), await login('a')];
  await call('PUT', '/save?base=0', pc, 'một');
  expect((await call('PUT', '/save?base=0', phone, 'sai')).status).toBe(409);
  expect((await call('PUT', '/save?base=1', phone, 'hai')).status).toBe(200);
  expect((await call('PUT', '/save?base=1', pc, 'cũ')).status).toBe(409);
  expect((await call('DELETE', '/save?base=1', pc)).status).toBe(409);
  expect(await read(phone)).toMatchObject({ text: 'hai', revision: 2, mine: true });
});

test('từ chối bản quá lớn, trang lạ, và đăng nhập thử ở máy chủ thật', async () => {
  const token = await login('a');
  expect((await call('PUT', '/save?base=0', token, 'x'.repeat(1_000_001))).status).toBe(413);
  expect((await call('GET', '/save', token)).headers.get('Access-Control-Allow-Origin')).toBe('http://game');
  expect((await call('GET', '/save', token, undefined, 'http://evil')).headers.get('Access-Control-Allow-Origin')).toBeNull();
  const real = () => worker.fetch(new Request('https://x.workers.dev/dev-login', { method: 'POST', body: 'a' }), env);
  expect((await real()).status).toBe(404);
  env.DEV_LOGIN = undefined;
  expect((await call('POST', '/dev-login', '', 'a')).status).toBe(404);
});

test('chỉ nhận chứng nhận do Google ký cho đúng game này và còn hạn', async () => {
  const algorithm = { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]) };
  const [pair, other] = await Promise.all([1, 2].map(() => crypto.subtle.generateKey(algorithm, true, ['sign', 'verify']) as Promise<CryptoKeyPair>));
  const jwk = await crypto.subtle.exportKey('jwk', pair.publicKey);
  vi.stubGlobal('fetch', async () => Response.json({ keys: [{ ...jwk, kid: 'k' }] }));
  const now = Date.now();
  const make = async (claims: object, key = pair.privateKey, alg = 'RS256') => {
    const encode = (o: object) => Buffer.from(JSON.stringify(o)).toString('base64url');
    const text = `${encode({ alg, kid: 'k' })}.${encode({ iss: 'https://accounts.google.com', aud: 'id', sub: '42', email: 'a@b', exp: now / 1000 + 60, ...claims })}`;
    return `${text}.${Buffer.from(await crypto.subtle.sign(algorithm.name, key, Buffer.from(text))).toString('base64url')}`;
  };
  expect(await verifyGoogle(await make({}), 'id', now)).toEqual({ subject: '42', email: 'a@b' });
  const bad = [await make({ aud: 'khác' }), await make({ iss: 'https://evil' }), await make({ exp: now / 1000 - 1 }), await make({}, other.privateKey), await make({}, pair.privateKey, 'none'), 'a.b.c', ''];
  for (const token of bad) expect(await verifyGoogle(token, 'id', now)).toBeUndefined();
  expect(await verifyGoogle(await make({ aud: '' }), '', now)).toBeUndefined();
});

/** Mở game trên một trình duyệt, như main.ts làm. */
async function boot(store: Map<string, string>, choice: 'local' | 'cloud' = 'cloud') {
  useBrowser(store);
  const slot = new SaveSlot();
  const cloud = new CloudSave();
  const ask = vi.fn(async () => choice);
  const problem = vi.fn();
  cloud.onProblem = problem;
  const notice = await openSave(slot, cloud, (t) => !t.startsWith('hỏng'), ask);
  const text = slot.read();
  const play = async (next: string, urgent = true) => {
    useBrowser(store);
    slot.write(next);
    cloud.offer(next, urgent);
    // Chờ gửi xong thật, kẻo máy bận thì 30 mili giây không đủ.
    await cloud['sending'];
    await settle();
  };
  return { slot, cloud, ask, problem, notice, text, play };
}
const settle = () => new Promise((r) => setTimeout(r, 30));
const enter = async (store: Map<string, string>, name = 'a') => {
  useBrowser(store);
  expect(await new CloudSave().login('/dev-login', name)).toBeUndefined();
};
const KEY = 'your-pixel-world.save';

test('chơi trên máy này rồi mở máy kia thì đi tiếp, quay lại cũng vậy, không phải hỏi', async () => {
  const [pc, phone] = [new Map([[KEY, 'tầng 1']]), new Map<string, string>()];
  await enter(pc);
  const first = await boot(pc);
  expect(first.text).toBe('tầng 1');
  await first.play('tầng 2');
  await enter(phone);
  const second = await boot(phone);
  expect(second.text).toBe('tầng 2');
  await second.play('tầng 3');
  const third = await boot(pc);
  expect(third.text).toBe('tầng 3');
  expect(third.ask).not.toHaveBeenCalled();
});

test('máy cũ còn mở thì thôi gửi; phần chưa gửi được giữ lại và hỏi khi mở lại', async () => {
  const [pc, phone] = [new Map<string, string>(), new Map<string, string>()];
  await enter(pc);
  const old = await boot(pc);
  await old.play('một');
  await enter(phone);
  await (await boot(phone)).play('điện thoại');
  await old.play('máy tính');
  expect(old.problem).toHaveBeenCalledOnce();
  const again = await boot(pc, 'cloud');
  expect(again.ask).toHaveBeenCalledWith('máy tính', 'điện thoại', expect.any(Number));
  expect(again.text).toBe('điện thoại');
  expect(pc.get(`${KEY}.spare`)).toBe('máy tính');
});

test('chọn giữ bản trên máy thì bản đó thay bản trong tài khoản', async () => {
  const [pc, phone] = [new Map([[KEY, 'A']]), new Map([[KEY, 'B']])];
  await enter(pc);
  await (await boot(pc)).play('A2');
  await enter(phone);
  const chosen = await boot(phone, 'local');
  expect(chosen.text).toBe('B');
  await chosen.play('B2');
  expect((await boot(pc)).text).toBe('B2');
});

test('chết thì máy khác cũng mất nhân vật, kể cả khi lúc chết không có mạng', async () => {
  const [pc, phone] = [new Map<string, string>(), new Map<string, string>()];
  await enter(pc);
  await (await boot(pc)).play('sống');
  await enter(phone);
  const game = await boot(phone);
  await game.play('sống lâu');
  online = false;
  game.slot.clear();
  await game.cloud.clear();
  // Vòng lặp game và lúc đóng trang vẫn gọi lưu, không được làm người chết sống lại.
  online = true;
  await game.play('sống lâu');
  game.cloud.flush();
  await settle();
  expect((await boot(phone)).text).toBeNull();
  const other = await boot(pc);
  expect(other.text).toBeNull();
  expect(other.ask).not.toHaveBeenCalled();
});

test('mất mạng vẫn chơi bằng bản trên máy, có mạng lại thì gửi', async () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  const pc = new Map<string, string>();
  await enter(pc);
  await (await boot(pc)).play('một');
  online = false;
  const game = await boot(pc);
  expect(game.text).toBe('một');
  expect(game.notice).toContain('Không nối được');
  await game.play('hai');
  online = true;
  await game.play('ba', false);
  expect(await cloudText()).toBe('một');
  vi.setSystemTime(Date.now() + 31_000);
  await game.play('bốn', false);
  expect(await cloudText()).toBe('bốn');
  await game.play('năm', false);
  expect(await cloudText()).toBe('bốn');

  async function cloudText() {
    return ((await read(await login('a'))) as { text: string }).text;
  }
});

test('bản hỏng trên máy thì lấy bản trong tài khoản; bản lạ trong tài khoản thì không đụng tới', async () => {
  const pc = new Map<string, string>();
  await enter(pc);
  await (await boot(pc)).play('tốt');
  pc.set(KEY, 'hỏng');
  expect((await boot(pc)).text).toBe('tốt');
  const token = (JSON.parse(pc.get('your-pixel-world.account')!) as { token: string }).token;
  await call('PUT', '/save?base=-1', token, 'hỏng vì bản game mới hơn');
  const game = await boot(pc);
  expect(game.text).toBe('tốt');
  await game.play('tốt hơn');
  expect(await read(token)).toMatchObject({ text: 'hỏng vì bản game mới hơn' });
});

const HERO = { hero: 'cu', stage: 'truc-co-5', progress: 0, age: 40 };
const stele = async (token = '') => (await (await call('GET', '/stele', token)).json()) as Stele;
const report = (token: string, feat: object) => call('PUT', '/stele', token, JSON.stringify({ ...HERO, ...feat }));
/** Dòng của người chơi, không kể NPC. */
const people = async (token = '') => (await stele(token)).top.filter((line) => !line.npc);
/** Một người đã có bản lưu và đã khắc tên. */
const carved = async (name: string, feat: object = {}) => {
  const token = await login(name);
  await call('PUT', '/save?base=0', token, 'sống');
  expect((await report(token, { name, ...feat })).status).toBe(200);
  return token;
};

test('chỉ ai tự khắc mới có tên; tu vi tự lên theo, chỉ tăng chứ không giảm', async () => {
  const token = await login('a');
  await call('PUT', '/save?base=0', token, 'sống');
  await report(token, {});
  expect(await people()).toEqual([]);
  expect(await read(token)).toMatchObject({ carved: [] });
  await report(token, { name: 'Vô Danh' });
  expect(await people()).toEqual([{ place: expect.any(Number), name: 'Vô Danh', stage: 'truc-co-5' }]);
  expect(await people(token)).toMatchObject([{ hero: 'cu' }]);
  expect(await read(token)).toMatchObject({ carved: ['cu'] });
  await report(token, { stage: 'truc-co-7', progress: 10 });
  await report(token, { stage: 'truc-co-6', progress: 500 });
  expect(await people()).toMatchObject([{ name: 'Vô Danh', stage: 'truc-co-7' }]);
  // Sửa tên thì vẫn một dòng, và không kéo tu vi xuống.
  await report(token, { name: 'Hữu Danh', stage: 'truc-co-1' });
  expect(await people()).toMatchObject([{ name: 'Hữu Danh', stage: 'truc-co-7' }]);
});

test('nhân vật chết hay bị bỏ thì tên vẫn còn; nhân vật sau là dòng khác; tự xoá được từng dòng của mình', async () => {
  const token = await carved('Người Cũ');
  await call('DELETE', '/save?base=1', token);
  expect((await report(token, { name: 'Đổi Tên' })).status).toBe(409);
  expect((await people()).map((l) => l.name)).toEqual(['Người Cũ']);
  await call('PUT', '/save?base=2', token, 'người mới');
  await report(token, { hero: 'moi1', stage: 'luyen-khi-9' });
  expect(await people()).toHaveLength(1);
  await report(token, { hero: 'moi1', stage: 'luyen-khi-9', name: 'Người Mới' });
  expect((await people()).map((l) => l.name)).toEqual(['Người Cũ', 'Người Mới']);
  const other = await login('b');
  await call('DELETE', '/stele?hero=cu', other);
  expect(await people()).toHaveLength(2);
  expect((await call('DELETE', '/stele?hero=cu')).status).toBe(401);
  await call('DELETE', '/stele?hero=cu', token);
  expect((await people()).map((l) => l.name)).toEqual(['Người Mới']);
});

test('xếp theo tầng, tu vi, rồi tuổi trẻ hơn; năm mươi hàng, ở ngoài vẫn thấy hạng của mình', async () => {
  for (let i = 0; i < 49; i++) await carved(`n${i}`, { stage: 'nguyen-anh-9' });
  const last = await carved('chót', { stage: 'luyen-khi-1' });
  await carved('già', { stage: 'nguyen-anh-9', progress: 100, age: 90 });
  await carved('trẻ', { stage: 'nguyen-anh-9', progress: 100, age: 30 });
  const { top, mine } = await stele(last);
  expect(top.map((l) => l.place)).toEqual(Array.from({ length: 50 }, (_, i) => i + 1));
  expect(top.slice(0, 2).map((l) => l.name)).toEqual(['trẻ', 'già']);
  expect(mine).toMatchObject([{ name: 'chót', hero: 'cu' }]);
  // Dưới năm mươi mốt người chơi và mọi NPC mạnh hơn.
  expect(mine[0].place).toBe(52 + npcsAt(Date.now()).filter((n) => n.level > 1 || n.progress > 0).length);
  expect((await stele()).mine).toEqual([]);
});

test('bảng còn vắng thì NPC lấp chỗ: mạnh dần theo ngày nhưng luôn nhường hạng nhất, tên không trùng ai trong game', async () => {
  const opened = Date.UTC(2026, 11, 29);
  const strength = (days: number) => npcsAt(opened + days * 86_400_000).map((n) => n.level);
  const best = stageById('nguyen-anh-8').level;
  let before = strength(0);
  expect(before.filter((l) => l < stageById('kim-dan-1').level).length).toBeGreaterThan(15);
  for (const days of [10, 60, 400, 5000]) {
    const now = strength(days);
    now.forEach((l, i) => expect(l).toBeGreaterThanOrEqual(before[i]));
    expect(Math.max(...now)).toBeLessThanOrEqual(best);
    before = now;
  }
  expect(npcsAt(0)).toHaveLength(40);
  expect(new Set(NPC_NAMES).size).toBe(40);
  const known = new Set([...Object.keys(PEOPLE), ...FOLK.map((f) => f.name)]);
  expect(NPC_NAMES.filter((n) => known.has(n) || 'why' in readName(n))).toEqual([]);
  const { top } = await stele();
  expect(top).toHaveLength(40);
  expect(top.every((l) => l.npc)).toBe(true);
  await carved('nhất', { stage: 'nguyen-anh-9' });
  expect((await stele()).top[0].name).toBe('nhất');
});

test('từ chối số liệu không thể có, tên tục hay có đường link, và máy không giữ quyền ghi', async () => {
  const token = await carved('a');
  for (const bad of [{ stage: 'tien-nhan' }, { progress: 1e9 }, { progress: -1 }, { age: 9999 }, { age: '40' }, { name: 5 }, { hero: 'A B' }, { hero: undefined }]) expect((await report(token, bad)).status).toBe(400);
  for (const name of ['', '\u200b\u202e', 'x'.repeat(21), 'abc.com', 'http://x', 'a@b', '---', 'Địt Mẹ', 'đ\u200bĩ', 'f u c k', '<b>', 'a\u0336\u0336']) {
    const response = await report(token, { name });
    expect([name, response.status, typeof ((await response.json()) as { why: string }).why]).toEqual([name, 422, 'string']);
  }
  for (const name of ['Lâm Lớn', 'Các Lão', 'Đĩnh Đạc', 'Lý 2-Ngưu', 'Đi Buổi Sớm', '木 Mộc']) expect(readName(name)).toEqual({ name });
  expect((await call('PUT', '/stele', token, 'null')).status).toBe(400);
  expect((await call('PUT', '/stele', '', '{}')).status).toBe(401);
  await report(token, { name: ' A\u202e  B ' });
  expect((await report(await login('a'), { name: 'máy khác' })).status).toBe(409);
  expect((await people()).map((l) => l.name)).toEqual(['A B']);
  // Một tài khoản không phủ kín bảng được, nhưng vẫn sửa được dòng đã có.
  for (let i = 1; i < 10; i++) expect((await report(token, { hero: `h${i}`, name: 'A' })).status).toBe(200);
  expect((await report(token, { hero: 'h10', name: 'A' })).status).toBe(422);
  expect((await report(token, { hero: 'h9', name: 'Z' })).status).toBe(200);
});

test('khắc trong game thì tu vi theo mỗi lần lưu, chết vẫn ghi mức cuối; mất mạng thì báo và giữ nguyên', async () => {
  const pc = new Map<string, string>();
  await enter(pc);
  const game = await boot(pc);
  let feat = HERO;
  game.cloud.feat = () => feat;
  game.cloud.offer('một', true);
  expect(game.cloud.isCarved).toBe(false);
  expect(await game.cloud.carve('đĩ')).toContain('không khắc');
  expect(await game.cloud.carve('Vô Danh')).toBeUndefined();
  expect(game.cloud.isCarved).toBe(true);
  feat = { ...HERO, stage: 'truc-co-6' };
  await game.play('hai');
  expect(await people()).toMatchObject([{ name: 'Vô Danh', stage: 'truc-co-6' }]);
  online = false;
  expect(await game.cloud.carve('Khác')).toBeDefined();
  expect(await game.cloud.erase('cu')).toBeDefined();
  expect(await game.cloud.stele()).toBeUndefined();
  online = true;
  const again = await boot(pc);
  again.cloud.feat = () => feat;
  expect(again.cloud.isCarved).toBe(true);
  feat = { ...HERO, stage: 'truc-co-8' };
  await again.cloud.clear();
  expect(await people()).toMatchObject([{ name: 'Vô Danh', stage: 'truc-co-8' }]);
  expect(await again.cloud.erase('cu')).toBeUndefined();
  expect([again.cloud.isCarved, await people()]).toEqual([false, []]);
});
