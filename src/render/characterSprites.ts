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

/** Nguyên anh: hình nhân bằng ánh sáng, cao hơn nửa người một chút. */
export const SOUL_SPRITE: { colors: Record<string, string>; rows: string[] } = {
  colors: { g: 'ffd25e', w: 'fff3c4', k: '4b3122', y: 'c98a2e' },
  rows: ['....y....', '...yyy...', '..yyyyy..', '..ywwww..', '..ywkwk..', '..wwwww..', '...www...', '..ggwgy..', '.gggwgyy.', '.gwgggwy.', '.ggwwwyy.', 'gggggyyyy'],
};

const BODY = [
  '....jh...',
  '...hhh...',
  '..hHhhh..',
  '..hHsss..',
  '..hhshs..',
  'g.hhssS..',
  '.ghwrwR..',
  '..QrrwRR.',
  '..rrrRRs.',
  '..hgggg..',
  '..rrrRR..',
];
const STAND = [...BODY, '..rrrRR..', '.rrrrRRR.', '...k..k..'];
const STEP = [...BODY, '..rrrRRR.', '.rrrrRRR.', '..k....k.'];
const PASS = [...BODY, '..rrrRR..', '..rrrRR..', '...kk....'];

const SIT = [
  '.........',
  '.........',
  '.........',
  '...jh....',
  '..hhh....',
  '.hHhhh...',
  '.hHsss...',
  '.hhsSs...',
  '.hhssS...',
  '.hwrwRR..',
  '.rrwrRR..',
  '.rrssRR..',
  'rrrssRRR.',
  '.RrrrRRR.',
];

const GUARD = [
  '....jh...',
  '...hhh..Q',
  '..hHhhh.Q',
  '..hHsss.Q',
  '..hhshs.Q',
  '..hhssS.Q',
  '..hwrwR.Q',
  '..rrrwRRQ',
  '..rrrRRsg',
  '..hgggg..',
  '..rrrRR..',
  '..rrrRR..',
  '.rrrrRRR.',
  '..k...k..',
];
const RAISE = [
  '....jh..Q',
  '...hhh..Q',
  '..hHhhhQ.',
  '..hHsssg.',
  '..hhshss.',
  '..hhssSR.',
  '..hwrwRR.',
  '..rrrwR..',
  '..rrrRR..',
  '..hgggg..',
  '..rrrRR..',
  '..rrrRRR.',
  '.rrrrRRR.',
  '..k....k.',
];
const CUT = [
  '....jh...',
  '...hhh...',
  '..hHhhh..',
  '..hHsss..',
  '..hhshs..',
  '..hhssS..',
  '..hwrwR..',
  '..rrrwRRs',
  '..rrrRR.g',
  '..hgggg.Q',
  '..rrrRR..',
  '..rrrRRR.',
  '.rrrrRRR.',
  '.k.....k.',
];

/** Kiếm tu áo lam: tóc dài búi trâm ngọc, đai vàng, kiếm đeo sau lưng. */
export const SWORDSMAN: CharacterSprite = {
  colors: {
    h: '241d2e', H: '463a58', // tóc, mắt
    j: '74d3b0', // trâm ngọc
    s: 'f3c9a0', S: 'd39c74', // da
    w: 'f3ecd6', // cổ áo
    r: '5f7fd6', R: '3a4f9e', // áo lam
    g: 'e0b04c', Q: '8d93a3', // đai và chuôi kiếm, lưỡi kiếm
    k: '231d2b', // giày
  },
  footX: 4,
  idle: STAND,
  walk: [STEP, STAND, PASS, STAND],
  sit: SIT,
  guard: GUARD,
  strike: [RAISE, CUT],
};

const ELDER_BODY = [
  '.........',
  '...www...',
  '..wwwww..',
  '..wwsss..',
  '..wwshs..',
  '..wsssS.c',
  '..bwwwB.c',
  '.bbbwwBsc',
  '.bbbwBB.c',
  '.bbggg..c',
  '.bbbBB..c',
  '.bbbBB..c',
  '.bbbBBB.c',
  '..k..k..c',
];

