/**
 * Một trận đại chiến giữa tông môn và Hắc Uyên Giáo, ba chặng: giữ trụ hoặc phá trụ, giáp lá cà, rồi đấu với người cầm đầu.
 * Người hai bên là `Rover` có `troop`; ở đây chỉ chỉ cho ai đánh ai và chuyển chặng. Khi nào có chiến tranh, thắng thua được mất gì ở `sects.ts`.
 */
import type { Point } from './navigator.ts';
import { Pillar } from './pillar.ts';
import type { Rival, Rover, Troop } from './rover.ts';
import { LINES, roverHealth, type RoverDesign } from './rovers.ts';
import type { War } from './sects.ts';

export type BattleStage = 'muster' | 'pillars' | 'melee' | 'duel' | 'over';

/** Chiến địa: chỗ người chơi hiện ra, chỗ hai phe dàn quân, chỗ dựng ba trụ. */
export interface Field {
  centre: Point;
  entry: Point;
  ours: Point;
  theirs: Point;
  pillars: readonly Point[];
}

export interface Forces {
  /** Người phe mình và phe địch, đủ số ra trận. */
  ours: RoverDesign[];
  theirs: RoverDesign[];
  chief: RoverDesign;
  /** Thêm một giáo đồ cho phe địch. */
  reserve(): RoverDesign;
  /** Sức đánh mỗi bên, theo thế lực. */
  might: { ours: number; theirs: number };
  /** Trụ của mình bền gấp mấy lúc thường. */
  sturdy?: number;
}

export interface Recruiter {
  bring(design: RoverDesign, at: Point): Rover;
  canStand(x: number, y: number): boolean;
}

const MUSTER_SECONDS = 5;
/** Chặng đầu và chặng giữa dài nhất chừng này giây, rồi chuyển chặng dù chưa xong. */
const PILLAR_SECONDS = 110;
const MELEE_SECONDS = 150;
const VANGUARD = 4;
/** Giữ trụ: toán đầu bao nhiêu kẻ, còn ít thì kéo tới thêm mấy kẻ, tất cả bao nhiêu. Phá trụ: mỗi trụ mấy kẻ canh. */
const RAID = { first: 3, more: 2, least: 1, all: 7 };
const WARDENS = 2;
/** Người ra trận mặc giáp, dai hơn lúc thường; và đánh người chơi nhẹ tay hơn vì hay vây hai ba kẻ. */
const ARMOUR = 1.2;
const BITE = { soldier: 0.3, chief: 0.55 };
/** Qua mỗi chặng thì người chơi được tiếp thuốc, hồi chừng này phần khí huyết. */
export const RESPITE = 0.3;
/** Cùng lúc nhiều nhất chừng này kẻ vây người chơi, và ít nhất chừng này kẻ nhắm tới. */
const MOST_ON_ME = 2;
const LEAST_ON_ME = 1;
const ASSIGN_EVERY = 0.5;
/** Kẻ canh trụ để ý người trong tầm này. */
const WATCH = 190;
/** Trụ địch chịu được bằng chừng này lần khí huyết một người cùng bậc. */
const PILLAR_HEALTH = 1.1;
export const CHIEF_HEALTH = 3.6;
/** Người cầm đầu còn nửa máu thì gọi thêm chừng này người. */
const CALLED = 2;
/** Ra khỏi chiến địa quá chừng này trong LEFT_SECONDS là rút lui. */
export const FIELD_REACH = 780;
const LEFT_SECONDS = 3;

const apart = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const nearest = <T extends Point>(list: readonly T[], to: Point): T | undefined => list.reduce<T | undefined>((a, b) => (!a || apart(b, to) < apart(a, to) ? b : a), undefined);

export class Battle {
  readonly war: War;
  readonly field: Field;
  readonly pillars: Pillar[];
  readonly soldiers: Rover[] = [];
  stage: BattleStage = 'muster';
  /** Người cầm đầu phe địch, khi đã ra mặt. */
  chief: Rover | undefined;
  won: boolean | undefined;
  /** Người chơi bỏ đi giữa trận. */
  retreated = false;
  /** Điều vừa xảy ra, để báo; nơi gọi đọc xong thì lấy đi. */
  readonly news: string[] = [];
  /** Vừa qua một chặng, người chơi được tiếp thuốc; nơi gọi đọc xong thì trả về false. */
  respite = false;

