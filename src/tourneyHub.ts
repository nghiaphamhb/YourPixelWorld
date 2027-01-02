/**
 * Nối đại hội tỷ thí vào game: thiệp mời, chấp sự ghi danh, đưa tám người lên đài, trao thưởng.
 * Luật ở `src/sim/tourney.ts` (kỳ thi, nhánh đấu) và `src/sim/match.ts` (một trận); bảng ở `src/ui/tourneyPanel.ts`.
 */
import type { HubContext } from './sectHub.ts';
import { STAGES } from './sim/cultivation.ts';
import { itemById, type ItemId } from './sim/items.ts';
import { whereabouts } from './sim/legacy.ts';
import { Match, type MatchEnd } from './sim/match.ts';
import type { Point } from './sim/navigator.ts';
import type { Rover } from './sim/rover.ts';
import { LINES } from './sim/rovers.ts';
import type { SkillId } from './sim/skills.ts';
import { INSIGHTS, mightAt, PEER_GAP, PRIZES, ROUNDS, starById, TOURNEY_EVERY, WIN_MERIT, type Entrant, type Tourney } from './sim/tourney.ts';
import type { Duel, Ring } from './sim/styles.ts';
import { ranked } from './sim/warband.ts';
import { inviteMenu, TourneyPanel, tourneyMenu } from './ui/tourneyPanel.ts';
import type { Bar, Reminder } from './ui/warPanel.ts';
import { ARENA } from './world/scenery.ts';

/** Chấp sự ghi danh. */
export { REGISTRAR } from './sim/tourney.ts';
const REACH = 70;
/** Rảnh tay được chừng này giây thì thiệp mời, hay bảng chọn thưởng còn nợ, mới hiện. */
const IDLE = 1.5;
/** Xong một trận thì nán lại chừng này giây rồi mới mở nhánh đấu; xong cả kỳ thì chừng này giây sau mọi người ra về. */
const AFTERMATH = 2.2;
const LINGER = 14;
/** Người chơi đi xa lôi đài quá chừng này thì họ về luôn. */
const GONE = 420;
/** Cứ chừng này giây lại có một khán giả nói một câu. */
const CHATTER = [5, 6] as const;
const FANS = 5;
/** Không có người quen thì cũng có chừng này tán tu ngồi xem. */
const LEAST_FANS = 3;

/** Những việc bị cấm lúc đang thi. */
const BANNED: Partial<Record<SkillId, string>> = {
  fly: 'Trên lôi đài cấm bay', blink: 'Trên lôi đài cấm thuấn di', soul: 'Trên lôi đài cấm xuất khiếu', meditate: 'Đang dự đại hội, không ngồi thiền được. Giữa hai trận tự hồi đầy',
};

const apart = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

export interface TourneyContext extends Pick<HubContext, 'me' | 'sects' | 'peers' | 'roads' | 'combat' | 'map' | 'home' | 'hud' | 'choice' | 'save' | 'refresh' | 'settle' | 'arrive' | 'busy' | 'atEase'> {
  tourney: Tourney;
  /** Giữa lôi đài. */
  centre: Point;
}

export class TourneyHub {
  match: Match | undefined;
  private readonly ctx: TourneyContext;
  private readonly panel: TourneyPanel;
  private readonly ring: Ring;
  /** Người dự kỳ này đang đứng đâu, theo thứ tự trong nhánh đấu; và khán giả. */
  private cast = new Map<Entrant, Rover>();
  private crowd: Rover[] = [];
  private idle = 0;
  private chatter = CHATTER[0] as number;
  /** Vừa xong một trận: còn mấy giây thì mở nhánh đấu, và chữ sẽ hiện. */
  private aftermath: { left: number; title: string; words: string } | undefined;
  /** Kỳ thi đã xong: còn mấy giây thì mọi người ra về. */
  private leaving: number | undefined;
  private strayed = false;
  /** Trận đang đánh thuộc vòng nào. */
  private round = 0;
  /** Đã nhận thiệp: mũi tên chỉ tới lôi đài. */
  private heading = false;

  constructor(ctx: TourneyContext) {
    this.ctx = ctx;
    this.ring = { ...ctx.centre, half: ARENA.half };
    this.panel = new TourneyPanel({
      onFight: () => this.takeStage(),
      onQuit: () => this.quit(),
      onLeave: () => this.disperse(),
      onPrize: (item) => this.award(item),
    });
  }

