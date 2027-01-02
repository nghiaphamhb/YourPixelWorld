/**
 * Chỗ dùng cho luật tông môn: cổng sơn môn, linh mạch, và chiến địa khi có đại chiến. Luật ở `src/sim/sects.ts`, `duties.ts`, `battle.ts`.
 * Toạ độ cổng và chiến địa lệch so với tâm địa danh, bằng pixel thế giới.
 */
import { DETAIL } from './map.ts';
import { SPOTS } from './scenery.ts';

type Spot = readonly [dx: number, dy: number];
interface Ground {
  gate: Spot;
  centre: Spot;
  /** Chỗ người chơi hiện ra, chỗ hai phe dàn quân, chỗ dựng ba trụ. */
  entry: Spot;
  ours: Spot;
  theirs: Spot;
  pillars: readonly Spot[];
}

/** Giữ sơn môn thì đánh ở bãi đất trước cổng: trụ dựng ngang đường, địch từ phía nam kéo lên. */
const before = (gate: number): Ground => ({
  gate: [0, gate + 40],
  centre: [0, gate + 210],
  entry: [0, gate + 66],
  ours: [0, gate + 92],
  theirs: [0, gate + 420],
  pillars: [[-170, gate + 150], [0, gate + 190], [170, gate + 150]],
});

/** Tra theo mã địa danh. */
export const GROUNDS: Record<string, Ground> = {
  'van-an-tong': before(340),
  'thai-hu-kiem-phai': before(400),
  'han-nguyet-cung': before(380),
  'di-chi-lac-ha': before(204),
  // Đánh vào Hắc Uyên Giáo thì đánh ngay trong sân của chúng.
  'hac-uyen-giao': { gate: [0, 266], centre: [0, 20], entry: [0, 176], ours: [0, 150], theirs: [0, -82], pillars: [[-170, 6], [0, -34], [170, 6]] },
};

/** Chỗ đệ tử ngồi luyện công trong sân di chỉ Lạc Hà Môn, khi đã có người dựng lại. */
export const SEATS: readonly Spot[] = [[-92, -18], [92, -18], [-60, 36], [60, 36], [-118, 62], [118, 62], [-30, 64], [30, 64], [226, 118], [-196, 108]];

/** Linh mạch của từng tông môn, theo thứ tự trong SPOTS. */
const VEIN_OF = ['van-an-tong', 'thai-hu-kiem-phai', 'han-nguyet-cung', 'di-chi-lac-ha'];
export const veinOf = (site: string): { x: number; y: number } => {
  const [x, y] = SPOTS.vein[VEIN_OF.indexOf(site)];
  return { x: x * DETAIL, y: y * DETAIL };
};
