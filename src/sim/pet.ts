/**
 * Linh thú: yêu thú non mua ở Vương trướng Thương Lang, mỗi người nuôi một con. Nó đi theo, đánh cùng, lớn theo năm tháng và yêu đan được cho ăn.
 * Kẻ địch không để ý tới nó, nên nó chỉ góp thêm sát thương chứ không đỡ đòn thay. Con số về sức đo bằng `npm run balance -- linh-thu`.
 */
import { realmOf, type Stage } from './cultivation.ts';
import type { Cultivator } from './cultivator.ts';
import type { Effect, Target } from './combat.ts';
import type { ItemId } from './items.ts';
import type { Point } from './navigator.ts';
import { SPECIES, type Species } from './species.ts';
import type { TargetLock } from './targetLock.ts';

export type PetKind = 'wolf' | 'eagle' | 'fox' | 'bear';

/** Con đang nuôi; đây cũng là phần cần lưu. */
export interface Pet {
  kind: PetKind;
  /** Từ 1 tới PET_TOP. */
  level: number;
  /** Đã lớn thêm bao nhiêu từ bậc hiện tại. */
  growth: number;
  /** Đang được gọi ra, hay cất trong túi linh thú. */
  out: boolean;
}

export interface PetDesign {
  kind: PetKind;
  name: string;
  price: number;
  /** Nhân vào sức một đòn, và số giây giữa hai đòn. */
  power: number;
  beat: number;
  /** Ngón riêng, và mấy giây dùng được một lần. */
  trick: 'rend' | 'swoop' | 'chill' | 'maul';
  every: number;
  /** Phần thần thức xa thêm khi nó ở bên. */
  sight?: number;
  text: string;
}

export const PETS: PetDesign[] = [
  { kind: 'wolf', name: 'Thanh Lang', price: 150, power: 1.15, beat: 1.3, trick: 'rend', every: 6, text: 'cắn nhanh và đau; cứ 6 giây lại cắn liền ba nhát' },
  { kind: 'fox', name: 'Tuyết Hồ', price: 250, power: 0.9, beat: 1.4, trick: 'chill', every: 6, text: 'cứ 6 giây lại phà hàn khí, kẻ trúng chậm đi một phần tư trong 3 giây' },
  { kind: 'bear', name: 'Ngân Hùng', price: 250, power: 1.45, beat: 2, trick: 'maul', every: 8, text: 'đánh chậm mà nặng; cứ 8 giây lại vả choáng một kẻ trong 1 giây (boss thì không choáng)' },
  { kind: 'eagle', name: 'Xích Vũ Ưng', price: 300, power: 0.9, beat: 1.4, trick: 'swoop', every: 7, sight: 0.08, text: 'thần thức của bạn xa thêm 8%; cứ 7 giây lại bổ nhào, trúng mọi kẻ đứng sát nhau' },
];
export const petDesign = (kind: PetKind): PetDesign => PETS.find((p) => p.kind === kind)!;

/** Người bán thú non, chỗ đứng lệch so với tâm địa danh, và mấy con bày bên cạnh. */
export const TAMER = {
  site: 'vuong-truong-thuong-lang', name: 'Ba Đồ', shop: 'Thú trướng', dx: 84, dy: -64,
  greeting: 'Thú non mất mẹ, ta nhặt về từ thảo nguyên. Nuôi cho tử tế thì nó theo ngươi cả đời, người tu tới đâu nó lớn tới đó.',
  cubs: [{ kind: 'wolf', dx: 58, dy: -54 }, { kind: 'fox', dx: 110, dy: -56 }, { kind: 'bear', dx: 128, dy: -70 }, { kind: 'eagle', dx: 52, dy: -74 }] as { kind: PetKind; dx: number; dy: number }[],
};

export const PET_TOP = 4;
export const PET_STAGES = ['ấu thú', 'tiểu thú', 'thành thú', 'linh thú'];
/** Mỗi đòn bằng chừng này phần sức đánh của chủ, theo bậc. */
const SHARES = [0.2, 0.25, 0.3, 0.35];
/** Cần lớn chừng này để lên bậc kế. Mỗi năm lớn 1, cho ăn thì theo FODDER. */
export const GROWTH = [12, 45, 120];
export const FODDER: Partial<Record<ItemId, number>> = { 'core-low': 1, 'core-high': 4, 'core-top': 10, 'core-prime': 24 };
/** Cỡ hình theo bậc, so với con hoang trưởng thành. */
export const PET_SIZES = [0.55, 0.68, 0.82, 0.96];

const TRICKS = { rend: 3, swoop: 2.5, chill: 1, maul: 1.4 };
const CHILL = { pace: 0.75, seconds: 3 };
const MAUL_DAZE = 1;
const SWOOP_RADIUS = 34;
const SWOOP_RANGE = 130;
const SPEED = 105;
const LUNGE_SECONDS = 0.25;
const WARN_SECONDS = 0.2;
/** Xa chủ hơn LEASH thì nó hiện ra ngay cạnh; kẻ địch xa hơn SEEK thì thôi đuổi. */
const LEASH = 230;
const SEEK = 190;
/** Kẻ vừa đánh nhau với chủ thì nó nhớ chừng này giây. */
const GRUDGE_SECONDS = 6;
/** Chỗ nó đứng khi đi theo, sau lưng chủ. */
const HEEL = 26;

