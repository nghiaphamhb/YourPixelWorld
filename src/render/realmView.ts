/** Bí cảnh: cửa vòm sáng ngọc, linh nhãn trên nền lát, và màn sương quanh đảo. Chỉ để nhìn, luật ở src/sim/secretRealm.ts. */
import { Container, Sprite, Texture } from 'pixi.js';
import { EYE_SECONDS, type Eye } from '../sim/secretRealm.ts';
import type { Isle } from '../world/isle.ts';
import { hash2 } from '../world/noise.ts';
import type { PooledView } from './actorPool.ts';
import type { Camera } from './camera.ts';
import type { ActorView } from './mapView.ts';

export const REALM_COLOR = '#7ff0dc';
const FRAMES = 8;
const FRAME_MS = 120;

/** Cửa: vòm đá mảnh, bên trong là mặt nước ngọc xoáy. */
export const GATE = { width: 47, height: 64 };
const STONE = { light: '#c9d6cf', mid: '#93a8a2', dark: '#5b706f' };
const SWIRL = ['#1c6f78', '#2fa39c', '#6fe0cc', '#d8fff2'];
const PINK = '#f4a8cf';

const cache = new Map<string, Texture>();
function remember(key: string, width: number, height: number, paint: (ctx: CanvasRenderingContext2D) => void): Texture {
  const known = cache.get(key);
  if (known) return known;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  paint(canvas.getContext('2d')!);
  const texture = Texture.from(canvas);
  texture.source.scaleMode = 'nearest';
  cache.set(key, texture);
  return texture;
}
/** Dùng chung cho mọi thứ nhấp nháy ở đây; người chơi bật giảm chuyển động thì đứng yên. */
const still = matchMedia('(prefers-reduced-motion: reduce)');
const frameNow = () => (still.matches ? 0 : Math.floor(performance.now() / FRAME_MS) % FRAMES);

function gate(frame: number): Texture {
  return remember(`gate|${frame}`, GATE.width, GATE.height, (ctx) => {
    const put = (x: number, y: number, color: string) => {
      ctx.fillStyle = color;
      ctx.fillRect(x, y, 1, 1);
    };
    const cx = (GATE.width - 1) / 2;
    const [cy, rx, ry] = [25, 19, 23];
    const foot = GATE.height - 5;
    for (let y = 0; y < GATE.height; y++) {
      for (let x = 0; x < GATE.width; x++) {
        // Nửa trên là vòm, nửa dưới là hai trụ thẳng.
        const d = y < cy ? Math.hypot((x - cx) / rx, (y - cy) / ry) : Math.abs(x - cx) / rx;
        if (y > foot || d > 1.16) continue;
        if (d > 0.86) {
          const joint = y < cy ? Math.floor(Math.atan2(y - cy, x - cx) * 7) !== Math.floor(Math.atan2(y - cy, x + 1 - cx) * 7) : (y - cy) % 9 === 8;
          put(x, y, joint ? STONE.dark : x < cx ? (d > 1.06 ? STONE.light : STONE.mid) : d > 1.06 ? STONE.dark : STONE.mid);
          continue;
        }
        const [u, v] = [x - cx, (y - 31) * 0.62];
        const swirl = Math.sin(Math.atan2(v, u) * 2 + Math.hypot(u, v) * 0.62 - (frame / FRAMES) * Math.PI * 2);
        const glow = 1 - Math.hypot(u, v) / 20;
        put(x, y, SWIRL[Math.max(0, Math.min(3, Math.floor(glow * 2.2 + swirl * 0.9 + 0.75)))]);
      }
    }
    // Bệ đá, viên ngọc trên đỉnh vòm, và cánh hoa bay ra.
    for (let y = foot + 1; y < GATE.height; y++) for (let x = y - foot > 2 ? 0 : 2; x < GATE.width - (y - foot > 2 ? 0 : 2); x++) put(x, y, y === foot + 1 || y === foot + 3 ? STONE.light : x % 11 === 10 ? STONE.dark : STONE.mid);
    for (const [x, y] of [[-1, 2], [0, 1], [0, 2], [0, 3], [1, 2]]) put(cx + x, y, x || y !== 2 ? '#6fe0cc' : '#ffffff');
    for (let n = 0; n < 5; n++) {
      const t = (frame / FRAMES + n * 0.21) % 1;
      put(Math.round(cx + (hash2(n, 3, 61) - 0.5) * 22 + Math.sin(t * 6 + n) * 2), Math.round(54 - t * 38), n % 2 ? PINK : '#ffffff');
    }
  });
}

