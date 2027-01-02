/**
 * Nối phần tông môn vào game: gặp người đứng đầu, bài thử nhập môn, việc tông môn, đại chiến, và tông môn của mình.
 * Tách khỏi `main.ts` vì dài; luật vẫn ở `src/sim/`, câu chữ của các bảng ở `src/ui/sectMenus.ts`.
 */
import type { ChunkLayer } from './render/chunkLayer.ts';
import type { MapView } from './render/mapView.ts';
import { Battle, RESPITE } from './sim/battle.ts';
import type { Combat } from './sim/combat.ts';
import { STAGES } from './sim/cultivation.ts';
import type { Cultivator } from './sim/cultivator.ts';
import { Duty, DUTY_NAMES, type DutyEnd } from './sim/duties.ts';
import { itemById, type ItemId } from './sim/items.ts';
import { whereabouts } from './sim/legacy.ts';
import type { Navigator, Point } from './sim/navigator.ts';
import { admit, assign, bequeath, build, collectStores, expel, fund, hallById, inheritSect, isOwnSect, reward, shelve, TASKS, teach, turnAway, type Disciple, type OwnSect } from './sim/ownSect.ts';
import type { Peers } from './sim/peers.ts';
import type { Pillar } from './sim/pillar.ts';
import type { Roads } from './sim/roads.ts';
import type { Rover } from './sim/rover.ts';
import { LINES } from './sim/rovers.ts';
import { ENTRY_SIT, FOE, fateOf, newSects, OUTRAGE_HUNTERS, OWN_SITE, RANKS, sectById, Sects, type DutyKind, type News, type SectId, type SectsRecord, type War } from './sim/sects.ts';
import { Bout } from './sim/spar.ts';
import { fellow, fieldOf, gatherForces, postsOf, pupilDesign, raider, ranked, robeOf } from './sim/warband.ts';
import type { ChoicePanel, Menu } from './ui/choicePanel.ts';
import { FoundPanel } from './ui/foundPanel.ts';
import type { Hud } from './ui/hud.ts';
import { bookMenu, buildMenu, giftMenu, joinMenu, leaderMenu, legacyMenu, memberMenu, pupilMenu, pupilsMenu, ruinMenu, shopMenu, statueMenu, warMenu, warPay, workMenu, worldMenu, type HallEvents, type SectState } from './ui/sectMenus.ts';
import { battleBar, WarPanel, type Bar, type Reminder } from './ui/warPanel.ts';
import type { Site, WorldMap } from './world/map.ts';
import { GROUNDS, SEATS } from './world/sectGrounds.ts';

/** Những gì `main.ts` cho mượn. */
export interface HubContext {
  me: Cultivator;
  sects: Sects;
  peers: Peers;
  roads: Roads;
  combat: Combat;
  map: WorldMap;
  home: Site;
  navigator: Navigator;
  chunks: ChunkLayer;
  mapView: MapView;
  hud: Hud;
  choice: ChoicePanel;
  canStand(x: number, y: number): boolean;
  canSee(p: Point): boolean;
  isKnown(site: Site): boolean;
  save(urgent?: boolean): void;
  refresh(): void;
  /** Dừng bước, đóng các bảng khác. */
  settle(): void;
  /** Vừa sang chỗ khác: đưa khung nhìn theo và lưu lại. */
  arrive(): void;
  /** Đang dở việc gì khác nên chưa nhận thêm việc được. */
  busy(): string | undefined;
  /** Rảnh tay, không ai rình. */
  atEase(): boolean;
}

/** Người đứng đầu hay đại điện thì phải đứng gần chừng này. */
const REACH = 70;
const SURE_MS = 4000;
/** Rảnh tay được chừng này giây thì lời gọi ra trận tự hiện. */
const CALL_IDLE = 1.5;
/** Đánh xong thì nán lại chừng này giây. */
const LINGER = { won: 5, lost: 2.5 };
/** Phần kiếp tu thay bằng giáo đồ Hắc Uyên, từ nội môn trở lên. */
const FEUD = 0.5;
/** Đứng cách sơn môn mình chừng này thì đệ tử hiện ra trong sân. */
const YARD_SIGHT = 1000;
const GRACE = 20;

const apart = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

/** Tông môn đời trước để lại, cất ngoài bản lưu cho tới khi nhân vật sau lưu được lần đầu. */
interface Legacy {
  own: OwnSect;
  year: number;
  menace: number;
}

/** Phần tông môn lúc mở game: từ bản lưu, hoặc thừa hưởng của đời trước. year là năm của thế gian. */
export function openSects(hero: string, saved: SectsRecord | null | undefined, left: string | null, year: number): Sects {
  const own = saved?.own ? null : readLegacy(hero, left);
  if (!saved) return new Sects(hero, { ...newSects(own), year });
  return new Sects(hero, own ? { ...saved, own, powers: { ...saved.powers, own: newSects(own).powers.own } } : saved);
}

function readLegacy(hero: string, left: string | null): OwnSect | null {
  if (!left) return null;
  try {
    const { own, year, menace } = JSON.parse(left) as Legacy;
    if (!isOwnSect(own) || !Number.isFinite(year) || !Number.isFinite(menace)) return null;
    return inheritSect(own, year, menace, fateOf(hero));
  } catch (error) {
    console.warn('Không đọc được tông môn đời trước để lại', error);
    return null;
  }
}

