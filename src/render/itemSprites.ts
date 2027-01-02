/** Hình vật phẩm trong túi đồ. Linh thảo và pháp bảo dùng lại hình trên bản đồ. Một ký tự là một pixel, `.` là trong suốt. */
import { soulId, type BeastSoulId, type ElementId, type SoulGrade } from '../sim/beastSouls.ts';
import type { ItemId, PillId } from '../sim/items.ts';
import { HERB_SPRITES } from './herbSprites.ts';
import { TREASURE_SPRITES } from './treasureSprites.ts';

export interface ItemSprite {
  colors: Record<string, string>;
  rows: string[];
}

const PILL = ['............', '....dddd....', '..ddaaaadd..', '..dawaaaad..', '.dawaaaaaad.', '.daaaaaaaad.', '.daaaaaaaad.', '.daaaaaaaad.', '..daaaaaad..', '..ddaaaadd..', '....dddd....', '............'];
/** Đan dùng khi đột phá thì toả sáng bốn góc. */
const SHINING = PILL.map((row, j) => ({ 0: 's..........s', 1: '.s..dddd..s.', 10: '.s..dddd..s.', 11: 's..........s' })[j] ?? row);

/** Dấu 4×4 in giữa viên đan, để phân biệt được mà không cần nhìn màu. */
const MARKS: Record<PillId, string[]> = {
  'mend-pill': ['.mm.', 'mmmm', 'mmmm', '.mm.'],
  'mana-pill': ['..m.', '.mm.', 'mmmm', '.mm.'],
  'rage-pill': ['m..m', '.mm.', '.mm.', 'm..m'],
  'iron-pill': ['mmmm', 'mmmm', 'mmmm', '.mm.'],
  'qi-pill': ['mmm.', '...m', 'm..m', '.mm.'],
  'sense-pill': ['.mm.', 'm..m', 'm..m', '.mm.'],
  'life-pill': ['..mm', '.mmm', 'mmm.', 'm...'],
  'gate-pill': ['m..m', 'm..m', 'm..m', 'm..m'],
  'foundation-pill': ['.mm.', '.mm.', '.mm.', 'mmmm'],
  'core-pill': ['.mm.', 'mmmm', '.mm.', '....'],
  'soul-pill': ['.mm.', '.mm.', 'mmmm', 'm..m'],
};

function pill(id: PillId, base: string[], a: string, d: string, m: string): ItemSprite {
  const rows = base.map((row, j) => [...row].map((c, i) => (MARKS[id][j - 4]?.[i - 4] === 'm' ? 'm' : c)).join(''));
  return { rows, colors: { a, d, m, w: 'ffffff', s: 'ffd25e' } };
}

/** Yêu đan: phẩm càng cao càng to và nhiều góc cạnh. */
const SMALL = ['............', '............', '............', '....aaaa....', '...awwaab...', '...awaaab...', '...aaaabb...', '...aaabbb...', '....bbbb....', '............', '............', '............'];
const LARGE = ['.....aa.....', '....awwa....', '...awwaaa...', '..awwaaaab..', '.awwaaaaabb.', 'awaaaaaaabbb', 'aaaaaaaaabbb', '.aaaaaaabbb.', '..aaaaabbb..', '...aaabbb...', '....abbb....', '.....bb.....'];
const MIDDLE = ['............', '.....aa.....', '....awwa....', '...awwaab...', '..awwaaabb..', '..awaaaabb..', '..aaaaabbb..', '..aaaaabbb..', '...aaabbb...', '....abbb....', '.....bb.....', '............'];
const CROWNED = LARGE.map((row, j) => ({ 0: 's....aa....s', 1: '.s..awwa..s.', 10: '.s..abbb..s.', 11: 's....bb....s' })[j] ?? row);

/** Thú hồn: đốm lửa hồn mang dấu của hệ; cấp 2 có hai góc sáng, cấp 3 sáng cả bốn góc. */
const WISP = ['......b.....', '...b.bb.....', '...bbbab.b..', '..bbaaabbb..', '..baaaaaab..', '.baaaaaaaab.', '.baaaaaaaab.', '.baaaaaaaab.', '.baaaaaaaab.', '..baaaaaab..', '...baaaab...', '....bbbb....'];
const SOUL_LOOKS: Record<ElementId, { mark: string[]; colors: Record<'a' | 'b' | 'm', string> }> = {
  kim: { mark: ['...m', '..m.', 'mm..', 'mm..'], colors: { a: 'e8dfb8', b: 'a08a4a', m: '4a3a20' } },
  moc: { mark: ['.mm.', 'mmmm', '.mm.', '.mm.'], colors: { a: '8fd07a', b: '3a7a3f', m: '1f4a2a' } },
  thuy: { mark: ['mm..', '..mm', 'mm..', '..mm'], colors: { a: '7fb8ee', b: '2f5a9e', m: '16305f' } },
  hoa: { mark: ['..m.', '.mm.', 'mmmm', '.mm.'], colors: { a: 'ff9a5a', b: 'b23a22', m: '5a1420' } },
  tho: { mark: ['....', '.m..', 'mmm.', 'mmmm'], colors: { a: 'd0a068', b: '7a5230', m: '3a2416' } },
};

