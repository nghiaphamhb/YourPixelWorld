/** Khôi lỗi gỗ của Triệu Khôi: thân ghép từ khối gỗ, mắt và ngực sáng màu ngọc, tay cầm một thanh kiếm. Quay mặt sang phải. */
const COLORS: Record<string, string> = { k: '#2b1d14', w: '#c08a4e', l: '#e6c083', d: '#8a5a30', c: '#8cf2e0', r: '#b5432f' };

const BODY = [
  '....kkkkk....',
  '...kllwwdk...',
  '...klwwwdk...',
  '...kwcwcdk...',
  '...kwwwwdk...',
  '....kdddk....',
  '.....kdk.....',
  '..kkkrrrkkk..',
  '.klkllwwdkwk.',
  '.kwklwcwdkwk.',
  '.kdklcccdkdk.',
  '.kwklwcwdkwk.',
  '.kdkrrrrrkdk.',
  '.kk.kwwdk.kk.',
];
const LEGS = [
  ['....kwkdk....', '....kdkdk....', '....kwkdk....', '....kwkdk....', '....kkkkk....'],
  ['....kwkdk....', '...kdk.kdk...', '...kwk.kdk...', '..kwk...kdk..', '..kkk...kkk..'],
];
/** Lưỡi kiếm tính từ chân: dựng đứng lúc chờ, chĩa ngang lúc chém. */
const READY = Array.from({ length: 11 }, (_, i) => [7, -8 - i] as const);
const THRUST = Array.from({ length: 11 }, (_, i) => [7 + i, -10] as const);

export interface PuppetPose {
  facingLeft: boolean;
  /** Đã mấy giây từ nhát chém vừa rồi, và đã đi được bao xa. */
  swung: number;
  travelled: number;
  moving: boolean;
}

/** Gọi dot cho từng pixel, toạ độ tính từ chân. */
export function drawPuppet({ facingLeft, swung, travelled, moving }: PuppetPose, dot: (x: number, y: number, color: string) => void): void {
  const side = facingLeft ? -1 : 1;
  const striking = swung < 0.22;
  const stride = (moving && Math.floor(travelled / 7) % 2 === 1) || striking ? 1 : 0;
  const rows = [...BODY, ...LEGS[stride]];
  rows.forEach((row, j) => [...row].forEach((c, i) => c !== '.' && dot((i - 6) * side, j - rows.length + 1, COLORS[c])));
  const blade = striking ? THRUST : READY;
  blade.forEach(([x, y], i) => {
    // Viền tối hai bên để lưỡi kiếm nổi trên mọi nền.
    for (const off of [-1, 1]) dot((striking ? x : x + off) * side, striking ? y + off : y, COLORS.k);
    dot(x * side, y, i < 2 ? COLORS.r : i % 3 ? '#e8eef5' : '#ffffff');
  });
}
