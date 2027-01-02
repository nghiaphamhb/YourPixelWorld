/** Hình phụ bảo: chín món thu nhỏ bay quanh người, và những gì chúng phóng ra. Một ký tự là một pixel, `.` là trong suốt; viền tối tự thêm. */
import type { Target } from '../sim/combat.ts';
import type { TreasureId } from '../sim/items.ts';
import { FAN_RANGE, type Errand, type SideRelics } from '../sim/sideRelics.ts';
import { TREASURE_SPRITES } from './treasureSprites.ts';

type Dot = (x: number, y: number, color: string, alpha?: number, scale?: number) => void;
interface Spot {
  x: number;
  y: number;
}

const OUTLINE = '241a2e';

function outlined(rows: string[], colors: Record<string, string>): { rows: string[]; colors: Record<string, string> } {
  const width = rows[0].length;
  const padded = ['.'.repeat(width + 2), ...rows.map((row) => `.${row}.`), '.'.repeat(width + 2)];
  const solid = (i: number, j: number) => (padded[j]?.[i] ?? '.') !== '.';
  return {
    rows: padded.map((row, j) => [...row].map((c, i) => (c === '.' && (solid(i - 1, j) || solid(i + 1, j) || solid(i, j - 1) || solid(i, j + 1)) ? 'O' : c)).join('')),
    colors: { ...colors, O: OUTLINE },
  };
}

export const SIDE_SPRITES: Record<TreasureId, { rows: string[]; colors: Record<string, string> }> = {
  'flying-sword': outlined(['..w..', '.ww..', '.wab.', '.wab.', '.wab.', '.wab.', '.wab.', 'ggggg', '..k..', '..k..', '..j..'], TREASURE_SPRITES['flying-sword'].colors),
  'wind-fan': outlined(['..wwwww..', '.wawawaw.', 'wawawawaw', 'wbabababw', '.wbbbbbw.', '..wbbbw..', '...kkk...', '....g....'], TREASURE_SPRITES['wind-fan'].colors),
  'cloud-gourd': outlined(['...k...', '..www..', '..wyY..', '..yyY..', '..rrr..', '.wwyyY.', 'wwyyyYY', 'wyyyyYY', '.yyyYY.', '..YYY..'], TREASURE_SPRITES['cloud-gourd'].colors),
  'mountain-seal': outlined(['..aaaa..', '..abbc..', '.gggggg.', 'aabbbbcc', 'abrbbrbc', 'abrrrrbc', 'gggggggg', '.cccccc.'], TREASURE_SPRITES['mountain-seal'].colors),
  'thunder-flags': outlined(['kg......', 'kpgg....', 'kppwgg..', 'kpwwqqgg', 'kpwwwqg.', 'kppwqg..', 'kpqgg...', 'kgg.....', 'k.......', 'k.......', 'k.......'], TREASURE_SPRITES['thunder-flags'].colors),
  'bronze-bell': outlined(['....g....', '...abc...', '..aabcd..', '..abbcd..', '.yyyyggg.', '.aabbccd.', '.aabbccd.', 'yyyyggggg', '....y....'], TREASURE_SPRITES['bronze-bell'].colors),
  'sword-casket': outlined(['.g.g.g..', '.s.s.s..', 'aaaaaaaa', 'aggggggb', 'abbwbbbb', 'abbjbwbb', 'abwbbjbb', 'abjbbwbb', 'abbbbbbb', 'aggggggb', 'bbbbbbbb'], TREASURE_SPRITES['sword-casket'].colors),
  'river-scroll': outlined(['g.......g', 'rtttttttd', 'rppppsspd', 'rppmppspd', 'rpmmmpnpd', 'rmmmpnnnd', 'riiiinnnd', 'rtttttttd', 'g.......g'], TREASURE_SPRITES['river-scroll'].colors),
  'moon-mirror': outlined(['...wgw...', '..wkkka..', '.wklcmka.', 'wkllcmmka', 'wkmmccmka', 'gkmmcccka', '.akcccka.', '..akkka..', '...abb...', '....j....', '...rrr...'], TREASURE_SPRITES['moon-mirror'].colors),
};

/** Chỗ món thứ index đang bay: y là độ sâu để xếp che nhau, height là cách đất bao nhiêu. Quỹ đạo nghiêng: ra trước thì ngang chân, ra sau thì ngang đầu, để khỏi che mặt người. */
export function orbitOf(index: number, count: number, { x, y }: Spot, time: number): Spot & { height: number } {
  const angle = time * 0.8 + (index / Math.max(1, count)) * Math.PI * 2 + 0.6;
  return { x: x + Math.cos(angle) * 19, y: y + Math.sin(angle) * 6, height: 16 - Math.sin(angle) * 7 + Math.sin(time * 2.1 + index * 2) * 1.5 };
}

const middleOf = (t: Target): Spot => ({ x: t.x, y: t.y - t.height / 2 });

