/** Ba công pháp mở đầu trong cuốn sách của tiên nhân. Chỉ học được một. Lên Trúc Cơ thì thần thức đọc được phần chữ ẩn, tu tiếp theo cùng công pháp. */
export type ArtId = 'heal' | 'bind' | 'feign' | 'firebolt' | 'flames' | 'blast' | 'dash' | 'decoy' | 'ambush';

/** Kỹ năng riêng của công pháp, mở dần ở Luyện Khí tầng 1, 4 và 7. */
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

export function techniqueById(id: string): Technique {
  const technique = TECHNIQUES.find((t) => t.id === id);
  if (!technique) throw new Error(`Không có công pháp "${id}"`);
  return technique;
}