  // ——— Cho main.ts hỏi ———

  /** Từ lúc ghi danh tới lúc xong trận cuối và chọn thưởng: không làm việc gì khác được. */
  get running(): boolean {
    return this.ctx.tourney.contest !== undefined;
  }

  /** Vì sao không dùng được kỹ năng này lúc đang thi. */
  ban(id: SkillId): string | undefined {
    return this.running ? BANNED[id] : undefined;
  }

  /** Có ghi tên dưới chân không; undefined là người ngoài đại hội. Ghế ngồi sát nhau nên chỉ ghi tên người sắp đấu, khoá vào ai thì mới thấy tên người đó. */
  names(rover: Rover): boolean | undefined {
    if (!this.crowd.includes(rover) && ![...this.cast.values()].includes(rover)) return undefined;
    return this.match?.rival === rover && !this.match.fighting;
  }

  /** Chỗ người ghi danh đứng. */
  get desk(): Point {
    return this.spot(ARENA.registrar);
  }

  get mark(): Point | undefined {
    const { me, tourney } = this.ctx;
    return this.heading && !this.running && !me.dead && !me.meditating && !tourney.block(me, this.year) ? this.desk : undefined;
  }

  /** Chữ cạnh tên người chơi khi đang giữ danh hiệu. */
  get title(): string {
    return this.ctx.tourney.reigns(this.year) ? 'Khôi thủ' : '';
  }

  get reminder(): Reminder | undefined {
    if (!this.mark) return undefined;
    return { title: 'Đại hội', text: `ghi danh còn mở ${this.ctx.tourney.openFor(this.year)} năm, lôi đài ngoài cổng nam Thiên Đô`, action: 'Thôi', act: () => { this.heading = false; this.ctx.refresh(); } };
  }

  get bar(): Bar | undefined {
    const { match } = this;
    const contest = this.ctx.tourney.contest;
    if (!match || !contest) return undefined;
    const { recall, rival, wait, left } = match;
    const status = wait > 0 ? `Bắt đầu sau ${Math.ceil(wait)}…` : recall !== undefined ? `Ra khỏi đài! Còn ${Math.ceil(recall)} giây để quay lại` : match.strayed.rival ? `${rival.name} đang ở ngoài đài` : `Còn ${Math.max(0, Math.ceil(left))} giây`;
    const over = this.aftermath !== undefined;
    return {
      title: `${ROUNDS[this.round]}: ${rival.name}`, status: over ? this.aftermath!.title : status, fill: rival.vigor, foe: recall !== undefined,
      ...(!over && { leave: { label: 'Nhận thua', sure: 'Thua thật?', act: () => match.concede() } }),
    };
  }

  // ——— Mỗi bước ———

  /** Gọi sau SectHub.update, vì cả hai cùng giữ cửa của Roads. */
  update(seconds: number): void {
    const { me, roads, tourney } = this.ctx;
    roads.awe = tourney.reigns(this.year) ? 2 : 1;
    if (this.cast.size) roads.closed = true;
    if (me.dead && this.running) {
      if (tourney.contest?.rival) tourney.settle(false);
      this.disperse();
    }
    if (this.match && !this.aftermath) this.watchMatch(seconds, this.match);
    if (this.aftermath && (this.aftermath.left -= seconds) <= 0) this.openTree(this.aftermath);
    // Bỏ đi giữa hai trận cũng là bỏ cuộc.
    if (!this.match && tourney.contest?.rival && apart(me.body, this.ring) > GONE) this.quit();
    if (this.cast.size) this.keepCrowd(seconds);
    else this.invite(seconds);
  }

  /** Năm mới: mời dự kỳ mới, hoặc nghe tin ai vô địch kỳ mình không dự. Trả về true nếu đã báo một câu. */
  hear(quiet: boolean): boolean {
    const { me, tourney, hud } = this.ctx;
    const crown = tourney.pass(this.year);
    if (crown) {
      this.heading = false;
      if (!quiet) hud.showNotice(`Nghe đồn ${crown.name} đoạt Khôi thủ đại hội Thiên Đô kỳ ${crown.edition}`);
      return !quiet;
    }
    // Thiệp tới lúc đang ngồi thiền thì đứng dậy, kẻo ngồi luôn qua mất kỳ thi.
    if (!quiet && me.meditating && this.unopened) me.stopMeditating();
    return false;
  }

