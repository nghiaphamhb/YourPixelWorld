/**
 * Hình nhân vật: mỗi ký tự một pixel, tra màu trong `colors`, `.` là trong suốt.
 * Chân ở hàng cuối, tại cột `footX`. Hình quay mặt sang phải; quay trái thì lật ngang.
 */
export interface CharacterSprite {
  colors: Record<string, string>;
  footX: number;
  idle: string[];
  walk: string[][];
  /** Ngồi thiền, mắt nhắm. */
  sit: string[];
  guard: string[];
  /** Hai khung của một nhát chém: vung lên, chém xuống. */
  strike: string[][];
}

/** Khung chân dung: từ đỉnh đầu tới ngực, rộng `width` pixel quanh giữa người. */
export function portraitRows({ idle, footX }: CharacterSprite, width: number): string[] {
  const top = Math.max(0, idle.findIndex((row) => /[^.]/.test(row)) - 1);
  const left = Math.max(0, footX - Math.floor(width / 2));
  return idle.slice(top, top + 20).map((row) => row.slice(left, left + width));
}

/** Nguyên anh: hình nhân bằng ánh sáng, cao hơn nửa người một chút. */
export const SOUL_SPRITE: { colors: Record<string, string>; rows: string[] } = {
  colors: { g: 'ffd25e', w: 'fff3c4', k: '4b3122', y: 'c98a2e' },
  rows: ['....y....', '...yyy...', '..yyyyy..', '..ywwww..', '..ywkwk..', '..wwwww..', '...www...', '..ggwgy..', '.gggwgyy.', '.gwgggwy.', '.ggwwwyy.', 'gggggyyyy'],
};

/** Cọc gỗ quấn rơm, hai tay ngang để quật. */
export const DUMMY_SPRITE = {
  colors: { y: 'd9b45a', Y: 'a8823a', r: '9c4a35', w: '8a5f3c', W: '4b3122' } as Record<string, string>,
  rows: [
    '.....yyyyy.....',
    '....yyyyyYY....',
    '....yyyyyYY....',
    '.....rrrrr.....',
    '......wwW......',
    'wwwwwwwwwwwwwwW',
    'WWWWWWWWWWWWWWW',
    '.....yyyyY.....',
    '....yyyyyYY....',
    '....rrrrrrr....',
    '....yyyyyYY....',
    '....yyyyyYY....',
    '.....yyyyY.....',
    '......wwW......',
    '......wwW......',
    '......wwW......',
    '....WWwwWWW....',
  ],
};
