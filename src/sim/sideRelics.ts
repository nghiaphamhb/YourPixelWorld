/**
 * Phụ bảo: pháp bảo không cầm trên tay mà bay quanh người, tự ra tay theo việc người chơi làm. Kim Đan mang được một món, Nguyên Anh hai món.
 * Món đang mang là `Cultivator.sides`; ở đây lo lúc nào món nào ra tay. Không biết gì về hình ảnh: phần vẽ đọc các trạng thái ở đây và `effects` của Combat.
 */
import type { ArtSlot, Blow, Effect, Target } from './combat.ts';
import type { Cultivator } from './cultivator.ts';
import type { TreasureId } from './items.ts';
import type { Point } from './navigator.ts';
import type { TargetLock } from './targetLock.ts';

/** Linh lực xuống dưới chừng này phần thì phụ bảo nghỉ, để dành cho kỹ năng của người chơi. */
export const SIDE_FLOOR = 0.3;
/** Sức của phụ bảo là bản mệnh, theo cấp. */
export const SIDE_NATAL = [1, 1.15, 1.3];

/** Sức đánh tính bằng nhát chém thường, tầm tính bằng pixel thế giới. */
const SWORD_CUTS = 5;
const SWORD_POWER = 1.2;
const FAN_POWER = 2;
const FAN_AROUND = 0.5;
export const FAN_RANGE = 80;
const FAN_PUSH = 40;
const FAN_DAZE = 0.6;
const GOURD_HITS = 12;
const GOURD_SHARE = 0.05;
const SEAL_POWER = 2.2;
const SEAL_DAZE = 0.6;
const FLAG_POWER = 2.5;
const FLAG_SEEK = 160;
const BELL_POWER = 1;
const CASKET_POWER = 2;
const CASKET_SWORDS = 2;
const SWORD_SEEK = 190;
export const TRAIL_SECONDS = 3;
const TRAIL_POWER = 0.6;
/** Nhịp đau đầu tiên tới sau chừng này giây, rồi mỗi giây một nhịp; lệch khỏi lúc mực khô để khỏi dư một nhịp. */
const TRAIL_ONSET = 0.1;
/** Nửa bề rộng vệt mực. */
export const TRAIL_WIDTH = 30;
const TRAIL_PACE = 0.6;
const TRAIL_PACE_MIGHTY = 0.85;
export const LIGHT_SECONDS = 8;
const LIGHT_MORE = 0.15;
/** Vòng trên đất nhìn nghiêng nên bẹt theo chiều dọc. */
const SQUASH = 0.8;

const count = (v: number) => v.toLocaleString('vi-VN', { maximumFractionDigits: 1 });
const percent = (v: number) => `${Math.round(v * 100)}%`;

export interface SideRelic {
  /** Khi nào thì ra tay, và làm gì; viết liền sau tên món. */
  when: string;
  deed: string;
  /** Linh lực mỗi lần ra tay, và số giây nghỉ sau đó. */
  mana: number;
  rest: number;
}

