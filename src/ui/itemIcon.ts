/** Hình vật phẩm dùng trong các bảng: túi đồ, luyện đan, mua bán. */
import { ITEM_SPRITES } from '../render/itemSprites.ts';
import type { ItemId } from '../sim/items.ts';
import { pixelCanvas } from './skillIcons.ts';

export function itemIcon(id: ItemId): HTMLCanvasElement {
  const { rows, colors } = ITEM_SPRITES[id];
  return pixelCanvas(rows, Object.fromEntries(Object.entries(colors).map(([k, v]) => [k, `#${v}`])));
}
