/** Đàn yêu thú nhắm vào một người khác chứ không phải người chơi: trận hộ pháp và chuyến hộ tống dùng chung. Sức chúng theo bậc người chơi. */
import { Beast } from './beast.ts';
import { realmOf, STAGES } from './cultivation.ts';
import type { Point } from './navigator.ts';
import type { Rover } from './rover.ts';
import { roverDamage, roverHealth } from './rovers.ts';
import { SPECIES, type Species, type SpeciesId } from './species.ts';

/** Yêu thú hiện ra ở vòng này quanh người bị nhắm, từ những hướng chạy thẳng tới được. */
const RING = 210;
const DIRECTIONS = 12;
/** Mỗi giây lấy đà và nghỉ của một con bằng chừng này phần khí huyết của người bị cắn, nên con đánh chậm thì cắn nặng. */
const BITE = 0.025;
const SIGHT = 340;
const LEAST_SPEED = 62;
const CORPSE_SECONDS = 2;

/** Con nào kéo tới theo cảnh giới người chơi: nhẹ hay nặng, chịu được mấy nhát thường, đánh người chơi đau bằng mấy phần một tu sĩ cùng bậc. */
export interface Raider {
  id: SpeciesId;
  hits: number;
  harm: number;
}
export const RAIDERS: { light: Raider[]; heavy: Raider[] }[] = [
  { light: [{ id: 'wolf', hits: 3, harm: 0.4 }, { id: 'bat', hits: 2.5, harm: 0.3 }], heavy: [{ id: 'boar', hits: 4.5, harm: 0.6 }] },
  { light: [{ id: 'bat', hits: 2.5, harm: 0.3 }, { id: 'boar', hits: 3.5, harm: 0.5 }], heavy: [{ id: 'bear', hits: 5, harm: 0.8 }] },
  { light: [{ id: 'leopard', hits: 3.5, harm: 0.4 }, { id: 'bear', hits: 4, harm: 0.6 }], heavy: [{ id: 'fiend', hits: 6, harm: 0.8 }] },
  { light: [{ id: 'leopard', hits: 3.5, harm: 0.4 }, { id: 'fiend', hits: 4, harm: 0.6 }], heavy: [{ id: 'wyrm', hits: 6.5, harm: 0.8 }] },
];
export type Weight = keyof (typeof RAIDERS)[number];
/** Từ Kim Đan thì người chơi có nhiều kỹ năng và pháp bảo, mỗi đợt thêm một con nhẹ. */
const CROWDED = 2;

/** Yêu thú đánh theo sức người chơi: cùng hình dáng, cách đánh, nhưng sức thì theo bậc người chơi, và không rơi gì. */
export function raider({ id, hits, harm }: Raider, rank: number): Species {
  const species = SPECIES.find((s) => s.id === id)!;
  const like = { kind: 'drifter', rank, level: STAGES[rank].level, name: '', look: '', robe: 0 } as const;
  return {
    ...species,
    stage: STAGES[Math.max(1, rank - 1)].id,
    health: Math.round((roverHealth(like) / 11) * hits),
    damage: Math.round(roverDamage(like) * harm),
    venom: undefined,
    speed: Math.max(LEAST_SPEED, species.speed),
    sight: SIGHT,
    timid: false,
    loot: [],
  };
}

/** Những hướng mà yêu thú chạy thẳng tới được chỗ này. */
export function approaches(at: Point, canStand: (x: number, y: number) => boolean): Point[] {
  return Array.from({ length: DIRECTIONS }, (_, i) => {
    const angle = (i / DIRECTIONS) * Math.PI * 2;
    return { x: at.x + Math.cos(angle) * RING, y: at.y + Math.sin(angle) * RING };
  }).filter((p) => {
    for (let d = 1; d > 0.05; d -= 0.04) if (!canStand(at.x + (p.x - at.x) * d, at.y + (p.y - at.y) * d)) return false;
    return true;
  });
}

export class Pack {
  readonly beasts: Beast[] = [];
  private readonly victim: Rover;
  /** rank là bậc người chơi lúc bắt đầu. */
  private readonly rank: number;
  private readonly canStand: (x: number, y: number) => boolean;
  private readonly random: () => number;
  private readonly menaces = new Set<Beast>();
  /** Những con đã báo là bị hạ, còn nằm đó chờ dọn xác. */
  private readonly counted = new WeakSet<Beast>();

  constructor(victim: Rover, rank: number, canStand: (x: number, y: number) => boolean, random: () => number) {
    this.victim = victim;
    this.rank = rank;
    this.canStand = canStand;
    this.random = random;
  }

  /** Mọi con đã gục. */
  get cleared(): boolean {
    return this.beasts.every((b) => b.down);
  }

  /** Dọn xác và những con đã chạy khuất; going là trận còn đang diễn ra. Trả về những con vừa bị hạ. */
  sweep(going: boolean): Beast[] {
    const felled = this.beasts.filter((b) => b.down && !this.counted.has(b));
    for (const b of felled) this.counted.add(b);
    for (let i = this.beasts.length - 1; i >= 0; i--) {
      const b = this.beasts[i];
      if (b.down ? b.fallen > CORPSE_SECONDS : !going && b.idle) this.beasts.splice(i, 1);
      // Mất dấu người chơi thì quay lại với người đang bị nhắm.
      else if (going && !b.down && !b.hostile) b.rouse();
    }
    return felled;
  }

  /** Một đợt kéo tới, mỗi con một hướng. key để phân biệt các con với nhau. */
  summon(weights: readonly Weight[], at: Point, key: string): void {
    const { rank, random } = this;
    const realm = realmOf(STAGES[rank]);
    const ways = approaches(at, this.canStand);
    const first = Math.floor(random() * ways.length);
    const wave = [...weights, ...(realm >= CROWDED ? (['light'] as const) : [])];
    wave.forEach((weight, i, all) => {
      const spot = ways[(first + Math.floor((i * ways.length) / all.length)) % ways.length] ?? at;
      const choices = RAIDERS[realm][weight];
      const species = raider(choices[Math.floor(random() * choices.length)], rank);
      const beast = new Beast(species, `${key}${i}`, spot, 0, this.canStand);
      beast.victim = this.victim;
      beast.signs.push({ kind: 'dust', ...spot });
      beast.rouse();
      this.beasts.push(beast);
    });
  }

  /** Những con vừa hạ đòn xuống thì cắn người bị nhắm; trả về true nếu họ không trụ nổi nữa. */
  maul(): boolean {
    return this.beasts.some((b) => this.bite(b));
  }

  /** Thôi đánh: bỏ chạy tản ra. */
  scatter(): void {
    this.menaces.clear();
    for (const beast of this.beasts) beast.scatter();
  }

  private bite(beast: Beast): boolean {
    const { menaces, victim } = this;
    if (beast.down || beast.dazed) menaces.delete(beast);
    else if (beast.threat > 0) {
      if (beast.quarry) menaces.add(beast);
    } else if (menaces.delete(beast)) {
      const { windup, rest } = beast.species;
      beast.signs.push({ kind: 'maul', x: victim.x, y: victim.y, left: beast.x > victim.x });
      return victim.wear(BITE * (windup + rest));
    }
    return false;
  }
}
