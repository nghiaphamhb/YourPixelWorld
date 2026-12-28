/**
 * Pháp bảo: từ Trúc Cơ mới ngự được. Món nào cũng bay được, khác nhau ở tốc độ, linh lực và đòn đánh riêng.
 * Kim Đan thì tự bay được, luyện được một món thành pháp bảo bản mệnh, và dùng được món bậc hai; từ bậc hai trở lên thì đổi cách ngự không. Nguyên Anh dùng được món bậc ba.
 */
import { Gauge } from './gauge.ts';
import type { ItemId, TreasureId } from './items.ts';

export type StrikeId = 'sword-flight' | 'gale' | 'devour' | 'sword-rain' | 'cyclone' | 'swallow' | 'crush' | 'landslide' | 'thunder-array' | 'thunder-storm' | 'bronze-guard' | 'great-bell' | 'seven-stars' | 'nine-stars' | 'unfold' | 'endless-land' | 'moonlight' | 'moon-glory';

/** Bậc pháp bảo: 1 cần Trúc Cơ, 2 cần Kim Đan, 3 cần Nguyên Anh. Bản mệnh chỉ dung luyện được lên bậc cao hơn. */
export type Grade = 1 | 2 | 3;

/** Đòn đánh riêng của pháp bảo; sức mạnh và tầm nằm ở combat.ts. */
export interface Strike {
  id: StrikeId;
  name: string;
  description: string;
  mana: number;
  /** Số giây phải chờ giữa hai lần dùng. */
  cooldown: number;
}

export interface Treasure {
  id: TreasureId;
  grade: Grade;
  /** Pixel thế giới mỗi giây; đi bộ là 60. Từ bậc hai thì là tốc độ ngự không khi cầm nó. */
  speed: number;
  /** Linh lực mỗi giây khi ở trên không. */
  drain: number;
  /** Ngồi hay đứng trên pháp bảo. */
  seated: boolean;
  /** Ra đòn pháp bảo từ trên không tốn linh lực gấp mấy; bỏ trống là ALOFT_COST. */
  aloft?: number;
  strike: Strike;
  /** Đòn thay cho strike khi đã thành bản mệnh. */
  natalStrike: Strike;
}

/** Cách bay: nhờ pháp bảo, hoặc tự mình. */
export type Wings = Pick<Treasure, 'speed' | 'drain' | 'seated'>;

export const TREASURES: Treasure[] = [
  {
    id: 'flying-sword', grade: 1, speed: 360, drain: 2.25, seated: false,
    strike: { id: 'sword-flight', name: 'Ngự Kiếm', description: 'Phóng kiếm bay thẳng, xuyên qua mọi thứ trên đường rồi quay về tay, lượt về cũng gây sát thương.', mana: 25, cooldown: 8 },
    natalStrike: { id: 'sword-rain', name: 'Kiếm Vũ', description: 'Kiếm tách thành nhiều bóng kiếm, mỗi bóng tự tìm tới một yêu thú quanh đây.', mana: 45, cooldown: 10 },
  },
  {
    id: 'wind-fan', grade: 1, speed: 285, drain: 1.35, seated: false,
    strike: { id: 'gale', name: 'Cuồng Phong', description: 'Quạt một luồng gió ra trước mặt, hất văng yêu thú và làm hỏng đòn chúng sắp ra.', mana: 20, cooldown: 10 },
    natalStrike: { id: 'cyclone', name: 'Long Quyển', description: 'Quạt ra một cơn lốc chạy thẳng tới trước, cuốn yêu thú theo và bào máu chúng.', mana: 40, cooldown: 12 },
  },
  {
    id: 'cloud-gourd', grade: 1, speed: 225, drain: 0.75, seated: true,
    strike: { id: 'devour', name: 'Thu Yêu', description: 'Đặt hồ lô xuống trước mặt, hút yêu thú quanh đó lại trong 3 giây. Đang bị hút thì chúng mất máu dần và không đánh được.', mana: 35, cooldown: 18 },
    natalStrike: { id: 'swallow', name: 'Thôn Yêu', description: 'Hồ lô hút rất rộng trong 4 giây. Yêu thú còn dưới 35% khí huyết mà bị kéo tới miệng là bị thu luôn.', mana: 60, cooldown: 18 },
  },
  {
    id: 'mountain-seal', grade: 2, speed: 270, drain: 0.9, seated: false, aloft: 1,
    strike: { id: 'crush', name: 'Trấn Áp', description: 'Ấn đá rơi xuống chỗ ngắm sau 0,7 giây, đè mọi thứ trong vòng vàng và làm choáng 1,2 giây. Boss không bị choáng.', mana: 45, cooldown: 12 },
    natalStrike: { id: 'landslide', name: 'Sơn Băng', description: 'Ấn to gấp đôi, nện ba lần liền. Giữa hai lần nện thì nhích theo kẻ đang khoá.', mana: 70, cooldown: 12 },
  },
  {
    id: 'thunder-flags', grade: 2, speed: 345, drain: 1.2, seated: false,
    strike: { id: 'thunder-array', name: 'Lôi Trận', description: 'Cắm ba lá cờ thành trận ở chỗ ngắm. Sáu nhịp, mỗi giây một nhịp, sét đánh một kẻ đứng trong trận.', mana: 50, cooldown: 14 },
    natalStrike: { id: 'thunder-storm', name: 'Vạn Lôi', description: 'Năm lá cờ, trận rộng hơn, tám nhịp sét, mỗi nhịp đánh hai kẻ.', mana: 75, cooldown: 16 },
  },
  {
    id: 'bronze-bell', grade: 2, speed: 300, drain: 0.6, seated: false,
    strike: { id: 'bronze-guard', name: 'Hộ Thân', description: 'Chuông úp quanh người 4 giây, đỡ trọn ba đòn, vẫn đi và chém được. Đỡ đủ hay hết giờ thì chuông vỡ, đẩy lùi xung quanh. Không cản được vũng độc.', mana: 45, cooldown: 20 },
    natalStrike: { id: 'great-bell', name: 'Hồng Chung', description: 'Chuông úp 6 giây, đỡ trọn năm đòn, mỗi giây ngân một vòng sóng gây sát thương quanh người.', mana: 70, cooldown: 20 },
  },
  {
    id: 'sword-casket', grade: 3, speed: 420, drain: 1.2, seated: false,
    strike: { id: 'seven-stars', name: 'Thất Tinh', description: 'Bảy thanh kiếm bay lên trời thành chòm sao rồi xuống xoay quanh người trong 12 giây. Mỗi nhát chém phóng một thanh vào kẻ địch gần đó; phóng đủ bảy thì tất cả hợp thành một thanh kiếm sao giáng xuống. Đang ngự không thì kiếm tự phóng.', mana: 90, cooldown: 18 },
    natalStrike: { id: 'nine-stars', name: 'Cửu Tinh', description: 'Thêm hai thanh kiếm vàng thành chín. Đòn kết là ba thanh kiếm vàng cùng giáng xuống một vùng rộng hơn.', mana: 120, cooldown: 20 },
  },
  {
    id: 'river-scroll', grade: 3, speed: 330, drain: 0.45, seated: false,
    strike: { id: 'unfold', name: 'Khai Đồ', description: 'Trải tranh ra đất 6 giây. Kẻ đứng trong tranh thì chậm hẳn và bị rồng mực cắn, boss chỉ chậm nhẹ. Ấn đánh thì bạn thuấn di tới cạnh kẻ trong tranh mà chém. Hết giờ, triện son đóng xuống cả bức tranh.', mana: 100, cooldown: 20 },
    natalStrike: { id: 'endless-land', name: 'Vạn Lý Giang Sơn', description: 'Tranh rộng hơn và trải 8 giây, thêm một con rồng vàng, triện son nặng hơn.', mana: 130, cooldown: 22 },
  },
  {
    id: 'moon-mirror', grade: 3, speed: 360, drain: 0.9, seated: false, aloft: 1,
    strike: { id: 'moonlight', name: 'Chiếu Nguyệt', description: 'Đứng yên một chỗ, gương treo trên đầu chiếu trăng 5 giây. Con trỏ ở đâu, chùm sáng rọi tới đó: trúng mọi thứ trên đường và làm tan ảo ảnh. Bước đi, đỡ, nhảy hay chém là gương tắt; tắt sớm thì hồi nhanh hơn.', mana: 90, cooldown: 16 },
    natalStrike: { id: 'moon-glory', name: 'Nguyệt Hoa', description: 'Chiếu 7 giây, xa hơn, chùm sáng to hơn và có hai tia quấn quanh.', mana: 120, cooldown: 18 },
  },
];

