/** Chỗ nằm của các boss trên bản đồ: thêm bớt theo chỗ đứng, hạ rồi thì nhiều năm sau mới sống lại. */
import { ApeKing } from './apeKing.ts';
import type { Beast } from './beast.ts';
import { BeastEmperor } from './beastEmperor.ts';
import type { Boss } from './boss.ts';
import { BOSS_RESPAWN_DAYS, BOSSES, type BossDesign, type BossId, type Trophies } from './bosses.ts';
import type { Point } from './navigator.ts';
import type { Pillar } from './pillar.ts';
import { StoneKing } from './stoneKing.ts';
import { ToadKing } from './toadKing.ts';
import { VoidBeast } from './voidBeast.ts';
import { WolfKing } from './wolfKing.ts';

type Stand = (x: number, y: number) => boolean;

const KINDS: Record<BossId, new (design: BossDesign, lair: Point, canStand: Stand) => Boss> = { 'wolf-king': WolfKing, 'toad-king': ToadKing, 'ape-king': ApeKing, 'stone-king': StoneKing, 'void-beast': VoidBeast, 'beast-emperor': BeastEmperor };

export const createBoss = (design: BossDesign, lair: Point, canStand: Stand): Boss => new KINDS[design.id](design, lair, canStand);

const apart = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

/** Người chơi gần hơn chừng này thì boss có mặt; xa hơn FAR thì cất đi. */
const NEAR = 1200;
const FAR = 1500;
/** Sống lại thì không hiện ra ngay trước mặt. */
const UNSEEN = 260;
const CORPSE_SECONDS = 2;

export class Dens {
  /** Những con đang có mặt. */
  readonly bosses: Boss[] = [];
  private readonly homes: { design: BossDesign; at: Point }[];
  private readonly canStand: Stand;
  private readonly won: Trophies;

  /** won là sổ chiến tích của người chơi, dùng chung chứ không chép lại. */
  constructor(homes: { design: BossDesign; at: Point }[], canStand: Stand, won: Trophies) {
    this.homes = homes;
    this.canStand = canStand;
    this.won = won;
  }

  /** Mọi thứ đánh được: boss, lũ nó gọi tới và trụ nó dựng lên. */
  get targets(): (Boss | Beast | Pillar)[] {
    return this.bosses.flatMap((b) => [b, ...b.pack, ...b.pillars]);
  }

  /** Con đang giao đấu, để hiện thanh máu. */
  get fighting(): Boss | undefined {
    return this.bosses.find((b) => b.hostile);
  }

  /** Thêm bớt theo chỗ đứng; trả về những con vừa bị hạ. */
  update(eyes: Point[], day: number, reach = 0): Boss[] {
    const near = Math.max(NEAR, reach + 100);
    const away = (p: Point) => Math.min(...eyes.map((e) => apart(e, p)));
    const felled = this.bosses.filter((b) => b.down && !b.counted);
    for (const b of felled) b.counted = true;
    for (let i = this.bosses.length - 1; i >= 0; i--) {
      const b = this.bosses[i];
      if (b.fallen > CORPSE_SECONDS || away(b) > near + FAR - NEAR) this.bosses.splice(i, 1);
    }
    for (const { design, at } of this.homes) {
      if (away(at) > near || away(at) < UNSEEN || this.bosses.some((b) => b.design === design)) continue;
      if (design.id in this.won && day - this.won[design.id] < BOSS_RESPAWN_DAYS) continue;
      this.bosses.push(createBoss(design, at, this.canStand));
    }
    return felled;
  }
}

/** Tìm chỗ nằm của từng boss theo địa danh. */
export function densOf(sites: readonly (Point & { id: string })[]): { design: BossDesign; at: Point }[] {
  return BOSSES.map((design) => {
    const site = sites.find((s) => s.id === design.site);
    if (!site) throw new Error(`Không có địa danh "${design.site}" cho ${design.name}`);
    return { design, at: { x: site.x + design.dx, y: site.y + design.dy } };
  });
}