export class SectHub {
  /** Việc tông môn đang làm, và trận đại chiến đang đánh. */
  duty: Duty | undefined;
  battle: Battle | undefined;
  /** Trận luận bàn để được nhận vào, hoặc để lấy lại chức chưởng môn. */
  bout: Bout | undefined;

  private readonly ctx: HubContext;
  private readonly found: FoundPanel;
  private readonly war: WarPanel;
  private readonly ownSite: Site;
  private trial: 'claim' | Exclude<SectId, 'own'> | undefined;
  /** Bài thử ngồi yên trong Hàn Nguyệt Cung: còn mấy giây. */
  private sitting: number | undefined;
  private armed: { what: string; until: number } | undefined;
  /** Chỗ mở bảng chính của nơi đang đứng, để từ bảng con quay ra. */
  private root: () => void = () => {};
  private called: War | undefined;
  private idle = 0;
  private lingering: number | undefined;
  /** Người của mình gục trong trận: ai mất hẳn, ai được khiêng về. */
  private fallen: string[] = [];
  private wounded: string[] = [];
  private outcome: { title?: string; text: string } | undefined;
  /** Đệ tử đang có mặt trong sân: người, và chỗ ngồi. */
  private readonly present = new Map<number, { rover: Rover; seat: number; leaving: boolean }>();
  private arrived = false;
  private readonly mourned = new WeakSet<Rover>();

  constructor(ctx: HubContext) {
    this.ctx = ctx;
    this.ownSite = ctx.map.sites.find((s) => s.id === OWN_SITE)!;
    this.found = new FoundPanel(ctx.me, (name, robe) => this.establish(name, robe));
    this.war = new WarPanel();
    if (ctx.sects.own) this.dress();
  }

  // ——— Hỏi từ ngoài ———

  /** Đang dở việc tông môn nên chưa làm việc lớn nào khác được. */
  get engaged(): boolean {
    return Boolean(this.battle || this.duty || this.bout || this.sitting !== undefined);
  }

  /** Trụ trong trận hoặc ở linh mạch: để vẽ, và để đánh. */
  get props(): Pillar[] {
    return this.battle?.props ?? (this.duty?.pillar ? [this.duty.pillar] : []);
  }

  /** Nơi mũi tên chỉ tới. */
  get mark(): Point | undefined {
    return this.duty?.mark;
  }

  /** Đang ở tông môn nào, viết gọn cho bảng nhân vật. */
  get standing(): string {
    const { member, record } = this.ctx.sects;
    if (!member) return record.outrage ? `Tán tu, đang bị ${this.ctx.sects.nameOf(record.outrage.sect)} truy bắt` : 'Tán tu';
    return `${this.ctx.sects.nameOf(member.sect)}, ${RANKS[member.rank].name.toLowerCase()}, ${member.merit.toLocaleString('vi')} cống hiến`;
  }

  get hallLabel(): string {
    return this.ctx.sects.own ? 'Đại điện' : 'Đại điện đổ nát';
  }

  get statueLabel(): string {
    return this.ctx.sects.own ? 'Tượng tổ sư' : 'Tượng đá cũ';
  }

  /** Chữ báo vì sao không bay hay xuất khiếu được giữa trận. */
  get grounded(): string | undefined {
    return this.battle && 'Giữa chiến trận, rời mặt đất là thành bia cho cả hai phe';
  }

  isPupil(rover: Rover): boolean {
    return rover.design.pupil !== undefined;
  }

  /** Để lại tông môn cho đời sau; gọi lúc chết hẳn hoặc bỏ nhân vật. */
  bequest(): string | undefined {
    const { me, sects, peers } = this.ctx;
    return sects.own && JSON.stringify({ own: bequeath(sects.own, me, sects.leads), year: peers.clock, menace: sects.power(FOE) } satisfies Legacy);
  }

  // ——— Mỗi bước ———

  update(seconds: number): void {
    const { roads, sects } = this.ctx;
    roads.closed = this.battle !== undefined;
    roads.feud = (sects.member?.rank ?? 0) >= 1 ? FEUD : 0;
    roads.wanted = sects.record.outrage !== null;
    while (roads.evaded > 0) {
      roads.evaded--;
      const had = sects.record.outrage;
      sects.evade();
      if (had && !sects.record.outrage) this.ctx.hud.showNotice(`${sects.nameOf(had.sect)} thôi không cho người đi bắt bạn nữa`);
    }
    this.watchTrial();
    this.watchSeat(seconds);
    this.watchDuty(seconds);
    this.tendFallen();
    this.watchBattle(seconds);
    this.callToArms(seconds);
    this.keepYard();
  }

  /** Thẻ nhắc việc và thanh thế trận. Không có việc tông môn thì chỗ đó cho nơi khác (đại hội tỷ thí) dùng. */
  draw(reminder?: Reminder, bar?: Bar): void {
    this.found.update();
    const { battle } = this;
    if (this.ctx.me.dead) this.war.update(undefined, undefined);
    else this.war.update(this.reminder() ?? reminder, battle ? battleBar(battle, () => battle.retreat()) : bar);
  }

  close(): void {
    this.found.close();
  }