  /** Tin đồn cho bảng nhân vật: ai là Khôi thủ các kỳ. */
  get rumours(): { text: string; at: number }[] {
    return this.ctx.tourney.record.crowns.slice(0, 2).map(({ name, edition, mine }) => ({ text: `${mine ? 'bạn' : name} đoạt Khôi thủ đại hội Thiên Đô kỳ ${edition}`, at: edition * TOURNEY_EVERY }));
  }

  private get year(): number {
    return this.ctx.peers.clock;
  }

  /** Kỳ này dự được mà chưa mời. */
  private get unopened(): boolean {
    const { me, tourney } = this.ctx;
    return !tourney.block(me, this.year) && tourney.record.invited < tourney.edition(this.year);
  }

  private spot([dx, dy]: readonly [number, number]): Point {
    return { x: this.ctx.centre.x + dx, y: this.ctx.centre.y + dy };
  }

  // ——— Ghi danh ———

  private invite(seconds: number): void {
    const { me, tourney, choice, atEase, map, home, save, refresh } = this.ctx;
    const owed = tourney.record.owed;
    if ((owed === null && !this.unopened) || !atEase() || me.meditating || choice.open || this.panel.open) {
      this.idle = 0;
      return;
    }
    if ((this.idle += seconds) < IDLE) return;
    this.idle = 0;
    if (owed !== null) return this.panel.show({ title: 'Khôi thủ', words: 'Phần thưởng của nhà vô địch vẫn đang chờ. Chọn một:', prize: owed });
    tourney.record.invited = tourney.edition(this.year);
    this.heading = true;
    const { wind } = whereabouts(home, this.ctx.centre, map.regions);
    choice.show(() => inviteMenu(me, tourney, this.year, `${wind} ${home.name}`, {
      onGo: () => choice.close(),
      onDecline: () => {
        this.heading = false;
        choice.close();
        refresh();
      },
    }));
    save();
    refresh();
  }

  /** Nhấp vào chấp sự. */
  visit(): void {
    const { me, tourney, sects, choice, settle, refresh } = this.ctx;
    settle();
    choice.show(() => tourneyMenu(me, tourney, this.year, sects.member !== undefined, this.cast.size ? 'Lôi đài còn đang dọn.' : this.ctx.busy(), { onEnter: () => this.enter() }), this.desk, REACH);
    refresh();
  }

  private enter(): void {
    const { me, tourney, peers, roads, choice, save } = this.ctx;
    if (this.cast.size || this.ctx.busy() || me.dead || me.flying || me.spirit || me.occupied) return;
    const mine = STAGES.indexOf(me.stage);
    const contest = tourney.enter(me, this.year, peers.contenders(mine, PEER_GAP));
    if (!contest) return;
    choice.close();
    me.stopMeditating();
    this.heading = false;
    // Ai đang ở quanh đó thì tránh đi cả, kẻo lẫn vào người dự thi.
    roads.clear([...roads.rovers]);
    roads.closed = true;
    const seats = ARENA.seats.map((s) => this.spot(s));
    contest.entrants.forEach((one, i) => {
      if (one.design) this.cast.set(one, this.seat(roads.bring(one.design, [seats[i - 1]]), seats[i - 1]));
    });
    const names = new Set(contest.entrants.map((e) => e.name));
    const fans = peers.audience(mine, FANS + names.size).filter((d) => !names.has(d.name)).slice(0, FANS);
    while (fans.length < LEAST_FANS) fans.push(ranked('drifter', Math.max(1, mine - 3), Math.random));
    this.crowd = fans.map((design, i) => this.seat(roads.bring(design, [seats[7 + i]]), seats[7 + i]));
    save(true);
    this.openTree({ title: `Đại hội Thiên Đô kỳ ${contest.edition}`, words: 'Thăm đã bốc xong. Bạn ở hàng đầu.' });
  }

  /** Cho ngồi vào ghế: chỉ nhìn, không ai đánh được. */
  private seat(rover: Rover, at: Point): Rover {
    rover.body.x = at.x;
    rover.body.y = at.y;
    rover.settleAt(at);
    rover.enlist({ side: 'ours', hold: true, might: 0 });
    return rover;
  }

  // ——— Từng trận ———

