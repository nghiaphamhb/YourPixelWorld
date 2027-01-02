/** Hình của mười hai kỹ năng trong bốn bộ công pháp đặc biệt: kiếm khí, băng, đá, ma trơi. Mỗi bộ một tông màu. */
import { RING_RANGE, SKIN_SECONDS, type SecretArts, type Wave } from '../sim/secretArts.ts';

type Dot = (x: number, y: number, color: string, alpha?: number, scale?: number) => void;
interface Spot {
  x: number;
  y: number;
}

const QI = ['#ffffff', '#bfe9ff', '#5e9cf0'];
const ICE = ['#ffffff', '#c6f1ff', '#7cc4f0', '#4a86c8'];
const GHOST = ['#eafff2', '#7df0b4', '#2fa886', '#1c5f5a'];
const STONE = ['#e6d3a0', '#b39a72', '#7d6a50', '#4a3f36'];

/** Kiếm khí: vầng trăng khuyết quay lưng về hướng bay. */
function drawCrescent(dot: Dot, { x, y, dx, dy }: Wave): void {
  for (let i = -15; i <= 15; i++) {
    const bend = (i / 15) ** 2 * 11;
    const thick = Math.round(6 * (1 - (i / 15) ** 2)) + 1;
    for (let k = 0; k < thick; k++) dot(x - dx * (bend + k) - dy * i, y - dy * (bend + k) + dx * i, QI[k ? (k < 3 ? 1 : 2) : 0], 1 - k / 9);
  }
  for (let i = 0; i < 12; i++) {
    const side = ((i * 7) % 23) - 11;
    dot(x - dx * (14 + (i % 4) * 6) - dy * side, y - dy * (14 + (i % 4) * 6) + dx * side, QI[2], 0.55 - (i % 4) * 0.12);
  }
}

/** Mũi tên băng: thân nhọn, hai ngạnh, đuôi lấm tấm tuyết. */
function drawArrow(dot: Dot, { x, y, dx, dy, left }: Wave): void {
  for (let i = -8; i <= 8; i++) {
    const half = i > 4 ? 0 : i > 0 ? 2 - Math.floor(i / 3) : i < -6 ? 2 : 1;
    for (let k = -half; k <= half; k++) dot(x + dx * i - dy * k, y + dy * i + dx * k, k ? ICE[k < 0 ? 1 : 2] : ICE[0]);
  }
  for (let i = 0; i < 9; i++) {
    const drift = Math.sin(left * 0.16 + i * 2) * 3;
    dot(x - dx * (11 + i * 3) - dy * drift, y - dy * (11 + i * 3) + dx * drift, ICE[i % 3], 0.8 - i * 0.08);
  }
}

/** Đốm ma trơi: lửa xanh, giữa sáng, đuôi bay ngược hướng đi. */
function drawWisp(dot: Dot, x: number, y: number, dx: number, dy: number, time: number, alpha = 1): void {
  for (let i = 0; i < 9; i++) {
    const sway = Math.sin(time * 9 + i) * i * 0.3;
    const half = Math.max(0, 3 - Math.floor(i / 2.4));
    for (let k = -half; k <= half; k++) dot(x - dx * (i * 1.6) - dy * (k + sway), y - dy * (i * 1.6) + dx * (k + sway), GHOST[i < 2 && Math.abs(k) < 2 ? 0 : i < 5 && Math.abs(k) < half ? 1 : Math.abs(k) === half ? 3 : 2], alpha * (1 - i / 11));
  }
}

/** Thanh kiếm nhỏ của Hộ Thân Kiếm, mũi chĩa theo (dx, dy). */
function drawDagger(dot: Dot, x: number, y: number, dx: number, dy: number, alpha: number): void {
  for (let i = -5; i <= 5; i++) dot(x + dx * i, y + dy * i, i < -3 ? '#4b3122' : i === 5 ? '#ffffff' : '#dce8f5', alpha);
  for (const k of [-1, 1]) dot(x - dx * 3 - dy * k, y - dy * 3 + dx * k, '#e0b04c', alpha);
  for (let i = 1; i < 4; i++) dot(x - dx * 5 - dx * i * 2, y - dy * 5 - dy * i * 2, QI[2], alpha * (0.6 - i * 0.14));
}