  /** Năm mới: chiến sự, chuyện trong tông. Trả về true nếu đã báo một câu. */
  hear(news: readonly News[], quiet: boolean): boolean {
    const { me, sects, hud } = this.ctx;
    let said: string | undefined;
    for (const n of news) {
      if (n.kind === 'war') {
        const mine = sects.member?.sect === n.war.sect;
        said = `${n.war.kind === 'defend' ? `Hắc Uyên Giáo đang kéo tới ${sects.nameOf(n.war.sect)}` : `${sects.nameOf(n.war.sect)} gom người đánh lên Hắc Uyên Giáo`}${mine ? ', tông môn gọi bạn ra trận!' : ', họ đang thuê cả tán tu'}`;
        // Người của tông môn thì nghe chuông là đứng dậy, kẻo ngồi luôn qua mất trận.
        if (mine && me.meditating) me.stopMeditating();
        break;
      }
      if (n.kind === 'settled') said = `${sects.nameOf(n.past.sect)} ${n.past.won ? 'đánh thắng' : 'thua trận trước'} Hắc Uyên Giáo${n.absent ? '. Bạn vắng mặt, bị trừ cống hiến' : ''}`;
      else if (n.news.loud && sects.leads) said ??= n.news.text;
    }
    if (said && !quiet) hud.showNotice(said);
    return said !== undefined;
  }

  /** Người chơi vừa giết một người qua đường. */
  onFelled(rover: Rover): void {
    const { me, sects, hud } = this.ctx;
    const { member } = sects;
    if (rover.design.kind !== 'disciple' || !member || rover.design.robe !== robeOf(sects, member.sect)) return;
    const name = sects.nameOf(member.sect);
    sects.condemn(me);
    hud.showNotice(sects.member ? `Bạn vừa giết đệ tử của chính mình. Cả ${name} nhìn bạn mà sợ` : `Bạn giết đồng môn, bị ${name} trục xuất. Sẽ có người đi bắt bạn`);
    this.ctx.save(true);
  }

  /** Đột phá cửa ải lớn mà đã mời trưởng lão: người đó tới ngồi cạnh. Trả về true nếu có. */
  summonWard(): boolean {
    const { me, sects, roads, hud, combat } = this.ctx;
    const { member } = sects;
    if (!member?.ward) return false;
    sects.spendWard();
    me.warded = true;
    const seat = this.near(me.body, 34);
    if (seat) {
      const elder = roads.bring(ranked('disciple', STAGES.indexOf(me.stage) + 6, Math.random, { name: 'Trưởng lão hộ pháp', robe: robeOf(sects, member.sect) }), [this.near(me.body, 130) ?? seat]);
      combat.effects.push({ kind: 'blink', x: elder.x, y: elder.y });
      elder.settleAt(seat);
      elder.say(LINES.guardian);
    }
    hud.showNotice(`Trưởng lão ${sects.nameOf(member.sect)} tới canh cho bạn. Động tĩnh chỉ còn một nửa`);
    return true;
  }

  // ——— Các bảng ———

  private get year(): number {
    return this.ctx.peers.clock;
  }

  private get mine(): number {
    return STAGES.indexOf(this.ctx.me.stage);
  }

  private get state(): SectState {
    const busy = this.battle ? 'Đang ra trận.' : this.duty ? 'Đang dở một việc rồi.' : this.bout || this.sitting !== undefined ? 'Đang trong bài thử.' : this.ctx.busy();
    return { year: this.year, busy, armed: this.armed && performance.now() < this.armed.until ? this.armed.what : undefined };
  }

  /** Việc không quay lại được thì phải bấm hai lần. */
  private sure(what: string): boolean {
    const yes = this.state.armed === what;
    this.armed = yes ? undefined : { what, until: performance.now() + SURE_MS };
    return yes;
  }

  private open(menu: () => Menu, at?: Point, reach = REACH): void {
    this.ctx.choice.show(menu, at, reach);
    this.ctx.refresh();
  }

  /** Vừa đổi gì đó: lưu lại. */
  private done(urgent = false): void {
    this.ctx.save(urgent);
    this.ctx.refresh();
  }

  /** Gặp người đứng đầu một tông môn. */
  visitMaster(id: Exclude<SectId, 'own'>, at: Point): void {
    const { me, sects } = this.ctx;
    this.root = () => this.open(() => (sects.member?.sect === id ? memberMenu(me, sects, this.state, this.eventsAt(at)) : joinMenu(me, sects, id, this.state, this.eventsAt(at))), at);
    this.root();
  }

  /** Trước đại điện của di chỉ Lạc Hà Môn, hoặc của tông môn đã dựng lại ở đó. */
  visitHall(at: Point): void {
    const { me, sects } = this.ctx;
    this.ctx.settle();
    const events = this.eventsAt(at);
    this.root = () =>
      this.open(() => {
        const { own } = sects;
        if (!own) return ruinMenu(me, sects, events);
        if (sects.leads) return leaderMenu(me, sects, own, events);
        return sects.member?.sect === 'own' ? memberMenu(me, sects, this.state, events) : legacyMenu(me, sects, own, this.year, events);
      }, at);
    this.root();
  }

