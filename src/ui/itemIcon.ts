/** Hình vật phẩm dùng trong các bảng: túi đồ, luyện đan, mua bán. */
import { ITEM_SPRITES } from '../render/itemSprites.ts';
import type { ItemId } from '../sim/items.ts';
import { pixelCanvas } from './skillIcons.ts';

/** Linh thạch là tiền, không nằm trong danh sách vật phẩm. */
export const stoneIcon = (): HTMLCanvasElement =>
  pixelCanvas(['...ww...', '..waab..', '.waaaab.', 'waaaaabb', 'aaaaabbb', '.aaabbb.', '..abbb..', '...bb...'], { w: '#ffffff', a: '#8fd8ea', b: '#3f86a8' });

export function itemIcon(id: ItemId): HTMLCanvasElement {
  const { rows, colors } = ITEM_SPRITES[id];
  return pixelCanvas(rows, Object.fromEntries(Object.entries(colors).map(([k, v]) => [k, `#${v}`])));
}