/** Ông lão trong làng: tóc râu bạc, áo nâu, chống gậy. Chỉ đứng yên nên mọi dáng như nhau. */
export const ELDER_SPRITE: CharacterSprite = {
  colors: { w: 'e8e4dc', s: 'e0b48c', S: 'b98a63', h: '241d2e', b: '8a6a4a', B: '5f4630', g: 'c9b27a', c: '4b3122', k: '231d2b' },
  footX: 4,
  idle: ELDER_BODY,
  walk: [ELDER_BODY],
  sit: ELDER_BODY,
  guard: ELDER_BODY,
  strike: [ELDER_BODY],
};

const APOTHECARY_BODY = [
  '...hh....',
  '..hhhh...',
  '..hhsss..',
  '..hhshs..',
  '..hhssS..',
  '..hgwgG..',
  '.ggggGGG.',
  '.ggwwwGs.',
  '.sgwwwGG.',
  '..gwwwG..',
  '..gwwwG..',
  '..ggGGG..',
  '.gggGGGG.',
  '..k...k..',
];
const SMITH_BODY = [
  '.........',
  '...rrr...',
  '..rrrrr..',
  '..hssss..',
  '..hsshs..',
  '..hbbbS..',
  '.sswwwSSm',
  '.saaaaAsm',
  '.saaaaA.c',
  '.saaaaA.c',
  '..aaaaA.c',
  '..aaaaA..',
  '..ppp.P..',
  '..kk..kk.',
];
/** Người chỉ đứng yên: mọi dáng như nhau. */
const standing = (rows: string[], colors: Record<string, string>): CharacterSprite => ({ colors, footX: 4, idle: rows, walk: [rows], sit: rows, guard: rows, strike: [rows] });

/** Bà chủ dược phường: tóc búi, áo xanh lá, tạp dề trắng. */
export const APOTHECARY_SPRITE = standing(APOTHECARY_BODY, { h: '3a2a2a', s: 'f3c9a0', S: 'd39c74', g: '6aa35a', G: '43763f', w: 'f3ecd6', k: '231d2b' });
/** Ông chủ khí phường: khăn đỏ, râu rậm, tạp dề da, cầm búa. */
export const SMITH_SPRITE = standing(SMITH_BODY, { r: 'c9513d', h: '241d2e', s: 'd9a273', S: 'b07c50', b: '3a2a2a', w: 'ead9b2', a: '8a5a34', A: '5f3c22', p: '5d6a78', P: '454f5a', k: '231d2b', m: '8d93a3', c: '4b3122' });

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

/** Màu áo chọn lúc tạo nhân vật: màu sáng và màu tối. */
export interface Robe {
  id: string;
  name: string;
  light: string;
  dark: string;
}
export const ROBES: Robe[] = [
  { id: 'blue', name: 'Lam', light: SWORDSMAN.colors.r, dark: SWORDSMAN.colors.R },
  { id: 'green', name: 'Lục', light: '4fa06a', dark: '2f6b48' },
  { id: 'red', name: 'Đỏ', light: 'c9513d', dark: '8c3230' },
  { id: 'purple', name: 'Tím', light: '9468c8', dark: '613f94' },
  { id: 'white', name: 'Trắng', light: 'dfe3ea', dark: 'a3acbd' },
  { id: 'black', name: 'Đen', light: '4d4f5e', dark: '2f303c' },
];
export const robeById = (id: string): Robe => ROBES.find((r) => r.id === id) ?? ROBES[0];

/** Người chơi trong màu áo đã chọn. */
export const swordsman = ({ light, dark }: Robe): CharacterSprite => ({ ...SWORDSMAN, colors: { ...SWORDSMAN.colors, r: light, R: dark } });