  visitStatue(at: Point): void {
    const { me, sects } = this.ctx;
    this.ctx.settle();
    this.open(() => statueMenu(sects.own, me, this.year), at);
  }

  /** Thế cục thiên hạ, mở từ bảng nhân vật nên đứng đâu cũng xem được. */
  showWorld(): void {
    const { sects, map, home } = this.ctx;
    const site = (id: string) => map.sites.find((s) => s.id === id)!;
    this.open(() => worldMenu(sects, this.year, (id) => this.ctx.isKnown(site(id)), (id) => `${whereabouts(home, site(id), map.regions).wind} ${home.name}`));
  }

  /** Chưởng môn bắt chuyện với đệ tử của mình. */
  greetPupil(rover: Rover): void {
    const { sects } = this.ctx;
    const one = sects.leads ? sects.own!.disciples.find((d) => d.id === rover.design.pupil?.id) : undefined;
    if (one) this.openPupil(one, rover, () => this.ctx.choice.close());
  }

  private openPupil(one: Disciple, at: Point, leave: () => void): void {
    const { me, sects, hud } = this.ctx;
    const own = sects.own!;
    this.open(() => pupilMenu(me, one, this.state, {
      onTask: (task) => {
        assign(one, task, this.year);
        if (task !== 'rest') hud.showNotice(`${one.name} nhận lệnh đi ${TASKS.find((t) => t.id === task)!.name.toLowerCase()}`);
        this.done();
      },
      onTeach: () => {
        if (teach(one, this.mine, this.year)) hud.showNotice(`${one.name} nghe xong ngồi ngẩn ra, rồi cúi đầu tạ ơn`);
        this.done();
      },
      onReward: (item) => {
        if (reward(me, one, item)) hud.showNotice(`${one.name} nhận ${itemById(item).name}`);
        this.done();
      },
      onExpel: () => {
        if (!this.sure('expel')) return;
        expel(own, one.id, this.year);
        leave();
        this.done(true);
      },
    }, leave), at);
  }

  private eventsAt(at: Point): HallEvents {
    const { me, sects, hud, combat } = this.ctx;
    const note = (text: string, i = 0) => combat.effects.push({ kind: 'note', x: me.body.x, y: me.body.y - i * 8, text });
    const show = (menu: () => Menu) => this.open(menu, at);
    return {
      onJoin: (id) => this.apply(id, at),
      onPromote: () => {
        if (!sects.promote(me)) return;
        combat.effects.push({ kind: 'ascend', x: me.body.x, y: me.body.y });
        hud.showNotice(`Từ nay bạn là ${RANKS[sects.member!.rank].name.toLowerCase()} của ${sects.nameOf(sects.member!.sect)}`);
        this.done(true);
      },
      onDuty: (kind) => this.startDuty(kind),
      onShop: () => show(() => shopMenu(me, sects, this.year, (ware) => {
        if (!sects.redeem(me, ware, this.year)) return;
        if (ware.kind === 'pill') note(`+1 ${itemById(ware.item).name}`);
        else hud.showNotice(ware.kind === 'ward' ? 'Đã hẹn. Lần đột phá cửa ải lớn tới sẽ có trưởng lão ngồi cạnh' : 'Đã chép xong! Ấn C rồi bấm thẻ Kỹ năng công pháp để chuyển sang vận');
        this.done();
      }, () => this.root())),
      onGifts: () => show(() => giftMenu(me, sects, this.year, (item, count) => {
        let worth = 0;
        for (let i = 0; i < count; i++) worth += sects.give(me, item, this.year);
        if (worth) note(`+${worth.toLocaleString('vi')} cống hiến`);
        this.done();
      }, () => this.root())),
      onStipend: () => {
        const pay = sects.stipend(me, this.year);
        if (!pay) return;
        [`+${pay.stones} linh thạch`, `+1 ${itemById(pay.item).name}`].forEach(note);
        this.done(true);
      },
      onWar: () => this.openCall(),
      onLeave: () => {
        if (!this.sure('leave')) return;
        const name = sects.nameOf(sects.member!.sect);
        const how = sects.parting();
        sects.leave(me);
        hud.showNotice(how === 'betrayal' ? `Bạn đã phản ${name}. Sẽ có ${OUTRAGE_HUNTERS} lượt người đi bắt bạn` : `Bạn rời ${name}, lại là tán tu`);
        this.done(true);
      },
      onPardon: () => {
        if (!sects.pardon(me)) return;
        hud.showNotice('Chuyện cũ bỏ qua. Không ai đi bắt bạn nữa');
        this.done(true);
      },
      onReclaim: () => this.challengeSteward(),
      onFound: () => {
        this.ctx.choice.close();
        this.found.show();
      },
      onRevive: () => {
        if (!sects.revive(me, this.year)) return;
        hud.showNotice(`${sects.own!.name} lại có khói bếp. Hai người đầu tiên đã tìm về`);
        combat.effects.push({ kind: 'ascend', x: me.body.x, y: me.body.y });
        this.done(true);
      },
      onAdmit: () => {
        const one = admit(sects.own!, this.year);
        if (one) hud.showNotice(`${one.name} đã nhập môn`);
        this.done(true);
      },
      onTurnAway: () => {
        turnAway(sects.own!);
        this.done();
      },
      onPupils: () => {
        const list = () => show(() => pupilsMenu(sects, sects.own!, this.year, (id) => {
          const one = sects.own!.disciples.find((d) => d.id === id);
          if (one) this.openPupil(one, at, list);
        }, () => this.root()));
        list();
      },
      onBuild: () => show(() => buildMenu(me, sects.own!, (id) => {
        if (!build(me, sects.own!, id, this.year)) return;
        sects.refresh(me);
        this.dress();
        hud.showNotice(`${hallById(id)!.name} đã dựng xong`);
        this.done(true);
      }, () => this.root())),
      onCollect: () => {
        const { stones, items } = collectStores(me, sects.own!);
        [...(stones ? [`+${stones} linh thạch`] : []), ...items.map(([id, n]: [ItemId, number]) => `+${n} ${itemById(id).name}`)].forEach(note);
        this.done(true);
      },
      onFund: () => {
        note(`−${fund(me, sects.own!)} linh thạch`);
        this.done();
      },
      onShelve: () => {
        const count = shelve(me, sects.own!);
        if (count) hud.showNotice(`Đã cất ${count} bộ công pháp vào tàng kinh các`);
        this.done(true);
      },
      onWork: () => {
        const work = () => show(() => workMenu(sects, this.state, { ...this.eventsAt(at), onShop: () => {
          const before = this.root;
          this.root = () => {
            this.root = before;
            work();
          };
          this.eventsAt(at).onShop();
        } }, () => this.root()));
        work();
      },
      onBook: () => show(() => bookMenu(sects, sects.own!, this.state, () => {
        if (!this.sure('step')) return;
        sects.leave(me);
        hud.showNotice('Bạn cởi áo chưởng môn, đệ tử quỳ tiễn tới tận cổng');
        this.root();
        this.done(true);
      }, () => this.root())),
    };
  }

