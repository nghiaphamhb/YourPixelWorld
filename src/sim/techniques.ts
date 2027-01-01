/**
 * Ba công pháp mở đầu trong cuốn sách của tiên nhân, chỉ học được một. Lên cảnh giới mới thì thần thức đọc được phần chữ ẩn:
 * thêm ba thiên nữa, lại chỉ đọc được một. Công pháp mở đầu vẫn giữ nguyên, mỗi thiên thêm một nội công, một kỹ năng và một cái giá.
 */
import { CORE_LEVEL, FOUNDATION_LEVEL } from './skills.ts';
import type { Grade } from './treasures.ts';

export type ArtId = 'heal' | 'bind' | 'feign' | 'firebolt' | 'flames' | 'blast' | 'dash' | 'decoy' | 'ambush' | 'flurry' | 'recoil' | 'vault' | 'detonate' | 'ignite' | 'puppet';

/** Kỹ năng riêng của công pháp, mở dần ở Luyện Khí tầng 1, 4 và 7; của thiên thì mở khi đọc. */
export interface Art {
  id: ArtId;
  level: number;
  name: string;
  description: string;
  mana: number;
  /** Số giây phải chờ giữa hai lần dùng. */
  cooldown: number;
}

export interface Technique {
  id: string;
  name: string;
  style: string;
  /** Hệ số tốc độ tu luyện. */
  speed: number;
  /** Vùng đất hợp công pháp: linh khí ở đó nhân thêm. */
  favours: { biomes: string[]; name: string; qi: number };
  /** Số năm cộng vào thọ nguyên. */
  lifespan: number;
  health: number;
  healing: number;
  attack: number;
  /** Phần thần thức còn lại khi liễm tức. */
  hidingSense: number;
  gains: string[];
  costs: string[];
  arts: Art[];
}

export const TECHNIQUES: Technique[] = [
  {
    id: 'truong-thanh',
    name: 'Trường Thanh Quyết',
    style: 'Bền bỉ, sống lâu',
    speed: 1,
    favours: { biomes: ['forest', 'jungle'], name: 'rừng', qi: 1.5 },
    lifespan: 20,
    health: 1,
    healing: 2,
    attack: 0.8,
    hidingSense: 0.5,
    gains: ['Thọ nguyên +20 năm', 'Khí huyết hồi nhanh gấp đôi', 'Linh khí trong rừng +50%'],
    costs: ['Sức đánh −20%'],
    arts: [
      { id: 'heal', level: 1, name: 'Hồi Xuân', description: 'Hồi ngay 35% khí huyết và giải độc.', mana: 15, cooldown: 12 },
      { id: 'bind', level: 4, name: 'Đằng Trói', description: 'Dây leo trói chân mọi yêu thú trong 12 mét, kéo dài 4 giây.', mana: 20, cooldown: 14 },
      { id: 'feign', level: 7, name: 'Quy Tức', description: 'Giả chết tối đa 8 giây, yêu thú bỏ đi. Làm gì khác là lộ.', mana: 25, cooldown: 25 },
    ],
  },
  {
    id: 'xich-viem',
    name: 'Xích Viêm Quyết',
    style: 'Đánh mạnh, mạo hiểm',
    speed: 1.25,
    favours: { biomes: ['desert', 'volcanic-rock'], name: 'sa mạc và đá núi lửa', qi: 3 },
    lifespan: -15,
    health: 1,
    healing: 1,
    attack: 1.3,
    hidingSense: 0.5,
    gains: ['Tu luyện nhanh hơn 25%', 'Sức đánh +30%', 'Linh khí ở sa mạc, đá núi lửa gấp 3'],
    costs: ['Thọ nguyên −15 năm'],
    arts: [
      { id: 'firebolt', level: 1, name: 'Hoả Đạn', description: 'Bắn cầu lửa bay thẳng, đánh được từ xa.', mana: 10, cooldown: 3 },
      { id: 'flames', level: 4, name: 'Viêm Giáp', description: 'Lửa bọc quanh người 8 giây, kẻ nào đánh trúng thì bị đốt lại.', mana: 20, cooldown: 18 },
      { id: 'blast', level: 7, name: 'Bạo Viêm', description: 'Nổ lửa quanh người trong 8 mét, mạnh gấp 3 đòn thường.', mana: 35, cooldown: 14 },
    ],
  },
  {
    id: 'vo-anh',
    name: 'Vô Ảnh Quyết',
    style: 'Ẩn mình, đánh lén',
    speed: 0.9,
    favours: { biomes: ['swamp', 'mountain', 'high-mountain'], name: 'đầm lầy và núi', qi: 1.5 },
    lifespan: 0,
    health: 0.8,
    healing: 1,
    attack: 1,
    hidingSense: 0.75,
    gains: ['Liễm tức chỉ giảm 25% thần thức', 'Linh khí ở đầm lầy, núi +50%'],
    costs: ['Tu luyện chậm hơn 10%', 'Khí huyết −20%'],
    arts: [
      { id: 'dash', level: 1, name: 'Phong Bộ', description: 'Lướt nhanh một đoạn chừng 9 mét.', mana: 8, cooldown: 4 },
      { id: 'decoy', level: 4, name: 'Thế Thân', description: 'Để lại bóng giả 5 giây, yêu thú lao vào bóng thay vì vào bạn.', mana: 20, cooldown: 16 },
      { id: 'ambush', level: 7, name: 'Nhất Kích', description: 'Chỉ dùng khi đang liễm tức: một nhát chém mạnh gấp 3, vẫn có thể hụt.', mana: 25, cooldown: 8 },
    ],
  },
];

