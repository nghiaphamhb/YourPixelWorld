/** Ba công pháp mở đầu trong cuốn sách của tiên nhân. Chỉ học được một, và chỉ dạy tới hết Luyện Khí. */
export type ArtId = 'heal' | 'firebolt' | 'dash';

/** Kỹ năng riêng của công pháp, có từ Luyện Khí tầng 1. */
export interface Art {
  id: ArtId;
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
  art: Art;
  /** Kỹ năng tầng 4 và 7, chưa làm. */
  later: { level: number; name: string; description: string }[];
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
    art: { id: 'heal', name: 'Hồi Xuân', description: 'Hồi ngay 35% khí huyết.', mana: 15, cooldown: 12 },
    later: [
      { level: 4, name: 'Đằng Trói', description: 'giữ chân địch' },
      { level: 7, name: 'Quy Tức', description: 'giả chết' },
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
    art: { id: 'firebolt', name: 'Hoả Đạn', description: 'Bắn cầu lửa bay thẳng, đánh được từ xa.', mana: 10, cooldown: 3 },
    later: [
      { level: 4, name: 'Viêm Giáp', description: 'đốt kẻ đánh gần' },
      { level: 7, name: 'Bạo Viêm', description: 'nổ quanh người' },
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
    art: { id: 'dash', name: 'Phong Bộ', description: 'Lướt nhanh một đoạn chừng 9 mét.', mana: 8, cooldown: 4 },
    later: [
      { level: 4, name: 'Thế Thân', description: 'để lại bóng giả' },
      { level: 7, name: 'Nhất Kích', description: 'đòn từ chỗ ẩn, mạnh gấp 3' },
    ],
  },
];

export function techniqueById(id: string): Technique {
  const technique = TECHNIQUES.find((t) => t.id === id);
  if (!technique) throw new Error(`Không có công pháp "${id}"`);
  return technique;
}