export const SIDE_RELICS: Record<TreasureId, SideRelic> = {
  'flying-sword': { when: `Chém trúng ${SWORD_CUTS} nhát`, deed: `phóng một bóng kiếm vào kẻ đang khoá, mạnh bằng ${count(SWORD_POWER)} nhát chém.`, mana: 4, rest: 0 },
  'wind-fan': { when: 'Nhảy né được một đòn', deed: `kẻ vừa đánh chịu ${count(FAN_POWER)} nhát chém; mọi kẻ quanh ${FAN_RANGE / 8} mét bị hất lùi và chịu ${count(FAN_AROUND)} nhát. Boss không bị hất.`, mana: 6, rest: 4 },
  'cloud-gourd': { when: `Đánh trúng ${GOURD_HITS} đòn, hoặc hạ được một kẻ`, deed: `hồi ${percent(GOURD_SHARE)} linh lực.`, mana: 0, rest: 0 },
  'mountain-seal': { when: 'Giơ W đỡ được một đòn', deed: `ấn đá nện xuống kẻ vừa đánh, mạnh bằng ${count(SEAL_POWER)} nhát chém và làm choáng ${count(SEAL_DAZE)} giây. Boss không bị choáng.`, mana: 8, rest: 8 },
  'thunder-flags': { when: 'Ra một kỹ năng công pháp', deed: `gọi sét đánh kẻ đang khoá, mạnh bằng ${count(FLAG_POWER)} nhát chém.`, mana: 8, rest: 4 },
  'bronze-bell': { when: 'Sắp trúng đòn mà không giơ đỡ', deed: `chuông đỡ trọn đòn đó, rồi dội lại ${count(BELL_POWER)} nhát chém. Không cản được vũng độc.`, mana: 12, rest: 30 },
  'sword-casket': { when: 'Ra đòn pháp bảo (phím 4)', deed: `phóng thêm ${CASKET_SWORDS} thanh kiếm, mỗi thanh mạnh bằng ${count(CASKET_POWER)} nhát chém.`, mana: 12, rest: 12 },
  'river-scroll': { when: 'Thuấn di', deed: `để lại một vệt mực ${TRAIL_SECONDS} giây dọc đường vừa đi: kẻ đứng trong đó chậm ${percent(1 - TRAIL_PACE)} (boss ${percent(1 - TRAIL_PACE_MIGHTY)}), mỗi giây chịu ${count(TRAIL_POWER)} nhát chém.`, mana: 10, rest: 0 },
  'moon-mirror': { when: 'Quét thần thức', deed: `kẻ bị quét trúng chịu đòn nặng thêm ${percent(LIGHT_MORE)} trong ${LIGHT_SECONDS} giây.`, mana: 10, rest: 16 },
};

/** Những gì mượn của Combat. */
export interface SideArena {
  readonly me: Cultivator;
  readonly lock: TargetLock;
  emit(...effects: Effect[]): void;
  /** Mọi kẻ đánh được lúc này, và những kẻ trong tầm. */
  prey(): Target[];
  within(range: number, from?: Point): Target[];
  strike(target: Target, damage: number): number;
  /** Còn dấu quét thần thức không. */
  isMarked(target: Target): boolean;
}

/** Một đòn đang trên đường tới: chờ wait giây rồi bay flight giây. */
export interface Errand {
  id: TreasureId;
  prey: Target;
  age: number;
  wait: number;
  flight: number;
  damage: number;
  daze?: number;
}

/** Vệt mực nằm dọc đường vừa thuấn di. */
export interface InkTrail {
  from: Point;
  to: Point;
  left: number;
  beat: number;
}

export class SideRelics {
  /** Món nào còn phải nghỉ bao nhiêu giây, và mấy giây từ lúc nó vừa ra tay. */
  readonly rests: Partial<Record<TreasureId, number>> = {};
  readonly acted: Partial<Record<TreasureId, number>> = {};
  readonly errands: Errand[] = [];
  trail: InkTrail | undefined;
  /** Số giây ánh trăng còn rọi lên những kẻ đã bị quét. */
  light = 0;
  /** Đang ở nơi cấm dùng phụ bảo, như lôi đài. */
  barred: () => boolean = () => false;
  private readonly arena: SideArena;
  private cuts = 0;
  private hits = 0;
  private waves: number;
  /** Đòn đang gây ra là của phụ bảo, không phải của người. */
  private dealing = false;

  constructor(arena: SideArena) {
    this.arena = arena;
    this.waves = arena.me.sense.waves;
  }

  /** Còn gì đang diễn ra để phải vẽ không. */
  get busy(): boolean {
    return this.errands.length > 0 || this.trail !== undefined || this.light > 0;
  }

  /** Những món đang bay quanh người để vẽ; liễm tức thì thu lại. */
  get shown(): readonly TreasureId[] {
    const { me } = this.arena;
    return me.dead || me.hiding || this.barred() ? [] : me.activeSides;
  }

  clear(): void {
    this.errands.length = 0;
    this.trail = undefined;
    this.light = this.cuts = this.hits = 0;
  }

  private carries(id: TreasureId): boolean {
    return !this.arena.me.dead && this.arena.me.activeSides.includes(id) && !this.barred();
  }