  // ——— Nhập môn ———

  private apply(id: SectId, at: Point): void {
    const { me, sects, hud, choice } = this.ctx;
    if (sects.joinBlock(me, id, this.year)) return;
    const test = id === 'own' ? undefined : sectById(id)!.test;
    if (!test || test === 'herbs') return this.welcome(id);
    if (this.state.busy) return;
    choice.close();
    if (test === 'sit') {
      this.trial = id as Exclude<SectId, 'own'>;
      this.sitting = ENTRY_SIT;
      me.meditate();
      hud.showNotice(`Ngồi yên ${ENTRY_SIT} giây. Đứng dậy là phải tính lại từ đầu`);
      return;
    }
    // Ghi ngay, để tải lại trang không đấu lại được.
    sects.tryEntry(id, this.year);
    this.spar(ranked('disciple', this.mine - 1, Math.random, { robe: robeOf(sects, id) }), at, id as Exclude<SectId, 'own'>);
    this.done();
  }

  private welcome(id: SectId): void {
    const { me, sects, hud, combat } = this.ctx;
    if (!sects.join(me, id, this.year)) return;
    combat.effects.push({ kind: 'ascend', x: me.body.x, y: me.body.y });
    hud.showNotice(`Bạn đã là ngoại môn đệ tử của ${sects.nameOf(id)}! Nói chuyện lần nữa để nhận việc`);
    this.done(true);
  }

  /** Đấu một trận không chết ai, với một người mới tới hoặc đang ở sẵn trong sân. */
  private spar(design: Rover['design'], at: Point, trial: NonNullable<SectHub['trial']>, here?: Rover): void {
    const { me, roads, combat, choice } = this.ctx;
    const rover = here ?? roads.bring(design, [this.near(at, 70) ?? this.near(me.body, 50) ?? { ...at }]);
    if (!here) combat.effects.push({ kind: 'blink', x: rover.x, y: rover.y });
    if (!rover.challenge()) return;
    choice.close();
    me.stopMeditating();
    this.trial = trial;
    this.bout = new Bout(me, rover);
    combat.lock.hold(rover);
    this.ctx.hud.showNotice(`${rover.name} bước ra. Ai còn một phần năm khí huyết trước thì thua, không ai chết cả`);
  }

  private challengeSteward(): void {
    const { me, sects } = this.ctx;
    if (sects.reclaimBlock(me, this.year)) return;
    const { steward } = sects;
    if (!steward) return this.ascendSeat();
    if (this.state.busy) return;
    sects.tryEntry('own', this.year);
    this.spar(pupilDesign(sects, steward, LINES.disciple), { x: this.ownSite.x, y: this.ownSite.y - 60 }, 'claim', this.present.get(steward.id)?.rover);
    this.done();
  }

  private ascendSeat(): void {
    const { me, sects, hud } = this.ctx;
    if (!sects.reclaim(me)) return;
    hud.showAscension(`${me.name} ngồi lại vào ghế chưởng môn ${sects.own!.name}. Đệ tử, kho tàng và mọi toà nhà từ nay nghe theo bạn.`, 'Kế vị chưởng môn');
    this.done(true);
  }

