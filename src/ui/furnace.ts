/** Hình lò đan: nguội thì đứng yên, đang luyện thì lửa cháy và linh khí bốc lên. */
import { pixelCanvas } from './skillIcons.ts';

const COLORS: Record<string, string> = { a: '#8f6a3c', h: '#c99a58', d: '#553a20', g: '#e0b04c', G: '#a87832', k: '#1c110b', f: '#3a2718' };
/** Nửa trái, nửa phải lật lại rồi tô tối hơn vì ánh sáng tới từ trên bên trái. */
const HALF = [
  '...........g',
  '..........gg',
  '..........gd',
  '........aaaa',
  '......aaaaaa',
  '....aaaaaaaa',
  '...ggggggggg',
  '.gg.dddddddd',
  'g..aaaaaaaaa',
  'g.aaaaaaaaaa',
  'gggaaaaaaaaa',
  '..aaaaaaaaaa',
  '..aaaakkkkkk',
  '..aaakkfffff',
  '..aaakffffff',
  '...aaakkkkkk',
  '...aaaaaaaaa',
  '....gggggggg',
  '....dd......',
  '...ddd......',
  '...dd.......',
  '..ddd.......',
];
const BODY = HALF.map((half) =>
  [...half, ...[...half].reverse()]
    .map((c, x) => (c === 'a' ? (x >= 5 && x <= 7 ? 'h' : x >= 17 ? 'd' : 'a') : c === 'g' && x >= 14 ? 'G' : c))
    .join(''),
);
const WIDTH = BODY[0].length;

const FLAME_COLORS: Record<string, string> = { r: '#d9502e', o: '#f08a2c', y: '#ffd25e', w: '#fff3c4' };
/** Lửa giữa ba chân lò, mỗi khung một hình. */
const FLAMES = [
  ['....r..r....', '..r.rr.or.r.', '..rorooyor.r', '.rroyyyyoorr'],
  ['...r....r...', '.r.rr.ro.r..', '.rrooroyorr.', '.rroyyyyyorr'],
  ['.....r....r.', '..rr.or.rr..', 'r.royoroor..', 'rrooyyyyorr.'],
];
/** Vừa trúng lửa: lửa trùm lên hai bên thân lò. */
const FLARE = [
  ['..r..................r..', '..r...r..........r...r..', '.rr..rr..........rr..rr.', '.ror.ror........ror.ror.', '.rorrroor......roorrror.', 'rroorooor......rooorooor', 'rooyooyor......royooyoor', 'royyoyyoorroorrooyyoyyor', 'roywyyyyooyyyyooyyyywyor'],
  ['.....r............r.....', '.r...r............r...r.', '.rr.rr............rr.rr.', '.ror.rr..........rr.ror.', 'rroorror........rorroorr', 'rooroooor......rooooroor', 'royooyyor......royyooyor', 'royyyoyooroorroooyoyyyor', 'rywyyyyyoyyyyyyoyyyyywyr'],
];
/** Chỗ dành cho linh khí bốc lên trên nắp lò. */
const HEADROOM = 8;
const WISPS = [
  { x: 11, from: 0 },
  { x: 15, from: 3 },
  { x: 8, from: 5 },
];
const SWAY = [0, 1, 1, 0, -1, -1];
const FRAME_MS = 130;
const FLARE_MS = 600;

const sized = (canvas: HTMLCanvasElement) => {
  canvas.classList.add('furnace');
  canvas.setAttribute('aria-hidden', 'true');
  return canvas;
};

/** Lò nguội, dùng làm hình tĩnh. */
export const coldFurnace = (): HTMLCanvasElement => sized(pixelCanvas(BODY, COLORS));

export class BurningFurnace {
  readonly canvas = sized(document.createElement('canvas'));
  private readonly ctx: CanvasRenderingContext2D;
  private readonly still = matchMedia('(prefers-reduced-motion: reduce)');
  private flareUntil = 0;
  private shown = '';

  constructor() {
    this.canvas.classList.add('pixels');
    this.canvas.width = WIDTH;
    this.canvas.height = BODY.length + HEADROOM;
    this.ctx = this.canvas.getContext('2d')!;
  }

  /** Thêm lửa trúng lúc. */
  flare(): void {
    this.flareUntil = performance.now() + FLARE_MS;
  }

  calm(): void {
    this.flareUntil = 0;
  }

  update(): void {
    const now = performance.now();
    const flaring = now < this.flareUntil;
    const frame = this.still.matches ? 0 : Math.floor(now / FRAME_MS);
    const key = `${frame} ${flaring}`;
    if (key === this.shown) return;
    this.shown = key;
    this.ctx.clearRect(0, 0, WIDTH, this.canvas.height);
    if (flaring) this.paint(FLARE[frame % FLARE.length], FLAME_COLORS, 0, this.canvas.height - FLARE[0].length);
    this.paint(BODY, COLORS, 0, HEADROOM);
    // Miệng lò đỏ rực.
    this.paint(['.oooooooooo.', 'wyywyywyywyy'], FLAME_COLORS, 6, HEADROOM + 13);
    this.paint(FLAMES[frame % FLAMES.length], FLAME_COLORS, 6, HEADROOM + 18);
    this.paintWisps(frame);
  }

  private paintWisps(frame: number): void {
    for (const { x, from } of WISPS) {
      for (let i = 0; i < 3; i++) {
        const y = HEADROOM - 1 - ((Math.floor(frame / 2) + from + i) % HEADROOM);
        this.dot(x + SWAY[(y + from) % SWAY.length], y, y < 3 ? '#4d9c92' : '#8cf2e0');
      }
    }
  }

  private paint(rows: string[], colors: Record<string, string>, left: number, top: number): void {
    rows.forEach((row, y) => [...row].forEach((c, x) => colors[c] && this.dot(left + x, top + y, colors[c])));
  }

  private dot(x: number, y: number, color: string): void {
    this.ctx.fillStyle = color;
    this.ctx.fillRect(x, y, 1, 1);
  }
}