/** Một thanh kiếm nhỏ đang lao tới, kéo theo vệt sáng. */
function drawDart(dot: Dot, from: Spot, to: Spot, share: number, trail: string): void {
  const length = Math.hypot(to.x - from.x, to.y - from.y) || 1;
  const [dx, dy] = [(to.x - from.x) / length, (to.y - from.y) / length];
  const [x, y] = [from.x + dx * length * share, from.y + dy * length * share];
  for (let i = 7; i < Math.min(30, length * share); i += 2) dot(x - dx * i, y - dy * i, trail, 0.75 * (1 - i / 30), i < 14 ? 2 : 1);
  for (let i = -6; i <= 6; i++) {
    dot(x + dx * i, y + dy * i, i < -4 ? '#4b3122' : '#ffffff');
    if (i > -4 && i < 5) dot(x + dx * i - dy, y + dy * i + dx, '#a9b6c8');
  }
  for (const k of [-2, -1, 1, 2]) dot(x - dx * 4 - dy * k, y - dy * 4 + dx * k, '#e0b04c');
}

/** Ấn đá rơi nhanh dần xuống đầu kẻ vừa đánh. */
function drawSeal(dot: Dot, prey: Target, share: number): void {
  const { rows, colors } = TREASURE_SPRITES['mountain-seal'];
  const { x, y } = prey;
  for (let i = 0; i < 20; i++) dot(x + Math.cos((i / 10) * Math.PI) * 12, y + Math.sin((i / 10) * Math.PI) * 6, '#ffd25e', 0.3 + share * 0.5);
  const foot = y - prey.height * 0.5 * (1 - share) - (1 - share * share) * 62;
  rows.forEach((row, j) => [...row].forEach((c, i) => colors[c] && dot(x - row.length / 2 + i, foot - rows.length + 1 + j, `#${colors[c]}`, Math.min(1, share * 5))));
}

/** Tia lửa điện tụ trên đầu trước khi sét đánh. */
function drawSparks(dot: Dot, prey: Target, share: number): void {
  const { x, y } = prey;
  for (let i = 0; i < 16; i++) {
    const angle = (i / 16) * Math.PI * 2 + share * 3;
    const reach = (1 - share) * 24 + 3;
    dot(x + Math.cos(angle) * reach, y - prey.height - 14 + Math.sin(angle) * reach * 0.5, i % 3 ? '#8f86f2' : '#ffffff', 0.3 + share * 0.7, 1 + (i % 2));
  }
}

/** Những đòn đang trên đường tới. homeOf là chỗ món đó đang bay. */
export function drawErrands(dot: Dot, errands: readonly Errand[], homeOf: (id: TreasureId) => Spot): void {
  for (const { id, prey, age, wait, flight } of errands) {
    const share = Math.min(1, (age - wait) / flight);
    if (share < 0) continue;
    if (id === 'mountain-seal') drawSeal(dot, prey, share);
    else if (id === 'thunder-flags') drawSparks(dot, prey, share);
    else drawDart(dot, homeOf(id), middleOf(prey), share, id === 'flying-sword' ? '#8cf2e0' : '#ffd25e');
  }
}

/** Kẻ đang bị ánh trăng rọi: vòng sáng quanh chân và vầng trăng khuyết trên đầu. */
export function drawMoonlit(dot: Dot, t: Target, side: SideRelics, time: number): void {
  const fade = Math.min(1, side.light);
  const reach = t.girth + 7;
  for (let i = 0; i < 18; i++) {
    const angle = (i / 18) * Math.PI * 2 + time * 1.2;
    dot(t.x + Math.cos(angle) * reach, t.y + Math.sin(angle) * reach * 0.5, i % 3 ? '#a9c4ff' : '#fffbe0', fade * 0.85, 1 + (i % 2));
  }
  const top = t.y - t.height - 9;
  for (const [i, j] of [[0, -3], [-1, -2], [-2, -1], [-2, 0], [-2, 1], [-1, 2], [0, 3], [1, 3], [-1, -1], [-1, 0], [-1, 1], [0, 2]]) dot(t.x + i, top + j, i < -1 ? '#ffffff' : '#fffbe0', fade);
}

/** Quạt gió bung ra thành vòng xoáy quanh người; t từ 0 tới 1. */
export function drawWhirl(dot: Dot, { x, y, reach = FAN_RANGE }: Spot & { reach?: number }, t: number): void {
  const out = Math.min(1, t * 2);
  for (let arm = 0; arm < 5; arm++) {
    for (let i = 0; i < 20; i++) {
      const angle = (arm / 5) * Math.PI * 2 + i * 0.09 + t * 3.4;
      const far = (10 + (reach - 10) * out) * (1 - i * 0.022);
      dot(x + Math.cos(angle) * far, y - 5 + Math.sin(angle) * far * 0.8, i % 4 ? '#74d3b0' : '#f3ecd6', (1 - t) * (1 - i / 24), i < 8 ? 2 : 1);
    }
  }
}

/** Linh lực từ hồ lô rót về người; t từ 0 tới 1. */
export function drawSip(dot: Dot, from: Spot, to: Spot, t: number): void {
  const along = Math.min(1, t * 1.7);
  for (let i = 0; i < 7; i++) {
    const at = along - i * 0.07;
    if (at <= 0 || at >= 1) continue;
    dot(from.x + (to.x - from.x) * at, from.y + (to.y - 10 - from.y) * at - Math.sin(at * Math.PI) * 7, i ? '#6fa8ff' : '#e6f4ff', 1, i < 3 ? 2 : 1);
  }
}
