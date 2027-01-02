/**
 * Ba công pháp mở đầu trong cuốn sách của tiên nhân, chỉ học được một. Lên cảnh giới mới thì thần thức đọc được phần chữ ẩn:
 * thêm ba thiên nữa, lại chỉ đọc được một. Công pháp mở đầu vẫn giữ nguyên, mỗi thiên thêm một nội công, một kỹ năng và một cái giá.
 */
import { CORE_LEVEL, FOUNDATION_LEVEL, SOUL_LEVEL } from './skills.ts';
import type { Grade } from './treasures.ts';

export type ArtId = 'heal' | 'bind' | 'feign' | 'firebolt' | 'flames' | 'blast' | 'dash' | 'decoy' | 'ambush' | 'flurry' | 'recoil' | 'vault' | 'detonate' | 'ignite' | 'puppet' | 'colossus' | 'nirvana' | 'mindblade'
  | 'sword-wave' | 'sword-step' | 'sword-ring' | 'frost-bolt' | 'ice-shell' | 'deep-freeze' | 'earth-spike' | 'stone-skin' | 'earthquake' | 'soul-fire' | 'soul-drain' | 'mist-form';

/** Kỹ năng riêng của công pháp, mở dần ở Luyện Khí tầng 1, 4 và 7; của thiên thì mở khi đọc. */
export interface Art {
  id: ArtId;
  level: number;
  name: string;
  description: string;
  mana: number;
  /** Thần thức phải trả thêm. */
  sense?: number;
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
  /** Hệ số tốc độ đi; bỏ trống là không đổi. */
  pace?: number;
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

/** Bốn bộ đặc biệt, học thêm được nhưng mỗi lúc chỉ vận một bộ; tìm ở đâu thì xem manuals.ts. */
export const SPECIALS: Technique[] = [
  {
    id: 'thai-hu',
    name: 'Thái Hư Kiếm Kinh',
    style: 'Kiếm khí, đâm xuyên',
    speed: 1.2,
    favours: { biomes: ['hill', 'mountain', 'high-mountain'], name: 'đồi và núi', qi: 1.5 },
    lifespan: 0,
    health: 0.85,
    healing: 1,
    attack: 1.25,
    hidingSense: 0.5,
    gains: ['Tu luyện nhanh hơn 20%', 'Sức đánh +25%', 'Linh khí ở đồi, núi +50%'],
    costs: ['Khí huyết −15%'],
    arts: [
      { id: 'sword-wave', level: 1, name: 'Kiếm Khí', description: 'Chém ra một vầng kiếm khí bay xa 26 mét, xuyên qua mọi kẻ trên đường, mạnh gấp 1,7 đòn thường.', mana: 12, cooldown: 4 },
      { id: 'sword-step', level: 4, name: 'Nhất Tự Trảm', description: 'Lướt thẳng tới, chém mọi kẻ lướt qua, mạnh gấp 2,2 đòn thường. Đang khoá ai thì xuyên qua kẻ đó.', mana: 20, cooldown: 9 },
      { id: 'sword-ring', level: 7, name: 'Hộ Thân Kiếm', description: 'Sáu thanh kiếm xoay quanh người 8 giây, cứ 0,7 giây chém tối đa ba kẻ trong 6 mét, mỗi lần bằng 0,55 đòn thường.', mana: 35, cooldown: 20 },
    ],
  },
  {
    id: 'han-nguyet',
    name: 'Hàn Nguyệt Tâm Kinh',
    style: 'Làm chậm, đóng băng',
    speed: 1.1,
    favours: { biomes: ['tundra', 'ice', 'sea-ice'], name: 'đài nguyên và vùng băng', qi: 3 },
    lifespan: 10,
    health: 1,
    healing: 1.5,
    attack: 0.9,
    hidingSense: 0.5,
    gains: ['Tu luyện nhanh hơn 10%', 'Thọ nguyên +10 năm', 'Khí huyết hồi nhanh hơn 50%', 'Linh khí ở đài nguyên, vùng băng gấp 3'],
    costs: ['Sức đánh −10%'],
    arts: [
      { id: 'frost-bolt', level: 1, name: 'Hàn Băng Tiễn', description: 'Mũi tên băng mạnh gấp 1,6 đòn thường, kẻ trúng chậm đi một nửa trong 4 giây. Boss chỉ chậm đôi chút.', mana: 10, cooldown: 3.5 },
      { id: 'ice-shell', level: 4, name: 'Băng Giáp', description: 'Giáp băng 10 giây, đỡ thay lượng sát thương bằng 30% khí huyết tối đa. Vỡ thì mảnh băng văng ra, làm chậm kẻ đứng gần.', mana: 25, cooldown: 22 },
      { id: 'deep-freeze', level: 7, name: 'Băng Phong', description: 'Đóng băng mọi kẻ trong 9 mét 2,5 giây, mạnh gấp 2 đòn thường. Boss không đóng băng, chỉ chậm lại.', mana: 40, cooldown: 25 },
    ],
  },
  {
    id: 'hau-tho',
    name: 'Hậu Thổ Chân Kinh',
    style: 'Vững như đất, lì đòn',
    speed: 0.95,
    favours: { biomes: ['savanna', 'grassland', 'hill'], name: 'đồng cỏ, thảo nguyên và đồi', qi: 1.8 },
    lifespan: 15,
    health: 1.35,
    healing: 1,
    attack: 1,
    pace: 0.94,
    hidingSense: 0.5,
    gains: ['Khí huyết +35%', 'Thọ nguyên +15 năm', 'Linh khí ở đồng cỏ, thảo nguyên, đồi +80%'],
    costs: ['Tu luyện chậm hơn 5%', 'Đi chậm hơn 6%'],
    arts: [
      { id: 'earth-spike', level: 1, name: 'Địa Thứ', description: 'Bốn cột đá trồi lên thành hàng dài 13 mét, mạnh gấp 2,4 đòn thường, kẻ trúng choáng nửa giây.', mana: 14, cooldown: 5 },
      { id: 'stone-skin', level: 4, name: 'Thạch Phu', description: 'Da hoá đá 8 giây, chỉ chịu 60% sát thương.', mana: 20, cooldown: 20 },
      { id: 'earthquake', level: 7, name: 'Địa Chấn', description: 'Dậm đất rung chuyển 11 mét quanh người, mạnh gấp 2,6 đòn thường, hất lùi và làm choáng 1,2 giây.', mana: 35, cooldown: 16 },
    ],
  },
  {
    id: 'u-minh',
    name: 'U Minh Quyết',
    style: 'Ma trơi, rút hồn',
    speed: 1.45,
    favours: { biomes: ['swamp', 'demon-land', 'blood-forest'], name: 'đầm lầy, ma thổ và huyết lâm', qi: 3 },
    lifespan: -30,
    health: 0.9,
    healing: 1,
    attack: 1.1,
    hidingSense: 0.75,
    gains: ['Tu luyện nhanh hơn 45%', 'Sức đánh +10%', 'Liễm tức chỉ giảm 25% thần thức', 'Linh khí ở đầm lầy, ma thổ, huyết lâm gấp 3'],
    costs: ['Thọ nguyên −30 năm', 'Khí huyết −10%'],
    arts: [
      { id: 'soul-fire', level: 1, name: 'U Minh Hoả', description: 'Đốm ma trơi tự tìm tới kẻ địch rồi bám lấy nó 6 giây, tổng cộng mạnh gấp 3,3 đòn thường.', mana: 14, cooldown: 5 },
      { id: 'soul-drain', level: 4, name: 'Nhiếp Hồn', description: 'Rút hồn kẻ đang khoá trong 20 mét suốt 3 giây, tổng cộng gấp 3,3 đòn thường, 60% thành khí huyết của mình. Chạy xa quá thì đứt.', mana: 25, cooldown: 16 },
      { id: 'mist-form', level: 7, name: 'Hoá Vụ', description: 'Tan thành sương 3 giây: không đòn nào trúng, không ai thấy, đi nhanh hơn 30%. Ra đòn là hiện hình.', mana: 30, cooldown: 25 },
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
  /** Hệ số sức đánh, linh lực tối đa, và tốc độ hồi thần thức. */
  attack?: number;
  mana?: number;
  focus?: number;
  /** Hệ số linh lực phải trả cho mọi kỹ năng khác và đòn pháp bảo. */
  toll?: number;
  /** Đòn chí mạng chừa lại 1 khí huyết, cứ chừng này giây một lần. */
  deathless?: number;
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
  {
    id: 'phap-tuong',
    grade: 3,
    name: 'Pháp Tướng Công',
    style: 'Hiện pháp tướng, đánh áp đảo',
    attack: 1.08,
    toll: 1.2,
    gains: ['Sức đánh +8%'],
    costs: ['Mọi kỹ năng khác và đòn pháp bảo tốn thêm 20% linh lực'],
    art: { id: 'colossus', level: SOUL_LEVEL, name: 'Pháp Tướng', description: 'Pháp tướng khổng lồ hiện sau lưng trong 12 giây. Bạn chém nhát nào, nó chém theo nhát ấy lên cả một vùng rộng trước mặt, mạnh bằng 0,4 nhát của bạn.', mana: 60, cooldown: 40 },
  },
  {
    id: 'bat-diet',
    grade: 3,
    name: 'Bất Diệt Thể',
    style: 'Khó chết, lì đòn',
    attack: 0.9,
    deathless: 180,
    gains: ['Đòn chí mạng chừa lại 1 khí huyết, rồi 1,5 giây không mất máu; 3 phút một lần'],
    costs: ['Sức đánh −10%'],
    art: { id: 'nirvana', level: SOUL_LEVEL, name: 'Niết Bàn', description: 'Ngồi yên 3 giây giữa sen lửa: không mất máu, và hồi dần 40% khí huyết. Cử động hay ra đòn là tắt.', mana: 60, cooldown: 60 },
  },
  {
    id: 'than-niem',
    grade: 3,
    name: 'Thần Niệm Quyết',
    style: 'Quét rồi chém bằng ý nghĩ',
    mana: 0.85,
    focus: 1.5,
    gains: ['Thần thức hồi nhanh hơn 50%'],
    costs: ['Linh lực tối đa −15%'],
    art: { id: 'mindblade', level: SOUL_LEVEL, name: 'Thần Niệm Trảm', description: 'Chém mọi kẻ còn dấu quét thần thức trong 40 mét, không thể trượt, mạnh gấp 3 đòn thường. Phải quét (E) trước, và tốn thêm 15 thần thức.', mana: 40, sense: 15, cooldown: 12 },
  },
];

export function scriptureById(id: string): Scripture {
  const scripture = SCRIPTURES.find((s) => s.id === id);
  if (!scripture) throw new Error(`Không có thiên công pháp "${id}"`);
  return scripture;
}

export function techniqueById(id: string): Technique {
  const technique = [...TECHNIQUES, ...SPECIALS].find((t) => t.id === id);
  if (!technique) throw new Error(`Không có công pháp "${id}"`);
  return technique;
}