export const buyable = (me: Cultivator, { price }: PetDesign): 'mortal' | 'raising' | 'poor' | undefined =>
  me.pet ? 'raising' : !me.stage.level ? 'mortal' : me.stones < price ? 'poor' : undefined;

export function adopt(me: Cultivator, design: PetDesign): boolean {
  if (me.dead || buyable(me, design)) return false;
  me.stones -= design.price;
  me.keepPet({ kind: design.kind, level: 1, growth: 0, out: true });
  return true;
}

/** Bậc cao nhất nó lên được: linh thú không vượt quá cảnh giới của chủ. */
export const petCap = (stage: Stage): number => Math.min(PET_TOP, Math.max(1, realmOf(stage) + 1));
/** Đã lớn hết mức mà cảnh giới của chủ cho phép. */
export const isGrown = (pet: Pet, stage: Stage): boolean => pet.level >= PET_TOP || (pet.level >= petCap(stage) && pet.growth >= GROWTH[pet.level - 1]);

/** Lớn thêm; trả về true nếu lên bậc. */
export function rear(pet: Pet, amount: number, stage: Stage): boolean {
  const before = pet.level;
  pet.growth += amount;
  while (pet.level < petCap(stage) && pet.growth >= GROWTH[pet.level - 1]) pet.growth -= GROWTH[pet.level++ - 1];
  pet.growth = pet.level >= PET_TOP ? 0 : Math.min(pet.growth, GROWTH[pet.level - 1]);
  return pet.level > before;
}

export function feed(me: Cultivator, item: ItemId): boolean {
  const { pet } = me;
  const amount = FODDER[item];
  if (!pet || !amount || me.dead || !me.bag[item] || isGrown(pet, me.stage)) return false;
  me.discard(item);
  rear(pet, amount, me.stage);
  return true;
}

/** Sức một đòn, bằng mấy phần sức đánh của chủ. */
export const petShare = ({ kind, level }: Pick<Pet, 'kind' | 'level'>): number => SHARES[level - 1] * petDesign(kind).power;

export const isPet = (pet: Pet | null | undefined): boolean =>
  pet === null || (pet !== undefined && PETS.some((p) => p.kind === pet.kind) && Number.isInteger(pet.level) && pet.level >= 1 && pet.level <= PET_TOP && Number.isFinite(pet.growth) && pet.growth >= 0 && typeof pet.out === 'boolean');

/** Con thú đang có mặt trên bản đồ, đủ để vẽ như một yêu thú. Lên bậc là thành một con khác. */
export class Companion {
  x: number;
  y: number;
  facingLeft = false;
  moving = false;
  travelled = 0;
  threat = 0;
  /** Số giây còn giữ dáng vồ. */
  lunge = 0;
  asleep = false;
  readonly hostile = false;
  readonly down = false;
  readonly fallen = 0;
  readonly tame: number;
  readonly species: Species;
  readonly girth: number;
  readonly kind: PetKind;

  constructor({ kind, level }: Pet, at: Point) {
    this.kind = kind;
    this.tame = level;
    this.species = SPECIES.find((s) => s.id === kind)!;
    this.girth = Math.round(this.species.girth * PET_SIZES[level - 1]);
    this.x = at.x;
    this.y = at.y;
  }

  get lunging(): boolean {
    return this.lunge > 0;
  }
}

/** Những gì linh thú cần ở trận đánh. */
export interface PetHost {
  me: Cultivator;
  lock: TargetLock;
  emit(...effects: Effect[]): void;
  within(range: number, from?: Point): Target[];
  strike(target: Target, damage: number): number;
  chill(target: Target, pace: number, seconds: number): void;
}

const apart = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

export class Handler {
  /** Con thú đang ở bên; undefined là không nuôi, đang cất, hoặc chủ đang bay. */
  companion: Companion | undefined;
  private readonly host: PetHost;
  private readonly foes = new Map<Target, number>();
  private wait = 0;
  private trick = 0;
  /** Đòn đang đánh là của nó, không phải của chủ. */
  private biting = false;

  constructor(host: PetHost) {
    this.host = host;
  }

  /** Chủ vừa đánh ai hoặc vừa bị ai đánh: nó chỉ nhắm những kẻ đó, không tự gây chuyện. */
  sic(target: Target): void {
    if (this.biting || !this.companion || target.sparring) return;
    this.foes.set(target, GRUDGE_SECONDS);
  }

