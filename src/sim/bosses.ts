/** Các boss: ở đâu, mạnh tới đâu, rơi gì và thưởng gì. Cách đánh ở `boss.ts`. Khoảng cách tính bằng pixel thế giới. */
import type { ItemId } from './items.ts';

export type BossId = 'wolf-king';

export interface BossDesign {
  id: BossId;
  name: string;
  /** Mã địa danh, và chỗ nằm tính từ tâm địa danh. */
  site: string;
  dx: number;
  dy: number;
  health: number;
  /** Sát thương một cú cắn; đòn khác tính theo số này. */
  damage: number;
  /** Pixel mỗi giây; người đi bộ là 60. */
  speed: number;
  /** Thấy người trong chừng này. */
  sight: number;
  /** Ra khỏi vòng này quanh chỗ nằm là thoát, và nó hồi đầy máu. */
  arena: number;
  girth: number;
  height: number;
  /** Rơi mỗi lần bị hạ. */
  loot: { item: ItemId; count: number }[];
  /** Thưởng vĩnh viễn cho lần hạ đầu tiên. pace là phần tốc độ đi được cộng thêm. */
  trophy: { name: string; text: string; pace: number };
  /** Câu báo khi tới gần, và mẹo khi nó tỉnh dậy. */
  warning: string;
  tip: string;
  /** Vài dòng cho cẩm nang. */
  home: string;
  level: string;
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
    loot: [{ item: 'core-top', count: 1 }, { item: 'core-high', count: 2 }, { item: 'pelt', count: 3 }],
    trophy: { name: 'Huyết Nguyệt Nha', text: 'đi nhanh hơn 5%', pace: 0.05 },
    warning: 'Rừng đỏ bỗng im phăng phắc. Có thứ gì rất lớn đang nằm phía trước…',
    tip: 'Bước ra khỏi vùng đỏ là né được. Nó lao hụt thì choáng, hãy chém lúc đó.',
    home: 'bãi trống phía nam Cấm địa Huyết Nguyệt', level: 'Luyện Khí tầng 10',
    guide: 'Cắn trước mặt, lao thẳng, tru gọi sói rừng. Còn nửa máu thì trăng máu lên: nó lao ba lần liền và mảnh trăng rơi xuống chỗ bạn đứng, phải bước đi liên tục.',
  },
];

export const bossById = (id: string): BossDesign | undefined => BOSSES.find((b) => b.id === id);

/** Boss đã hạ và ngày tuổi của người chơi lần hạ gần nhất. */
export type Trophies = Record<string, number>;

/** Tổng phần tốc độ đi được cộng nhờ các chiến tích. */
export const trophyPace = (won: Trophies): number => BOSSES.reduce((sum, b) => sum + (b.id in won ? b.trophy.pace : 0), 0);
