/**
 * Trang bị mặc trên người: giáp, ngọc bội, nhẫn, mỗi loại một món. Món thường mua ở các thành; thần khí thì mỗi boss giữ một món, hạ nó mới có.
 * Món đang mặc vẫn nằm trong túi, như pháp bảo. Con số đo bằng `npm run balance -- trang-bi`.
 */
import type { BossId } from './bosses.ts';
import type { GearId } from './items.ts';
import type { Grade } from './treasures.ts';

export type GearSlot = 'armour' | 'jade' | 'ring';
export const GEAR_SLOTS: { id: GearSlot; name: string }[] = [
  { id: 'armour', name: 'Giáp' },
  { id: 'jade', name: 'Ngọc bội' },
  { id: 'ring', name: 'Nhẫn' },
];

/** health, mana, attack: cộng vào mức tối đa và sức đánh; recovery: linh lực hồi nhanh hơn; armour: sát thương bớt đi. */
export interface GearBonus {
  health?: number;
  mana?: number;
  attack?: number;
  recovery?: number;
  armour?: number;
}

/**
 * Linh tính của thần khí:
 *   execute  đánh mạnh hơn vào kẻ sắp gục
 *   siphon   hạ được kẻ nào thì hồi khí huyết và linh lực
 *   thorns   đỡ đòn thì dội lại một phần
 *   bulwark  sắp gục thì chịu đòn nhẹ hơn
 *   swift    né được đòn thì kỹ năng hồi nhanh hơn
 */
export type Virtue = 'execute' | 'siphon' | 'thorns' | 'bulwark' | 'swift';
export const VIRTUES = {
  execute: { below: 0.3, more: 0.2 },
  siphon: { share: 0.08 },
  thorns: { share: 0.6 },
  bulwark: { below: 0.35, less: 0.2 },
  swift: { seconds: 1.5 },
} as const;

/** Câu nói về từng linh tính, cho bảng trang bị. */
export const VIRTUE_WORDS: Record<Virtue, string> = {
  execute: `kẻ còn dưới ${VIRTUES.execute.below * 100}% khí huyết thì trúng đòn nặng thêm ${VIRTUES.execute.more * 100}%`,
  siphon: `hạ được kẻ nào thì hồi ngay ${VIRTUES.siphon.share * 100}% khí huyết và linh lực`,
  thorns: `giơ đỡ một đòn thì dội lại ${VIRTUES.thorns.share * 100}% phần sát thương đã chặn`,
  bulwark: `còn dưới ${VIRTUES.bulwark.below * 100}% khí huyết thì sát thương phải chịu bớt thêm ${VIRTUES.bulwark.less * 100}%`,
  swift: `nhảy né được một đòn thì mọi kỹ năng hồi nhanh thêm ${VIRTUES.swift.seconds.toLocaleString('vi-VN')} giây`,
};

export interface Gear extends GearBonus {
  id: GearId;
  slot: GearSlot;
  /** Cảnh giới mới mặc nổi, như pháp bảo. */
  grade: Grade;
  virtue?: Virtue;
  /** Thần khí của boss nào. */
  boss?: BossId;
}

export const GEAR: Gear[] = [
  { id: 'vine-armour', slot: 'armour', grade: 1, health: 0.08 },
  { id: 'dew-jade', slot: 'jade', grade: 1, recovery: 0.15 },
  { id: 'copper-ring', slot: 'ring', grade: 1, attack: 0.04 },
  { id: 'turtle-armour', slot: 'armour', grade: 2, health: 0.1, armour: 0.04 },
  { id: 'moon-jade', slot: 'jade', grade: 2, mana: 0.1, recovery: 0.2 },
  { id: 'sun-ring', slot: 'ring', grade: 2, attack: 0.07 },
  { id: 'blood-fang', slot: 'ring', grade: 1, virtue: 'execute', attack: 0.04, boss: 'wolf-king' },
  { id: 'toad-jade', slot: 'jade', grade: 1, virtue: 'siphon', recovery: 0.15, boss: 'toad-king' },
  { id: 'ape-armour', slot: 'armour', grade: 2, virtue: 'thorns', health: 0.1, boss: 'ape-king' },
  { id: 'stone-armour', slot: 'armour', grade: 2, virtue: 'bulwark', health: 0.1, armour: 0.04, boss: 'stone-king' },
  { id: 'void-ring', slot: 'ring', grade: 2, virtue: 'swift', attack: 0.07, boss: 'void-beast' },
  { id: 'emperor-jade', slot: 'jade', grade: 3, attack: 0.05, health: 0.06, mana: 0.1, recovery: 0.2, boss: 'beast-emperor' },
];

export const gearById = (id: string): Gear | undefined => GEAR.find((g) => g.id === id);
export const isGear = (id: string): id is GearId => gearById(id) !== undefined;
/** Thần khí boss này giữ. */
export const relicOf = (boss: BossId): GearId => GEAR.find((g) => g.boss === boss)!.id;

export type Outfit = Partial<Record<GearSlot, GearId>>;
export const isOutfit = (outfit: Outfit | undefined): boolean => Boolean(outfit) && Object.entries(outfit!).every(([slot, id]) => gearById(id)?.slot === slot);
