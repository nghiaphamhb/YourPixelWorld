/** Ba pháp bảo Kim Đan lúc ra đòn: ấn đá, cờ trận và chuông đồng là những hình đứng giữa mọi người, trận văn và vết nứt nằm sát đất dưới chân họ. */
import { Container, Graphics, Sprite, Texture } from 'pixi.js';
import { hash2 } from '../world/noise.ts';
import type { Character } from '../sim/character.ts';
import { ARRAY_CLOSING, SEAL_FALL, SEAL_GAP, SEAL_REST, type Combat } from '../sim/combat.ts';
import type { ActorView } from './mapView.ts';
import { SKY } from './mountView.ts';
import { bellImage, FLAG_FRAMES, flagImage, sealImage, type RelicImage } from './relicArt.ts';

const clamp = (v: number) => Math.max(0, Math.min(1, v));
const ease = (v: number) => v * v * (3 - 2 * v);
const between = (a: number, b: number, share: number) => a + (b - a) * share;

/** Ấn rơi từ độ cao này; Sơn Băng nhấc lên giữa hai lần nện thì thấp hơn. */
const SEAL_SKY = 180;
const SEAL_HOP = 58;
/** Nện xong thì nằm yên, tới lúc này mới bay về tay, càng gần tay càng nhỏ. */
const SEAL_LEAVES = 0.4;
const SHRINK = [0.8, 0.6, 0.45, 0.32];
const FLAGS = 5;

interface Pose {
  picture: Picture;
  x: number;
  y: number;
  z: number;
}

interface Picture {
  texture: Texture;
  image: RelicImage;
}

/** Vẽ một lần rồi nhớ lại, vì trạng thái nào cũng lặp đi lặp lại. */
const pictures = new Map<string, Picture>();
function pictureOf(key: string, draw: () => RelicImage): Picture {
  const known = pictures.get(key);
  if (known) return known;
  const image = draw();
  const canvas = document.createElement('canvas');
  canvas.width = image.width;
  canvas.height = image.height;
  canvas.getContext('2d')!.putImageData(new ImageData(image.bytes, image.width, image.height), 0, 0);
  const texture = Texture.from(canvas);
  texture.source.scaleMode = 'nearest';
  const picture = { texture, image };
  pictures.set(key, picture);
  return picture;
}

/** Một hình đứng trên bản đồ; pose trả về undefined là lúc này không có gì. */
class RelicSprite implements ActorView {
  readonly body = new Sprite();
  readonly marks = new Container();
  private readonly pose: () => Pose | undefined;

  constructor(pose: () => Pose | undefined) {
    this.pose = pose;
    this.body.visible = false;
  }

  update(): void {
    const pose = this.pose();
    this.body.visible = pose !== undefined;
    if (!pose) return;
    const { texture, image } = pose.picture;
    this.body.texture = texture;
    this.body.zIndex = pose.z;
    this.body.position.set(Math.round(pose.x) - image.footX - 0.5, Math.round(pose.y) - image.footY - 0.5);
  }
}

/** Những gì nằm sát đất, dưới chân mọi người. */
class RelicGround implements ActorView {
  readonly body = new Graphics();
  readonly marks = new Container();
  private readonly combat: Combat;
  private readonly still: MediaQueryList;

  constructor(combat: Combat, still: MediaQueryList) {
    this.combat = combat;
    this.still = still;
    this.body.zIndex = -1;
  }

  update(): void {
    const { body } = this;
    body.clear();
    const { seal, array } = this.combat;
    if (seal) {
      const grand = seal.grand ? 2 : 1;
      if (seal.landed) {
        this.scatter(seal.x, seal.y, seal.radius, 60 * grand, 0x4f4432, 0.55);
        for (let k = 0; k < 7; k++) {
          let [x, y, angle] = [seal.x, seal.y, (k / 7) * Math.PI * 2 + 0.3];
          for (let i = 0; i < 6; i++) {
            const [nx, ny] = [x + Math.cos(angle) * 5 * grand, y + Math.sin(angle) * 4 * grand];
            this.stroke(x, y, nx, ny);
            [x, y] = [nx, ny];
            angle += (hash2(k, i, 5) - 0.5) * 1.1;
          }
        }
        body.fill({ color: 0x2a2430, alpha: 0.7 });
      }
      if (seal.slams) {
        const near = 1 - clamp(seal.left / SEAL_FALL);
        const reach = seal.radius * (0.4 + near * 0.5);
        body.ellipse(seal.x, seal.y, reach, reach * 0.5).fill({ color: 0x10142a, alpha: 0.2 + near * 0.25 });
        this.ring(seal.x, seal.y, seal.radius, 14, this.now * 0.4);
        body.fill({ color: 0xffd25e, alpha: 0.95 });
      }
    }
    if (!array) return;
    const { x, y, radius, age, beats, wait, flags } = array;
    const shown = beats ? clamp((age - 0.35) / 0.4) : clamp(wait / ARRAY_CLOSING);
    if (!shown) return;
    /** Vừa có nhịp sét thì cả trận loé lên. */
    const lit = age > 0.8 && beats ? clamp((wait - 0.6) / 0.4) : 0;
    this.scatter(x, y, radius, Math.round(radius * (2.2 + lit * 2)), 0x7a6cff, 0.45 * shown, Math.floor(this.now * 6));
    const step = flags.length === 5 ? 2 : 1;
    flags.forEach((from, i) => {
      const to = flags[(i + step) % flags.length];
      this.stroke(from.x, from.y, to.x, to.y, lit > 0.3 ? 2 : 1);
    });
    body.fill({ color: 0x8f86f2, alpha: 0.75 * shown });
    this.ring(x, y, radius, 0, 0, 2);
    this.ring(x, y, radius * 0.42, 10, -this.now * 0.3);
    body.fill({ color: 0xb0a8ff, alpha: 0.95 * shown });
    this.ring(x, y, radius - 5, 24, this.now * 0.3);
    body.fill({ color: 0xffd25e, alpha: 0.85 * shown });
    for (const flag of flags) if (age > 0.6) body.ellipse(flag.x + 2, flag.y, 6, 2).fill({ color: 0x10142a, alpha: 0.3 * shown });
  }