  private readonly forces: Forces;
  private readonly land: Recruiter;
  private readonly random: () => number;
  private timer = MUSTER_SECONDS;
  private assignIn = 0;
  private away = 0;
  private called = false;
  private broken = 0;
  /** Số kẻ đã kéo tới đánh trụ. */
  private raided = 0;

  constructor(war: War, field: Field, forces: Forces, land: Recruiter, random: () => number) {
    this.war = war;
    this.field = field;
    this.forces = forces;
    this.land = land;
    this.random = random;
    const health = Math.round(roverHealth(forces.theirs[0]) * PILLAR_HEALTH);
    this.pillars = field.pillars.map((at) => new Pillar(at, health, this.defending ? 'sect-pillar' : 'cult-pillar'));
    if (forces.sturdy) for (const p of this.pillars) p.sturdy *= forces.sturdy;
    this.enlist('ours', VANGUARD, field.ours);
  }

  get defending(): boolean {
    return this.war.kind === 'defend';
  }

  /** Thứ đánh được hoặc cần vẽ mà không phải người. */
  get props(): Pillar[] {
    return this.pillars.filter((p) => !p.down || p.fallen < 2);
  }

  standing(side: Troop['side']): Rover[] {
    return this.soldiers.filter((s) => s.troop?.side === side && !s.down);
  }

  get pillarsLeft(): number {
    return this.pillars.filter((p) => !p.down).length;
  }

  /** Số giây còn lại của chặng đầu. */
  get remaining(): number {
    return this.stage === 'pillars' ? Math.max(0, this.timer) : 0;
  }

  update(seconds: number, me: Point & { dead: boolean }): void {
    if (this.stage === 'over') return;
    for (const p of this.pillars) p.update(seconds);
    if (me.dead) return this.finish(false);
    this.away = apart(me, this.field.centre) > FIELD_REACH ? this.away + seconds : 0;
    if (this.away > LEFT_SECONDS) return this.retreat();
    this.timer -= seconds;
    this.assignIn -= seconds;
    if (this.stage !== 'muster' && this.assignIn <= 0) {
      this.assignIn = ASSIGN_EVERY;
      this.assign(me);
    }
    switch (this.stage) {
      case 'muster':
        if (this.timer <= 0) this.openPillars();
        break;
      case 'pillars':
        this.watchPillars();
        break;
      case 'melee':
        if (!this.standing('theirs').length || this.timer <= 0) this.openDuel();
        break;
      case 'duel':
        this.watchDuel();
        break;
    }
  }

  retreat(): void {
    if (this.stage === 'over') return;
    this.retreated = true;
    this.finish(false);
  }

  private finish(won: boolean): void {
    this.stage = 'over';
    this.won = won;
    for (const s of this.soldiers) if (s.troop && !s.down) s.troop.hold = true;
    if (won) for (const s of this.standing('ours')) s.say(LINES.triumph);
  }

  /** Thêm cho đủ số người một phe. */
  private enlist(side: Troop['side'], count: number, at: Point, fromReserve = false): Rover[] {
    const fresh: Rover[] = [];
    while (fresh.length < count) {
      const design = (fromReserve ? undefined : this.forces[side].shift()) ?? (side === 'theirs' ? this.forces.reserve() : undefined);
      if (!design) break;
      const rover = this.land.bring(design, this.spread(at, fresh.length));
      rover.maxHealth = rover.health = Math.round(rover.maxHealth * ARMOUR);
      rover.enlist({ side, post: { x: rover.x, y: rover.y }, might: this.forces.might[side], bite: BITE.soldier });
      this.soldiers.push(rover);
      fresh.push(rover);
    }
    return fresh;
  }