  private watchTrial(): void {
    const { bout, trial } = this;
    const outcome = bout?.update();
    if (!bout || !outcome) return;
    const { combat, hud, me } = this.ctx;
    this.bout = this.trial = undefined;
    if (combat.lock.target === bout.rover) combat.lock.release();
    if (outcome === 'won') {
      me.battles++;
      if (trial === 'claim') this.ascendSeat();
      else if (trial) this.welcome(trial);
    } else hud.showNotice(outcome === 'lost' ? `${bout.rover.name} thu kiếm: “Về luyện thêm đi.” Sang năm hãy thử lại` : 'Bài thử bỏ dở, sang năm hãy quay lại');
    this.done(true);
  }

  private watchSeat(seconds: number): void {
    const { me, map, hud } = this.ctx;
    const { trial } = this;
    if (this.sitting === undefined || !trial || trial === 'claim') return;
    const site = map.sites.find((s) => s.id === trial)!;
    if (me.dead || apart(me.body, site) > map.yardOf(site) + GRACE) {
      this.sitting = this.trial = undefined;
      if (!me.dead) hud.showNotice('Bạn bước ra khỏi cung, bài thử coi như bỏ');
      return;
    }
    // Khí huyết, linh lực đầy mà đang kẹt cửa ải thì không ngồi thiền được, đứng yên cũng tính.
    if (!me.meditating && !(me.rested && !me.body.destination && !me.body.dashing)) {
      this.sitting = ENTRY_SIT;
      return;
    }
    this.sitting -= seconds;
    if (this.sitting > 0) return;
    this.sitting = this.trial = undefined;
    me.stopMeditating();
    this.welcome(trial);
  }

  // ——— Việc tông môn ———

  private startDuty(kind: DutyKind): void {
    const { me, sects, map, navigator, roads, canStand, choice, hud } = this.ctx;
    const { member } = sects;
    if (!member || this.state.busy || !sects.takeDuty(kind, this.year)) return;
    const posts = postsOf(map.sites, member.sect);
    const { mine } = this;
    // Tông môn của mình thì đệ tử đang ở nhà đi cùng.
    const hands = member.sect === 'own' ? sects.own!.disciples.filter((d) => d.task === 'rest' && d.hurt < this.year) : [];
    this.duty = new Duty(kind, {
      ...posts, canStand,
      isReachable: (p) => apart(navigator.findRoute(posts.gate, p).end, p) < 40,
      isCalm: (p) => roads.isCalm(p),
      bring: (design, spot) => roads.bring(design, [spot]),
      foe: () => raider(mine, Math.random),
      mate: () => {
        const hand = hands.shift();
        if (!hand) return fellow(sects, member.sect, mine, Math.random);
        this.withdraw(hand.id);
        return pupilDesign(sects, hand, LINES.pupil);
      },
    }, Math.random);
    choice.close();
    me.stopMeditating();
    hud.showNotice(`Đã nhận việc ${DUTY_NAMES[kind].toLowerCase()}. Theo mũi tên màu lam`);
    this.done(true);
  }

  private watchDuty(seconds: number): void {
    const { duty } = this;
    if (!duty) return;
    const { me, sects, hud, combat } = this.ctx;
    duty.update(seconds, { x: me.body.x, y: me.body.y, dead: me.dead });
    if (!duty.ending) return;
    this.duty = undefined;
    if (duty.ending === 'done') {
      const merit = sects.finishDuty(duty.kind);
      me.battles++;
      combat.effects.push({ kind: 'note', x: me.body.x, y: me.body.y, text: `+${merit} cống hiến` });
      hud.showNotice(`${DUTY_NAMES[duty.kind]} xong, được ${merit} cống hiến. Giờ có ${sects.member?.merit.toLocaleString('vi') ?? 0}`);
    } else if (!me.dead) {
      const words: Record<Exclude<DutyEnd, 'done'>, string> = { left: 'Bạn bỏ việc giữa chừng, không được cống hiến nào', fallen: duty.kind === 'vein' ? 'Trụ linh mạch đã vỡ, việc hỏng rồi' : 'Đồng môn đã ngã xuống, việc hỏng rồi' };
      hud.showNotice(words[duty.ending]);
    }
    this.done(true);
  }

  // ——— Đại chiến ———

  private callToArms(seconds: number): void {
    const { war } = this.ctx.sects.record;
    if (!war || war.begun || this.called === war) return;
    this.idle = this.ctx.atEase() && !this.ctx.me.meditating && !this.ctx.choice.open ? this.idle + seconds : 0;
    if (this.idle < CALL_IDLE) return;
    this.idle = 0;
    this.openCall();
  }

  private openCall(): void {
    const { me, sects } = this.ctx;
    const { war } = sects.record;
    if (!war || war.begun) return;
    this.called = war;
    this.open(() => warMenu(sects, war, warPay(me), this.state, {
      onMarch: () => this.march(),
      onDecline: () => {
        if (!this.sure('decline')) return;
        this.ctx.choice.close();
        this.hear([sects.miss()], false);
        this.done(true);
      },
    }));
  }

