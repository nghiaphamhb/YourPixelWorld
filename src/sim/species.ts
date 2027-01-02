/** Các loài yêu thú: nơi sống, sức mạnh, cách đánh và chiến lợi phẩm. Khoảng cách tính bằng pixel thế giới. */
import { soulId, type ElementId, type SoulGrade } from './beastSouls.ts';
import type { ItemId } from './items.ts';

export type SpeciesId = 'wolf' | 'snake' | 'bear' | 'fiend' | 'wyrm' | 'boar' | 'spider' | 'crab' | 'bat' | 'scorpion' | 'eagle' | 'fox' | 'leopard';

/**
 * Cách đánh riêng, xử lý trong `beast.ts`. Không có thì chỉ biết lại gần rồi ra đòn.
 *   charge   húc thẳng một đường; không trúng ai thì choáng
 *   web      từ xa phun tơ trói chân rồi mới lại cắn
 *   shell    mai cứng, chỉ hở lúc nghỉ sau đòn hoặc đang choáng
 *   swarm    lượn quanh, thay nhau lao vào; cắn được thì hồi máu
 *   burrow   chui xuống đất, trồi lên chỗ có vòng báo
 *   dive     lượn trên cao rồi bổ xuống chỗ có vòng báo, xong đậu lại một lúc
 *   mirage   tạo ảo ảnh; sóng thần thức hay đòn đánh trúng thì ảo ảnh tan
 *   flash    chớp ra sau lưng, đánh hai nhát liền
 */
export type Manner =
  | { kind: 'charge'; length: number; daze: number }
  | { kind: 'web'; range: number; hold: number; every: number }
  | { kind: 'shell'; share: number }
  | { kind: 'swarm'; drain: number }
  | { kind: 'burrow'; radius: number; every: number }
  | { kind: 'dive'; radius: number; perch: number }
  | { kind: 'mirage'; images: number; every: number }
  | { kind: 'flash'; range: number; every: number };

export interface Species {
  id: SpeciesId;
  name: string;
  /** Biệt danh của một con có treo thưởng, đứng sau tên loài; con đó không gọi là đầu đàn. */
  epithet?: string;
  /** Bậc tu vi mà người biết đỡ đánh với nó là vừa sức, theo `npm run balance`. Để thần thức cho biết nó mạnh hay yếu. */
  stage: string;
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
  manner?: Manner;
  /** Tổ hiếm: chỉ chừng này phần số tổ rơi vào loài này là có thật. */
  rarity?: number;
  /** Lượt đặt tổ: loài ở lượt 2 có tổ riêng, không giành chỗ với loài lượt 1 nên không xê dịch tổ cũ. */
  wave?: 2;
  /** Chỉ làm tổ cách làng khởi đầu từ chừng này trở ra. */
  remote?: number;
  /** Mỗi tổ có cả đàn: ít nhất và nhiều nhất mấy con. */
  flock?: [number, number];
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
  /** Hệ ngũ hành và thú hồn nó rơi: cấp mấy, dễ rơi tới đâu. Con đầu đàn thì chắc chắn rơi. Không có là loài vô hệ. */
  soul?: { element: ElementId; grade: SoulGrade; chance: number };
  loot: { item: ItemId; chance: number }[];
  /** Con đầu đàn chắc chắn rơi mọi thứ ở trên, thêm món này. */
  prize: ItemId;
  /** Mẹo đối phó cho người chơi. */
  tip: string;
}

