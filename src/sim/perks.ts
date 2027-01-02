/** Phần cộng thêm khi là đệ tử một tông môn: vùng vàng lúc luyện đan rộng hơn, nhát chém mạnh hơn, linh lực nhiều hơn. Ai được bao nhiêu thì `sects.ts` tính. */
export interface Perks {
  brew: number;
  slash: number;
  mana: number;
}
export const NO_PERKS: Perks = { brew: 0, slash: 0, mana: 0 };