  update(seconds: number): void {
    const { me } = this.host;
    const { pet, body } = me;
    if (!pet?.out || me.dead || me.flying) {
      this.companion = undefined;
      this.foes.clear();
      return;
    }
    let it = this.companion;
    if (!it || it.kind !== pet.kind || it.tame !== pet.level) this.companion = it = new Companion(pet, it ?? this.heel());
    this.wait -= seconds;
    this.trick -= seconds;
    it.lunge = Math.max(0, it.lunge - seconds);
    it.threat = 0;
    for (const [t, left] of this.foes) {
      if (t.down || t.hidden || left <= seconds || apart(t, body) > SEEK) this.foes.delete(t);
      else this.foes.set(t, left - seconds);
    }
    if (apart(it, body) > LEASH) Object.assign(it, this.heel());
    const foe = this.pick(it);
    it.asleep = !foe && (me.meditating || me.feigning);
    if (foe) this.hunt(it, foe, pet, seconds);
    else this.follow(it, seconds);
  }

  private pick(it: Companion): Target | undefined {
    const foes = [...this.foes.keys()].filter((t) => !t.ward?.length);
    const { target } = this.host.lock;
    return target && foes.includes(target) ? target : foes.sort((a, b) => apart(a, it) - apart(b, it))[0];
  }

  private hunt(it: Companion, foe: Target, pet: Pet, seconds: number): void {
    const { me } = this.host;
    const design = petDesign(pet.kind);
    const reach = it.girth + foe.girth + 4;
    const swoops = design.trick === 'swoop' && this.trick <= 0;
    // Đứng khác phía với chủ, để kẻ địch bị kẹp giữa.
    const side = me.body.x > foe.x ? -1 : 1;
    const close = Math.abs(foe.x - it.x) <= reach && Math.abs(foe.y - it.y) <= 12;
    if (!close && !(swoops && apart(foe, it) < SWOOP_RANGE)) return this.walk(it, { x: foe.x + side * (reach - 3), y: foe.y + 1 }, SPEED, seconds);
    it.moving = false;
    it.facingLeft = foe.x < it.x;
    if (this.wait > 0) {
      if (this.wait < WARN_SECONDS) it.threat = this.wait / WARN_SECONDS;
      return;
    }
    this.wait = design.beat;
    it.lunge = LUNGE_SECONDS;
    const damage = me.attackPower * petShare(pet);
    this.biting = true;
    if (this.trick <= 0) {
      this.trick = design.every;
      this.perform(it, foe, design.trick, damage);
    } else this.host.strike(foe, damage);
    this.biting = false;
  }

  private perform(it: Companion, foe: Target, trick: PetDesign['trick'], damage: number): void {
    const { host } = this;
    const full = damage * TRICKS[trick];
    if (trick === 'swoop') {
      const { x, y } = foe;
      Object.assign(it, { x: x + (it.facingLeft ? foe.girth : -foe.girth), y: y + 1 });
      host.emit({ kind: 'dust', x, y });
      for (const t of new Set([foe, ...host.within(SWOOP_RADIUS, foe)])) if (!t.sparring) host.strike(t, full);
      return;
    }
    host.strike(foe, full);
    if (trick === 'chill') {
      host.chill(foe, CHILL.pace, CHILL.seconds);
      host.emit({ kind: 'frost-nova', x: foe.x, y: foe.y - foe.height / 2, reach: 16 });
    } else if (trick === 'maul' && !foe.mighty) foe.shove?.(0, 0, MAUL_DAZE);
  }

  private follow(it: Companion, seconds: number): void {
    const { body } = this.host.me;
    const spot = { x: body.x + (body.facingLeft ? HEEL : -HEEL), y: body.y - 2 };
    const away = apart(it, spot);
    // Đứng quanh quẩn gần chủ thì thôi, không nhích theo từng bước.
    if (away < (it.moving ? 3 : 20)) {
      it.moving = false;
      return;
    }
    this.walk(it, spot, Math.max(SPEED, away * 1.6), seconds);
  }

  private walk(it: Companion, to: Point, speed: number, seconds: number): void {
    const { body } = this.host.me;
    const away = apart(it, to);
    const step = Math.min(away, speed * seconds);
    it.moving = step > 0.05;
    if (!it.moving) return;
    const [dx, dy] = [((to.x - it.x) / away) * step, ((to.y - it.y) / away) * step];
    if (Math.abs(to.x - it.x) > 2) it.facingLeft = to.x < it.x;
    // Vướng tường thì men theo một chiều; kẹt hẳn thì đợi chủ đi xa rồi hiện ra bên cạnh.
    const next = [{ x: it.x + dx, y: it.y + dy }, { x: it.x + dx, y: it.y }, { x: it.x, y: it.y + dy }].find((p) => it.kind === 'eagle' || body.isOpen(p.x, p.y));
    if (!next) {
      it.moving = false;
      return;
    }
    it.travelled += Math.hypot(next.x - it.x, next.y - it.y);
    it.x = next.x;
    it.y = next.y;
  }

  /** Chỗ đứng được ngay sau lưng chủ. */
  private heel(): Point {
    const { body } = this.host.me;
    const back = body.facingLeft ? 1 : -1;
    return [back * HEEL, back * -HEEL, back * 12].map((dx) => ({ x: body.x + dx, y: body.y - 2 })).find((p) => body.isOpen(p.x, p.y)) ?? { x: body.x, y: body.y - 1 };
  }
}
