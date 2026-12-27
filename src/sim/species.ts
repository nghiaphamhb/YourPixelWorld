/** Các loài yêu thú: nơi sống, sức mạnh, cách đánh và chiến lợi phẩm. Khoảng cách tính bằng pixel thế giới. */
import type { ItemId } from './items.ts';

export type SpeciesId = 'wolf' | 'snake' | 'bear' | 'fiend' | 'wyrm';

export interface Species {
  id: SpeciesId;
  name: string;
  /** Mã các vùng đất nó làm tổ, và cách gọi cho người chơi. */
  habitats: string[];
  home: string;
  health: number;
  damage: number;
  /** Số giây trúng độc sau khi bị cắn. */
  venom?: number;
  /** Đánh được cả người đang bay, nếu người đó vừa ra đòn. */
  sky?: boolean;
  /** Phun hàn khí thay vì ma hoả; chỉ để vẽ. */
  frost?: boolean;
  /** Tổ hiếm: chỉ chừng này phần số tổ rơi vào loài này là có thật. */
  rarity?: number;
  /** Pixel mỗi giây; người đi bộ là 60. */
  speed: number;
  /** Thấy người trong chừng này. */
  sight: number;
  reach: number;
  /** Số giây báo trước khi ra đòn, và nghỉ sau đòn. */
  windup: number;
  rest: number;
  /** Nửa bề ngang thân và chiều cao, để tính trúng đòn và đặt thanh máu. */
  girth: number;
  height: number;
  /** Yếu quá thì bỏ chạy. */
  timid: boolean;
  /** Khả năng đi thành đôi. */
  pairs: number;
  loot: { item: ItemId; chance: number }[];
  /** Mẹo đối phó cho người chơi. */
  tip: string;
}

export const SPECIES: Species[] = [
  {
    id: 'wolf', name: 'Sói rừng', habitats: ['forest', 'jungle', 'hill', 'spirit-land', 'savanna'], home: 'rừng, đồi, thảo nguyên và linh địa',
    health: 40, damage: 10, speed: 72, sight: 110, reach: 20, windup: 0.5, rest: 1.1, girth: 5, height: 9, timid: true, pairs: 0.35,
    loot: [{ item: 'core-low', chance: 0.35 }, { item: 'pelt', chance: 1 }],
    tip: 'Chạy nhanh hơn người, hay đi đôi. Đừng bỏ chạy, hãy đỡ hoặc nhảy né rồi đánh trả.',
  },
  {
    id: 'snake', name: 'Rắn độc', habitats: ['swamp', 'jungle'], home: 'đầm lầy và rừng nhiệt đới',
    health: 26, damage: 7, venom: 6, speed: 38, sight: 70, reach: 20, windup: 0.6, rest: 1.4, girth: 5, height: 6, timid: false, pairs: 0,
    loot: [{ item: 'core-low', chance: 0.6 }],
    tip: 'Bò chậm nhưng cắn là trúng độc. Đỡ được thì không bị độc, hoặc cứ đi vòng xa ra.',
  },
  {
    id: 'bear', name: 'Gấu núi', habitats: ['mountain', 'hill', 'high-mountain', 'tundra', 'spirit-land'], home: 'núi đá, đồi, đài nguyên và linh địa',
    health: 150, damage: 30, speed: 50, sight: 90, reach: 27, windup: 0.9, rest: 1.6, girth: 9, height: 13, timid: false, pairs: 0,
    loot: [{ item: 'core-high', chance: 1 }, { item: 'pelt', chance: 1 }],
    tip: 'Ra đòn chậm nhưng rất nặng. Dưới tầng 4 thì nên tránh: nó chậm hơn người, cứ bỏ đi là thoát.',
  },
  {
    // Chỉ ở những vùng đất chưa loài nào làm tổ, nên không xê dịch tổ cũ.
    id: 'fiend', name: 'Ma Viêm Thú', habitats: ['demon-land'], home: 'ma thổ quanh Ma Uyên',
    health: 600, damage: 75, sky: true, speed: 56, sight: 130, reach: 52, windup: 1, rest: 1.5, girth: 11, height: 17, timid: false, pairs: 0,
    loot: [{ item: 'core-top', chance: 1 }, { item: 'demon-horn', chance: 1 }],
    tip: 'Phun ma hoả từ xa, với tới cả người đang bay mà ra đòn. Chưa tới Trúc Cơ thì đừng lại gần. Nhảy hoặc đỡ khi vòng đỏ khép lại, rồi áp sát mà chém.',
  },
  {
    // Băng tuyết cũng chưa loài nào làm tổ. Không cho ở đỉnh tuyết: có một đỉnh nằm ngay cạnh làng khởi đầu.
    id: 'wyrm', name: 'Băng Giao', habitats: ['ice'], home: 'vùng băng tuyết phía bắc', rarity: 0.4,
    health: 1300, damage: 105, venom: 3, sky: true, frost: true, speed: 62, sight: 140, reach: 62, windup: 0.9, rest: 1.4, girth: 13, height: 20, timid: false, pairs: 0,
    loot: [{ item: 'core-prime', chance: 1 }, { item: 'ice-lotus', chance: 0.5 }],
    tip: 'Phun hàn khí rất xa, trúng là nhiễm hàn độc, đang bay mà ra đòn cũng bị với tới. Chưa kết Kim Đan thì tránh thật xa. Đỡ hoặc nhảy lúc vòng đỏ khép lại.',
  },
];

export function rollLoot(species: Species, random: () => number): ItemId[] {
  return species.loot.filter((l) => random() < l.chance).map((l) => l.item);
}
