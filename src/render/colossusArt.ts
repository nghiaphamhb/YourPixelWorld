/** Pháp Tướng đang đánh: nửa thân người khổng lồ bằng linh quang, tay vung kiếm lớn, dưới thắt lưng tan thành khói. Quay mặt sang phải. */
import { PixelPaint } from './pixelPaint.ts';

export const COLOSSUS = { width: 190, height: 186, footX: 80, footY: 164 };
/** Thế đầu là giơ kiếm chờ, các thế sau là một nhát chém từ trên xuống. */
export const SWING_FRAMES = 4;
/** Hướng mũi kiếm và hướng cánh tay của từng thế, tính từ phương thẳng đứng, theo chiều kim đồng hồ. */
const SWORD = [-0.45, 0.35, 1.25, 1.95];
const ARM = [0.5, 0.75, 1.35, 1.8];

const HEAD = { x: 2, y: 96 };
const SHOULDER = { x: 22, y: 73 };
const ARM_LENGTH = 24;
const BLADE_LENGTH = 62;

const inside = (x: number, y: number, cx: number, cy: number, rx: number, ry: number) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 < 1;
/** Khoảng cách từ một điểm tới đoạn thẳng ab. */
function toSegment(x: number, y: number, ax: number, ay: number, bx: number, by: number): number {
  const [dx, dy] = [bx - ax, by - ay];
  const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(x - ax - dx * t, y - ay - dy * t);
}

type Part = 'hair' | 'face' | 'robe' | 'sleeve' | 'hand';

