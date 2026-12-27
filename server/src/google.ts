/** Kiểm tra chứng nhận đăng nhập (ID token) do Google ký. */
const KEYS_URL = 'https://www.googleapis.com/oauth2/v3/certs';
const ISSUERS = ['accounts.google.com', 'https://accounts.google.com'];
/** Gặp mã khoá lạ thì hỏi lại Google, nhưng không dày hơn chừng này mili giây. */
const REFETCH = 60_000;

type Key = JsonWebKey & { kid: string };
let keys: Key[] = [];
let staleAt = 0;
let fetchedAt = -Infinity;

const decode = (part: string) => Uint8Array.from(atob(part.replaceAll('-', '+').replaceAll('_', '/')), (c) => c.charCodeAt(0));
const parse = (part: string) => JSON.parse(new TextDecoder().decode(decode(part))) as Record<string, unknown>;

async function keyOf(kid: unknown, now: number): Promise<Key | undefined> {
  const known = keys.find((k) => k.kid === kid);
  if ((known && now < staleAt) || (!known && now - fetchedAt < REFETCH)) return known;
  const response = await fetch(KEYS_URL);
  if (!response.ok) throw new Error(`Không lấy được khoá của Google: ${response.status}`);
  keys = ((await response.json()) as { keys: Key[] }).keys;
  fetchedAt = now;
  staleAt = now + Number(/max-age=(\d+)/.exec(response.headers.get('Cache-Control') ?? '')?.[1] ?? 300) * 1000;
  return keys.find((k) => k.kid === kid);
}

/** Trả về mã người dùng và email, hoặc undefined nếu chứng nhận không hợp lệ. */
export async function verifyGoogle(token: string, clientId: string, now: number): Promise<{ subject: string; email: string } | undefined> {
  const parts = token.split('.');
  if (parts.length !== 3 || !clientId) return undefined;
  let header, claims, signature;
  try {
    header = parse(parts[0]);
    claims = parse(parts[1]);
    signature = decode(parts[2]);
  } catch {
    return undefined;
  }
  // Loại trước những thứ rẻ, chữ ký kiểm tra sau cùng.
  if (header.alg !== 'RS256' || claims.aud !== clientId || !ISSUERS.includes(String(claims.iss))) return undefined;
  if (typeof claims.exp !== 'number' || claims.exp * 1000 <= now || typeof claims.sub !== 'string' || !claims.sub) return undefined;
  const jwk = await keyOf(header.kid, now);
  if (!jwk) return undefined;
  const algorithm = { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' };
  const key = await crypto.subtle.importKey('jwk', { kty: jwk.kty, n: jwk.n, e: jwk.e }, algorithm, false, ['verify']);
  if (!(await crypto.subtle.verify(algorithm.name, key, signature, new TextEncoder().encode(`${parts[0]}.${parts[1]}`)))) return undefined;
  return { subject: claims.sub, email: typeof claims.email === 'string' ? claims.email : '' };
}