  private openTree({ title, words }: { title: string; words: string }): void {
    const { tourney, settle, refresh } = this.ctx;
    const { contest } = tourney;
    if (!contest) return;
    if (this.match) {
      // Người vừa đấu về lại ghế.
      const at = [...this.cast.values()].indexOf(this.match.rival);
      if (at >= 0) this.seat(this.match.rival, this.spot(ARENA.seats[at]));
    }
    this.match = this.aftermath = undefined;
    settle();
    const star = contest.rival?.star;
    this.panel.show({ contest, title, words, memory: star && tourney.record.met[star], prize: contest.champion && !contest.champion.design && tourney.record.owed !== null ? tourney.record.owed : undefined });
    refresh();
  }

  private takeStage(): void {
    const { me, tourney, combat, arrive } = this.ctx;
    const { contest } = tourney;
    const rival = contest?.rival;
    const rover = rival && this.cast.get(rival);
    if (!rival || !rover || this.match) return;
    // Đang đứng đúng chỗ đó rồi thì không dịch chuyển được, mà cũng không cần.
    const mine = this.spot(ARENA.corners[0]);
    if (apart(me.body, mine) > 1 && !me.cross(mine)) return;
    this.panel.close();
    this.refill();
    me.body.facingLeft = false;
    const corner = this.spot(ARENA.corners[1]);
    combat.effects.push({ kind: 'blink', x: rover.x, y: rover.y }, { kind: 'blink', ...corner });
    rover.body.x = corner.x;
    rover.body.y = corner.y;
    rover.body.facingLeft = true;
    const star = rival.star && starById(rival.star);
    const met = rival.star && tourney.record.met[rival.star];
    rover.say(star ? [met === 'won' ? star.beaten : met === 'lost' ? star.victor : star.first] : LINES.spar);
    const duel: Duel = { ring: this.ring, style: star?.style, ...mightAt(contest.mine, contest.round) };
    this.strayed = false;
    this.round = contest.round;
    this.match = new Match(me, rover, duel);
    arrive();
  }

  /** Hồi đầy trước và sau mỗi trận. */
  private refill(): void {
    const { me } = this.ctx;
    me.health = me.maxHealth;
    me.mana = me.maxMana;
    me.venom = me.numbed = 0;
  }

  private watchMatch(seconds: number, match: Match): void {
    const { combat, hud } = this.ctx;
    const waiting = match.wait > 0;
    const end = match.update(seconds);
    if (waiting && match.fighting) {
      combat.lock.hold(match.rival);
      combat.effects.push({ kind: 'howl', x: this.ring.x, y: this.ring.y - ARENA.half[1] - 20 });
      hud.showNotice('Trống đã nổi, đánh!');
    }
    const away = match.recall !== undefined;
    if (away && !this.strayed) hud.showNotice('Ra khỏi lôi đài rồi! Quay lại ngay kẻo bị xử thua');
    this.strayed = away;
    if (end) this.conclude(match, end);
  }