/** Nửa trên của giáp băng là những phiến ghép lại, máu giáp càng ít thì vết nứt càng nhiều. */
function drawShell(dot: Dot, { x, y }: Spot, share: number, age: number, fade: number): void {
  const grow = Math.min(1, age * 5);
  for (let i = 0; i < 60; i++) {
    const angle = (i / 60) * Math.PI * 2;
    // Hình lục giác chứ không tròn, để ra dáng băng.
    const facet = Math.cos(Math.PI / 6) / Math.cos((angle % (Math.PI / 3)) - Math.PI / 6);
    dot(x + Math.cos(angle) * 15 * facet * grow, y - 11 + Math.sin(angle) * 17 * facet * grow, ICE[i % 10 === 0 ? 0 : 1 + (i % 3)], fade * 0.9, i % 10 === 0 ? 2 : 1);
  }
  for (let i = 0; i < 46; i++) {
    const dx = ((i * 11) % 25) - 12;
    const dy = ((i * 7) % 29) - 14;
    if (Math.hypot(dx / 13, dy / 15) < 1) dot(x + dx, y - 11 + dy, ICE[(i % 3) + 1], fade * 0.26);
  }
  for (let i = 0; i < Math.round((1 - share) * 26); i++) dot(x - 9 + ((i * 5) % 19), y - 20 + i * 0.8 + (i % 3), '#2c5c94', fade * 0.9);
}

/** Da đá: những mảnh đá trôi sát người và bụi đất dưới chân. */
function drawSkin(dot: Dot, { x, y }: Spot, left: number): void {
  const fade = Math.min(1, left * 2, (SKIN_SECONDS - left) * 6);
  for (let i = 0; i < 7; i++) {
    const angle = (i / 7) * Math.PI * 2 + left * 1.3;
    const [cx, cy] = [x + Math.cos(angle) * 12, y - 10 + Math.sin(angle) * 5 - (i % 3) * 3];
    // Viền tối để mảnh đá nổi lên cả khi đứng trên nền đất cùng màu.
    for (let a = -3; a <= 3; a++) for (let b = -2; b <= 2; b++) {
      const far = Math.abs(a) + Math.abs(b);
      if (far < 4) dot(cx + a, cy + b, STONE[far === 3 ? 3 : b < 0 || a < -1 ? 0 : b > 0 ? 2 : 1], fade);
    }
  }
  for (let i = 0; i < 24; i++) dot(x + Math.cos((i / 12) * Math.PI) * 13, y + Math.sin((i / 12) * Math.PI) * 5, STONE[1 + (i % 2)], fade * 0.7);
}

/** Sợi hồn uốn lượn từ kẻ bị rút về người, những đốm sáng chảy theo. */
function drawTether(dot: Dot, from: Spot, to: Spot, time: number): void {
  const [dx, dy] = [to.x - from.x, to.y - from.y];
  const length = Math.hypot(dx, dy) || 1;
  for (let i = 0; i < length; i += 2) {
    const along = i / length;
    for (const turn of [0, Math.PI]) {
      const sway = Math.sin(along * 9 - time * 8 + turn) * 5 * Math.sin(along * Math.PI);
      dot(from.x + dx * along - (dy / length) * sway, from.y + dy * along + (dx / length) * sway, GHOST[turn ? 2 : 1], 0.8);
    }
  }
  for (let i = 0; i < 5; i++) {
    const along = (time * 0.9 + i / 5) % 1;
    for (const [a, b] of [[0, 0], [1, 0], [0, 1], [-1, 0], [0, -1]]) dot(from.x + dx * along + a, from.y + dy * along + b, GHOST[a || b ? 1 : 0]);
  }
}

/** Màn sương thay cho thân người. */
function drawMist(dot: Dot, { x, y }: Spot, time: number): void {
  for (let i = 0; i < 46; i++) {
    const angle = i * 2.4 + time * (i % 2 ? 1.4 : -1.1);
    const reach = 3 + (i % 9) * 1.5;
    dot(x + Math.cos(angle) * reach, y - 9 + Math.sin(angle) * reach * 0.9 - (i % 4), GHOST[1 + (i % 3)], 0.55 - (i % 9) * 0.035, 2 + (i % 2));
  }
}