export class GateView implements PooledView {
  readonly body = new Sprite();
  readonly marks = new Container();

  constructor({ x, y }: { x: number; y: number }) {
    this.body.position.set(Math.floor(x) - (GATE.width >> 1), Math.floor(y) - GATE.height + 1);
    this.body.zIndex = y;
  }

  update(): void {
    this.body.texture = gate(frameNow());
  }

  destroy(): void {
    this.body.destroy();
    this.marks.destroy();
  }
}

/** Linh nhãn: một mắt nước tròn trên đất; còn bị giữ thì mờ, mở ra thì sáng và linh khí bốc lên, cạn thì xám. */
const POOL = { rx: 27, ry: 15 };
/** Linh khí bốc cao chừng này pixel trên mặt nước. */
const PLUME = 46;
const TONES: Record<Eye['state'], string[]> = {
  guarded: ['#2b5a63', '#35757a', '#47908f', '#6bb3aa'],
  open: ['#1f8f93', '#39c4b6', '#8ff5dd', '#f2fffa'],
  dry: ['#4d5a58', '#5f6d69', '#6f7d78', '#87948e'],
};

function pool(state: Eye['state'], fill: number, frame: number): Texture {
  return remember(`pool|${state}|${fill}|${frame}`, POOL.rx * 2 + 7, POOL.ry * 2 + 7, (ctx) => {
    const [cx, cy] = [POOL.rx + 3, POOL.ry + 3];
    const tones = TONES[state];
    for (let y = 0; y < POOL.ry * 2 + 7; y++) {
      for (let x = 0; x < POOL.rx * 2 + 7; x++) {
        const d = Math.hypot((x - cx) / POOL.rx, (y - cy) / POOL.ry);
        if (d > 1.1) continue;
        const angle = Math.atan2((y - cy) / POOL.ry, (x - cx) / POOL.rx);
        if (d > 0.9) {
          const joint = Math.abs(Math.sin(angle * 7)) < 0.16;
          ctx.fillStyle = joint ? STONE.dark : y < cy ? STONE.light : STONE.mid;
        } else {
          // Nước cạn dần vào giữa.
          const wet = d < 0.25 + 0.65 * (fill / 4);
          const ripple = Math.sin(d * 13 - (frame / FRAMES) * Math.PI * 2 + Math.sin(angle * 3) * 0.6);
          ctx.fillStyle = wet || state !== 'open' ? tones[Math.max(0, Math.min(3, Math.floor((1 - d) * 2.4 + ripple * 0.7 + 0.5)))] : TONES.dry[1];
        }
        ctx.fillRect(x, y, 1, 1);
      }
    }
  });
}

function plume(frame: number): Texture {
  return remember(`plume|${frame}`, POOL.rx * 2, PLUME, (ctx) => {
    for (let n = 0; n < 22; n++) {
      const t = (frame / FRAMES + hash2(n, 1, 62)) % 1;
      const side = hash2(n, 2, 62) - 0.5;
      const x = Math.round(POOL.rx + side * POOL.rx * 1.6 * (1 - t * 0.5) + Math.sin(t * 7 + n) * 1.5);
      const y = Math.round(PLUME - 2 - t * (PLUME - 8));
      const big = t < 0.55 && n % 3 === 0;
      ctx.fillStyle = n % 4 === 0 ? PINK : t < 0.5 ? '#eafff8' : '#8ff5dd';
      ctx.fillRect(x, y, big ? 2 : 1, big ? 2 : n % 2 ? 2 : 1);
    }
  });
}

