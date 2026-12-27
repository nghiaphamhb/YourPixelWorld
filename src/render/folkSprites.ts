/**
 * Hình người ở tông môn, phường thị, kinh đô. Mỗi hình ghép từ một kiểu đầu và thân áo chung;
 * khác nhau ở tóc, mũ, màu áo và thứ cầm tay. Cỡ và chân như SWORDSMAN.
 */
import type { Look } from '../sim/folk.ts';
import { swordsman, type CharacterSprite } from './characterSprites.ts';

/** Sáu hàng đầu, rộng 9. */
const HEADS = {
  bun: ['....jh...', '...hhh...', '..hHhhh..', '..hHsss..', '..hhshs..', '..hhssS..'],
  long: ['...hhj...', '..hhhhh..', '.hhHhhh..', '.hhHsss..', '.hhhshs..', '.hhhssS..'],
  old: ['....jw...', '...www...', '..wwwww..', '..wwsss..', '..wwshs..', '..wsswW..'],
  helmet: ['....e....', '...mmm...', '..mmmmm..', '..mmsss..', '..mmshs..', '..mmssS..'],
  hat: ['....y....', '...yyy...', '..yyyyY..', '.yyyyyYY.', '..hhshs..', '..hhssS..'],
  official: ['...kkk...', '...kkk...', 'kkkkkkkk.', '..hhsss..', '..hhshs..', '..hhssb..'],
  scarf: ['.........', '...ccc...', '..ccccc..', '..chsss..', '..hhshs..', '..hhssS..'],
  blind: ['....jw...', '...www...', '..wwwww..', '..wkkkk..', '..wwsss..', '..wsswW..'],
} satisfies Record<string, string[]>;

const TORSO = ['..rwrwR..', '..rrrwRR.', '..rrrRRs.', '..ggggg..', '..rrrRR..'];
const LEGS = {
  stand: ['..rrrRR..', '.rrrrRRR.', '...k..k..'],
  step: ['..rrrRRR.', '.rrrrRRR.', '..k....k.'],
  pass: ['..rrrRR..', '..rrrRR..', '...kk....'],
};

/** Thứ cầm tay, vẽ từ cột 8 trở đi, đủ 14 hàng. */
const TOOLS = {
  none: Array<string>(14).fill('...'),
  spear: ['.q.', '.q.', '.e.', '.t.', '.t.', '.t.', '.t.', '.t.', 'st.', '.t.', '.t.', '.t.', '.t.', '.t.'],
  broom: ['...', '...', '...', '...', '.t.', '.t.', '.t.', '.t.', 'st.', '.t.', '.t.', '.y.', 'yyy', 'yYy'],
  pack: ['...', '...', '...', '...', '...', '...', '...', '...', 'ttt', 'tYt', 'ttt', '...', '...', '...'],
  book: ['...', '...', '...', '...', '...', '...', '...', 'uu.', 'uu.', '...', '...', '...', '...', '...'],
  staff: ['.j.', '.t.', '.t.', '.t.', '.t.', '.t.', '.t.', '.t.', 'st.', '.t.', '.t.', '.t.', '.t.', '.t.'],
};

const BASE: Record<string, string> = {
  h: '241d2e', H: '463a58', j: '74d3b0', s: 'f3c9a0', S: 'd39c74', w: 'f3ecd6', W: 'cfc8ba', g: 'e0b04c', k: '231d2b',
  m: '8d93a3', e: 'c9513d', q: 'c8d0d8', t: '8a5a38', y: 'd9b45a', Y: 'a8823a', u: '5f7fd6', c: 'c9513d', b: '3a2a2a',
};

function person(head: keyof typeof HEADS, light: string, dark: string, tool: keyof typeof TOOLS = 'none', more: Record<string, string> = {}): CharacterSprite {
  const frame = (legs: string[]) => [...HEADS[head], ...TORSO, ...legs].map((row, i) => row.slice(0, 8) + (TOOLS[tool][i][0] === '.' ? row[8] : TOOLS[tool][i][0]) + TOOLS[tool][i].slice(1));
  const idle = frame(LEGS.stand);
  // Ngồi xếp bằng, đồ cầm tay để xuống.
  const seated = [...Array<string>(3).fill('.........'), ...HEADS[head], ...TORSO.slice(0, 3), '.rrsssRR.', 'rrrrrrRRR'].map((row) => `${row}..`);
  return {
    colors: { ...BASE, r: light, R: dark, ...more },
    footX: 4,
    idle,
    walk: [frame(LEGS.step), idle, frame(LEGS.pass), idle],
    sit: seated,
    guard: idle,
    strike: [idle],
  };
}

