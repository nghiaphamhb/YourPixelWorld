/** Các boss: ở đâu, mạnh tới đâu, rơi gì và thưởng gì. Cách đánh của từng con ở file riêng, như `wolfKing.ts`. Khoảng cách tính bằng pixel thế giới. */
import type { ElementId } from './beastSouls.ts';
import type { Bag, ItemId, TreasureId } from './items.ts';

export type BossId = 'wolf-king' | 'toad-king' | 'ape-king' | 'stone-king' | 'void-beast' | 'beast-emperor';

/** pace là phần tốc độ đi được cộng thêm, antidote là phần thời gian trúng độc được bớt, vigor là phần khí huyết tối đa được cộng thêm, armor là phần sát thương được bớt, insight là phần thần thức xa thêm, might là phần sức đánh được cộng thêm. */
export interface TrophyBonus {
  pace?: number;
  antidote?: number;
  vigor?: number;
  armor?: number;
  insight?: number;
  might?: number;
}

export interface BossDesign {
  id: BossId;
  name: string;
  /** Mã địa danh, và chỗ nằm tính từ tâm địa danh. */
  site: string;
  dx: number;
  dy: number;
  health: number;
  /** Sát thương một đòn thường; đòn khác tính theo số này. */
  damage: number;
  /** Pixel mỗi giây; người đi bộ là 60. */
  speed: number;
  /** Thấy người trong chừng này. */
  sight: number;
  /** Ra khỏi vòng này quanh chỗ nằm là thoát, và nó hồi đầy máu. */
  arena: number;
  girth: number;
  height: number;
  /** Hệ ngũ hành; khắc được nó thì đánh mạnh hơn. */
  element: ElementId;
  /** Rơi mỗi lần bị hạ. */
  loot: { item: ItemId; count: number }[];
  /** Những pháp bảo có thể rơi kèm, mỗi lần nhiều nhất một món mà người chơi chưa có. Chỉ là đường tắt, chợ cũng bán. */
  relics?: TreasureId[];
  /** Thưởng vĩnh viễn cho lần hạ đầu tiên. */
  trophy: { name: string; text: string } & TrophyBonus;
  /** Lúc nổi giận: hai màu tàn lửa quanh người, và màu trời tối xuống. */
  aura: readonly [string, string];
  gloom: readonly [number, number, number];
  /** Mốc máu sang giai đoạn sau, không ghi thì là nửa máu; và màu vòng lửa nếu không phải lửa thường. */
  turns?: readonly number[];
  flame?: 'jade';
  /** Câu báo khi tới gần, và mẹo khi nó tỉnh dậy. */
  warning: string;
  tip: string;
  /** Vài dòng cho cẩm nang. */
  home: string;
  level: string;
  /** Mã bậc tu vi ứng với level. */
  stage: string;
  guide: string;
}

/** Bị hạ rồi thì bao nhiêu ngày sau mới sống lại. */
export const BOSS_RESPAWN_DAYS = 10 * 365;
/** Quanh chỗ nằm của boss chừng này thì không yêu thú nào dám làm tổ. */
export const DEN_CLEAR = 480;