  private march(): void {
    const { me, sects, peers, roads, map, choice, canStand } = this.ctx;
    const { war } = sects.record;
    if (!war || war.begun || this.state.busy) return;
    const field = fieldOf(map.sites, war);
    const from = { x: me.body.x, y: me.body.y };
    if (!me.cross(field.entry, from)) return;
    sects.march();
    choice.close();
    // Ai đang ở quanh đó thì tránh đi cả, kẻo lẫn vào đội hình.
    roads.clear([...roads.rovers]);
    this.present.clear();
    roads.closed = true;
    this.fallen = [];
    this.wounded = [];
    this.lingering = undefined;
    const forces = gatherForces(sects, war, this.mine, peers.recruits(this.mine), Math.random);
    this.battle = new Battle(war, field, forces, { bring: (design, at) => roads.bring(design, [at]), canStand }, Math.random);
    this.ctx.arrive();
    this.ctx.hud.showNotice(war.kind === 'defend' ? 'Đồng môn đã dàn hàng trước cổng. Giáo đồ sắp tới!' : 'Trước mặt là huyết trận của Hắc Uyên Giáo. Cùng đồng môn xông lên!');
  }

  private watchBattle(seconds: number): void {
    const { battle } = this;
    if (!battle) return;
    const { me, hud } = this.ctx;
    battle.update(seconds, { x: me.body.x, y: me.body.y, dead: me.dead });
    if (battle.respite) {
      battle.respite = false;
      const healed = me.heal(me.maxHealth * RESPITE);
      if (healed) this.ctx.combat.effects.push({ kind: 'heal', x: me.body.x, y: me.body.y, amount: healed });
    }
    const said = battle.news.splice(0).at(-1);
    if (said) hud.showNotice(said);
    if (battle.stage !== 'over') return;
    if (this.lingering === undefined) this.settleWar(battle);
    this.lingering! -= seconds;
    if (this.lingering! <= 0 || me.dead) this.goHome(battle);
  }

  /** Trận vừa phân thắng bại: ghi sổ, chia phần. */
  private settleWar(battle: Battle): void {
    const { me, sects, peers } = this.ctx;
    const { war, retreated } = battle;
    const won = battle.won === true;
    const name = sects.nameOf(war.sect);
    const mine = sects.member?.sect === war.sect;
    this.lingering = won ? LINGER.won : LINGER.lost;
    for (const one of battle.soldiers) {
      const { peer } = one.design;
      if (one.troop?.side !== 'ours' || !peer) continue;
      if (one.down) this.fallen.push(one.name);
      else peers.meet(peer.id, this.mine);
    }
    const result = sects.conclude(won, retreated);
    if (!me.dead) me.battles += 3;
    const pay = mine || !won ? 0 : warPay(me);
    me.stones += pay;
    const merit = result?.merit ?? 0;
    const gains = [...(merit > 0 ? [`+${merit} cống hiến`] : []), ...(pay ? [`+${pay} linh thạch`] : [])];
    gains.forEach((text, i) => this.ctx.combat.effects.push({ kind: 'note', x: me.body.x, y: me.body.y - i * 8, text }));
    const grief = `${this.fallen.length ? ` ${this.fallen.join(', ')} không trở về.` : ''}${this.wounded.length ? ` ${this.wounded.join(', ')} trọng thương, đã được khiêng về.` : ''}`;
    this.outcome = won
      ? { title: 'Đại thắng', text: `${name} thắng trận này, Hắc Uyên Giáo phải lui về dưỡng thương nhiều năm.${mine ? ` Công lao của bạn được ghi ${merit} cống hiến.` : ` Bạn được trả ${pay.toLocaleString('vi')} linh thạch.`}${grief}` }
      : { text: `${retreated ? 'Bạn rút khỏi trận, ' : ''}${name} thua Hắc Uyên Giáo${mine ? ', kho công đức phải đóng cửa 8 năm' : ''}.${grief}` };
    this.ctx.save(true);
  }

  private goHome(battle: Battle): void {
    const { me, roads, hud } = this.ctx;
    if (!me.dead && me.outside && !me.cross(me.outside)) return;
    roads.clear(battle.soldiers);
    roads.closed = false;
    this.battle = undefined;
    this.lingering = undefined;
    if (!me.dead) {
      this.ctx.arrive();
      if (this.outcome?.title) hud.showAscension(this.outcome.text, this.outcome.title);
      else if (this.outcome) hud.showNotice(this.outcome.text);
    }
    this.outcome = undefined;
  }

  // ——— Tông môn của mình ———

  private establish(name: string, robe: string): void {
    const { me, sects, hud, combat } = this.ctx;
    const former = sects.member && sects.nameOf(sects.member.sect);
    const how = sects.parting(true);
    if (!sects.found(me, name, robe, this.year)) return;
    this.dress();
    combat.effects.push({ kind: 'ascend', x: me.body.x, y: me.body.y });
    const farewell = !former ? '' : how === 'blessed' ? ` ${former} tiễn bạn đi tử tế.` : how === 'betrayal' ? ` ${former} coi bạn là kẻ phản môn, sẽ có người đi bắt.` : '';
    hud.showAscension(`${me.name} dựng lại đại điện, khắc lên cổng tên mới: ${name}. Hai đệ tử đầu tiên đã quỳ trước bậc thềm.${farewell} Nhấp vào đại điện để giao việc và xây thêm.`, 'Khai tông lập phái');
    this.done(true);
  }

