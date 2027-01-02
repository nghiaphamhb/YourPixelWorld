/** Khuôn dữ liệu của bố cục địa danh và vài hàm đặt công trình cho gọn. */

/** Vùng gồm các pixel x..x+w-1, y..y+h-1. */
export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export type BuildingKind =
  | 'house' | 'pagoda' | 'wall' | 'gate' | 'stall' | 'well' | 'lantern'
  | 'haystack' | 'pillar' | 'portal' | 'crate' | 'ship'
  | 'hall' | 'pavilion' | 'cauldron' | 'ledge' | 'screen' | 'lion' | 'stele' | 'rack' | 'target' | 'pond' | 'banner' | 'planter'
  | 'gatehouse' | 'auction' | 'sword' | 'blade' | 'spire' | 'cave' | 'crystal'
  // Cảnh sinh hoạt ở làng và phường thị, xem towns.ts
  | 'waystone' | 'abode'
  // Tông môn: tượng người lập ra, chậu lửa tím của tà tu, tinh thể linh mạch
  | 'statue' | 'brazier'
  // Lôi đài ngoài cổng nam Thiên Đô: ghế khán đài, trống trận
  | 'bench' | 'drum'
  | 'fence' | 'scarecrow' | 'clothesline' | 'trellis' | 'teatable' | 'noticeboard'
  // Cảnh vật ngoài địa danh, xem scenery.ts
  | 'railing' | 'signpost' | 'shrine' | 'resthouse' | 'cart' | 'campfire' | 'ashes' | 'log'
  | 'ruinwall' | 'ruingate' | 'column' | 'turtle' | 'tomb' | 'grave' | 'cavern' | 'ancient-tree';

/** Hàng bày trên sạp, chỉ để nhìn. */
export type Goods = 'cloth' | 'pots' | 'buns' | 'greens' | 'lanterns';

export interface Building {
  kind: BuildingKind;
  /** Giữa chân tường phía trước. Riêng lan can là chân cọc gần hơn, w và d là độ lệch tới cọc kia. */
  x: number;
  y: number;
  /** Phần chạm đất: rộng w, sâu d về phía sau. */
  w: number;
  d: number;
  /** Màu mái; cột và tường đổi theo. */
  roof?: 'brown' | 'red' | 'slate' | 'teal' | 'ice' | 'gold' | 'indigo' | 'violet';
  /** Hình lật ngược trái phải. */
  flip?: boolean;
  /** Màu đá của phế tích và bia cổ; mặc định là xám. */
  stone?: 'grey' | 'sand';
  /** Hàng trên sạp; không có thì là quầy của người bán thật. */
  goods?: Goods;
  /** Thuộc phần nào của sơn môn đổ nát; worn là còn đổ nát, người chơi dựng lại thì tắt (`WorldMap.rebuild`). */
  part?: string;
  worn?: boolean;
  /** Tượng ai: mã kiểu người và màu áo, cách nhau bằng dấu gạch đứng; không có thì chỉ còn bệ. */
  figure?: string;
}

export interface GroundPatch extends Rect {
  kind: 'dirt' | 'paving' | 'paddy' | 'rice' | 'garden' | 'trays' | 'mat' | 'ruins' | 'pier' | 'stairs' | 'emblem' | 'herbs' | 'frozen' | 'moon' | 'swords' | 'array' | 'mire' | 'flagstones' | 'waypad' | 'soil' | 'arena';
  /** Màu đá, cho sân lát, bậc thềm và sân phế tích. */
  tone?: 'plain' | 'ice' | 'dark' | 'royal' | 'sand';
  part?: string;
  worn?: boolean;
}

export interface SiteLayout {
  buildings: Building[];
  /** Vẽ theo thứ tự, mảng sau đè mảng trước. */
  patches: GroundPatch[];
  /** Những vùng không mọc cây. */
  clearings: Rect[];
}

export const around = (halfWidth: number, top: number, bottom: number): Rect => ({
  x: -halfWidth,
  y: top,
  w: halfWidth * 2,
  h: bottom - top,
});

export const house = (x: number, y: number, roof: Building['roof'], w = 56): Building => ({ kind: 'house', x, y, w, d: 20, roof });
export const prop = (kind: BuildingKind, x: number, y: number, w: number, d: number, roof?: Building['roof']): Building => ({ kind, x, y, w, d, roof });
export const lantern = (x: number, y: number) => prop('lantern', x, y, 8, 6);
export const pillar = (x: number, y: number) => prop('pillar', x, y, 14, 10);
export const crate = (x: number, y: number) => prop('crate', x, y, 12, 8);

/** Chừa cây quanh từng công trình và mảng nền; phía dưới chừa rộng hơn vì tán cây che lên trên. */
export function clearingsOf(buildings: Building[], patches: GroundPatch[]): Rect[] {
  return [
    ...patches.map((p) => ({ x: p.x - 16, y: p.y - 6, w: p.w + 32, h: p.h + (p.kind === 'herbs' || p.kind === 'stairs' ? 90 : 40) })),
    ...buildings.map((b) => ({ x: b.x - b.w / 2 - 34, y: b.y - b.d - 6, w: b.w + 68, h: b.d + 80 })),
  ];
}


/** Khuôn viên tính theo các mảng nền. */
export function extentOf({ patches }: SiteLayout): Rect {
  const x = Math.min(...patches.map((p) => p.x));
  const y = Math.min(...patches.map((p) => p.y));
  return { x, y, w: Math.max(...patches.map((p) => p.x + p.w)) - x, h: Math.max(...patches.map((p) => p.y + p.h)) - y };
}
