/** Hình linh thảo. Một ký tự là một pixel, `.` là trong suốt. */
import type { HerbId } from '../sim/items.ts';

export const HERB_SPRITES: Record<HerbId, { colors: Record<string, string>; rows: string[] }> = {
  'blood-herb': {
    colors: { r: 'e0523f', d: '9c2f2a', g: '3f7d3a', l: '9fd06a' },
    rows: [
      '...r...',
      '..rrd..',
      'r..d..r',
      'dr.g.rd',
      '.g.g.g.',
      'lgggggl',
      '.lg.gl.',
      '...g...',
    ],
  },
  'qi-flower': {
    colors: { a: '8cf2e0', w: 'ffffff', y: 'ffd25e', b: '3aa6a0', g: '2f8f6a' },
    rows: [
      '..a.a..',
      '.awawa.',
      'aawywaa',
      '.bawab.',
      '..bgb..',
      'g..g..g',
      '.ggggg.',
      '...g...',
    ],
  },
  'night-flower': {
    colors: { p: 'c79bff', d: '7a4fc0', w: 'fff3c4', g: '4a5f8a' },
    rows: [
      '.pp.pp.',
      'pppwppp',
      '.pwwwp.',
      '.ddwdd.',
      '..dgd..',
      '.g.g...',
      '..ggg..',
      '...g...',
    ],
  },
  'ice-lotus': {
    colors: { w: 'ffffff', a: 'a9dcff', b: '4f8fd6', y: 'ffd25e', g: '2f6f8a' },
    rows: [
      '....b....',
      '..b.w.b..',
      '.bwbwbwb.',
      '.bwwyywb.',
      'bwbwywbwb',
      'bawwwwwab',
      '.baaaaab.',
      '..ggggg..',
    ],
  },
};
