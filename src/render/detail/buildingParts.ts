/** Bảng màu và mái ngói dùng chung cho nhà cửa và cảnh vật. */
import { hex, tint, type Stamp } from './stamp.ts';

export const ROOF = { brown: hex('8c4a35'), red: hex('a8483a'), slate: hex('5d6a78'), teal: hex('2f6f6a'), ice: hex('8fb8d6'), gold: hex('cf9a34'), indigo: hex('3f4f86'), violet: hex('4a2f66') };
export const PLASTER = hex('ead9b2');
export const WOOD = hex('4b3122');
export const WOOD_LIGHT = hex('8a5a38');
export const WOOD_PALE = hex('b98352');
export const STONE = hex('9a9c9a');
export const STONE_LIGHT = hex('b4b6b2');
export const STONE_DARK = hex('6a6d6c');
export const RED = hex('c9513d');
export const GOLD = hex('ffd25e');
export const LAMP = hex('ffd98a');
export const LAMP_TOP = hex('ffe9b0');
export const FLAME = hex('fff0b8');

/** Mái ngói hai đầu cong lên. eave là hàng mép dưới, half là nửa bề rộng ở mép. */
export function roof(s: Stamp, cx: number, eave: number, half: number, height: number, color: number): void {
  const SLOPE = 0.55;
  for (let k = 0; k < height; k++) {
    const y = eave - k;
    // Mép mái võng: gần diềm xoè rộng hơn đường thẳng.
    const inset = Math.round(k * SLOPE + Math.sin((k / height) * Math.PI) * 2);
    for (let x = cx - half + inset; x <= cx + half - inset; x++) {
      const side = (x - cx) / half;
      let c = side < -0.4 ? tint(color, 14) : side > 0.5 ? tint(color, -14) : color;
      const groove = (x - cx + 400) % 4;
      if (groove === 0) c = tint(c, -24);
      else if (groove === 1) c = tint(c, 12);
      if (k % 5 === 4) c = tint(c, -10);
      if (k === 0) c = tint(color, -48);
      else if (k === 1) c = groove < 2 ? tint(color, 34) : tint(color, -30); // đầu ngói
      s.put(x, y, c);
    }
  }
  const ridge = half - Math.round(height * SLOPE);
  const top = eave - height;
  s.rect(cx - ridge - 1, top - 1, ridge * 2 + 3, 2, tint(color, 34));
  s.rect(cx - ridge - 1, top - 2, ridge * 2 + 3, 1, tint(color, 58));
  for (const side of [-1, 1]) {
    const end = cx + side * (ridge + 2);
    s.rect(Math.min(end, end + side), top - 4, 2, 5, tint(color, 58));
    // Đầu đao cong dần lên
    [[0, 1], [1, 1], [2, 2], [3, 3], [4, 5]].forEach(([dx, dy]) => {
      s.put(cx + side * (half + dx), eave - dy, tint(color, 28));
      s.put(cx + side * (half + dx), eave - dy + 1, tint(color, -30));
    });
  }
}
