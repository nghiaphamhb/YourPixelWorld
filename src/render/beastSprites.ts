/** Hình yêu thú, vẽ quay sang phải; game tự lật. Một ký tự là một pixel, `.` là trong suốt. */
import type { SpeciesId } from '../sim/species.ts';

export interface BeastSprite {
  colors: Record<string, string>;
  /** Hai khung bước chân; đứng yên dùng khung đầu. */
  walk: string[][];
  /** Lúc sắp ra đòn. */
  strike: string[];
}

export const BEAST_SPRITES: Record<SpeciesId, BeastSprite> = {
  wolf: {
    colors: { a: '8d93a3', b: '5b6070', c: 'c3cedb', e: 'ffcf6b', k: '241d2e', r: 'c9513d' },
    walk: [
      [
        '..........a.a..',
        '..........aaa..',
        'b........aaeaa.',
        'bb.aaaaaaaaaack',
        '.baaaaaaaaaccc.',
        '..aaaaaaaaac...',
        '..abbbbbbab....',
        '..a.b...a.b....',
        '..b.b...b.b....',
      ],
      [
        '..........a.a..',
        '..........aaa..',
        '.........aaeaa.',
        'bb.aaaaaaaaaack',
        'bbaaaaaaaaaccc.',
        '..aaaaaaaaac...',
        '..abbbbbbab....',
        '.a...b.a...b...',
        '.b...b.b...b...',
      ],
    ],
    strike: [
      '...............',
      'b.........a.a..',
      'bb........aaaa.',
      '.b.aaaaaaaaeaak',
      '..aaaaaaaaaarr.',
      '..aaaaaaaaaccc.',
      '.aabbbbbbaaa...',
      '.a.b.....a.b...',
      'b.b......b..b..',
    ],
  },
  snake: {
    colors: { a: '7fae4a', b: '4c6e2c', e: 'ffcf6b', r: 'c9513d', y: 'd9d07a' },
    walk: [
      [
        '.........aaa..',
        '........aaeaa.',
        '..aa....aayy.r',
        '.abba..aay....',
        'ab..baaay.....',
        'b....bbb......',
      ],
      [
        '.........aaa..',
        '........aaeaa.',
        '........aayy..',
        '..aaa..aay....',
        '.abbbaaay.....',
        'ab...bbb......',
      ],
    ],
    strike: [
      '......aaaa....',
      '.....aaaeaa...',
      '.....aay.rr.r.',
      '..aa..aayy....',
      '.abbaaaay.....',
      'ab..bbbb......',
    ],
  },
  bear: {
    colors: { a: '7a5236', b: '4b3122', c: 'b98a63', e: 'ffcf6b', k: '241d2e', r: 'c9513d', w: 'f3ecd6' },
    walk: [
      [
        '.............aa.aa..',
        '....aaaaaa...aaaaa..',
        '..aaaaaaaaaaaaaaeaa.',
        '.aaaaaaaaaaaaaaaaack',
        '.aaaaaaaaaaaaaaaaccc',
        'aaaaaaaaaaaaaaaaaa..',
        'aaaaaaaaaaaaaaaab...',
        'abaaaaaaaaaaaaab....',
        '.bbaaaaaaaaaaabb....',
        '.aabbbbbbbbbbaab....',
        '.aab.aab..aab.aab...',
        '.aab.aab..aab.aab...',
        '.bbb.bbb..bbb.bbb...',
      ],
      [
        '.............aa.aa..',
        '....aaaaaa...aaaaa..',
        '..aaaaaaaaaaaaaaeaa.',
        '.aaaaaaaaaaaaaaaaack',
        '.aaaaaaaaaaaaaaaaccc',
        'aaaaaaaaaaaaaaaaaa..',
        'aaaaaaaaaaaaaaaab...',
        'abaaaaaaaaaaaaab....',
        '.bbaaaaaaaaaaabb....',
        '.aabbbbbbbbbbaab....',
        'aab...aabaab...aab..',
        'aab...aabaab...aab..',
        'bbb...bbbbbb...bbb..',
      ],
    ],
    strike: [
      '..........aa.aa.....',
      '..........aaaaa..w..',
      '.........aaaaeaa.aa.',
      '........aaaaaaackaa.',
      '.......aaaaaaarrcaa.',
      '......aaaaaaaacaaab.',
      '.....aaaaaaaaaaaab..',
      '....aaaaaaaaaabb....',
      '...aaaaaaaaaab......',
      '..aaaaaaaaaab.......',
      '..aaabbaaab.........',
      '..aab..aaab.........',
      '..bbb..bbbb.........',
    ],
  },
};
