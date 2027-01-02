/** Hình yêu thú, quay sang phải; game tự lật. Nét vẽ ở `beasts/`, ở đây đổi thành hàng ký tự và nhớ lại. */
import { CHIEF, type SpeciesId } from '../sim/species.ts';
import { hex, mix, NONE, type Drawing, type Pose } from './beasts/brush.ts';
import type { BossId } from '../sim/bosses.ts';
import { apeKing } from './beasts/ape.ts';
import { cultPillar, pillar, sectPillar, stoneKing } from './beasts/golem.ts';
import { wolfKing } from './beasts/bosses.ts';
import { bat, crab, eagle, mound, scorpion, snake, spider, wyrm } from './beasts/crawlers.ts';
import { toadKing } from './beasts/toad.ts';
import { voidBeast } from './beasts/void.ts';
import { beastEmperor, pearl } from './beasts/emperor.ts';
import { PET_SIZES, type PetKind } from '../sim/pet.ts';
import type { PillarKind } from '../sim/pillar.ts';
import { bear, boar, fiend, fox, leopard, wolf } from './beasts/furred.ts';

export interface BeastSprite {
  /** Đầy dần khi có thêm dáng được vẽ. */
  colors: Record<string, string>;
  /** Cột nằm giữa thân, đặt vào đúng chỗ đứng. */
  footX: number;
  /** Dáng nào cần tới mới vẽ, vẽ một lần rồi nhớ. */
  rows(pose: Pose): string[];
}

const DRAWINGS: Record<SpeciesId, Drawing> = { wolf, snake, bear, fiend, wyrm, boar, spider, crab, bat, scorpion, eagle, fox, leopard };

const BOSS_DRAWINGS: Record<BossId, Drawing> = { 'wolf-king': wolfKing, 'toad-king': toadKing, 'ape-king': apeKing, 'stone-king': stoneKing, 'void-beast': voidBeast, 'beast-emperor': beastEmperor };

/** Con đầu đàn ngả sang màu riêng: màu, độ đậm. */
const CHIEF_TINTS: Record<SpeciesId, [string, number]> = {
  wolf: ['3a4a86', 0.7], snake: ['b8402a', 0.75], bear: ['5a4a6a', 0.75], fiend: ['5a2ab0', 0.7], wyrm: ['8a3ac0', 0.65],
  boar: ['b8402a', 0.7], spider: ['c0304a', 0.75], crab: ['d8a02a', 0.7], bat: ['6a4ad0', 0.75], scorpion: ['3a6a86', 0.8],
  eagle: ['e0b04c', 0.6], fox: ['f08aa8', 0.6], leopard: ['e0a02a', 0.75],
};

const light = (c: number) => 0.3 * ((c >> 16) & 255) + 0.6 * ((c >> 8) & 255) + 0.1 * (c & 255);
/** Nhuộm mà giữ nguyên độ sáng tối, để hình không bị bệt; màu tối hơn bản gốc một chút cho dữ. */
function dye(color: number, [tint, strength]: [string, number]): number {
  const base = hex(tint);
  const share = (light(color) * 0.9) / light(base);
  const dyed = share > 1 ? mix(base, 0xffffff, Math.min(1, (share - 1) / 1.2)) : mix(0, base, share);
  return mix(color, dyed, strength);
}

/** Ký tự cho màu thứ n; bỏ qua dấu chấm vì đó là trong suốt. */
const LETTER_BASE = 0x100;

function spriteOf(drawing: Drawing, scale = 1, tint?: [string, number]): BeastSprite {
  const letters = new Map<number, string>();
  const colors: Record<string, string> = {};
  const drawn = new Map<Pose, string[]>();
  const letterOf = (color: number) => {
    let letter = letters.get(color);
    if (!letter) {
      letter = String.fromCharCode(LETTER_BASE + letters.size);
      letters.set(color, letter);
      const shown = tint ? dye(color, tint) : color;
      colors[letter] = shown.toString(16).padStart(6, '0');
    }
    return letter;
  };
  return {
    colors,
    footX: Math.round((drawing.footX + 0.5) * scale - 0.5),
    rows(pose) {
      let rows = drawn.get(pose);
      if (!rows) {
        const { width, height, pixels } = drawing.draw(pose, scale);
        rows = Array.from({ length: height }, (_, j) => Array.from(pixels.subarray(j * width, (j + 1) * width), (c) => (c === NONE ? '.' : letterOf(c))).join(''));
        drawn.set(pose, rows);
      }
      return rows;
    },
  };
}

const cache = new Map<string, BeastSprite>();
const remember = (key: string, make: () => BeastSprite) => {
  const known = cache.get(key) ?? make();
  cache.set(key, known);
  return known;
};

export const beastSprite = (id: SpeciesId, chief = false): BeastSprite =>
  remember(`${id}|${chief}`, () => (chief ? spriteOf(DRAWINGS[id], CHIEF.size, CHIEF_TINTS[id]) : spriteOf(DRAWINGS[id])));

/** Linh thú nhuộm màu khác con hoang cho dễ nhận ra. */
const PET_TINTS: Record<PetKind, [string, number]> = { wolf: ['4a90c0', 0.65], eagle: ['d8643a', 0.6], fox: ['c8d8f0', 0.85], bear: ['3a3a52', 0.75] };

/** Linh thú ở một bậc: vẽ nhỏ hơn con hoang, lớn dần theo bậc. */
export const petSprite = (kind: PetKind, level: number): BeastSprite => remember(`pet|${kind}|${level}`, () => spriteOf(DRAWINGS[kind], PET_SIZES[level - 1], PET_TINTS[kind]));

export const bossSprite = (id: BossId): BeastSprite => remember(`boss|${id}`, () => spriteOf(BOSS_DRAWINGS[id]));

/** Trụ trận của Thạch Khôi, yêu đan của Yêu Hoàng, trụ của hai phe trong đại chiến tông môn. */
export const pillarSprite = (kind: PillarKind): BeastSprite => remember(kind, () => spriteOf({ pillar, pearl, 'sect-pillar': sectPillar, 'cult-pillar': cultPillar }[kind]));

/** Đụn cát thay cho con vật đang chui dưới đất. */
export const moundSprite = (): BeastSprite => remember('mound', () => spriteOf(mound));