  /** Ra tay nếu món này đang mang, đã nghỉ xong và còn đủ linh lực; trừ linh lực luôn. */
  private call(id: TreasureId): boolean {
    const { me } = this.arena;
    const { mana, rest } = SIDE_RELICS[id];
    if (!this.carries(id) || this.rests[id] || me.mana < me.maxMana * SIDE_FLOOR) return false;
    me.mana = Math.max(0, me.mana - mana);
    if (rest) this.rests[id] = rest;
    this.acted[id] = 0;
    return true;
  }

  /** Bản mệnh thì mạnh hơn theo cấp; thú hồn trong món phụ không có tác dụng. */
  private share(id: TreasureId): number {
    return SIDE_NATAL[this.arena.me.sideNatal(id) - 1] ?? 1;
  }

  private power(id: TreasureId): number {
    const { me } = this.arena;
    return me.attackPower * me.root.treasure * this.share(id);
  }

  private strike(t: Target, damage: number): void {
    this.dealing = true;
    this.arena.strike(t, damage);
    this.dealing = false;
  }

  /** Kẻ đang khoá nếu còn trong tầm, không thì kẻ gần nhất. */
  private foe(range: number): Target | undefined {
    const { lock, me } = this.arena;
    const near = this.arena.within(range);
    if (lock.target && near.includes(lock.target)) return lock.target;
    const away = (t: Target) => Math.hypot(t.x - me.body.x, t.y - me.body.y);
    return near.filter((t) => !t.peaceful).sort((a, b) => away(a) - away(b))[0];
  }

  /** Nhát chém của người vừa trúng. */
  onCut(): void {
    if (!this.carries('flying-sword')) return;
    this.cuts = Math.min(SWORD_CUTS, this.cuts + 1);
    const prey = this.cuts >= SWORD_CUTS ? this.foe(SWORD_SEEK) : undefined;
    if (!prey || !this.call('flying-sword')) return;
    this.cuts = 0;
    this.errands.push({ id: 'flying-sword', prey, age: 0, wait: 0, flight: 0.26, damage: this.power('flying-sword') * SWORD_POWER });
  }

  /** Một đòn bất kỳ vừa gây sát thương. */
  onHit(): void {
    if (this.dealing || !this.carries('cloud-gourd') || ++this.hits < GOURD_HITS) return;
    this.hits = 0;
    this.sip();
  }

  /** Vừa hạ được một kẻ. */
  onFell(): void {
    if (this.carries('cloud-gourd')) this.sip();
  }

  private sip(): void {
    const { me } = this.arena;
    if (me.mana >= me.maxMana) return;
    me.mana = Math.min(me.maxMana, me.mana + me.maxMana * GOURD_SHARE * this.share('cloud-gourd'));
    this.acted['cloud-gourd'] = 0;
    this.arena.emit({ kind: 'sip', x: me.body.x, y: me.body.y });
  }

  /** Vừa nhảy né được đòn của from. Vũng độc dưới đất thì không tính. */
  onDodge(blow: Blow, from: Target): void {
    const { me } = this.arena;
    if (blow.seeps || me.flying || !this.call('wind-fan')) return;
    const { x, y } = me.body;
    const power = this.power('wind-fan');
    this.arena.emit({ kind: 'whirl', x, y, reach: FAN_RANGE });
    for (const t of new Set([...this.arena.within(FAN_RANGE), ...this.arena.prey().filter((p) => p === from)])) {
      const away = Math.hypot(t.x - x, t.y - y) || 1;
      this.strike(t, power * (t === from ? FAN_POWER : FAN_AROUND));
      t.shove?.(((t.x - x) / away) * FAN_PUSH, ((t.y - y) / away) * FAN_PUSH, FAN_DAZE);
    }
  }

  /** Vừa giơ đỡ được đòn của from. */
  onBlock(blow: Blow, from: Target): void {
    if (blow.seeps || from.down || !this.call('mountain-seal')) return;
    this.errands.push({ id: 'mountain-seal', prey: from, age: 0, wait: 0, flight: 0.4, damage: this.power('mountain-seal') * SEAL_POWER, daze: SEAL_DAZE });
  }

  /** Sắp trúng đòn mà không đỡ: chuông nhận thay thì trả về true. */
  shelter(blow: Blow, from: Target): boolean {
    const { me } = this.arena;
    if (blow.seeps || me.guarding || !this.call('bronze-bell')) return false;
    this.arena.emit({ kind: 'chime', x: me.body.x, y: me.body.y });
    if (this.arena.prey().includes(from)) this.strike(from, this.power('bronze-bell') * BELL_POWER);
    return true;
  }

