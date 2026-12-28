/** Điểm thuộc tính: mỗi tầng tu vi lần đầu đạt tới được một điểm, tự cộng, đã cộng thì không rút lại. Khác với bốn chỉ số trời sinh ở cultivation.ts. */
export type TraitId = 'bone' | 'might' | 'soul' | 'agility';
export type Traits = Record<TraitId, number>;

export interface Trait {
  id: TraitId;
  name: string;
  /** Mỗi điểm thêm bao nhiêu phần trăm cho từng thứ; tên hiện lên bảng nhân vật. */
  gains: { name: string; percent: number }[];
}

/** Mỗi thuộc tính cộng được tối đa chừng này điểm, nên không dồn hết 40 điểm vào một chỗ được. */
export const TRAIT_MOST = 20;

/** Ngộ tính không có ở đây: nó nhân thẳng vào tốc độ tu luyện, cộng thêm là hỏng nhịp của cả game. */
const PERCENT = { health: 1.5, attack: 1.25, sense: 1.5, mana: 1, pace: 0.75 };

export const TRAITS: Trait[] = [
  { id: 'bone', name: 'Căn cốt', gains: [{ name: 'Khí huyết', percent: PERCENT.health }] },
  { id: 'might', name: 'Lực đạo', gains: [{ name: 'Sức đánh', percent: PERCENT.attack }] },
  { id: 'soul', name: 'Thần hồn', gains: [{ name: 'Thần thức', percent: PERCENT.sense }, { name: 'Linh lực', percent: PERCENT.mana }] },
  { id: 'agility', name: 'Thân pháp', gains: [{ name: 'Tốc độ đi', percent: PERCENT.pace }] },
];

const SOURCE: Record<keyof typeof PERCENT, TraitId> = { health: 'bone', attack: 'might', sense: 'soul', mana: 'soul', pace: 'agility' };

export const noTraits = (): Traits => ({ bone: 0, might: 0, soul: 0, agility: 0 });
export const spentOn = (traits: Traits): number => TRAITS.reduce((sum, { id }) => sum + traits[id], 0);
/** Hệ số nhân vào một chỉ số, 1 là chưa cộng điểm nào. */
export const traitFactor = (traits: Traits, what: keyof typeof PERCENT): number => 1 + (traits[SOURCE[what]] * PERCENT[what]) / 100;