export const BOSSES: BossDesign[] = [
  {
    id: 'wolf-king', name: 'Huyết Nguyệt Lang Vương', site: 'cam-dia-huyet-nguyet', dx: 0, dy: 200,
    health: 1000, damage: 30, speed: 72, sight: 130, arena: 440, girth: 22, height: 58,
    loot: [{ item: 'core-top', count: 1 }, { item: 'core-high', count: 2 }, { item: 'pelt', count: 3 }, { item: 'beast-soul-thuy-2', count: 1 }],
    element: 'thuy',
    trophy: { name: 'Huyết Nguyệt Nha', text: 'đi nhanh hơn 5%', pace: 0.05 },
    aura: ['#e0405a', '#ff9a8a'], gloom: [0.7, 0.46, 0.54],
    warning: 'Rừng đỏ bỗng im phăng phắc. Có thứ gì rất lớn đang nằm phía trước…',
    tip: 'Bước ra khỏi vùng đỏ là né được. Nó lao hụt thì choáng, hãy chém lúc đó.',
    home: 'bãi trống phía nam Cấm địa Huyết Nguyệt', level: 'Luyện Khí tầng 10', stage: 'luyen-khi-10',
    guide: 'Cắn trước mặt, lao thẳng, tru gọi sói rừng. Còn nửa máu thì trăng máu lên: nó lao ba lần liền và mảnh trăng rơi xuống chỗ bạn đứng, phải bước đi liên tục.',
  },
  {
    id: 'toad-king', name: 'Bách Độc Thiềm Vương', site: 'van-doc-trach', dx: 80, dy: 700,
    health: 1600, damage: 28, speed: 40, sight: 130, arena: 440, girth: 30, height: 48,
    loot: [{ item: 'core-top', count: 2 }, { item: 'core-high', count: 3 }, { item: 'ice-lotus', count: 1 }, { item: 'beast-soul-moc-2', count: 2 }],
    element: 'moc',
    trophy: { name: 'Bách Độc Châu', text: 'trúng độc chỉ còn nửa thời gian', antidote: 0.5 },
    aura: ['#7fd03a', '#e0ff8a'], gloom: [0.56, 0.68, 0.48],
    warning: 'Bãi đầm im tiếng côn trùng, mùi tanh xộc lên. Có thứ gì rất lớn đang nằm phía trước…',
    tip: 'Vũng độc đọng lại rất lâu, đừng để nó dồn bạn vào giữa. Nó nhảy đè hụt thì choáng, hãy chém lúc đó.',
    home: 'bãi bùn khô giữa đầm lầy, phía nam Vạn Độc Trạch', level: 'Trúc Cơ tầng 5', stage: 'truc-co-5',
    guide: 'Phóng lưỡi kéo bạn lại rồi dậm đất, nhảy lên đè xuống chỗ bạn đứng, phun độc thành vũng đọng trên đất nên chỗ đứng hẹp dần. Còn nửa máu thì độc bắn ra cả một vòng, nó nhảy ba cú liền và vũng độc lâu khô hơn.',
  },
  {
    id: 'ape-king', name: 'Ma Uyên Cự Viên', site: 'ma-uyen', dx: -340, dy: -140,
    health: 3550, damage: 47, speed: 56, sight: 140, arena: 440, girth: 26, height: 62,
    loot: [{ item: 'core-top', count: 3 }, { item: 'core-high', count: 3 }, { item: 'pelt', count: 4 }, { item: 'beast-soul-hoa-3', count: 1 }],
    element: 'hoa',
    relics: ['mountain-seal'],
    trophy: { name: 'Cự Viên Cốt', text: 'khí huyết tối đa thêm 5%', vigor: 0.05 },
    aura: ['#f0702a', '#ffd25e'], gloom: [0.74, 0.5, 0.44],
    warning: 'Mặt đất rung lên từng nhịp, hơi nóng phả vào mặt. Có thứ gì rất lớn đang nằm phía trước…',
    tip: 'Nó dậm đất thì vòng lửa lan ra, chạy không kịp: nhảy (Space) đúng lúc lửa tới chân. Qua được vòng cuối thì nó hụt hơi, hãy chém lúc đó.',
    home: 'ma thổ phía tây cổng Ma Uyên', level: 'Kim Đan tầng 2', stage: 'kim-dan-2',
    guide: 'Đấm trước mặt, nứt đất phun lửa theo đường thẳng, ném đá, và dậm đất cho vòng lửa lan ra khắp bãi: phải nhảy qua, hoặc đỡ. Không dính cả chuỗi dậm thì nó hụt hơi, đứng yên cho bạn chém. Còn nửa máu thì đất nổ tung quanh nó, nó dậm ba cú liền, đấm và nứt đất hai lần liền.',
  },
  {
    id: 'stone-king', name: 'Trấn Thành Thạch Khôi', site: 'co-thanh-lau-sa', dx: -60, dy: 420,
    health: 2650, damage: 57, speed: 46, sight: 140, arena: 440, girth: 26, height: 76,
    loot: [{ item: 'core-top', count: 4 }, { item: 'core-high', count: 4 }, { item: 'beast-soul-tho-3', count: 1 }],
    element: 'tho',
    relics: ['bronze-bell'],
    trophy: { name: 'Trấn Thành Thạch Tâm', text: 'mọi đòn đánh trúng đều nhẹ đi 5%', armor: 0.05 },
    aura: ['#2ab0b0', '#c8fff4'], gloom: [0.62, 0.66, 0.6],
    warning: 'Cát dưới chân run lên, những nét trận văn cũ sáng dần. Có thứ gì rất lớn đang nằm phía trước…',
    tip: 'Còn trụ trận nào đứng thì nó không hề hấn gì: phá hết trụ trước, nó sẽ khựng lại cho bạn chém. Dụ nó nện trúng trụ thì trụ cũng nứt.',
    home: 'bãi cát phía nam Cổ thành Lâu Sa', level: 'Kim Đan tầng 5', stage: 'kim-dan-5',
    guide: 'Dựng ba trụ trận quanh bãi: còn trụ nào đứng thì đánh nó không ăn thua, mà trụ còn bắn tia vào bạn. Phá hết trụ thì nó khựng lại, rồi đánh tay không một lúc trước khi dựng trận mới. Nó đấm trước mặt, dậm đất, gọi cột đá trồi lên thành hàng. Còn nửa máu thì có bốn trụ, hai trụ bắn cùng lúc, cột đá xoè ra ba hàng.',
  },
  {
    id: 'void-beast', name: 'Hư Không Thú', site: 'co-tran-truyen-tong', dx: -140, dy: 430,
    health: 4600, damage: 77, speed: 54, sight: 140, arena: 440, girth: 24, height: 76,
    loot: [{ item: 'core-top', count: 5 }, { item: 'core-high', count: 4 }, { item: 'beast-soul-kim-3', count: 1 }],
    element: 'kim',
    relics: ['thunder-flags'],
    trophy: { name: 'Hư Không Nhãn', text: 'thần thức xa thêm 8%', insight: 0.08 },
    aura: ['#a04be0', '#e6b8ff'], gloom: [0.6, 0.5, 0.78],
    warning: 'Không khí gợn lên như mặt nước, tiếng chim im bặt. Có thứ gì rất lớn đang nằm phía trước…',
    tip: 'Nó biến mất thì sẽ hiện ra đúng chỗ bạn vừa đứng: bước đi ngay, hụt cả lượt là nó choáng. Vòng đỏ rộng mà rỗng giữa thì chạy vào sát nó.',
    home: 'khoảng rừng trống phía nam Cổ trận truyền tống', level: 'Kim Đan tầng 8', stage: 'kim-dan-8',
    guide: 'Quật xúc tu trước mặt, phóng tia từ mắt, chui vào hư không rồi hiện ra đúng chỗ bạn vừa đứng. Nó làm hư không sụp cả một vòng rộng, chỉ đứng sát nó mới yên. Nó còn xé từng cặp khe nứt: bước vào khe này thì ra ở khe kia, dùng để thoát thân được, nhưng khe khép lại thì nổ. Còn nửa máu thì nó biến mất ba lần liền, phóng ba tia, mở hai cặp khe.',
  },
  {
    id: 'beast-emperor', name: 'Vạn Thú Yêu Hoàng', site: 'dao-van-thu', dx: -110, dy: 285,
    health: 8200, damage: 108, speed: 60, sight: 150, arena: 440, girth: 30, height: 78,
    loot: [{ item: 'core-top', count: 8 }, { item: 'core-high', count: 6 }, { item: 'ice-lotus', count: 2 }, { item: 'beast-soul-moc-3', count: 1 }, { item: 'beast-soul-hoa-3', count: 1 }, { item: 'beast-soul-tho-3', count: 1 }],
    element: 'moc',
    relics: ['sword-casket', 'river-scroll', 'moon-mirror'],
    trophy: { name: 'Vạn Thú Lệnh', text: 'sức đánh thêm 8%', might: 0.08 },
    aura: ['#4fe0c0', '#ffd25e'], gloom: [0.6, 0.66, 0.6], turns: [2 / 3, 1 / 3], flame: 'jade',
    warning: 'Cả hòn đảo im lặng, không một tiếng chim thú. Chúa tể của muôn loài đang nằm phía trước…',
    tip: 'Bóng thú chạy ngang sân luôn chừa một hàng trống ngay cạnh bạn: bước sang đó. Bốn đuôi quất hụt cả thì nó mắc đuôi, hãy chém lúc đó.',
    home: 'trảng cỏ ven biển phía nam Đảo Vạn Thú', level: 'Nguyên Anh tầng 8', stage: 'nguyen-anh-8',
    guide: 'Trận khó nhất, có ba giai đoạn. Lúc đầu nó vồ trước mặt, quất bốn đuôi lần lượt, và gọi bóng thú chạy ngang sân thành hàng, chỉ chừa một hàng trống. Còn hai phần ba máu thì nó dậm đất cho vòng ngọc hoả lan ra, phải nhảy qua hoặc đỡ, và nhả yêu đan ra sân: đập vỡ kịp thì nó choáng, không kịp thì nó nuốt lại mà hồi máu. Còn một phần ba máu thì ngọc hoả rơi xuống chỗ bạn, và uy áp dồn hai nhịp: ra xa, rồi chạy ngay vào sát nó.',
  },
];

/** Cơ hội rơi pháp bảo mỗi lần hạ. */
export const RELIC_CHANCE = 1 / 3;
export function rollRelic({ relics = [] }: BossDesign, bag: Bag, random: () => number): TreasureId | undefined {
  const missing = relics.filter((id) => !bag[id]);
  return missing.length && random() < RELIC_CHANCE ? missing[Math.floor(random() * missing.length)] : undefined;
}

export const bossById = (id: string): BossDesign | undefined => BOSSES.find((b) => b.id === id);

/** Boss đã hạ và ngày tuổi của người chơi lần hạ gần nhất. */
export type Trophies = Record<string, number>;

/** Tổng một loại thưởng nhờ các chiến tích. */
export const trophyBonus = (won: Trophies, kind: keyof TrophyBonus): number => BOSSES.reduce((sum, b) => sum + (b.id in won ? (b.trophy[kind] ?? 0) : 0), 0);