/** Vẽ mọi thứ đang có tác dụng. time đứng yên khi người chơi bật giảm chuyển động. */
export function drawSecrets(dot: Dot, secret: SecretArts, player: Spot & { dashing: boolean }, misty: boolean, time: number): void {
  for (const w of secret.waves) {
    if (w.kind === 'blade') drawCrescent(dot, w);
    else if (w.kind === 'frost') drawArrow(dot, w);
    else drawWisp(dot, w.x, w.y, w.dx, w.dy, time);
  }
  const { ring, shell, skin, tether } = secret;
  if (ring) {
    const fade = Math.min(1, ring.left * 3, ring.age * 5);
    for (let i = 0; i < 6; i++) {
      const angle = ring.age * 3.6 + (i / 6) * Math.PI * 2;
      // Đang chém thì vòng kiếm nở ra hết tầm.
      const reach = RING_RANGE * (0.5 + 0.34 * Math.sin(ring.age * 9) ** 2);
      drawDagger(dot, player.x + Math.cos(angle) * reach, player.y - 8 + Math.sin(angle) * reach * 0.72, -Math.sin(angle), Math.cos(angle), fade);
    }
  }
  if (shell) drawShell(dot, player, shell.pool / shell.most, shell.age, Math.min(1, shell.left * 2));
  if (skin > 0) drawSkin(dot, player, skin);
  for (const [t, { left }] of secret.haunts) {
    for (let i = 0; i < 3; i++) {
      const angle = time * 2.6 + (i / 3) * Math.PI * 2;
      drawWisp(dot, t.x + Math.cos(angle) * (t.girth + 3), t.y - t.height * 0.55 + Math.sin(angle) * 5, 0, -1, time + i, Math.min(1, left));
    }
  }
  if (tether) drawTether(dot, { x: tether.prey.x, y: tether.prey.y - tether.prey.height / 2 }, { x: player.x, y: player.y - 9 }, time);
  if (misty) drawMist(dot, player, time);
}

/** Băng nổ ra thành vòng gai; t từ 0 tới 1. */
export function drawFrostNova(dot: Dot, { x, y, reach }: Spot & { reach: number }, t: number): void {
  const out = Math.min(1, t * 2.6);
  const spikes = Math.max(6, Math.round(reach / 4));
  for (let i = 0; i < spikes; i++) {
    const angle = (i / spikes) * Math.PI * 2;
    const tall = (reach > 30 ? 11 : 5) * (0.6 + ((i * 5) % 4) * 0.15);
    for (let k = 0; k < tall; k++) {
      const at = reach * out - k;
      if (at < 2) continue;
      dot(x + Math.cos(angle) * at, y + Math.sin(angle) * at * (reach > 30 ? 0.85 : 1) - (reach > 30 ? (tall - k) * 0.6 : 0), ICE[k < 2 ? 0 : k < tall / 2 ? 1 : 2], (1 - t) * (1 - k / (tall + 4)), k < 3 ? 2 : 1);
    }
  }
  if (reach > 30) for (let i = 0; i < 60; i++) dot(x + Math.cos(i * 2.4) * reach * out * ((i % 10) / 10), y + Math.sin(i * 2.4) * reach * out * 0.85 * ((i % 10) / 10), ICE[i % 3], (1 - t) * 0.55, 1 + (i % 2));
}

/** Hơi lạnh bám trên một kẻ: tinh thể ở chân và tuyết rơi quanh mình. */
export function drawChill(dot: Dot, { x, y, girth, height }: Spot & { girth: number; height: number }, left: number): void {
  const fade = Math.min(1, left * 2);
  for (let i = 0; i < 7; i++) {
    const at = x - girth + ((i + 0.5) / 7) * girth * 2;
    for (let k = 0; k < 3 + ((i * 3) % 4); k++) dot(at, y + 1 - k, ICE[k > 1 ? 0 : 1 + (i % 2)], fade * 0.95);
  }
  for (let i = 0; i < 9; i++) {
    const fall = (1 - ((left * 0.6 + i / 9) % 1)) * (height + 6);
    dot(x - girth + ((i * 7) % 11) * (girth / 5), y - height - 4 + fall, ICE[i % 3], fade * 0.9);
  }
}