export const SPECIES: Species[] = [
  {
    id: 'wolf', stage: 'luyen-khi-1', name: 'Sói rừng', habitats: ['forest', 'jungle', 'hill', 'spirit-land', 'savanna'], home: 'rừng, đồi, thảo nguyên và linh địa',
    health: 40, damage: 10, speed: 72, sight: 110, reach: 28, windup: 0.5, rest: 1.1, girth: 9, height: 22, timid: true, pairs: 0.35,
    loot: [{ item: 'core-low', chance: 0.35 }, { item: 'pelt', chance: 1 }],
    prize: 'core-high',
    tip: 'Chạy nhanh hơn người, hay đi đôi. Đừng bỏ chạy, hãy đỡ hoặc nhảy né rồi đánh trả.',
  },
  {
    id: 'snake', stage: 'luyen-khi-1', name: 'Rắn độc', habitats: ['swamp', 'jungle'], home: 'đầm lầy và rừng nhiệt đới',
    health: 26, damage: 7, venom: 6, speed: 38, sight: 70, reach: 26, windup: 0.6, rest: 1.4, girth: 9, height: 18, timid: false, pairs: 0,
    soul: { element: 'moc', grade: 1, chance: 0.35 },
    loot: [{ item: 'core-low', chance: 0.6 }],
    prize: 'core-high',
    tip: 'Bò chậm nhưng cắn là trúng độc. Đỡ được thì không bị độc, hoặc cứ đi vòng xa ra.',
  },
  {
    id: 'bear', stage: 'luyen-khi-3', name: 'Gấu núi', habitats: ['mountain', 'hill', 'high-mountain', 'tundra', 'spirit-land'], home: 'núi đá, đồi, đài nguyên và linh địa',
    health: 150, damage: 30, speed: 50, sight: 90, reach: 40, windup: 0.9, rest: 1.6, girth: 14, height: 28, timid: false, pairs: 0,
    soul: { element: 'tho', grade: 1, chance: 0.4 },
    loot: [{ item: 'core-high', chance: 1 }, { item: 'pelt', chance: 1 }],
    prize: 'core-top',
    tip: 'Ra đòn chậm nhưng rất nặng. Dưới tầng 4 thì nên tránh: nó chậm hơn người, cứ bỏ đi là thoát.',
  },
  {
    // Chỉ ở những vùng đất chưa loài nào làm tổ, nên không xê dịch tổ cũ.
    id: 'fiend', stage: 'truc-co-1', name: 'Ma Viêm Thú', habitats: ['demon-land'], home: 'ma thổ quanh Ma Uyên',
    health: 600, damage: 75, sky: true, speed: 56, sight: 130, reach: 64, windup: 1, rest: 1.5, girth: 18, height: 40, timid: false, pairs: 0,
    soul: { element: 'hoa', grade: 2, chance: 0.5 },
    loot: [{ item: 'core-top', chance: 1 }, { item: 'demon-horn', chance: 1 }],
    prize: 'core-top',
    tip: 'Phun ma hoả từ xa, với tới cả người đang bay mà ra đòn. Chưa tới Trúc Cơ thì đừng lại gần. Nhảy hoặc đỡ khi vòng đỏ khép lại, rồi áp sát mà chém.',
  },
  {
    // Băng tuyết cũng chưa loài nào làm tổ. Không cho ở đỉnh tuyết: có một đỉnh nằm ngay cạnh làng khởi đầu.
    id: 'wyrm', stage: 'kim-dan-7', name: 'Băng Giao', habitats: ['ice'], home: 'vùng băng tuyết phía bắc', rarity: 0.4,
    health: 1300, damage: 105, venom: 3, sky: true, frost: true, speed: 62, sight: 140, reach: 76, windup: 0.9, rest: 1.4, girth: 20, height: 50, timid: false, pairs: 0,
    soul: { element: 'thuy', grade: 2, chance: 0.8 },
    loot: [{ item: 'core-prime', chance: 1 }, { item: 'ice-lotus', chance: 0.5 }],
    prize: 'core-prime',
    tip: 'Phun hàn khí rất xa, trúng là nhiễm hàn độc, đang bay mà ra đòn cũng bị với tới. Chưa kết Kim Đan thì tránh thật xa. Đỡ hoặc nhảy lúc vòng đỏ khép lại.',
  },
  {
    id: 'boar', stage: 'luyen-khi-1', name: 'Thiết Nha Trư', habitats: ['grassland', 'forest', 'hill'], home: 'đồng cỏ, bìa rừng và đồi', wave: 2, rarity: 0.5,
    manner: { kind: 'charge', length: 170, daze: 1.8 },
    health: 60, damage: 15, speed: 52, sight: 105, reach: 120, windup: 0.8, rest: 1.2, girth: 12, height: 22, timid: false, pairs: 0,
    soul: { element: 'kim', grade: 1, chance: 0.35 },
    loot: [{ item: 'core-low', chance: 0.6 }, { item: 'pelt', chance: 1 }],
    prize: 'core-high',
    tip: 'Cúi đầu xuống là sắp húc theo đường đỏ trên đất. Bước sang bên hoặc nhảy, nó húc hụt thì choáng, lúc đó hãy chém.',
  },
  {
    id: 'spider', stage: 'luyen-khi-2', name: 'Độc Chu', habitats: ['forest', 'jungle'], home: 'rừng rậm xa làng', wave: 2, rarity: 0.65, remote: 1600,
    manner: { kind: 'web', range: 120, hold: 2.2, every: 7 },
    health: 105, damage: 17, venom: 5, speed: 66, sight: 125, reach: 32, windup: 0.6, rest: 1.3, girth: 13, height: 24, timid: false, pairs: 0.2,
    soul: { element: 'moc', grade: 1, chance: 0.35 },
    loot: [{ item: 'core-low', chance: 1 }, { item: 'night-flower', chance: 0.3 }],
    prize: 'core-high',
    tip: 'Phun tơ từ xa, dính là không bước đi được một lúc. Nhảy hoặc đỡ thì không dính. Lỡ bị trói thì vẫn giơ tay đỡ được cú cắn.',
  },
  {
    id: 'crab', stage: 'luyen-khi-3', name: 'Thiết Giáp Giải', habitats: ['beach'], home: 'bãi biển', wave: 2, rarity: 0.6,
    manner: { kind: 'shell', share: 0.2 },
    health: 170, damage: 34, speed: 40, sight: 85, reach: 36, windup: 0.9, rest: 2.3, girth: 15, height: 22, timid: false, pairs: 0.2,
    soul: { element: 'thuy', grade: 1, chance: 0.35 },
    loot: [{ item: 'core-high', chance: 0.8 }],
    prize: 'core-top',
    tip: 'Mai rất cứng, chém vào gần như không ăn thua. Đợi nó giáng càng xuống đất: càng còn cắm ở đó thì mai hở.',
  },
  {
    id: 'bat', stage: 'luyen-khi-5', name: 'Huyết Bức', habitats: ['blood-forest'], home: 'huyết lâm quanh cấm địa', wave: 2, flock: [4, 5],
    manner: { kind: 'swarm', drain: 0.8 },
    health: 52, damage: 14, speed: 96, sight: 140, reach: 25, windup: 0.5, rest: 2.6, girth: 9, height: 32, timid: false, pairs: 0,
    soul: { element: 'hoa', grade: 1, chance: 0.2 },
    loot: [{ item: 'core-low', chance: 0.7 }],
    prize: 'core-high',
    tip: 'Bay cả đàn, thay nhau lao vào cắn, cắn trúng thì hồi máu. Đỡ được là nó không hút được gì. Đòn đánh cả vùng rất hợp với chúng.',
  },
  {
    id: 'scorpion', stage: 'luyen-khi-7', name: 'Sa Hạt', habitats: ['desert'], home: 'sa mạc', wave: 2, rarity: 0.6,
    manner: { kind: 'burrow', radius: 30, every: 6 },
    health: 330, damage: 52, venom: 5, speed: 58, sight: 130, reach: 38, windup: 0.8, rest: 1.4, girth: 15, height: 32, timid: false, pairs: 0,
    soul: { element: 'tho', grade: 2, chance: 0.4 },
    loot: [{ item: 'core-high', chance: 1 }, { item: 'blood-herb', chance: 0.5 }],
    prize: 'core-top',
    tip: 'Hay chui xuống cát, khi đó không đánh trúng được. Đụn cát chạy tới gần rồi vòng đỏ hiện dưới đất: bước ra khỏi vòng trước khi nó trồi lên.',
  },
  {
    id: 'eagle', stage: 'luyen-khi-5', name: 'Phong Ưng', habitats: ['grassland'], home: 'đồng cỏ xa làng', wave: 2, rarity: 0.5, remote: 4800,
    manner: { kind: 'dive', radius: 26, perch: 2 },
    health: 260, damage: 58, sky: true, speed: 92, sight: 170, reach: 120, windup: 0.9, rest: 3, girth: 13, height: 42, timid: false, pairs: 0,
    soul: { element: 'moc', grade: 2, chance: 0.4 },
    loot: [{ item: 'core-high', chance: 1 }, { item: 'pelt', chance: 1 }],
    prize: 'core-top',
    tip: 'Lượn vòng rồi bổ xuống chỗ có vòng đỏ, với tới cả người đang bay. Bổ xong nó phải đậu lại một lúc, đó là lúc đánh.',
  },
  {
    id: 'fox', stage: 'truc-co-1', name: 'Huyễn Hồ', habitats: ['tundra'], home: 'đài nguyên', wave: 2, rarity: 0.5,
    manner: { kind: 'mirage', images: 2, every: 15 },
    health: 420, damage: 66, speed: 80, sight: 140, reach: 32, windup: 0.65, rest: 1.3, girth: 10, height: 30, timid: false, pairs: 0,
    soul: { element: 'thuy', grade: 2, chance: 0.4 },
    loot: [{ item: 'core-top', chance: 0.6 }, { item: 'pelt', chance: 1 }, { item: 'night-flower', chance: 0.5 }],
    prize: 'core-top',
    tip: 'Tách ra ba con giống hệt nhau, chỉ một con là thật. Ấn E quét thần thức thì ảo ảnh tan, con thật còn choáng một lúc.',
  },
  {
    id: 'leopard', stage: 'kim-dan-1', name: 'Lôi Báo', habitats: ['savanna'], home: 'thảo nguyên xa làng', wave: 2, rarity: 0.5, remote: 2400,
    manner: { kind: 'flash', range: 150, every: 5 },
    health: 720, damage: 72, speed: 88, sight: 150, reach: 38, windup: 0.6, rest: 1.9, girth: 13, height: 30, timid: false, pairs: 0,
    soul: { element: 'kim', grade: 2, chance: 0.5 },
    loot: [{ item: 'core-top', chance: 1 }, { item: 'pelt', chance: 1 }],
    prize: 'core-top',
    tip: 'Loé lên một cái là đã ở sau lưng, rồi vồ hai nhát liền. Giữ thế đỡ cho hết nhát thứ hai mới đánh trả.',
  },
];

/** Con đầu đàn: to hơn, khoẻ hơn, và rơi đồ tốt hơn. */
export const CHIEF = { size: 1.25, health: 2.2, damage: 1.35 };

export function rollLoot(species: Species, random: () => number, chief = false): ItemId[] {
  const { loot, prize, soul } = species;
  const all = soul ? [...loot, { item: soulId(soul.element, soul.grade), chance: soul.chance }] : loot;
  const usual = all.filter((l) => chief || random() < l.chance).map((l) => l.item);
  return chief ? [...usual, prize] : usual;
}
