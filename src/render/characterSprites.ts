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
}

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
};