const CHILD = ['.........', '.........', '.........', '.........', '..h..h...', '..hhhh...', '..hhsss..', '..hhshs..', '..hsssS..', '..rrwR...', '..rrrRs..', '..ggRR...'];
const child: CharacterSprite = (() => {
  const idle = [...CHILD, '..rrrRR..', '...k.k...'];
  const step = [...CHILD, '..rrrRR..', '..k...k..'];
  return { colors: { ...BASE, h: '4b3122', r: 'e07a5a', R: 'a8483a', g: 'ffd25e' }, footX: 4, idle, walk: [step, idle], sit: idle, guard: idle, strike: [idle] };
})();

/** Đệ tử Vân Ẩn Tông mặc áo xanh ngọc, trưởng bối mặc áo trắng. */
const JADE: [string, string] = ['5fb0a6', '2f6f6a'];
/** Thái Hư Kiếm Phái áo chàm, Hàn Nguyệt Cung áo màu băng. */
const INDIGO: [string, string] = ['56659e', '333f73'];
const FROST: [string, string] = ['a9d3ea', '6496bd'];

export const FOLK_SPRITES: Record<Look, CharacterSprite> = {
  disciple: person('bun', ...JADE),
  maiden: person('long', 'eda3c2', 'b86a92', 'none', { j: 'ffe27a', g: 'f3ecd6' }),
  fighter: swordsman({ id: 'jade', name: 'Ngọc', light: JADE[0], dark: JADE[1] }),
  sweeper: person('old', '8a6a4a', '5f4630', 'broom', { g: 'c9b27a', j: '8a5a38' }),
  master: person('old', 'e4e9ee', 'a3b0bd', 'staff', { g: '4a9a92' }),
  alchemist: person('old', 'c98a4a', '8a5228', 'none', { w: 'b8b4ae', W: '8f8a84', g: '4b3122' }),
  gatekeeper: person('bun', ...JADE, 'spear'),
  guard: person('helmet', '9c4a35', '6b2f28', 'spear', { g: '8d93a3' }),
  trader: person('scarf', 'b98a4a', '80592c', 'pack', { c: '5d6a78' }),
  wanderer: person('hat', '6f7a5a', '4a533c'),
  hostess: person('long', 'c9513d', '8c3230', 'none', { g: 'ffd25e' }),
  seer: person('blind', '6a5a80', '44385a', 'staff', { j: '8a5a38' }),
  child,
  noble: person('bun', 'f0ead8', 'c0b18c', 'none', { j: 'ffd25e', g: '9468c8' }),
  official: person('official', '7a3f8c', '512860', 'none', { g: 'ffd25e' }),
  scholar: person('bun', '6f8fb8', '47628a', 'book', { j: '8a5a38', u: 'f3ecd6', g: 'f3ecd6' }),
  townsman: person('scarf', '9a7a55', '6b5238', 'none', { c: '4f7a5a', g: '4b3122' }),
  blade: swordsman({ id: 'indigo', name: 'Chàm', light: INDIGO[0], dark: INDIGO[1] }),
  'blade-maid': person('long', ...INDIGO, 'none', { j: 'c8d0d8', g: 'c8d0d8' }),
  'blade-master': person('old', ...INDIGO, 'none', { g: 'ffd25e' }),
  frost: swordsman({ id: 'frost', name: 'Băng', light: FROST[0], dark: FROST[1] }),
  'frost-maid': person('long', ...FROST, 'none', { j: 'eda3c2', g: '3f5f9e' }),
  'frost-lady': person('long', 'eef4f8', 'a5c3da', 'none', { h: '4a5a78', H: '7388a8', j: 'ffd25e', g: '3f5f9e' }),
  hermit: person('old', '7a8a68', '55644a', 'staff', { g: '5c3e2a', j: '5c3e2a' }),
  recluse: person('hat', '4a4656', '302d3a', 'none', { y: '5f4630', Y: '453222' }),
  firebeard: person('old', 'a8583a', '733226', 'none', { w: 'd8622e', W: 'a8401f', g: '3a2a2a', j: 'ffd25e' }),
  drinker: person('scarf', 'a89a6a', '776a42', 'pack', { c: '6a5a80', t: 'c9a04c', Y: 'c9513d' }),
};