  private get now(): number {
    return this.still.matches ? 0 : performance.now() / 1000;
  }

  private stroke(x0: number, y0: number, x1: number, y1: number, wide = 1): void {
    const steps = Math.max(1, Math.round(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
    for (let i = 0; i <= steps; i++) this.body.rect(Math.round(between(x0, x1, i / steps)), Math.round(between(y0, y1, i / steps)), wide, wide);
  }

  /** Vòng tròn nhìn nghiêng; dashes khác 0 thì đứt khúc và xoay theo turn. */
  private ring(x: number, y: number, radius: number, dashes: number, turn: number, wide = 1): void {
    const count = Math.round(radius * 5);
    for (let i = 0; i < count; i++) {
      if (dashes && (((i / count) * dashes + turn) % 1 + 1) % 1 > 0.6) continue;
      const angle = (i / count) * Math.PI * 2;
      this.body.rect(Math.round(x + Math.cos(angle) * radius), Math.round(y + Math.sin(angle) * radius * 0.8), wide, wide);
    }
  }

  private scatter(x: number, y: number, radius: number, count: number, color: number, alpha: number, seed = 0): void {
    for (let i = 0; i < count; i++) {
      const angle = hash2(i, seed, 1) * Math.PI * 2;
      const reach = Math.sqrt(hash2(i, seed, 2)) * radius;
      this.body.rect(Math.round(x + Math.cos(angle) * reach), Math.round(y + Math.sin(angle) * reach * 0.8), 1, 1);
    }
    this.body.fill({ color, alpha });
  }
}

/** Mọi hình của ba món, thêm vào bản đồ một lần rồi tự hiện tự ẩn. */
export function relicViews(combat: Combat, player: Character): ActorView[] {
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const hand = () => ({ x: player.x, y: player.y - 14 - player.altitude });

  const seal = (): Pose | undefined => {
    const { seal } = combat;
    if (!seal) return undefined;
    const size = seal.grand ? 2 : 1;
    if (!seal.slams && seal.left < SEAL_LEAVES) {
      const share = 1 - seal.left / SEAL_LEAVES;
      const shrunk = size * SHRINK[Math.min(SHRINK.length - 1, Math.floor(share * SHRINK.length))];
      const to = hand();
      return { picture: pictureOf(`seal ${shrunk}`, () => sealImage(shrunk)), x: between(seal.x, to.x, share), y: between(seal.y, to.y, share) - Math.sin(share * Math.PI) * 30, z: SKY };
    }
    let height = 0;
    if (!seal.landed) height = SEAL_SKY * (1 - (1 - clamp(seal.left / SEAL_FALL)) ** 2.2);
    else if (seal.slams) {
      const since = SEAL_GAP - seal.left;
      height = SEAL_HOP * (seal.left > 0.22 ? ease(clamp((since - 0.2) / (SEAL_GAP - 0.42))) : 1 - (1 - seal.left / 0.22) ** 2);
    }
    // Vừa chạm đất thì nảy một pixel.
    const jolt = height === 0 && !still.matches && (seal.slams ? SEAL_GAP : SEAL_REST) - seal.left < 0.12 ? Math.floor(seal.left * 40) % 2 : 0;
    return { picture: pictureOf(`seal ${size}`, () => sealImage(size)), x: seal.x, y: seal.y + 4 * size - height + jolt, z: seal.y + 4 };
  };

  const flag = (i: number) => (): Pose | undefined => {
    const { array } = combat;
    const spot = array?.flags[i];
    if (!array || !spot) return undefined;
    const out = array.beats ? clamp((array.age - i * 0.05) / 0.5) : clamp(array.wait / ARRAY_CLOSING);
    if (!out) return undefined;
    const from = hand();
    const frame = still.matches ? 0 : Math.floor(array.age * 14 + i * 3) % FLAG_FRAMES;
    const lit = array.age > 0.8 && array.beats > 0 && array.wait > 0.85;
    return {
      picture: pictureOf(`flag ${frame} ${lit}`, () => flagImage(frame, lit)),
      x: between(from.x, spot.x, out),
      y: between(from.y, spot.y, out) - Math.sin(out * Math.PI) * 46,
      z: out < 1 ? SKY : spot.y,
    };
  };

  const bell = (): Pose | undefined => {
    const { shell } = combat;
    if (!shell) return undefined;
    const cracks = shell.most - shell.blocks;
    const golden = shell.wave > 0;
    const lit = shell.rung < 0.14;
    const sway = lit && !still.matches ? (Math.floor(shell.rung * 50) % 2 ? 1 : -1) : 0;
    const drop = 90 * (1 - clamp(shell.age / 0.2) ** 2);
    return { picture: pictureOf(`bell ${cracks} ${lit} ${golden}`, () => bellImage(cracks, lit, golden)), x: player.x + sway, y: player.y + 4 - player.altitude - drop, z: player.altitude > 0 ? SKY + 2 : player.y + 1 };
  };

  return [new RelicGround(combat, still), new RelicSprite(seal), ...Array.from({ length: FLAGS }, (_, i) => new RelicSprite(flag(i))), new RelicSprite(bell)];
}