/** Kim Đan ngự không: không cần pháp bảo, tay rảnh nên vẫn ra đòn pháp bảo được. Cầm món từ bậc hai thì theo số của món đó. */
export const CORE_WINGS: Wings = { speed: 300, drain: 0.9, seated: false };
/** Ra đòn từ trên không tốn linh lực gấp chừng này. */
export const ALOFT_COST = 1.5;

/** Cái giá luyện một pháp bảo thành bản mệnh; mất ngay khi nhóm lò, hỏng thì chỉ giữ được phôi. */
export const FORGE: { needs: { item: ItemId; count: number }[]; mana: number; health: number; years: number; hits: number } = {
  needs: [{ item: 'core-top', count: 2 }, { item: 'demon-horn', count: 3 }],
  mana: 100,
  /** Phần khí huyết tối đa. */
  health: 0.4,
  years: 5,
  /** Phải trúng lửa chừng này lần mới thành. */
  hits: 2,
};

/** Một lần luyện bản mệnh đang diễn ra. */
export class Forging extends Gauge {
  readonly base: TreasureId;

  constructor(base: TreasureId, wit: number, random: () => number) {
    super(wit, random);
    this.base = base;
  }

  get success(): boolean {
    return this.done && this.hits >= FORGE.hits;
  }
}

/** Pháp bảo bản mệnh: mỗi lúc chỉ một món, dung luyện vào món bậc cao hơn thì giữ nguyên nurture. nurture là linh khí đã ôn dưỡng, bằng số ngày thiền nhân linh khí nơi ngồi. */
export interface Natal {
  id: TreasureId;
  nurture: number;
}

/** Ôn dưỡng tới mỗi mốc thì lên một cấp; bắt đầu ở cấp 1. */
export const NURTURE_MARKS = [4000, 12000];
export const NATAL_TOP = NURTURE_MARKS.length + 1;
/** Sức đòn bản mệnh ở từng cấp. */
export const NATAL_POWER = [1, 1.25, 1.5];

export const natalLevel = ({ nurture }: Natal): number => 1 + NURTURE_MARKS.filter((mark) => nurture >= mark).length;

/** Phải còn chừng này linh lực mới cất cánh được. */
export const TAKEOFF_MANA = 10;

export function treasureById(id: string): Treasure {
  const treasure = TREASURES.find((t) => t.id === id);
  if (!treasure) throw new Error(`Không có pháp bảo "${id}"`);
  return treasure;
}

export const isTreasure = (id: string): id is TreasureId => TREASURES.some((t) => t.id === id);
