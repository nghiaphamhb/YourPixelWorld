/** Hình pháp bảo nằm ngang dưới chân người cưỡi, mũi quay sang phải; quay trái thì lật ngang. Món Kim Đan không ai cưỡi nên hình ở đây chỉ để hiện trong túi, lúc ra đòn thì vẽ ở `relicArt.ts`. */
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
  'mountain-seal': {
    colors: { a: 'b9b6c4', b: '716c80', c: '4a4458', g: 'e0b04c', r: 'c9382a', w: 'ffffff', j: '5fa08a', k: '2f6a62' },
    deck: 15,
    rows: [
      '.......w........',
      '......wwj.......',
      '.....wjjk.w.....',
      '...j.jjjkkjk....',
      '..jjjjjjkkkkk...',
      '.aaaaaaaaaaaaaa.',
      'aaaaaaaaaaaaaaab',
      'gggggggggggggggg',
      'abbbbbbrrbbbbbcc',
      'abbrrbbrrbbrrbcc',
      'abbrrbbrrbbrrbcc',
      'abbrrbbrrbbrrbcc',
      'abbrrrrrrrrrrbcc',
      'abbbbbbbbbbbbbcc',
      'gggggggggggggggg',
      '.cccccccccccccc.',
    ],
  },
  'thunder-flags': {
    colors: { p: '8f86f2', q: '5548c0', g: 'ffd25e', k: '6e4a30', w: 'fff6c8' },
    deck: 15,
    rows: [
      '..g.............',
      '.kggg...........',
      '.kkpgggg........',
      '.kkpppppggg.....',
      '.kkpppwpppqggg..',
      '.kkppwwppqqqqqgg',
      '.kkpwwwwpqqqgg..',
      '.kkppwwqqqgg....',
      '.kkppwqqgg......',
      '.kkpqqgg........',
      '.kkggg..........',
      '.kk.............',
      '.kk.............',
      '.kk.............',
      '.kk.............',
      '..k.............',
    ],
  },
  'bronze-bell': {
    colors: { a: 'b8f0d4', b: '6fc4a4', c: '3f957e', d: '256458', g: 'e0b04c', y: 'ffe08a' },
    deck: 15,
    rows: [
      '......gggg......',
      '......g..g......',
      '.....bbbccd.....',
      '....babbcccd....',
      '...bbabbcccdd...',
      '...yyyggggggg...',
      '...babbcccddd...',
      '...bybgcgcgdd...',
      '...babbcccddd...',
      '...bybgcgcgdd...',
      '...yyyggggggg...',
      '...babbcccddd...',
      '..bbabbcccdddd..',
      '..yyyyggggggggg.',
      '.bbbabbccccdddd.',
      '.......gg.......',
    ],
  },
};
