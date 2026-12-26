/** Biểu tượng kỹ năng, 12×12 pixel; mỗi ký tự tra màu trong `colors`, `.` là trong suốt. */
import type { SkillId } from '../sim/skills.ts';

interface Icon {
  colors: Record<string, string>;
  rows: string[];
}

export const ICONS: Record<SkillId | 'locked', Icon> = {
  focus: {
    colors: { a: '#8cf2e0', b: '#f3ecd6', c: '#2f6f6a', d: '#16283f' },
    rows: ['............', '............', '....aaaa....', '..aabbbbaa..', '.abbbccbbba.', 'abbbcddcbbba', 'abbbcddcbbba', '.abbbccbbba.', '..aabbbbaa..', '....aaaa....', '............', '............'],
  },
  meditate: {
    colors: { a: '#f3c9a0', b: '#5f7fd6', c: '#3a4f9e', h: '#241d2e', g: '#ffd25e' },
    rows: ['..g..hh..g..', '....hhhh....', 'g...haaa...g', '.....aa.....', '...bbbbbb...', '..bbbbbbcc..', '..bb.bb.cc..', '..bbaaaacc..', '.bbbbbbbccc.', 'bbbbbbbccccc', '.cccccccccc.', '............'],
  },
  hide: {
    colors: { a: '#7b86a8', b: '#241d2e', c: '#4a5475' },
    rows: ['....aaaa....', '...aaaaac...', '..aabbbbac..', '..abbbbb.c..', '..abbbbb.c..', '..aabbb.c...', '.aaaaa.c.c..', '.aaaac.c....', '.aaaac.c..c.', 'aaaac.c.c...', 'aaaac.c...c.', 'aaac.c..c...'],
  },
  locked: {
    colors: { a: '#7b7e83', b: '#5a5560', c: '#16283f' },
    rows: ['............', '....aaaa....', '...aa..aa...', '...a....a...', '..bbbbbbbb..', '..bbbbbbbb..', '..bbbccbbb..', '..bbbccbbb..', '..bbbbbbbb..', '..bbbbbbbb..', '............', '............'],
  },
};

/** Vẽ một hình chuỗi ký tự ra canvas, mỗi ký tự một pixel; phóng to bằng CSS. */
export function pixelCanvas(rows: string[], colors: Record<string, string>): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = rows[0].length;
  canvas.height = rows.length;
  canvas.className = 'pixels';
  const ctx = canvas.getContext('2d')!;
  rows.forEach((row, y) =>
    [...row].forEach((c, x) => {
      if (!colors[c]) return;
      ctx.fillStyle = colors[c];
      ctx.fillRect(x, y, 1, 1);
    }),
  );
  return canvas;
}
