/** Biểu tượng và chỗ đặt tên của địa danh khi thu nhỏ bản đồ. */
import type { SiteType } from '../world/map.ts';

/** Zoom dưới mức này thì bản đồ thành tấm bản đồ để tìm đường: có biểu tượng, và thấy lại địa hình nơi đã đi qua. */
export const CHART_ZOOM = 0.15;
/** Từ đây trở xuống địa hình bắt đầu hiện lại, tới CHART_ZOOM thì hiện hẳn. */
const CHART_FADE = 0.3;
export const chartness = (zoom: number): number => Math.max(0, Math.min(1, (CHART_FADE - zoom) / (CHART_FADE - CHART_ZOOM)));

/** Mỗi ký tự là một ô ICON_PIXEL pixel màn hình; k là viền tối. */
export const ICON_PIXEL = 2;
export const SITE_ICONS: Record<SiteType, { rows: string[]; colors: Record<string, string> }> = {
  village: { rows: ['....k....', '...krk...', '..krrrk..', '.krrrrrk.', 'krrrrrrrk', '.kwwwwwk.', '.kwwdwwk.', '.kkkkkkk.'], colors: { k: '#16283f', r: '#c98a4a', w: '#f3ecd6', d: '#6b4a2a' } },
  city: { rows: ['kkk.k.kkk', 'krk.r.krk', 'krkkrkkrk', 'krrrrrrrk', 'kwwwwwwwk', 'kwwkkkwwk', 'kwwkdkwwk', 'kkkkkkkkk'], colors: { k: '#16283f', r: '#d8553f', w: '#f3ecd6', d: '#6b4a2a' } },
  sect: { rows: ['....k....', '...ktk...', '.kktttkk.', 'ktttttttk', '.kkwwwkk.', '.ktttttk.', 'ktttttttk', '.kwwdwwk.', '.kkkkkkk.'], colors: { k: '#16283f', t: '#4fb8a4', w: '#f3ecd6', d: '#6b4a2a' } },
  port: { rows: ['...kkk...', '...kbk...', '.kkkbkkk.', '.kbbbbbk.', '.kkkbkkk.', 'kbkkbkkbk', 'kbbkbkbbk', '.kbbbbbk.', '..kkkkk..'], colors: { k: '#16283f', b: '#8fd0ff' } },
  ruin: { rows: ['.kkkk....', '.kppk....', '.kppkkkk.', '.kppkppk.', '.kppkppk.', '.kppkppk.', 'kkkkkkkkk', 'kpppppppk', 'kkkkkkkkk'], colors: { k: '#16283f', p: '#d79bff' } },
};
export const ICON_SIZE = 9 * ICON_PIXEL;

/** Chỗ nào quan trọng hơn thì được giữ tên khi chật. */
export const SITE_RANK: Record<SiteType, number> = { city: 0, village: 1, sect: 2, port: 3, ruin: 4 };

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

const GAP = 3;
/** Hai biểu tượng gần nhau hơn chừng này pixel thì chỉ hiện cái quan trọng hơn. */
const CROWDED = ICON_SIZE * 0.6;
const overlaps = (a: Box, b: Box) => Math.abs(a.x - b.x) * 2 < a.w + b.w && Math.abs(a.y - b.y) * 2 < a.h + b.h;

/**
 * Xếp tên sao cho không chữ nào đè lên chữ hay biểu tượng khác. Mọi hộp tính theo tâm, thứ đứng trước được chọn trước.
 * places: biểu tượng kèm cỡ chữ; regions: tên vùng, chỉ dịch lên xuống. Không còn chỗ thì bỏ trống.
 * width: bề rộng màn hình; tên ưu tiên chỗ không bị mép màn hình cắt.
 */
export function arrange(places: readonly Box[], regions: readonly Box[], width = Infinity): { icons: boolean[]; names: (Box | undefined)[]; regions: (Box | undefined)[] } {
  const taken: Box[] = [];
  const icons = places.map(({ x, y }) => {
    if (taken.some((t) => Math.hypot(t.x - x, t.y - y) < CROWDED)) return false;
    taken.push({ x, y, w: ICON_SIZE, h: ICON_SIZE });
    return true;
  });
  const settle = (choices: Box[]) => {
    const free = choices.filter((c) => !taken.some((t) => overlaps(c, t)));
    const box = free.find((c) => c.x * 2 >= c.w && (width - c.x) * 2 >= c.w) ?? free[0];
    if (box) taken.push(box);
    return box;
  };
  const names = places.map(({ x, y, w, h }, i) => {
    if (!icons[i]) return undefined;
    const [dx, dy] = [(ICON_SIZE + w) / 2 + GAP, (ICON_SIZE + h) / 2];
    return settle([[0, dy], [0, -dy], [dx, 0], [-dx, 0], [dx, dy / 2], [-dx, dy / 2], [dx, -dy / 2], [-dx, -dy / 2]].map(([ox, oy]) => ({ x: x + ox, y: y + oy, w, h })));
  });
  return { icons, names, regions: regions.map(({ x, y, w, h }) => settle([0, -1, 1, -2, 2].map((n) => ({ x, y: y + n * h, w, h })))) };
}
