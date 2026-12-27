/** Hình pháp bảo nằm ngang dưới chân người cưỡi, mũi quay sang phải; quay trái thì lật ngang. */
import type { TreasureId } from '../sim/items.ts';

export interface TreasureSprite {
  colors: Record<string, string>;
  rows: string[];
  /** Hàng mà bàn chân hay người ngồi chạm vào. */
  deck: number;
}

export const TREASURE_SPRITES: Record<TreasureId, TreasureSprite> = {
  'flying-sword': {
    colors: { a: 'e8eef5', b: '8d93a3', g: 'e0b04c', k: '4b3122', w: 'ffffff', j: '74d3b0' },
    deck: 1,
    rows: [
      '....g.................',
      '....gaaaaaaaaaaaaaaa..',
      'jkkkgwwwwwwwwwwwwwwwww',
      '....gbbbbbbbbbbbbbbb..',
      '....g.................',
    ],
  },
  'wind-fan': {
    colors: { w: 'f3ecd6', a: '74d3b0', b: '2f8f6a', k: '4b3122', g: 'ffd25e' },
    deck: 2,
    rows: [
      '......wwwwwwww......',
      '...wwwaawaawaawww...',
      '.wwaaawaawaawaaaww..',
      'wwbaaawaawaawaaabww.',
      '..wwbbawabbawabbww..',
      '....wwbbwbbwbbww....',
      '.......kkkkkk.......',
      '.........gg.........',
    ],
  },
  'cloud-gourd': {
    colors: { y: 'e0a04c', Y: 'a86a2e', w: 'ffe9b0', r: 'c9513d', k: '4b3122' },
    deck: 2,
    rows: [
      '...yyyyyy.............',
      '..ywwyyyyy...yyyy.....',
      '.ywwyyyyyyy.ywwyyy....',
      '.ywyyyyyyyyyyyyyyyk...',
      '.yyyyyyyyrryyyyyyykk..',
      '.YyyyyyyyrryyyyyyYk...',
      '.YYyyyyyYYY.YyyyYY....',
      '..YYYYYYYY...YYYY.....',
      '...YYYYYY.............',
    ],
  },
};