  /** Xếp hàng quanh một chỗ, chỗ nào vướng thì đứng sát vào giữa. */
  private spread(at: Point, i: number): Point {
    const spot = { x: at.x + (Math.ceil(i / 2) % 4) * (i % 2 ? 34 : -34), y: at.y + Math.floor(i / 7) * 26 + (i % 2) * 8 };
    return this.land.canStand(spot.x, spot.y) ? spot : { ...at };
  }

  private openPillars(): void {
    this.stage = 'pillars';
    this.timer = PILLAR_SECONDS;
    if (this.defending) {
      this.raid(RAID.first);
      this.news.push('Hắc Uyên Giáo nhắm vào ba trụ hộ sơn. Giữ lấy trụ!');
    } else {
      this.pillars.forEach((p) => {
        for (const s of this.enlist('theirs', WARDENS, { x: p.x + 6, y: p.y + 26 }, true)) s.troop!.watch = WATCH;
      });
      this.news.push('Phá ba trụ huyết trận thì mới vào được đại điện của chúng!');
    }
    this.shout('theirs', LINES.curse);
    this.shout('ours', LINES.charge);
  }

  /** Một toán kéo tới đánh trụ. */
  private raid(count: number): void {
    this.enlist('theirs', count, this.field.theirs, true).forEach((s, i) => (s.troop!.rival = this.pillars[(this.raided + i) % this.pillars.length]));
    this.raided += count;
  }

  private watchPillars(): void {
    const lost = this.pillars.length - this.pillarsLeft;
    if (lost > this.broken) {
      this.broken = lost;
      this.news.push(this.defending ? `Một trụ hộ sơn đã vỡ, còn ${this.pillarsLeft}` : `Phá được một trụ huyết trận, còn ${this.pillarsLeft}`);
    }
    if (this.defending && this.raided < RAID.all && this.standing('theirs').length <= RAID.least) this.raid(Math.min(RAID.more, RAID.all - this.raided));
    if (!this.pillarsLeft || this.timer <= 0 || (this.defending && !this.standing('theirs').length)) this.openMelee();
  }

  private openMelee(): void {
    this.stage = 'melee';
    this.respite = true;
    this.timer = MELEE_SECONDS;
    // Giữ được trụ hay phá được trụ thì phe địch bớt người, không thì đông thêm.
    const extra = this.defending ? this.broken : this.pillarsLeft;
    this.enlist('ours', this.forces.ours.length, this.field.ours);
    const left = this.forces.theirs.length;
    this.enlist('theirs', left + extra, this.field.theirs);
    for (const s of this.standing('theirs')) s.troop!.watch = undefined;
    this.news.push(extra ? `Giáp lá cà! Phe địch đông thêm ${extra} người` : 'Giáp lá cà!');
    this.shout('ours', LINES.charge);
    this.shout('theirs', LINES.curse);
  }

  private openDuel(): void {
    this.stage = 'duel';
    this.respite = true;
    for (const s of this.soldiers) if (s.troop && !s.down) s.troop.hold = true;
    const chief = this.land.bring(this.forces.chief, this.field.theirs);
    chief.maxHealth = chief.health = Math.round(chief.maxHealth * CHIEF_HEALTH);
    chief.enlist({ side: 'theirs', chief: true, might: this.forces.might.theirs * 1.4, bite: BITE.chief });
    chief.say(LINES.challenge);
    this.soldiers.push((this.chief = chief));
    this.news.push(`${chief.name} bước ra. Ai cũng dừng tay, chỉ còn bạn với kẻ này!`);
  }

  private watchDuel(): void {
    const { chief } = this;
    if (!chief || chief.down) return this.finish(true);
    if (this.called || chief.vigor > 0.5) return;
    this.called = true;
    this.forces.theirs.length = 0;
    this.enlist('theirs', CALLED, { x: chief.x, y: chief.y });
    // Phe mình cũng cử người ra chặn.
    for (const s of this.standing('ours').slice(0, CALLED)) s.troop!.hold = false;
    this.news.push(`${chief.name} gọi thêm người!`);
  }

  private shout(side: Troop['side'], words: readonly string[]): void {
    const list = this.standing(side);
    if (list.length) list[Math.floor(this.random() * list.length)].say(words);
  }

