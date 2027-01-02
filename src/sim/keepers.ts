/** Con đầu đàn canh trong hang động: có người vào thì lao ra, người chạy thoát thì nó về hang và hồi đầy máu. Không phải tổ nên không có trong Wilds. */
import { Beast, CHIEF_RANKS } from './beast.ts';
import { soulId } from './beastSouls.ts';
import { stageById, STAGES } from './cultivation.ts';
import type { FortuneRank, Place } from './fortunes.ts';
import type { ItemId } from './items.ts';
import type { Point } from './navigator.ts';
import { SPECIES, type Species, type SpeciesId } from './species.ts';

/** Loài canh hang theo hạng, lần lượt cho từng hang theo thứ tự trong SPOTS. Loài nào cũng phải có thú hồn. */
const KEEPERS: Record<FortuneRank, SpeciesId[]> = { 1: ['bear', 'spider', 'boar', 'bear'], 2: ['fox', 'fiend'], 3: ['leopard'] };
/** Nằm xuống chừng này giây thì dọn xác; người chơi đi xa chừng này pixel thì nó về hang luôn. */
const CORPSE_SECONDS = 2;
const FORGET = 1600;

/** Một cái hang còn con canh bên trong; rank để thần thức biết nó mạnh hay yếu hơn mình. */
export interface Lair extends Point {
  place: Place;
  species: Species;
  rank: number;
  /** Thú hồn lấy được, cấp bằng hạng của hang. */
  soul: ItemId;
}

export class Keepers {
  readonly lairs: Lair[];
  private readonly out = new Map<Lair, Beast>();
  /** Những con đã báo là bị hạ, còn nằm đó chờ dọn xác. */
  private readonly counted = new WeakSet<Beast>();
  private readonly canStand: (x: number, y: number) => boolean;

  constructor(places: readonly Place[], canStand: (x: number, y: number) => boolean) {
    this.canStand = canStand;
    const nth: Record<FortuneRank, number> = { 1: 0, 2: 0, 3: 0 };
    this.lairs = places.filter((p) => p.kind === 'cave').map((place) => {
      const ids = KEEPERS[place.rank];
      const id = ids[nth[place.rank]++ % ids.length];
      const species = SPECIES.find((s) => s.id === id)!;
      return { place, species, x: place.x, y: place.y, rank: STAGES.indexOf(stageById(species.stage)) + CHIEF_RANKS, soul: soulId(species.soul!.element, place.rank) };
    });
  }

  /** Mọi con đang ở ngoài hang, kể cả ảo ảnh của nó. */
  get beasts(): Beast[] {
    return [...this.out.values()].flatMap((b) => [b, ...b.images]);
  }

  lairOf(place: Place): Lair | undefined {
    return this.lairs.find((l) => l.place === place);
  }

  isOut(lair: Lair): boolean {
    return this.out.has(lair);
  }

  /** Đánh động: nó lao ra cửa hang và đuổi ngay. */
  rouse(lair: Lair): void {
    if (this.out.has(lair)) return;
    const mouth = [14, 20, 26].map((dy) => ({ x: lair.x, y: lair.y + dy })).find((p) => this.canStand(p.x, p.y)) ?? { x: lair.x, y: lair.y + 14 };
    const beast = new Beast(lair.species, lair.place.id, mouth, 0, this.canStand, true);
    beast.rouse();
    this.out.set(lair, beast);
  }

  /** Trả về những hang có con canh vừa bị hạ, và chỗ nó gục. */
  update(eye: Point): { lair: Lair; beast: Beast }[] {
    const felled: { lair: Lair; beast: Beast }[] = [];
    for (const [lair, beast] of this.out) {
      if (beast.down) {
        if (!this.counted.has(beast)) felled.push({ lair, beast });
        this.counted.add(beast);
        if (beast.fallen > CORPSE_SECONDS) this.out.delete(lair);
      } else if (beast.idle || Math.hypot(beast.x - eye.x, beast.y - eye.y) > FORGET) this.out.delete(lair);
    }
    return felled;
  }
}