  /** Vừa ra một kỹ năng; from là chỗ đứng trước đó. */
  onArt(slot: ArtSlot, from: Point): void {
    const { me } = this.arena;
    if (slot === 'strike') {
      const prey = this.foe(SWORD_SEEK);
      if (!prey || !this.call('sword-casket')) return;
      for (let i = 0; i < CASKET_SWORDS; i++) this.errands.push({ id: 'sword-casket', prey, age: 0, wait: 0.15 + i * 0.25, flight: 0.28, damage: this.power('sword-casket') * CASKET_POWER });
    } else if (slot === 'blink') {
      if (me.flying || !this.call('river-scroll')) return;
      this.trail = { from, to: { x: me.body.x, y: me.body.y }, left: TRAIL_SECONDS, beat: TRAIL_ONSET };
    } else {
      const prey = this.foe(FLAG_SEEK);
      if (prey && this.call('thunder-flags')) this.errands.push({ id: 'thunder-flags', prey, age: 0, wait: 0, flight: 0.35, damage: this.power('thunder-flags') * FLAG_POWER });
    }
  }

  /** Kẻ này đang phải chịu đòn nặng thêm bao nhiêu phần. */
  exposure(t: Target): number {
    return this.light > 0 && this.arena.isMarked(t) ? LIGHT_MORE * this.share('moon-mirror') : 0;
  }

  /** Có đang đứng trong vệt mực không. */
  isInked(t: Target): boolean {
    const { trail } = this;
    if (!trail) return false;
    const [dx, dy] = [trail.to.x - trail.from.x, (trail.to.y - trail.from.y) / SQUASH];
    const [px, py] = [t.x - trail.from.x, (t.y - trail.from.y) / SQUASH];
    const length = dx * dx + dy * dy;
    const along = length ? Math.max(0, Math.min(1, (px * dx + py * dy) / length)) : 0;
    return Math.hypot(px - dx * along, py - dy * along) <= TRAIL_WIDTH + t.girth;
  }

  /** Thời gian của kẻ này trôi nhanh chậm thế nào vì vệt mực. */
  paceOf(t: Target): number {
    if (!this.trail || t.peaceful || !this.isInked(t)) return 1;
    return t.mighty ? TRAIL_PACE_MIGHTY : TRAIL_PACE;
  }

  update(seconds: number): void {
    const { me } = this.arena;
    for (const id of Object.keys(this.rests) as TreasureId[]) if ((this.rests[id]! -= seconds) <= 0) delete this.rests[id];
    for (const id of Object.keys(this.acted) as TreasureId[]) this.acted[id]! += seconds;
    if (me.sense.waves !== this.waves) {
      this.waves = me.sense.waves;
      if (this.call('moon-mirror')) this.light = LIGHT_SECONDS;
    }
    this.light = Math.max(0, this.light - seconds);
    for (const errand of [...this.errands]) {
      if ((errand.age += seconds) < errand.wait + errand.flight) continue;
      this.errands.splice(this.errands.indexOf(errand), 1);
      const { id, prey, damage, daze } = errand;
      if (!this.arena.prey().includes(prey)) continue;
      if (id === 'thunder-flags') this.arena.emit({ kind: 'lightning', x: prey.x, y: prey.y });
      if (id === 'mountain-seal') this.arena.emit({ kind: 'quake', x: prey.x, y: prey.y, reach: 20 });
      this.strike(prey, damage);
      if (daze) prey.shove?.(0, 0, daze);
    }
    this.spreadInk(seconds);
  }

  private spreadInk(seconds: number): void {
    const { trail } = this;
    if (!trail) return;
    trail.left -= seconds;
    trail.beat -= seconds;
    if (trail.beat <= 0 && trail.left > 0) {
      trail.beat += 1;
      for (const t of this.arena.prey()) if (!t.peaceful && this.isInked(t)) this.strike(t, this.power('river-scroll') * TRAIL_POWER);
    }
    if (trail.left <= 0) this.trail = undefined;
  }
}