function beastSoul(id: ElementId, grade: SoulGrade): [BeastSoulId, ItemSprite] {
  const { mark, colors } = SOUL_LOOKS[id];
  const lit = (i: number, j: number) => (j > 9 ? grade > 1 : j < 2 && grade > 2) && Math.min(i, 11 - i) === Math.min(j, 11 - j);
  const rows = WISP.map((row, j) => [...row].map((c, i) => (mark[j - 5]?.[i - 4] === 'm' ? 'm' : c === '.' && lit(i, j) ? 's' : c)).join(''));
  return [soulId(id, grade), { rows, colors: { ...colors, s: 'ffd25e' } }];
}

const BEAST_SOUL_SPRITES = Object.fromEntries(
  (Object.keys(SOUL_LOOKS) as ElementId[]).flatMap((id) => ([1, 2, 3] as const).map((grade) => beastSoul(id, grade))),
) as Record<BeastSoulId, ItemSprite>;

export const ITEM_SPRITES: Record<ItemId, ItemSprite> = {
  ...BEAST_SOUL_SPRITES,
  ...HERB_SPRITES,
  ...TREASURE_SPRITES,
  // Phi kiếm nằm ngang thì quá mảnh, trong túi dựng chéo.
  'flying-sword': {
    colors: { a: 'ffffff', b: '8d93a3', g: 'e0b04c', k: '4b3122', j: '74d3b0' },
    rows: ['..........aa', '.........aab', '........aab.', '.......aab..', '......aab...', '.....aab....', 'g...aab.....', 'gg.aab......', '.ggab.......', '..ggg.......', '.kk.gg......', 'jk..........'],
  },
  'mend-pill': pill('mend-pill', PILL, 'd9604a', '8c2f2a', 'fff3c4'),
  'mana-pill': pill('mana-pill', PILL, '3f6fd0', '27408a', 'd8f6ff'),
  'rage-pill': pill('rage-pill', PILL, 'e07a2f', '8a3d14', '5a1420'),
  'iron-pill': pill('iron-pill', PILL, '9aa3ad', '565e6b', 'fff3c4'),
  'qi-pill': pill('qi-pill', PILL, '3aa6a0', '1f5f6a', 'd8f6ff'),
  'sense-pill': pill('sense-pill', PILL, '9a68e0', '5a35a0', 'fff3c4'),
  'life-pill': pill('life-pill', PILL, '6fb84f', '3f7d3a', 'fff3c4'),
  'gate-pill': pill('gate-pill', SHINING, '6f93ea', '3a4f9e', 'fff3c4'),
  'foundation-pill': pill('foundation-pill', SHINING, 'cfe6f2', '6d8fae', '3a4f9e'),
  'core-pill': pill('core-pill', SHINING, 'e0b04c', '9a6a22', 'fff3c4'),
  'soul-pill': pill('soul-pill', SHINING, 'f3ecd6', 'c98a2e', 'c9513d'),
  'core-low': { rows: SMALL, colors: { a: '9fd06a', b: '3f7d3a', w: 'e8ffd0' } },
  'core-high': { rows: MIDDLE, colors: { a: '6f93ea', b: '3a4f9e', w: 'd8f6ff' } },
  'core-top': { rows: LARGE, colors: { a: 'a04be0', b: '5a2a8a', w: 'e6b8ff' } },
  'core-prime': { rows: CROWNED, colors: { a: '8cf2e0', b: '2f7f9a', w: 'ffffff', s: 'ffd25e' } },
  'demon-horn': {
    colors: { a: 'c3b2a0', b: '7a5f58', c: 'f3ecd6', r: '8a3244' },
    rows: ['..........c.', '.........cc.', '.........ca.', '........cab.', '.......caab.', '......caab..', '....ccaabb..', '..ccaaabb...', '.caaaabb....', 'rraaabb.....', 'rrrabb......', '.rrr........'],
  },
  pelt: {
    colors: { a: 'a8744a', b: '6e4a30', c: 'd8b088' },
    rows: ['.aa......aa.', 'aaa.aaaa.aab', '.aaaaaaaaab.', '..aacccaab..', '..accccaab..', '..accccaab..', '..accccaab..', '..aacccaab..', '.aaaaaaaaab.', 'aaab.aa.baab', '.bb..ab..bb.', '.....b......'],
  },
};