/** Một thiên trong phần chữ ẩn. Hệ số nào bỏ trống là không đổi. */
export interface Scripture {
  id: string;
  /** Cảnh giới đọc được, cùng thước với bậc pháp bảo: 1 là Trúc Cơ. */
  grade: Grade;
  name: string;
  style: string;
  health?: number;
  pace?: number;
  /** Phần sát thương còn phải chịu khi đỡ, thay cho mức thường. */
  guard?: number;
  /** Nhát chém trúng mọi kẻ trước mặt chứ không chỉ một. */
  sweeps?: boolean;
  /** Giơ thế đỡ chưa quá chừng này giây mà đòn tới thì không mất máu, kẻ đánh bị choáng. */
  parry?: number;
  /** Nhảy né được một đòn thì nhát chém trúng kế tiếp mạnh gấp chừng này. */
  riposte?: number;
  /** Hệ số sát thương của mọi nhát chém, không tính kỹ năng khác và pháp bảo. */
  slash?: number;
  /** Mỗi nhát chém trúng để lại một kiếm ấn, đủ chừng này cái thì nổ. */
  brands?: number;
  /** Phần sát thương gây ra được hút thành khí huyết. */
  leech?: number;
  /** Hệ số tốc độ tự hồi khí huyết, và tự hồi linh lực. */
  healing?: number;
  recovery?: number;
  gains: string[];
  costs: string[];
  art: Art;
}