/** density từ 0 tới 1: lúc hiện ra và lúc tan thì thưa chấm. */
export function colossusImage(frame: number, density: number): PixelPaint {
  const { width, height, footX, footY } = COLOSSUS;
  const paint = new PixelPaint(width, height);
  const hand = { x: SHOULDER.x + Math.sin(ARM[frame]) * ARM_LENGTH, y: SHOULDER.y + Math.cos(ARM[frame]) * ARM_LENGTH };
  const [sx, sy] = [Math.sin(SWORD[frame]), Math.cos(SWORD[frame])];
  const put = (x: number, y: number, color: string, thick: number, alpha: number) => paint.mist(footX + x, footY - y, color, density * thick, alpha);

  /** Phần nào của thân ở điểm này; y tính từ chân lên. */
  const partAt = (x: number, y: number): Part | undefined => {
    if (inside(x, y, hand.x, hand.y, 5, 5)) return 'hand';
    const reach = toSegment(x, y, SHOULDER.x, SHOULDER.y, hand.x, hand.y);
    if (reach < 7.5) return 'sleeve';
    if (inside(x, y, HEAD.x, HEAD.y + 24, 5, 5) || inside(x, y, HEAD.x, HEAD.y + 13, 14, 8)) return 'hair';
    // Tóc mai dài buông hai bên mặt.
    if (Math.abs(x - HEAD.x) > 11 && Math.abs(x - HEAD.x) < 15.5 && y > 74 && y < HEAD.y + 14) return 'hair';
    if (inside(x, y, HEAD.x, HEAD.y, 13, 14) || (Math.abs(x - 1) < 6 && y > 76 && y < 86)) return 'face';
    // Tay trái bắt ấn trước ngực.
    if (toSegment(x, y, -23, 72, -27, 50) < 8 || toSegment(x, y, -27, 50, -3, 55) < 6) return 'sleeve';
    if (inside(x, y, 1, 58, 5, 6)) return 'hand';
    if (y > 78 || y < 4) return undefined;
    // Vai rộng, thót ở thắt lưng, vạt áo loe ra rồi tan.
    const half = y > 66 ? 30 - (y - 66) * 1.5 : y > 36 ? 20 + (y - 36) * 0.33 : 20 + (36 - y) * 0.32;
    return Math.abs(x) < half ? 'robe' : undefined;
  };

  // Vầng sáng sau đầu: hai vòng tròn và những tia ngắn.
  for (let y = 60; y < 132; y++) {
    for (let x = -36; x < 40; x++) {
      const far = Math.hypot(x - HEAD.x, y - HEAD.y - 2);
      const angle = Math.atan2(y - HEAD.y - 2, x - HEAD.x);
      if (Math.abs(far - 25) < 1.3) put(x, y, '#ffd25e', 1.1, 0.95);
      else if (Math.abs(far - 22.5) < 0.9) put(x, y, '#fff3c4', 1.1, 0.9);
      else if (far > 27 && far < 31.5 && Math.abs(Math.sin(angle * 8)) < 0.3) put(x, y, '#ffd25e', 1, 0.9);
      else if (far < 22) put(x, y, '#ffe9a8', 0.22, 0.8);
    }
  }

  for (let y = 0; y < 128; y++) {
    // Từ thắt lưng xuống thì thưa dần thành khói.
    const solid = Math.min(1.1, 0.12 + y / 36);
    for (let x = -46; x < 62; x++) {
      const part = partAt(x, y);
      if (!part) continue;
      const edge = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([i, j]) => y + j >= 4 && !partAt(x + i, y + j));
      let color = { hair: '#2c58b8', face: '#b8e0ff', robe: x < -9 ? '#5e9cf0' : x < 10 ? '#4680dc' : '#3468cc', sleeve: x < 0 ? '#5590ea' : '#3a70d4', hand: '#cfeaff' }[part];
      if (part === 'face') {
        // Mắt phát sáng dưới hàng mày, miệng mím.
        if (Math.abs(y - HEAD.y) < 1.6 && Math.abs(Math.abs(x - HEAD.x - 1) - 5.5) < 2.6) color = '#fff3c4';
        else if (y === HEAD.y + 3 && Math.abs(Math.abs(x - HEAD.x - 1) - 5.5) < 3.6) color = '#1d3f8f';
        else if (y === HEAD.y - 7 && Math.abs(x - HEAD.x - 1) < 3) color = '#2f62c4';
        else if (x > HEAD.x + 7) color = '#8cc0f0';
      }
      // Vòng vàng buộc búi và vệt sáng trên tóc.
      if (part === 'hair' && Math.abs(y - HEAD.y - 18) < 1.1 && Math.abs(x - HEAD.x) < 7) color = '#ffd25e';
      else if (part === 'hair' && inside(x, y, HEAD.x - 5, HEAD.y + 14, 4, 2)) color = '#6f9ce8';
      // Cổ áo chéo, đai lưng vàng, vạch áo.
      if (part === 'robe' && y > 50 && Math.abs(Math.abs(x) - (y - 50) * 0.55) < 1.5) color = '#e8f6ff';
      if (part === 'robe' && y > 35 && y < 41) color = y === 40 ? '#fff3c4' : '#e0b04c';
      if (part === 'robe' && y < 35 && (x + 60) % 9 === Math.floor(y / 9) % 3) color = '#2f62c4';
      // Chỗ các phần áp vào nhau thì có nét tối để không dính thành một khối.
      if (!edge && (part === 'sleeve' || part === 'hand' || part === 'face') && [[1, 0], [-1, 0], [0, -1]].some(([i, j]) => partAt(x + i, y + j) !== part)) color = '#23489c';
      if (edge) color = x <= 2 ? '#e8f6ff' : '#9cc8ff';
      put(x, y, color, solid, edge ? 0.95 : 0.84);
    }
  }

  // Kiếm lớn: lưỡi vàng trắng, chắn tay, chuôi.
  for (let y = -20; y < 164; y++) {
    for (let x = -60; x < 110; x++) {
      const along = (x - hand.x) * sx + (y - hand.y) * sy;
      const off = (x - hand.x) * sy - (y - hand.y) * sx;
      if (along < -11 || along > BLADE_LENGTH) continue;
      const half = along < 4 ? 1.6 : along < 8 ? 8 : 4.2 * Math.min(1, (BLADE_LENGTH - along) / 12);
      if (Math.abs(off) > half) continue;
      const rim = Math.abs(off) > half - 1.2;
      put(x, y, along < 4 ? '#8a5a1a' : along < 8 ? (rim ? '#8a5a1a' : '#ffd25e') : rim ? '#e09a2a' : off < 0 ? '#fffbe6' : '#ffe08a', 1.2, 0.97);
    }
  }
  return paint;
}