  /** Chỉ cho từng người đánh ai. Người còn đối thủ thì giữ nguyên. */
  private assign(me: Point): void {
    const active = (side: Troop['side']) => this.standing(side).filter((s) => !s.troop!.hold);
    const ours = active('ours');
    const theirs = active('theirs');
    const pillars = this.pillars.filter((p) => !p.down);
    const free = (s: Rover) => !s.troop!.rival || s.troop!.rival.down;
    const load = new Map<Rival, number>();
    const count = (r: Rival) => load.set(r, (load.get(r) ?? 0) + 1);
    for (const s of ours) if (!free(s)) count(s.troop!.rival!);
    for (const s of ours.filter(free)) {
      // Trụ địch thì cử một nửa người ra phá.
      const wall = !this.defending && this.stage === 'pillars' && ours.indexOf(s) % 2 ? nearest(pillars, s) : undefined;
      const foe = nearest(theirs.filter((t) => !load.get(t)), s) ?? nearest(theirs, s);
      const rival = wall ?? foe;
      s.troop!.rival = rival;
      if (rival) count(rival);
      else s.troop!.post = this.beside(me, ours.indexOf(s));
    }
    this.assignFoes(me, ours, theirs, pillars, free);
  }

  private assignFoes(me: Point, ours: Rover[], theirs: Rover[], pillars: Pillar[], free: (s: Rover) => boolean): void {
    const guards = this.stage === 'pillars' && !this.defending;
    const load = new Map<Rival, number>();
    for (const s of theirs) if (!free(s)) load.set(s.troop!.rival!, (load.get(s.troop!.rival!) ?? 0) + 1);
    let onMe = theirs.filter((s) => free(s) && !s.troop!.chief && s.troop!.watch === undefined).length;
    for (const s of theirs) {
      const troop = s.troop!;
      if (troop.chief) continue;
      if (guards) {
        // Canh trụ: ai tới gần thì đánh người đó.
        const foe = nearest(ours, s);
        troop.rival = foe && apart(foe, s) < WATCH * 0.7 && apart(foe, s) < apart(me, s) ? foe : undefined;
        continue;
      }
      const attacker = nearest(ours.filter((o) => o.troop!.rival === s), s);
      if (this.defending && this.stage === 'pillars' && pillars.length) {
        // Mỗi cặp có một kẻ bám lấy trụ, kẻ kia đánh người tới cản.
        const clings = theirs.indexOf(s) % 2 === 0;
        if (!clings && attacker) troop.rival = attacker;
        else if (free(s)) troop.rival = nearest(pillars, s);
        continue;
      }
      if (free(s)) {
        // Lúc đấu tay đôi thì người được gọi ra lo phần của nhau.
        if (onMe <= MOST_ON_ME && !(this.stage === 'duel' && attacker)) continue;
        const foe = attacker ?? nearest(ours.filter((o) => (load.get(o) ?? 0) < 2), s) ?? nearest(ours, s);
        if (foe) {
          troop.rival = foe;
          load.set(foe, (load.get(foe) ?? 0) + 1);
          troop.watch = undefined;
        } else {
          // Không còn ai để đánh: đứng vòng ngoài chờ tới lượt.
          troop.watch = 60;
          troop.post = { x: s.x, y: s.y };
        }
        onMe--;
      } else if (onMe < LEAST_ON_ME && apart(s, me) < 260) {
        troop.rival = undefined;
        onMe++;
      }
    }
    // Có chỗ trống quanh người chơi thì kẻ đang chờ bước vào.
    for (const s of theirs) if (onMe < MOST_ON_ME && !guards && s.troop!.watch !== undefined && free(s)) (s.troop!.watch = undefined), onMe++;
  }

  private beside(me: Point, i: number): Point {
    const spot = { x: me.x + (i % 2 ? 40 : -40) * (1 + Math.floor(i / 4)), y: me.y + 18 - (i % 3) * 18 };
    return this.land.canStand(spot.x, spot.y) ? spot : me;
  }
}