  /** Nhà cửa, tượng và tên trên bản đồ theo đúng tông môn đang có. */
  private dress(): void {
    const { sects, map, chunks, mapView } = this.ctx;
    const own = sects.own!;
    const parts = ['main', ...Object.keys(own.halls)];
    const figure = `${own.founder.look}|${own.founder.robe}`;
    map.rebuild(parts, figure);
    chunks.rebuild({ parts, figure }, this.ownSite, map.yardOf(this.ownSite) + 120);
    Object.assign(this.ownSite, { name: own.name, description: `Sơn môn do ${own.founder.name} dựng lại trên nền cũ của Lạc Hà Môn. Nhấp vào đại điện để vào.` });
    mapView.rename(this.ownSite);
  }

  /** Đệ tử gục xuống trong trận hay lúc làm việc: khiêng về dưỡng thương, hoặc xoá tên. */
  private tendFallen(): void {
    const { roads, sects, hud } = this.ctx;
    for (const rover of roads.rovers) {
      const id = rover.design.pupil?.id;
      if (id === undefined || !rover.down || this.mourned.has(rover)) continue;
      this.mourned.add(rover);
      const fate = sects.strikeDown(id);
      if (!fate) continue;
      (fate.died ? this.fallen : this.wounded).push(fate.name);
      if (!this.battle) hud.showNotice(fate.died ? `${fate.name} đã ngã xuống. Tên được khắc lên bia sau núi` : `${fate.name} trọng thương, đồng môn đã khiêng về sơn môn`);
      this.ctx.save(true);
    }
  }

  /** Đệ tử ở nhà thì ngồi trong sân, ai có việc thì ra cổng mà đi. */
  private keepYard(): void {
    const { roads, sects, me, canSee } = this.ctx;
    const { own } = sects;
    const site = this.ownSite;
    const at = ([dx, dy]: readonly [number, number]) => ({ x: site.x + dx, y: site.y + dy });
    const gate = at(GROUNDS[OWN_SITE].gate);
    const isHome = (d: Disciple) => d.task === 'rest' || d.hurt >= this.year;
    for (const [id, stay] of this.present) {
      const { rover } = stay;
      if (!roads.rovers.includes(rover)) {
        this.present.delete(id);
        continue;
      }
      const one = own?.disciples.find((d) => d.id === id);
      if (one && isHome(one)) {
        rover.grow(one.rank);
        if (stay.leaving && rover.peaceful) rover.settleAt(at(SEATS[stay.seat]));
        stay.leaving = false;
      } else if (!stay.leaving) {
        stay.leaving = true;
        if (rover.peaceful) rover.settleAt(gate);
      } else if (!canSee(rover) || apart(rover, gate) < 30) this.withdraw(id);
    }
    const near = own !== undefined && !this.battle && !this.duty && apart(me.eye, site) < YARD_SIGHT;
    if (near) {
      for (const one of own.disciples) {
        if (this.present.has(one.id) || !isHome(one)) continue;
        const taken = new Set([...this.present.values()].map((s) => s.seat));
        const seat = SEATS.findIndex((_, i) => !taken.has(i));
        if (seat < 0) break;
        // Đang nhìn thấy chỗ ngồi thì người mới từ cổng đi vào.
        const walks = this.arrived && canSee(at(SEATS[seat]));
        const rover = roads.bring(pupilDesign(sects, one, sects.leads ? LINES.pupil : LINES.disciple), [walks ? gate : at(SEATS[seat])]);
        if (walks) rover.settleAt(at(SEATS[seat]));
        this.present.set(one.id, { rover, seat, leaving: false });
      }
    }
    this.arrived = near;
  }

  private withdraw(id: number): void {
    const stay = this.present.get(id);
    if (!stay) return;
    this.ctx.roads.clear([stay.rover]);
    this.present.delete(id);
  }

  private reminder(): Reminder | undefined {
    const { sects } = this.ctx;
    if (this.battle) return undefined;
    if (this.bout) return { title: this.trial === 'claim' ? 'Thách đấu' : 'Bài thử', text: `thắng ${this.bout.rover.name}`, action: 'Nhận thua', sure: true, act: () => this.bout?.rover.yield('lost') };
    if (this.sitting !== undefined) return { title: 'Bài thử', text: `ngồi yên, còn ${Math.ceil(this.sitting)} giây`, action: 'Thôi', act: () => void (this.sitting = this.trial = undefined) };
    const { duty } = this;
    if (duty) {
      const { guarded } = duty;
      return { title: DUTY_NAMES[duty.kind], text: `${duty.words}${guarded === undefined ? '' : `. ${duty.kind === 'vein' ? 'Trụ' : 'Đồng môn'} còn ${Math.ceil(guarded * 100)}%`}`, action: 'Bỏ', sure: true, alert: duty.foes.some((f) => !f.down), act: () => duty.end('left') };
    }
    const { war } = sects.record;
    return war && !war.begun ? { title: 'Đại chiến', text: `${sects.nameOf(war.sect)} đang gọi người`, action: 'Xem', act: () => this.openCall() } : undefined;
  }

  /** Một chỗ đứng được cách p chừng radius. */
  private near(p: Point, radius: number): Point | undefined {
    for (let i = 0; i < 12; i++) {
      const spot = { x: p.x + Math.cos((i * Math.PI) / 6) * radius, y: p.y + Math.sin((i * Math.PI) / 6) * radius };
      if (this.ctx.canStand(spot.x, spot.y)) return spot;
    }
    return undefined;
  }
}