  private conclude(match: Match, { won, how }: MatchEnd): void {
    const { me, tourney, sects, peers, combat, save, refresh } = this.ctx;
    const contest = tourney.contest!;
    const rival = contest.rival!;
    const { round } = contest;
    const { rival: rover } = match;
    const realm = tourney.record.realm;
    const others = tourney.settle(won);
    if (combat.lock.target === rover) combat.lock.release();
    this.refill();
    const gains: string[] = [];
    if (won) {
      me.battles++;
      const insight = !me.gate && !me.peaked ? me.ripen(INSIGHTS[round]) : 0;
      if (insight) gains.push(`+${insight.toLocaleString('vi')} tu vi`);
      if (sects.member) gains.push(`+${sects.credit(WIN_MERIT)} cống hiến`);
    }
    const crowned = won && contest.champion !== undefined;
    const stones = crowned ? PRIZES.champion[realm] : !won && round === ROUNDS.length - 1 ? PRIZES.second[realm] : 0;
    me.stones += stones;
    if (stones) gains.push(`+${stones.toLocaleString('vi')} linh thạch`);
    gains.forEach((text, i) => combat.effects.push({ kind: 'note', x: me.body.x, y: me.body.y - i * 8, text }));
    const star = rival.star && starById(rival.star);
    if (star) rover.say([won ? star.loses : star.wins]);
    const peer = rival.design?.peer;
    let amends = '';
    if (peer) {
      if (peer.grudging) {
        peers.forgive(peer.id);
        peer.grudging = false;
        amends = ` ${rival.name} ôm quyền: trên đài đã đánh một trận, chuyện cũ bỏ qua.`;
      }
      peers.meet(peer.id, STAGES.indexOf(me.stage));
    }
    for (const fan of this.crowd.slice(0, 2)) fan.say(LINES.applaud);
    if (crowned) combat.effects.push({ kind: 'ascend', x: me.body.x, y: me.body.y });
    const ways: Record<MatchEnd['how'], string> = won
      ? { yield: `${rival.name} thu kiếm nhận thua.`, ring: `${rival.name} rơi khỏi đài quá lâu, bị xử thua.`, time: 'Hết giờ, bạn còn nhiều khí huyết hơn.', quit: '' }
      : { yield: 'Bạn chỉ còn một phần năm khí huyết, trọng tài cho dừng.', ring: 'Bạn ở ngoài đài quá lâu, bị xử thua.', time: `Hết giờ, ${rival.name} còn nhiều khí huyết hơn.`, quit: 'Bạn nhận thua.' };
    const news = !others.length ? '' : ` Cùng lúc đó ${others.map((o) => `${o.winner.name} thắng ${o.loser.name}`).join(', ')}.`;
    const end = won ? (crowned ? ' Cả quảng trường hô tên bạn. Chọn phần thưởng:' : news) : ` Khôi thủ kỳ này là ${contest.champion!.name}.`;
    this.aftermath = {
      left: AFTERMATH,
      title: crowned ? 'Khôi thủ!' : won ? `Thắng ${ROUNDS[round].toLowerCase()}` : round === ROUNDS.length - 1 ? 'Á quân' : 'Dừng bước',
      words: `${ways[how]}${gains.length ? ` ${gains.join(', ')}.` : ''}${amends}${end}`,
    };
    save(true);
    refresh();
  }

  /** Bỏ cuộc giữa hai trận. */
  private quit(): void {
    const { me, tourney, save } = this.ctx;
    const { contest } = tourney;
    if (!contest?.rival) return;
    const final = contest.round === ROUNDS.length - 1;
    tourney.settle(false, false);
    const stones = final ? PRIZES.second[tourney.record.realm] : 0;
    me.stones += stones;
    save(true);
    this.openTree({ title: final ? 'Á quân' : 'Bỏ cuộc', words: `Bạn bước xuống đài.${stones ? ` +${stones.toLocaleString('vi')} linh thạch.` : ''} Khôi thủ kỳ này là ${contest.champion!.name}.` });
  }

  private award(item: ItemId): void {
    const { me, tourney, hud, combat, save } = this.ctx;
    if (tourney.record.owed === null) return;
    me.take(item);
    tourney.collect();
    combat.effects.push({ kind: 'note', x: me.body.x, y: me.body.y, text: `+1 ${itemById(item).name}` });
    hud.showNotice('Từ nay tới kỳ sau, tên bạn có hai chữ Khôi thủ đi kèm. Kiếp tu cũng ngại chặn đường hơn');
    save(true);
    this.disperse();
  }

  /** Xong cả kỳ: đóng bảng, mọi người còn nán lại một lúc. */
  private disperse(): void {
    this.panel.close();
    this.match = this.aftermath = undefined;
    this.ctx.tourney.contest = undefined;
    if (this.cast.size) this.leaving = LINGER;
    this.ctx.refresh();
  }

  private keepCrowd(seconds: number): void {
    const { roads, me, combat } = this.ctx;
    if ((this.chatter -= seconds) <= 0) {
      this.chatter = CHATTER[0] + Math.random() * CHATTER[1];
      const people = this.leaving === undefined ? this.crowd : [...this.crowd, ...this.cast.values()];
      if (this.match?.fighting || this.leaving !== undefined) people[Math.floor(Math.random() * people.length)]?.say(this.leaving === undefined ? LINES.cheer : LINES.applaud);
    }
    if (this.leaving === undefined) return;
    this.leaving -= seconds;
    if (this.leaving > 0 && apart(me.body, this.ring) < GONE) return;
    const all = [...this.crowd, ...this.cast.values()];
    for (const { x, y } of all) combat.effects.push({ kind: 'blink', x, y });
    roads.clear(all);
    roads.closed = false;
    this.cast.clear();
    this.crowd = [];
    this.leaving = undefined;
  }
}