export const SCRIPTURES: Scripture[] = [
  {
    id: 'liet-phong',
    grade: 1,
    name: 'Liệt Phong Kiếm Quyết',
    style: 'Chém rộng, dồn đòn',
    guard: 0.4,
    sweeps: true,
    gains: ['Nhát chém trúng mọi kẻ trước mặt, không chỉ một'],
    costs: ['Đỡ đòn vẫn chịu 40% sát thương, thay vì 30%'],
    art: { id: 'flurry', level: FOUNDATION_LEVEL, name: 'Liên Trảm', description: 'Chém liền ba nhát, vừa chém vừa áp sát, mỗi nhát mạnh gấp 1,5 lần đòn thường. Bước đi, đỡ hay nhảy là ngừng.', mana: 30, cooldown: 10 },
  },
  {
    id: 'ban-thach',
    grade: 1,
    name: 'Bàn Thạch Công',
    style: 'Đỡ chuẩn, phản đòn',
    pace: 0.92,
    parry: 0.3,
    gains: ['Giơ thế đỡ đúng lúc đòn tới thì không mất máu, kẻ đánh choáng 1 giây (boss không choáng)'],
    costs: ['Đi chậm hơn 8%'],
    art: { id: 'recoil', level: FOUNDATION_LEVEL, name: 'Phản Chấn', description: 'Trong 5 giây, mọi đòn giáng vào người được tích lại, kể cả đòn đã đỡ. Hết giờ thì dội ra quanh 9 mét, tối đa gấp 6 đòn thường.', mana: 30, cooldown: 16 },
  },
  {
    id: 'du-van',
    grade: 1,
    name: 'Du Vân Bộ',
    style: 'Nhảy né, đánh vòng',
    health: 0.9,
    riposte: 1.5,
    gains: ['Nhảy né được đòn thì nhát chém trúng kế tiếp +50%'],
    costs: ['Khí huyết −10%'],
    art: { id: 'vault', level: FOUNDATION_LEVEL, name: 'Vân Tung', description: 'Nhảy vọt qua đầu kẻ đang khoá, đáp sau lưng rồi chém một nhát mạnh gấp 2. Đang trên không thì đòn đánh quét trượt. Không khoá ai thì nhảy về chỗ đang chỉ.', mana: 20, cooldown: 8 },
  },
  {
    id: 'kiem-an',
    grade: 2,
    name: 'Kiếm Ấn Quyết',
    style: 'Tích ấn, nổ dồn',
    slash: 0.9,
    brands: 5,
    gains: ['Mỗi nhát chém trúng để lại một kiếm ấn, đủ 5 ấn thì nổ, mạnh gấp 1,2 đòn thường, lan sang kẻ đứng sát'],
    costs: ['Nhát chém yếu hơn 10%'],
    art: { id: 'detonate', level: CORE_LEVEL, name: 'Dẫn Bạo', description: 'Nổ ngay mọi kiếm ấn trong 25 mét, mỗi ấn mạnh bằng 0,8 đòn thường. Ấn để quá 10 giây không chém thêm thì tan.', mana: 35, cooldown: 15 },
  },
  {
    id: 'huyet-luyen',
    grade: 2,
    name: 'Huyết Luyện Công',
    style: 'Hút máu, liều mạng',
    healing: 0.5,
    leech: 0.08,
    gains: ['Hút 8% sát thương gây ra thành khí huyết'],
    costs: ['Khí huyết tự hồi chậm một nửa'],
    art: { id: 'ignite', level: CORE_LEVEL, name: 'Nhiên Huyết', description: 'Đốt 20% khí huyết tối đa, sức đánh +40% trong 10 giây. Không dùng cùng Cuồng Huyết Đan được.', mana: 20, cooldown: 30 },
  },
  {
    id: 'khoi-loi',
    grade: 2,
    name: 'Khôi Lỗi Thuật',
    style: 'Có bạn cùng đánh',
    health: 0.9,
    recovery: 1.2,
    gains: ['Linh lực tự hồi nhanh hơn 20%'],
    costs: ['Khí huyết −10%'],
    art: { id: 'puppet', level: CORE_LEVEL, name: 'Triệu Khôi', description: 'Gọi khôi lỗi gỗ ra 15 giây. Nó chém kẻ đang khoá, và kẻ địch nào ở gần nó hơn thì quay sang đánh nó. Trúng 4 đòn là vỡ, đòn của boss thì chỉ 2.', mana: 40, cooldown: 35 },
  },
];

export function scriptureById(id: string): Scripture {
  const scripture = SCRIPTURES.find((s) => s.id === id);
  if (!scripture) throw new Error(`Không có thiên công pháp "${id}"`);
  return scripture;
}

export function techniqueById(id: string): Technique {
  const technique = TECHNIQUES.find((t) => t.id === id);
  if (!technique) throw new Error(`Không có công pháp "${id}"`);
  return technique;
}