/** ground nằm dưới chân mọi người, plume bốc lên trước mặt người ngồi. */
export class EyeView implements PooledView {
  readonly body = new Sprite();
  readonly marks = new Container();
  private readonly eye: Eye;
  private readonly layer: 'ground' | 'plume';

  constructor(eye: Eye, layer: 'ground' | 'plume') {
    this.eye = eye;
    this.layer = layer;
    const [x, y] = [Math.round(eye.x), Math.round(eye.y)];
    if (layer === 'ground') {
      this.body.position.set(x - POOL.rx - 3, y - POOL.ry - 3);
      this.body.zIndex = -3;
    } else {
      this.body.position.set(x - POOL.rx, y - PLUME + 6);
      this.body.zIndex = y + POOL.ry;
    }
  }

  update(): void {
    const { eye, layer, body } = this;
    if (layer === 'ground') body.texture = pool(eye.state, Math.ceil((eye.left / EYE_SECONDS) * 4), eye.state === 'dry' ? 0 : frameNow());
    else {
      body.visible = eye.state === 'open';
      if (body.visible) body.texture = plume(frameNow());
    }
  }

  destroy(): void {
    this.body.destroy();
    this.marks.destroy();
  }
}

/** Màn sương: một dải mây thấp trôi chậm trên biển quanh đảo, dày tới mức không thấy bên trong. */
const PUFF = { width: 150, height: 54 };
const PUFFS = 340;
const BAND = { inner: 230, outer: 20 };
const PUFF_KINDS = 4;

function puff(kind: number): Texture {
  return remember(`puff|${kind}`, PUFF.width, PUFF.height, (ctx) => {
    const lobes = Array.from({ length: 6 }, (_, i) => ({ x: 24 + hash2(i, kind, 63) * (PUFF.width - 48), y: 26 + hash2(i, kind, 64) * 14, r: 13 + hash2(i, kind, 65) * 11 }));
    for (let y = 0; y < PUFF.height; y++) {
      for (let x = 0; x < PUFF.width; x++) {
        const depth = Math.max(...lobes.map((l) => 1 - Math.hypot(x - l.x, (y - l.y) * 1.35) / l.r));
        if (depth <= 0) continue;
        // Mép sương thưa dần bằng chấm, không dùng độ trong.
        if (depth < 0.3 && ((x * 7 + y * 3) % 10) / 10 > depth / 0.3) continue;
        ctx.fillStyle = depth > 0.5 && y < 30 ? '#f4fbff' : y > 38 ? '#b7cfdb' : '#d6e7ee';
        ctx.fillRect(x, y, 1, 1);
      }
    }
  });
}

export class VeilView implements ActorView {
  readonly body = new Container();
  readonly marks = new Container();
  private readonly isle: Isle;
  private built = false;

  constructor(isle: Isle) {
    this.isle = isle;
    this.body.zIndex = 1e6;
  }

  update(camera: Camera): void {
    const { centre, veil } = this.isle;
    const reach = veil + PUFF.width;
    const [x, y] = camera.toScreen(centre.x, centre.y);
    const far = reach * camera.zoom;
    this.body.visible = x > -far && y > -far && x < camera.viewWidth + far && y < camera.viewHeight + far;
    if (!this.body.visible) return;
    if (!this.built) this.build();
    const time = still.matches ? 0 : performance.now() / 1000;
    this.body.children.forEach((sprite, n) => {
      const angle = (n / PUFFS) * Math.PI * 2;
      const radius = veil - BAND.outer - hash2(n, 2, 66) * (BAND.inner - BAND.outer);
      sprite.position.set(Math.round(centre.x + Math.cos(angle) * radius - PUFF.width / 2 + Math.sin(time * 0.12 + n * 1.7) * 26), Math.round(centre.y + Math.sin(angle) * radius - PUFF.height / 2));
    });
  }

  private build(): void {
    this.built = true;
    for (let n = 0; n < PUFFS; n++) this.body.addChild(new Sprite(puff(n % PUFF_KINDS)));
  }
}
