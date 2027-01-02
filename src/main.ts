import { Application } from 'pixi.js';
import { attachControls } from './input/controls.ts';
import { attachHold } from './input/holdControls.ts';
import { attachHotkeys } from './input/hotkeys.ts';
import { CAST, Ear, EARNED, EVENTS, KNOCK, Mood, placeOf, SIP, SPOILED, TAP } from './audio/cues.ts';
import { Speaker } from './audio/speaker.ts';
import { Camera, comfortableZoom } from './render/camera.ts';
import { CharacterView } from './render/characterView.ts';
import { ActorPool } from './render/actorPool.ts';
import { MountView } from './render/mountView.ts';
import { AscentScene } from './render/ascentScene.ts';
import type { DetailPainter } from './render/detail/painter.ts';
import { BOUNTY_COLOR, OMEN_COLOR, OmenView, SECT_COLOR, TOURNEY_COLOR } from './render/omenView.ts';
import { EyeView, GATE, GateView, REALM_COLOR, VeilView } from './render/realmView.ts';
import { AscentView } from './render/ascentView.ts';
import { SoulView } from './render/soulView.ts';
import { FortuneView, sizeOf } from './render/fortuneView.ts';
import { TombView } from './render/tombView.ts';
import { BeastView } from './render/beastView.ts';
import { RoverView } from './render/roverView.ts';
import { PoolView } from './render/poolView.ts';
import { RiftView } from './render/riftView.ts';
import { HerbView } from './render/herbView.ts';
import { MARK_COLORS, ScanView } from './render/scanView.ts';
import { ColossusView } from './render/colossusView.ts';
import { InkTrailView, SideRelicView } from './render/sideRelicView.ts';
import { CombatView } from './render/combatView.ts';
import { relicViews } from './render/relicView.ts';
import { SoulRelicScene } from './render/soulRelicScene.ts';
import { SoulRelicView } from './render/soulRelicView.ts';
import { ChunkLayer } from './render/chunkLayer.ts';
import { Fog } from './render/fog.ts';
import { loadOverview, MapView } from './render/mapView.ts';
import { NamePlate } from './render/namePlate.ts';
import { canSitAway, LONGEST_STEP, sitAway } from './sim/away.ts';
import { Character } from './sim/character.ts';
import { Combat, type ArtFailure, type ArtSlot, type AssignFailure, type Pool, type Target } from './sim/combat.ts';
import { STAGES, stageById } from './sim/cultivation.ts';
import { Cultivator, type Identity, type PillFailure, type RefineFailure, type CultivatorEvent, type SideFailure, type SoulFailure } from './sim/cultivator.ts';
import { Exploration } from './sim/exploration.ts';
import { bury, gather, graveSite, inherit, readTombs, teaches, tombTalk, whereabouts, type Keepsake, type Tomb } from './sim/legacy.ts';
import { deedBlock, describeGifts, describeHearsay, FORTUNE_NAMES, grant, hearOf, HONOUR, placesOf, ROBBERY, SEAL, STELE, stelesRead, type Deed, type Place } from './sim/fortunes.ts';
import { Keepers } from './sim/keepers.ts';
import { Navigator } from './sim/navigator.ts';
import { endow, rootById, statsFrom } from './sim/origins.ts';
import { applySave, readSave, writeSave } from './sim/saveGame.ts';
import { realmOf, TIERS } from './sim/cultivation.ts';
import { CORE_LEVEL, FOUNDATION_LEVEL, SKILLS, SOUL_LEVEL, canBreak, isAway, isGrounded, lockReason, type SkillId } from './sim/skills.ts';
import { ESCAPE_SECONDS, REBIRTH_YEARS, SEIZE_SLIP } from './sim/soul.ts';
import { Scan } from './sim/scan.ts';
import { REALM_PILLS, REALM_YEARS, SecretRealm, type Eye, type RealmEvent } from './sim/secretRealm.ts';
import { SpiritSense, VISIBLE, WAVE_COST } from './sim/spiritSense.ts';
import { TrainingDummy } from './sim/trainingDummy.ts';
import type { Beast } from './sim/beast.ts';
import { elementById, readSoul } from './sim/beastSouls.ts';
import type { Boss, Rift } from './sim/boss.ts';
import { rollRelic } from './sim/bosses.ts';
import type { Pillar } from './sim/pillar.ts';
import { Dens, densOf } from './sim/dens.ts';
import { Garden, HERBS, type Herb } from './sim/herbs.ts';
import { isTonic, itemById, type ItemId, type TreasureId } from './sim/items.ts';
import { Auction, AUCTION_SITE, AUCTIONEER, type AuctionEvent } from './sim/auction.ts';
import { bequestOf, copyManual, demandsOf, divine, manualAt, type Bequest } from './sim/manuals.ts';
import { techniqueById } from './sim/techniques.ts';
import { Tourney } from './sim/tourney.ts';
import { Market, MARKET_SITE, MERCHANTS, type Merchant } from './sim/market.ts';
import { Bounties, quarryName, type JobKind } from './sim/bounties.ts';
import { Escort, journeyFrom, type EscortEnd } from './sim/escort.ts';
import { ABODES, claim, growthOf, plant, reapBed, siteOf, stationOf, upgrade, type AbodeSite } from './sim/abode.ts';
import { gearById, isGear, relicOf } from './sim/gear.ts';
import { adopt, Companion, feed, PET_STAGES, petDesign, TAMER } from './sim/pet.ts';
import { Bout } from './sim/spar.ts';
import { ABODE_STATION, stationsOf, travel, type Station } from './sim/waystations.ts';
import { SignView } from './render/signView.ts';
import { abodeMenu, petIcon, petMenu, sowMenu, stationMenu, tamerMenu, type AbodeEvents } from './ui/menus.ts';
import { isTreasure, NATAL_TOP, natalLevel } from './sim/treasures.ts';
import { rollLoot } from './sim/species.ts';
import { Wilds, type Land } from './sim/wilds.ts';
import { describeRumour, Peers } from './sim/peers.ts';
import { findSeat, Vigil, WAVE_COUNT } from './sim/vigil.ts';
import type { GreatGate } from './sim/breakthrough.ts';
import { Roads } from './sim/roads.ts';
import { Rover, type Verdict } from './sim/rover.ts';
import { HUNTED_FROM, LINES, rollSpoils } from './sim/rovers.ts';
import { FOE, OWN_SITE, sectOfMaster } from './sim/sects.ts';
import { openSects, SectHub } from './sectHub.ts';
import { REGISTRAR, TourneyHub } from './tourneyHub.ts';
import { Townsfolk, type Folk } from './sim/folk.ts';
import { heroSprite, spriteOf } from './render/people.ts';
import { bookStory, DUMMY, ELDER, elderAdvice } from './sim/village.ts';
import { CloudSave } from './storage/cloud.ts';
import { estate, heirlooms } from './storage/heirlooms.ts';
import { openSave } from './storage/openSave.ts';
import { isLayoutNew } from './storage/keyNotice.ts';
import { SaveSlot } from './storage/saveSlot.ts';
import { AccountPanel } from './ui/accountPanel.ts';
import { askWhichSave } from './ui/conflictPanel.ts';
import { CharacterPanel, describeQi } from './ui/characterPanel.ts';
import { ArtsPanel } from './ui/artsPanel.ts';
import { ChoicePanel } from './ui/choicePanel.ts';
import { AlchemyPanel } from './ui/alchemyPanel.ts';
import { BreakPanel } from './ui/breakPanel.ts';
import { AuctionPanel } from './ui/auctionPanel.ts';
import { BountyPanel } from './ui/bountyPanel.ts';
import { MarketPanel } from './ui/marketPanel.ts';
import { BagPanel } from './ui/bagPanel.ts';
import { Folio, type PageId } from './ui/folio.ts';
import { KitPanel } from './ui/kitPanel.ts';
import { DevPanel } from './ui/devPanel.ts';
import { CreationPanel } from './ui/creationPanel.ts';
import { Dialogue } from './ui/dialogue.ts';
import { GiftPanel } from './ui/giftPanel.ts';
import { FortunePanel } from './ui/fortunePanel.ts';
import { RealmPanel } from './ui/realmPanel.ts';
import { Guide } from './ui/guide.ts';
import { bagIcon, ICONS, pixelCanvas } from './ui/skillIcons.ts';
import { itemIcon } from './ui/itemIcon.ts';
import { portrait } from './ui/sectMenus.ts';
import type { SocketEvents } from './ui/soulSockets.ts';
import { LegacyPanel } from './ui/legacyPanel.ts';
import { NewsPanel } from './ui/newsPanel.ts';
import { PeersList } from './ui/peersList.ts';
import { element, Hud } from './ui/hud.ts';
import { Minimap } from './ui/minimap.ts';
import { SkillBar } from './ui/skillBar.ts';
import { SoundPanel } from './ui/soundPanel.ts';
import { StelePanel } from './ui/stelePanel.ts';
import { TechniqueBook } from './ui/techniqueBook.ts';
import { StrugglePanel } from './ui/strugglePanel.ts';
import { TollPanel } from './ui/tollPanel.ts';
import { isleOf, onIsle } from './world/isle.ts';
import { BOARD, BOARDS, WAYSTONE } from './world/fixtures.ts';
import { ABODE, ARENA, SPOTS } from './world/scenery.ts';
import { signpostsOf } from './world/signposts.ts';
import { DETAIL, loadMapFiles, WorldMap, type Site } from './world/map.ts';

const START_SITE = 'lang-thanh-thach';
const START_STAGE = 'pham-nhan';
const START_AGE = 16;
/** Dừng cách chỗ nhấp xa hơn số pixel bản đồ này thì báo là không tới được. */
const NEAR_ENOUGH = 60;
/** Nhấp cách tâm địa danh chừng này pixel bản đồ thì mở thẻ mô tả. */
const SITE_REACH = 40;
/** Đi được chừng này pixel thì mở thêm sương. */
const REVEAL_STEP = 12;
/** Đứng cách người khác chừng này pixel thì nói chuyện được. */
const TALK_REACH = 30;
/** Đi xa quầy chừng này pixel thì thôi mua bán. */
const TRADE_REACH = 60;
/** Tán tu thấy người tìm tới thì đứng chờ chừng này giây, miễn là đang ở trong chừng này pixel. */
const HALT_SECONDS = 6;
const HALT_REACH = 320;
/** Nói chuyện xong, đồng đạo cần đan còn đứng chờ chừng này giây nếu người chơi ở gần. */
const CONFIDE_SECONDS = 12;
const CONFIDE_REACH = 70;
const PICK_REACH = 12;
/** Nửa bề ngang và bề cao của mộ, để biết nhấp có trúng không. */
const TOMB_GIRTH = 26;
const TOMB_HEIGHT = 40;
/** Đứng cách vật chính của cơ duyên chừng này pixel thì làm được việc ở đó; đi xa hơn FORTUNE_LEAVE thì bảng tự đóng. */
const FORTUNE_REACH = 60;
const FORTUNE_LEAVE = 90;
/** Đứng gần cột chỉ đường chừng này thì đọc được chữ. */
const SIGN_REACH = 90;
/** Chấm trên bản đồ nhỏ của chỗ còn và đã hết cơ duyên. */
const FORTUNE_DOT = '#ffe14d';
const SPENT_DOT = '#8f8a80';
/** Viền của nơi giấu một bộ công pháp thất truyền. */
const MANUAL_GLOW = '#c98aff';
/** Người ở chợ gieo quẻ ra chỗ giấu sách. */
const DIVINER = 'Mù Thất';
/** Nhấp cách người hay cọc gỗ chừng này pixel bản đồ, hoặc màn hình, là trúng. */
const GRAB_WORLD = 12;
const GRAB_SCREEN = 20;
/** Đầu ngón tay to hơn con trỏ. */
const GRAB_TOUCH = 32;
/** Chạm lại trong chừng này mili giây là chạm đúp, không phải muốn bỏ khoá. */
const DOUBLE_TAP = 450;
/** Sóng thần thức đang lan thì cứ chừng này giây mở sương lại một lần. */
const WAVE_SECONDS = 0.1;
/** Tự lưu sau mỗi chừng này giây. */
const SAVE_SECONDS = 5;
/** Đứng yên mà có phụ bảo lượn quanh thì chừng này giây vẽ lại một lần. */
const DRIFT_SECONDS = 0.05;
/** Quá chừng này mili giây không vẽ hình nào thì coi như người chơi không nhìn màn hình. */
const STALL_MS = 500;

/** Một người đứng yên trên bản đồ, tới gần thì nói chuyện hay mua bán. */
interface Local {
  who: Character;
  name: string;
  /** Tên tiệm, nếu có bán hàng. */
  shop?: string;
  label: string;
  meet(): void;
}

async function start(): Promise<void> {
  const view = element('#view');
  const mapUrl = `${import.meta.env.BASE_URL}map/`;
  const app = new Application();
  const [files, overview] = await Promise.all([
    loadMapFiles(mapUrl),
    loadOverview(mapUrl),
    app.init({
      resizeTo: view,
      background: '#2d5c9e',
      resolution: window.devicePixelRatio,
      autoDensity: true,
      preference: 'webgl',
    }),
  ]);
  view.append(app.canvas);

  // Gom nhiều thay đổi trong một khung hình thành một lần cập nhật.
  let dirty = true;
  const refresh = () => {
    dirty = true;
  };
  const map = new WorldMap(files.data, files.biomeIds);
  const { sites } = map;
  const camera = new Camera(map.width, map.height);
  const exploration = new Exploration(map.width, map.height);
  const chunks = new ChunkLayer(files, (x, y, size) => exploration.touches(x, y, size), refresh);
  const known = new Set<Site>();

  const home = sites.find((s) => s.id === START_SITE);
  if (!home) throw new Error(`Không có địa danh xuất phát "${START_SITE}"`);
  const isle = isleOf(DETAIL);
  const navigator = new Navigator(map.width, map.height, (x, y, size) => map.areaCost(x, y, size), (x, y) => onIsle(isle, x, y));
  // Tâm làng là sân trống.
  const player = new Character(home, navigator, (x, y) => map.moveCostAt(x, y));
  const sense = new SpiritSense(stageById(START_STAGE));
  const slot = new SaveSlot();
  const cloud = new CloudSave();
  const readable = (text: string) => {
    try {
      readSave(text);
      return true;
    } catch {
      return false;
    }
  };
  const opening = await openSave(slot, cloud, readable, askWhichSave);
  new AccountPanel(cloud);
  const saved = slot.read();
  let loaded: ReturnType<typeof readSave> | undefined;
  let saveBroken = false;
  if (saved !== null) {
    try {
      loaded = readSave(saved);
    } catch (error) {
      console.warn('Bản lưu hỏng, để riêng ra', error);
      slot.setAside();
      saveBroken = true;
    }
  }
  const born = loaded ? undefined : await new CreationPanel().choose();
  const identity: Identity = loaded
    ? { ...loaded, age: 0, root: rootById(loaded.root) }
    : { hero: Math.random().toString(36).slice(2, 12).padEnd(10, '0'), name: born!.name, origin: born!.background.origin, age: START_AGE, root: born!.root, stats: statsFrom(born!.stats, born!.background), look: born!.look.id, robe: born!.robe.id };
  const realm = new SecretRealm((x, y) => map.moveCostAt(x, y) > 0, loaded?.realm);
  const me = new Cultivator(identity, stageById(START_STAGE), player, sense, (x, y) => realm.enrich(map.biomeAt(x, y), x, y));
  if (loaded) applySave(loaded, me, exploration, (x, y) => map.moveCostAt(x, y) > 0);
  if (born) endow(me, born.background);
  /** Mộ của các đời trước, cũ trước mới sau. Cất ngoài bản lưu nghĩa là vừa có người chết trên máy này. */
  const buried = readTombs(heirlooms.read());
  const tombs = gather(loaded?.tombs ?? [], buried).filter((t) => t.hero !== me.hero);
  /** Chỗ đang nhìn: thân xác, hoặc nguyên anh khi nó ở ngoài. */
  const eye = {
    get x() {
      return me.eye.x;
    },
    get y() {
      return me.eye.y;
    },
  };
  const fog = new Fog(exploration, sense, eye);
  const mapView = new MapView(app, map, overview, chunks, fog, camera, (site) => known.has(site));
  const canSee = (p: { x: number; y: number }) => sense.clarityAt(p.x - eye.x, p.y - eye.y) > VISIBLE;
  const scan = new Scan();
  mapView.markOf = (thing) => {
    const mark = scan.marks.get(thing);
    return mark && MARK_COLORS[mark.kind];
  };
  mapView.addActor(new ScanView(scan));
  const isCovered = (x: number, y: number, footY: number) => chunks.isCovered(x, y, footY);
  const elder = new Character({ x: home.x + ELDER.dx, y: home.y + ELDER.dy }, navigator, () => 1);
  const bazaar = sites.find((s) => s.id === MARKET_SITE);
  if (!bazaar) throw new Error(`Không có phường thị "${MARKET_SITE}"`);
  const market = new Market(loaded?.trade);
  const capital = sites.find((s) => s.id === AUCTION_SITE);
  if (!capital) throw new Error(`Không có kinh thành "${AUCTION_SITE}"`);
  const auction = new Auction(Math.random, loaded?.auction);
  const [stage] = SPOTS.arena.map(([cx, cy]) => ({ x: cx * DETAIL, y: cy * DETAIL }));
  const registrar = new Character({ x: stage.x + ARENA.registrar[0], y: stage.y + ARENA.registrar[1] }, navigator, () => 1);
  const crier = new Character({ x: capital.x + AUCTIONEER.dx, y: capital.y + AUCTIONEER.dy }, navigator, () => 1);
  /** Chỗ người bán đứng. */
  const standOf = ({ site, dx, dy }: Merchant) => {
    const { x, y } = sites.find((s) => s.id === site)!;
    return { x: x + dx, y: y + dy };
  };
  const steppe = sites.find((s) => s.id === TAMER.site)!;
  const tamer = new Character({ x: steppe.x + TAMER.dx, y: steppe.y + TAMER.dy }, navigator, () => 1);
  /** Mấy con thú non quanh chỗ người bán, chỉ để nhìn. */
  const cubs = TAMER.cubs.map(({ kind, dx, dy }, i) => Object.assign(new Companion({ kind, level: 1, growth: 0, out: true }, { x: steppe.x + dx, y: steppe.y + dy }), { asleep: i === 2, facingLeft: dx > TAMER.dx }));
  const locals: Local[] = [
    { who: elder, name: ELDER.name, label: ELDER.name, meet: () => talk() },
    ...MERCHANTS.map((merchant) => ({
      who: new Character(standOf(merchant), navigator, () => 1),
      name: merchant.name,
      shop: merchant.shop,
      label: `${merchant.name}, ${merchant.shop} (nhấp để mua bán)`,
      meet() {
        folio.close();
        alchemy.toggle(false);
        breaking.toggle(false);
        stall.open(merchant);
      },
    })),
    {
      who: crier,
      name: AUCTIONEER.name,
      shop: AUCTIONEER.shop,
      label: `${AUCTIONEER.name}, ${AUCTIONEER.shop} (nhấp để vào đấu giá)`,
      meet() {
        folio.close();
        alchemy.toggle(false);
        breaking.toggle(false);
        auction.prepare(me);
        hammer.show();
        save();
      },
    },
    { who: registrar, name: REGISTRAR, label: `${REGISTRAR}, chấp sự đại hội (nhấp để ghi danh)`, meet: () => arena.visit() },
    { who: tamer, name: TAMER.name, shop: TAMER.shop, label: `${TAMER.name}, ${TAMER.shop} (nhấp để xem thú non)`, meet: () => visitTamer() },
  ];
  const townsfolk = new Townsfolk(sites, navigator);
  /** Người đang nói chuyện với người chơi, để họ đứng lại. */
  let speaker: Character | undefined;
  for (const folk of townsfolk.all) {
    const { name, role } = folk.design;
    locals.push({
      who: folk.who,
      name,
      label: `${name}, ${role} (nhấp để nói chuyện)`,
      meet() {
        speaker = folk.who;
        const sect = sectOfMaster(name);
        if (sect) {
          if (sects.member?.sect === sect.id) return hub.visitMaster(sect.id, folk.who);
          return dialogue.play(name, spriteOf(name), folk.tell(me), () => hub.visitMaster(sect.id, folk.who), 'Bàn chuyện tông môn');
        }
        const bequest = me.technique && bequestOf(name);
        if (bequest && !me.knows(techniqueById(bequest.technique))) return dialogue.play(name, spriteOf(name), [...folk.tell(me), bequest.offer], () => offerManual(bequest, folk.who));
        // Năm nào thầy bói cũng chỉ thêm một quẻ về sách thất truyền.
        const omen = name === DIVINER && me.technique ? divine(me, places, home, map.regions, peers.clock) : [];
        dialogue.play(name, spriteOf(name), [...folk.tell(me), ...omen]);
      },
    });
  }
  const localOf = (thing: unknown) => locals.find((l) => l.who === thing);
  const dummy = new TrainingDummy({ x: home.x + DUMMY.dx, y: home.y + DUMMY.dy });
  const homes = densOf(sites);
  // Trên đảo bí cảnh không có tổ yêu thú, linh thảo hay người ngồi thiền.
  const land: Land = { biomeAt: (x, y) => (onIsle(realm.isle, x, y) ? undefined : map.biomeAt(x, y)), canStand: (x, y) => map.moveCostAt(x, y) > 0, havens: map.havens, home, dens: homes.map((h) => h.at) };
  const wilds = new Wilds(land, loaded?.slain);
  /** Những chỗ có cơ duyên, và con canh trong các hang động. */
  const places = placesOf(home);
  const keepers = new Keepers(places, land.canStand);
  const isUntouched = (place: Place) => !(place.id in me.fortunes.done);
  /** Hang còn con canh nằm bên trong, để thần thức dò được. */
  const lairs = () => keepers.lairs.filter((l) => isUntouched(l.place) && !keepers.isOut(l));
  /** Trận hộ pháp đang diễn ra, hoặc vừa xong mà yêu thú còn chưa chạy hết. */
  let vigil: Vigil | undefined;
  /** Chuyến hộ tống đang đi, hoặc vừa xong mà yêu thú còn chưa chạy hết. */
  let escort: Escort | undefined;
  /** Yêu thú thường, con canh hang đang ở ngoài, những con kéo tới phá người độ kiếp hay chặn thương nhân, đàn giữ linh nhãn, và con đang bị treo thưởng. */
  const beasts = () => [...wilds.beasts, ...keepers.beasts, ...(vigil?.beasts ?? []), ...(escort?.beasts ?? []), ...realm.beasts, ...bounties.beasts];
  const garden = new Garden({ ...land, canStand: (x, y) => land.canStand(x, y) && !map.isPaved(x, y) }, loaded?.picked);
  const dens = new Dens(homes, land.canStand, me.trophies);
  const peers = new Peers(me.hero, me.ageDays, loaded?.peers);
  const sects = openSects(me.hero, loaded?.sects, estate.read(), peers.clock);
  /** Trận đánh bỏ dở lúc đóng trang: coi như đã rút lui. */
  const deserted = sects.abandon();
  const tourney = new Tourney(me.hero, loaded?.tourney);
  // Bỏ dở ở chung kết thì vẫn là á quân.
  me.stones += tourney.lapsed?.stones ?? 0;
  const lair = sites.find((s) => s.id === FOE)!;
  const ownSite = sites.find((s) => s.id === OWN_SITE)!;
  const roads = new Roads({ lair: { x: lair.x, y: lair.y, reach: map.yardOf(lair) }, navigator, costAt: (x, y) => map.moveCostAt(x, y), biomeAt: land.biomeAt, routes: map.routes, havens: [...map.havens, ...ABODES.map(({ x, y }) => ({ x, y, reach: 170 }))], dens: land.dens }, Math.random, (rank, present, random) => peers.passerby(rank, present, random), (rank, present) => peers.avenger(rank, present));
  /** Những tấm bảng treo thưởng, và chỗ dựng chúng. */
  const boards = sites.filter((s) => s.id in BOARDS).map(({ id, name, x, y }) => ({ id, name, x, y, board: { x: x + BOARDS[id][0], y: y + BOARDS[id][1] } }));
  const bounties = new Bounties(me.hero, boards, { navigator, biomeAt: land.biomeAt, canStand: land.canStand, isCalm: (p) => roads.isCalm(p), dens: land.dens ?? [], knows: (p) => exploration.isExplored(p.x, p.y) }, loaded?.bounties);
  /** Đá truyền tống ở các địa danh. */
  const stations = stationsOf(sites);
  /** Vật đứng yên mà nhấp vào được: đá truyền tống, bảng treo thưởng, cửa động phủ. front là đứng cách bao xa phía trước. */
  interface Fixture {
    x: number;
    y: number;
    width: number;
    height: number;
    front: number;
    label: () => string;
    visit(): void;
  }
  const fixtures: Fixture[] = [
    ...stations.map((s) => ({ ...WAYSTONE, x: s.x, y: s.y, front: 16, label: () => 'Đá truyền tống', visit: () => visitStation(s) })),
    ...boards.map(({ id, board }) => ({ ...BOARD, ...board, front: 10, label: () => 'Bảng treo thưởng', visit: () => visitBoard(id) })),
    { x: ownSite.x, y: ownSite.y - 158, width: 150, height: 96, front: 18, label: () => hub.hallLabel, visit: () => hub.visitHall({ x: ownSite.x, y: ownSite.y - 140 }) },
    { x: ownSite.x, y: ownSite.y - 46, width: 34, height: 44, front: 14, label: () => hub.statueLabel, visit: () => hub.visitStatue({ x: ownSite.x, y: ownSite.y - 32 }) },
    ...ABODES.flatMap((site): Fixture[] => [
      { x: site.x, y: site.y - 38, width: 100, height: 76, front: 18, label: () => (me.abode?.id === site.id ? 'Động phủ của bạn' : 'Động phủ bỏ hoang'), visit: () => visitAbode(site) },
      { ...WAYSTONE, x: site.x + ABODE.stone[0], y: site.y + ABODE.stone[1], front: 16, label: () => (me.abode?.id === site.id ? 'Đá truyền tống' : 'Đá truyền tống đã tắt'), visit: () => (me.abode?.id === site.id ? visitStation(stationOf(me.abode)) : hud.showNotice('Viên đá nguội lạnh, chỉ nhận chủ của động phủ')) },
    ]),
  ];
  /** Người đi ngang này là người quen. */
  const isFamiliar = ({ design }: Rover) => design.peer !== undefined && peers.byId(design.peer.id)?.known !== undefined;
  /** Người này với mình có chuyện gì, để ghi cạnh tên. */
  const tiesOf = ({ design }: Rover) => {
    const bond = design.peer && peers.byId(design.peer.id)?.bond;
    return bond ? { favour: 'mang ơn bạn', repaid: 'bạn cũ', grudge: 'ghi thù bạn' }[bond.kind] : 'người quen';
  };
  const combat = new Combat(me, () => [dummy, ...beasts(), ...dens.targets, ...roads.rovers, ...hub.props], (t) => scan.marks.has(t));
  const puddles = new ActorPool(mapView, (pool: Pool) => new PoolView(pool));
  const rifts = new ActorPool(mapView, (rift: Rift) => new RiftView(rift));
  const herd = new ActorPool(mapView, (beast: Beast | Boss | Pillar) => new BeastView(beast, isCovered, () => combat.isInked(beast)));
  const companions = new ActorPool(mapView, (pet: Companion) => new BeastView(pet, isCovered));
  const travellers = new ActorPool(mapView, (rover: Rover) => new RoverView(rover, isCovered, canSee));
  const travellerNames = new ActorPool(mapView, (rover: Rover) => new NamePlate(rover, () => canSee(rover), rover.name));
  const plants = new ActorPool(mapView, (herb: Herb) => new HerbView(herb, isCovered));
  const combatView = new CombatView(combat, dummy, player, heroSprite(me.look, me.robe), canSee);
  const ascent = new AscentScene();
  const self = new CharacterView(player, isCovered, heroSprite(me.look, me.robe), () => (me.fleeing ? undefined : 'player'));
  self.isRapt = () => ascent.triumphant && !me.dead;
  mapView.addActor(self);
  for (const layer of ['back', 'front'] as const) mapView.addActor(new AscentView(ascent, layer, player));
  /** Cảnh độ kiếp của một đồng đạo, và chỗ người đó ngồi. */
  const rite = new AscentScene();
  const altar = { x: 0, y: 0 };
  for (const layer of ['back', 'front'] as const) mapView.addActor(new AscentView(rite, layer, altar, () => canSee(altar)));
  mapView.addActor(new VeilView(realm.isle));
  for (const view of relicViews(combat, player)) mapView.addActor(view);
  mapView.addActor(new ColossusView(combat, player));
  for (const slot of [0, 1]) mapView.addActor(new SideRelicView(slot, combat.side, player, isCovered, () => (stillness.matches ? 0 : performance.now() / 1000)));
  mapView.addActor(new InkTrailView(combat.side));
  const relics = new SoulRelicScene(combat, player);
  for (const layer of ['ground', 'front'] as const) mapView.addActor(new SoulRelicView(relics, layer));
  mapView.addActor(new MountView(me));
  mapView.addActor(new SoulView(me, () => hosts()));
  const residents = locals.filter((l) => !townsfolk.all.some((f) => f.who === l.who));
  const crowd = new ActorPool(mapView, ({ who, design }: Folk) => new CharacterView(who, isCovered, spriteOf(design.name), () => undefined));
  const crowdNames = new ActorPool(mapView, ({ who, design }: Folk) => new NamePlate(who, () => canSee(who), design.name));
  for (const { who, name } of residents) mapView.addActor(new CharacterView(who, isCovered, spriteOf(name), () => (who === elder && !me.technique && canSee(elder) ? 'talk' : undefined)));
  for (const { who, name, shop } of residents) mapView.addActor(new NamePlate(who, () => canSee(who), name, shop));
  for (const tomb of tombs) {
    mapView.addActor(new TombView(tomb, isCovered));
    mapView.addActor(new NamePlate(tomb, () => canSee(tomb), `Mộ ${tomb.name}`));
  }
  /** Nơi còn giấu công pháp thất truyền; chỉ tính lại khi vừa hưởng thêm một nơi hay có thêm sách. */
  let hoardKey = '';
  let hoardPlaces: Place[] = [];
  const hoards = () => {
    const key = `${Object.keys(me.fortunes.done).length},${me.techniques.length}`;
    if (key !== hoardKey) {
      hoardKey = key;
      hoardPlaces = places.filter((p) => manualAt(me, places, p));
    }
    return hoardPlaces;
  };
  const scentOf = (place: Place) => {
    const lair = keepers.lairOf(place);
    return lair && scan.marks.get(lair)?.kind;
  };
  for (const place of places) {
    const tint = () => {
      const scent = scentOf(place);
      return scent ? MARK_COLORS[scent] : hoards().includes(place) ? MANUAL_GLOW : undefined;
    };
    mapView.addActor(new FortuneView(place, isCovered, tint, () => isUntouched(place)));
    // Tên nằm trên nóc, kẻo đè lên người đứng trước cửa hang hay trước bia.
    mapView.addActor(new NamePlate({ x: place.x, y: place.y - sizeOf(place).height - 18 }, () => isUntouched(place) && canSee(place), FORTUNE_NAMES[place.kind]));
  }
  for (const thing of fixtures) {
    // Đại điện và tượng ở di chỉ Lạc Hà Môn: nhấp vào mới thấy tên.
    if (Math.abs(thing.x - ownSite.x) < 1) continue;
    // Cửa động phủ đổi tên khi có chủ.
    for (const name of new Set([thing.label(), ...(thing.width > 90 ? ['Động phủ của bạn', 'Động phủ bỏ hoang'] : [])])) {
      if (name !== 'Đá truyền tống đã tắt') mapView.addActor(new NamePlate(thing, () => canSee(thing) && (thing.width <= 90 || thing.label() === name), name));
    }
  }
  for (const post of signpostsOf(SPOTS.signpost.map(([cx, cy]) => ({ x: cx * DETAIL, y: cy * DETAIL })), map.routes, sites)) {
    mapView.addActor(new SignView(post, () => !me.dead && canSee(post) && Math.hypot(post.x - player.x, post.y - player.y) < SIGN_REACH, (site) => known.has(site)));
  }
  mapView.addActor(combatView);
  /** Khung nhìn có đang bám theo nhân vật không. Tự kéo bản đồ thì thôi bám. */
  let following = true;

  const minimap = new Minimap(
    element<HTMLCanvasElement>('#minimap'),
    overview.source.resource,
    fog.canvas,
    camera,
    eye,
    () => [
      ...[...known].flatMap(({ x, y }) => [{ x, y, color: '#16283f', size: 5 }, { x, y, color: '#ffffff', size: 3 }]),
      ...places.filter((p) => exploration.isExplored(p.x, p.y)).map((p) => ({ x: p.x, y: p.y, color: isUntouched(p) ? FORTUNE_DOT : SPENT_DOT })),
      ...[...scan.marks].map(([{ x, y }, { kind }]) => ({ x, y, color: MARK_COLORS[kind] })),
      // Chấm của người độ kiếp thì nháy.
      ...(vigil?.going && performance.now() % 800 < 520 ? [{ ...altar, color: OMEN_COLOR }] : []),
      ...[bountyTarget()].filter((p) => p !== undefined).map(({ x, y }) => ({ x, y, color: BOUNTY_COLOR })),
      ...[hub.mark].filter((p) => p !== undefined).map(({ x, y }) => ({ x, y, color: SECT_COLOR })),
      ...[arena.mark].filter((p) => p !== undefined).map(({ x, y }) => ({ x, y, color: TOURNEY_COLOR })),
      ...[realm.gate ?? realm.target].filter((p) => p !== undefined).map(({ x, y }) => ({ x, y, color: REALM_COLOR })),
    ],
    () => {
      following = false;
      refresh();
    },
  );

  const select = (site: Site | undefined) => {
    mapView.selected = site;
    hud.showSite(site);
    refresh();
  };
  const hud = new Hud({
    onCloseSite: () => select(undefined),
    onFollow() {
      following = true;
      camera.centerOn(eye.x, eye.y, Math.max(camera.zoom, comfortableZoom(sense.range)));
      refresh();
    },
  });

  let revealedAt = 0;
  let sinceReveal = 0;
  /** Mở sương ở chỗ đang nhìn thấy và ghi nhận địa danh vừa thấy. */
  const explore = () => {
    const first = known.size === 0;
    revealedAt = me.eye.travelled;
    sinceReveal = 0;
    exploration.reveal(eye.x, eye.y, sense);
    // Đã thấy một phần khuôn viên là biết tên; thần thức yếu thì vào cổng vẫn chưa thấy tâm. Hỏi vùng đã khám phá để mở lại game vẫn còn nhớ.
    const reached = (s: Site) => exploration.hasGlimpsed(s.x, s.y, Math.max(s.size * 100, map.yardOf(s) * 0.6));
    const found = sites.filter((s) => !known.has(s) && reached(s));
    if (!found.length) return;
    for (const s of found) known.add(s);
    if (!first) hud.showNotice(`Đã tìm ra ${found.map((s) => s.name).join(', ')}`);
  };

  /** Cửa bí cảnh đang hiện: ở ngoài là lối vào, trong đảo là lối ra. */
  interface Doorway {
    x: number;
    y: number;
    leadsOut: boolean;
  }
  let doorway: Doorway | undefined;
  /** Đang đi tới để gặp một người, hái một cây, đọc bia mộ, tìm cơ duyên, tới cửa bí cảnh, hoặc tới một vật bấm vào được. */
  let errand: Character | Herb | Tomb | Place | Doorway | Fixture | undefined;
  /** Chỗ con trỏ đang chỉ trên màn hình. */
  let pointer: [number, number] | undefined;
  /** Con trỏ đã nhúc nhích từ lúc gương trăng chiếu chưa; bấm nút trên màn hình thì chưa, chùm sáng tự theo kẻ đang khoá. */
  let steered = false;
  const isNear = (thing: { x: number; y: number }, x: number, y: number, grab = GRAB_SCREEN) =>
    canSee(thing) && Math.hypot(thing.x - x, thing.y - 8 - y) < Math.max(GRAB_WORLD, grab / camera.zoom);
  const herbAt = (x: number, y: number) =>
    garden.herbs.filter((h) => isNear(h, x, y)).sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0];
  const tombAt = (x: number, y: number) =>
    tombs.find((t) => canSee(t) && Math.abs(t.x - x) < Math.max(TOMB_GIRTH, GRAB_SCREEN / camera.zoom) && y < t.y + 6 && y > t.y - Math.max(TOMB_HEIGHT, GRAB_SCREEN / camera.zoom));
  /** Hưởng rồi thì thôi không nhấp vào được, để đi ngang qua cho dễ. Tán cổ thụ rộng nên chỉ tính phần giữa. */
  const placeAt = (x: number, y: number) =>
    places.find((p) => {
      const { width, height } = sizeOf(p);
      const grab = GRAB_SCREEN / camera.zoom;
      return isUntouched(p) && canSee(p) && Math.abs(p.x - x) < Math.max(width * (p.kind === 'tree' ? 0.3 : 0.45), grab) && y < p.y + 6 && y > p.y - Math.max(height * 0.9, grab);
    });
  const doorAt = (x: number, y: number) => {
    const grab = GRAB_SCREEN / camera.zoom;
    return doorway && canSee(doorway) && Math.abs(doorway.x - x) < Math.max(GATE.width / 2, grab) && y < doorway.y + 6 && y > doorway.y - Math.max(GATE.height, grab) ? doorway : undefined;
  };
  const fixtureAt = (x: number, y: number) => {
    const grab = GRAB_SCREEN / camera.zoom;
    return fixtures.find((f) => canSee(f) && Math.abs(f.x - x) < Math.max(f.width / 2, grab) && y < f.y + 6 && y > f.y - Math.max(f.height, grab));
  };
  const localAt = (x: number, y: number) => locals.find((l) => isNear(l.who, x, y));
  const targetAt = (x: number, y: number, grab?: number) =>
    combat.targets.filter((t) => !t.down && (isNear(t, x, y, grab) || (canSee(t) && Math.abs(t.x - x) < t.girth && y < t.y && y > t.y - t.height))).sort((a, b) => Math.hypot(a.x - x, a.y - 8 - y) - Math.hypot(b.x - x, b.y - 8 - y))[0];
  let lockedAt = 0;
  /** Người qua đường mà người chơi đang tìm tới để bắt chuyện. */
  let hailed: Rover | undefined;
  /** Lúc thoát xác: người mà nguyên anh nhìn thấy và còn thân xác để chiếm. */
  const hosts = () => (me.fleeing ? roads.rovers.filter((r) => !r.down && canSee(r)) : []);
  const hostAt = (x: number, y: number, grab?: number) =>
    hosts().filter((r) => isNear(r, x, y, grab)).sort((a, b) => Math.hypot(a.x - x, a.y - 8 - y) - Math.hypot(b.x - x, b.y - 8 - y))[0];
  const callOut = (rover: Rover) => {
    hailed = rover;
    if (Math.hypot(rover.x - player.x, rover.y - player.y) < HALT_REACH) rover.await(HALT_SECONDS);
  };
  /** Nhấp vào kẻ địch: khoá rồi đi tới; nhấp lại kẻ đang khoá thì bỏ khoá. */
  const pickTarget = (target: Target) => {
    const { lock } = combat;
    if (lock.target !== target) {
      lock.hold(target);
      lockedAt = performance.now();
      if (target instanceof Rover) callOut(target);
      lock.engage();
    } else if (performance.now() - lockedAt > DOUBLE_TAP) {
      if (lock.chasing) player.stop();
      lock.release();
    }
    refresh();
  };

  const book = new TechniqueBook((technique) => {
    if (!me.learn(technique)) return;
    if (!me.stage.level && me.meditate()) hud.showNotice(`Đã học ${technique.name}. Ngồi yên dẫn khí nhập thể…`);
    else hud.showNotice(`Đã học ${technique.name}`);
    save();
    refresh();
  }, (scripture) => {
    if (!me.study(scripture)) return;
    combat.effects.push({ kind: 'ascend', x: player.x, y: player.y });
    save(true);
    // Người bỏ lỡ nhiều cảnh giới thì đọc tiếp thiên sau, rồi mới chọn kỹ năng.
    if (readOn()) hud.showNotice(`Đã đọc ${scripture.name}. Sách còn hiện thêm chữ của cảnh giới sau`);
    else {
      hud.showNotice(`Đã đọc ${scripture.name}. Bấm số để gắn ${scripture.art.name} vào phím`);
      folio.open('arts');
    }
    refresh();
  });
  const assignFailures: Record<AssignFailure, string> = {
    fighting: 'Đang đánh nhau, yên một lúc rồi mới đổi kỹ năng được',
    cooldown: 'Kỹ năng ở phím đó chưa hồi xong',
    unknown: 'Lúc này không đổi kỹ năng được',
  };
  const arts = new ArtsPanel(me, (slot, id) => {
    const failure = combat.assign(slot, id);
    if (failure) return hud.showNotice(assignFailures[failure]);
    save();
    refresh();
  }, (technique) => {
    const failure = combat.practise(technique);
    if (failure) return hud.showNotice(failure === 'cooldown' ? 'Còn kỹ năng chưa hồi xong, chờ một chút đã' : failure === 'fighting' ? 'Đang đánh nhau, yên một lúc rồi mới đổi công pháp được' : 'Lúc này không đổi công pháp được');
    combat.effects.push({ kind: 'ascend', x: player.x, y: player.y });
    hud.showNotice(`Đã chuyển sang vận ${technique.name}. Linh lực cạn sạch, ngồi thiền một lúc cho hồi lại`);
    save();
    refresh();
  });
  const choice = new ChoicePanel(me);
  /** Bảng linh thú. */
  const stable = new ChoicePanel(me, 'pet');
  /** Người giữ sách ở tông môn đưa ra điều kiện; nộp đủ thì chép được. */
  const offerManual = (bequest: Bequest, keeper: Character) => {
    const technique = techniqueById(bequest.technique);
    choice.show(() => {
      const demands = demandsOf(me, bequest);
      const lacking = demands.filter((d) => !d.met);
      return {
        title: technique.name,
        words: `${technique.style}. ${[...technique.gains, ...technique.costs].join('. ')}.`,
        note: 'Chép xong thì mở bảng nhân vật (C), bấm thẻ Kỹ năng công pháp để chuyển sang vận. Bộ đang dùng vẫn giữ lại, muốn đổi về lúc nào cũng được.',
        rows: [
          ...technique.arts.map((a) => ({ icon: () => pixelCanvas(ICONS[a.id].rows, ICONS[a.id].colors), title: a.name, text: `(tầng ${a.level}) ${a.description}` })),
          {
            title: 'Điều kiện', text: demands.map((d) => `${d.met ? '✓' : '✗'} ${d.text}`).join('. ') + '.', action: 'Chép sách', block: lacking.length ? 'Chưa đủ.' : undefined,
            pick() {
              if (!copyManual(me, bequest)) return;
              choice.close();
              combat.effects.push({ kind: 'ascend', x: player.x, y: player.y });
              hud.showNotice(`Đã chép được ${technique.name}! Ấn C rồi bấm thẻ Kỹ năng công pháp để chuyển sang vận`);
              save(true);
              refresh();
            },
          },
        ],
      };
    }, keeper, TRADE_REACH);
  };
  /** Còn thiên chưa đọc thì mở phần chữ ẩn; trả về false nếu không còn. */
  const readOn = () => {
    const grade = me.unread;
    if (grade) book.reveal(grade);
    return grade !== undefined;
  };
  const dialogue = new Dialogue();
  const talk = () => {
    const graves = tombTalk(tombs, home, map.regions);
    if (sects.own && !known.has(ownSite)) {
      const { wind, region } = whereabouts(home, ownSite, map.regions);
      graves.push(`${sects.own.founder.name} ngày trước có dựng ${sects.own.name} ở phía ${wind}, trong vùng ${region}. ${sects.own.disciples.length ? 'Nghe nói vẫn còn người trông nom' : 'Nghe nói giờ vắng tanh rồi'}, con thử tìm về xem.`);
    }
    if (me.technique) dialogue.play(ELDER.name, spriteOf(ELDER.name), [...elderAdvice(me), ...graves]);
    else dialogue.play(ELDER.name, spriteOf(ELDER.name), [...graves, ...bookStory(me.root)], () => book.show());
  };
  const will = new LegacyPanel(me, (tomb, what) => {
    const teaching = teaches(tomb, me);
    if (!inherit(me, tomb, what)) return;
    const equipped = what === 'treasure' && !me.treasure && me.equip(tomb.treasure!.id);
    const gains: Record<Keepsake, () => string> = {
      treasure: () => `${itemById(tomb.treasure!.id).name}. ${equipped ? (lockReason('fly', me) ? 'Đạt Trúc Cơ là phi hành được' : 'Ấn F để phi hành') : 'Mở Túi đồ để xem'}`,
      pills: () => 'hòm đan. Mở Túi đồ để xem',
      lore: () => (teaching ? `tâm đắc. Tu nhanh hơn cho tới ${me.lore!.name}` : 'tâm đắc, nhưng bạn đã hiểu hết từ trước'),
    };
    hud.showNotice(`Đã nhận ${tomb.stones ? `${tomb.stones.toLocaleString('vi')} linh thạch và ` : ''}${gains[what]()}`);
    // Đứng yên thì vòng lặp không vẽ lại, viền sáng quanh mộ sẽ còn mãi.
    refresh();
    save(true);
    refresh();
  });
  const visitTomb = (tomb: Tomb) => {
    errand = undefined;
    player.stop();
    will.show(tomb);
    refresh();
  };
  /** Trao quà ở chỗ này và báo cho người chơi; at là nơi hiện chữ bay lên. */
  const reap = (place: Place, deed: Deed, soul?: ItemId, at: { x: number; y: number } = player): string | undefined => {
    const before = me.sin;
    const manual = manualAt(me, places, place);
    const spoils = grant(me, place, deed, soul);
    if (!spoils) return undefined;
    const found = manual && me.acquire(manual) ? `Có cả một bộ sách thất truyền: ${manual.name}! Ấn C rồi bấm thẻ Kỹ năng công pháp để chuyển sang vận` : '';
    if (found) combat.effects.push({ kind: 'ascend', x: player.x, y: player.y });
    const { stones, items, cultivation, sin } = spoils;
    const notes = [stones && `+${stones} linh thạch`, ...items.map(({ item, count }) => `+${count} ${itemById(item).name}`), cultivation && `+${cultivation} tu vi`, sin && `${sin > 0 ? '+' : '−'}${Math.ceil(Math.abs(sin))} sát nghiệp`].filter((t) => typeof t === 'string');
    notes.forEach((text, i) => combat.effects.push({ kind: 'note', x: at.x, y: at.y - i * 8, text }));
    const gifts = describeGifts(stones, items);
    const words: Record<Deed, () => string> = {
      enter: () => `Hạ được con canh hang! Trong hang có ${gifts}`,
      unseal: () => `Cấm chế đã tan! Được ${gifts}`,
      ponder: () => '',
      eat: () => `Linh quả tan thành linh khí, tu vi +${cultivation}`,
      honour: () => `Bạn thắp nén hương trước mộ. Lần đột phá tới +${HONOUR.odds}% cơ hội${sin ? ', sát nghiệp cũng vơi đi' : ''}`,
      rob: () => `Đào được ${gifts}. Sát nghiệp +${ROBBERY.sin}${before < HUNTED_FROM && me.sin >= HUNTED_FROM ? ', từ giờ có người truy sát bạn' : ''}`,
    };
    save(true);
    refresh();
    return [words[deed](), found].filter(Boolean).join('. ');
  };
  const doDeed = (place: Place, deed: Deed) => {
    if (deedBlock(me, place, deed)) return;
    errand = undefined;
    if (deed === 'ponder') me.ponder(place.id);
    else if (deed === 'unseal') {
      // Lưu ngay, để tải lại trang không thử lại được.
      if (me.startSeal(place.id, Math.random)) save();
    } else if (deed === 'enter') {
      fortune.close();
      keepers.rouse(keepers.lairOf(place)!);
    } else {
      const words = reap(place, deed);
      fortune.close();
      if (words) hud.showNotice(words);
    }
    refresh();
  };
  const strikeSeal = () => {
    const id = me.strikeSeal();
    const opened = places.find((p) => p.id === id);
    const words = opened && reap(opened, 'unseal');
    if (words) hud.showNotice(words);
    refresh();
  };
  const fortune = new FortunePanel(me, (place) => {
    const lair = keepers.lairOf(place);
    return { soul: lair?.soul, mark: scentOf(place), roused: lair && keepers.isOut(lair) };
  }, { onDeed: doDeed, onStrike: strikeSeal, onAbandon: () => me.stopMeditating() });
  const visitPlace = (place: Place) => {
    errand = undefined;
    player.stop();
    folio.close();
    breaking.toggle(false);
    fortune.show(place);
    refresh();
  };
  const greet = (local: Local) => {
    errand = undefined;
    player.stop();
    player.facingLeft = local.who.x < player.x;
    local.who.facingLeft = !player.facingLeft;
    local.meet();
    refresh();
  };
  const pickHerb = (herb: Herb) => {
    errand = undefined;
    player.stop();
    if (!garden.pick(herb, me.ageDays)) return;
    const { id } = herb.species;
    if (me.bag[id] === undefined) hud.showNotice(`Hái được ${herb.name}. ${itemById(id).description} Ấn L mở túi đồ rồi bấm Luyện đan.`);
    me.take(id);
    combat.effects.push({ kind: 'note', x: herb.x, y: herb.y, text: `+1 ${herb.name}` });
    save();
    refresh();
  };
  /** Tới nơi thì làm việc đã định; dừng lại giữa đường thì thôi. */
  const runErrand = () => {
    if (!errand) return;
    const away = Math.hypot(errand.x - player.x, errand.y - player.y);
    const local = localOf(errand);
    const near = away < ('rank' in errand ? FORTUNE_REACH : local || 'hero' in errand || 'leadsOut' in errand || 'visit' in errand ? TALK_REACH : PICK_REACH);
    // Đang bay thì đáp xuống đã rồi mới gặp người hay hái cây.
    if (near && me.flying) {
      if (!player.destination) me.land();
    } else if (near) {
      if (local) greet(local);
      else if ('rank' in errand) {
        // Đi cho hết đường rồi mới mở bảng, kẻo đứng chen giữa đường.
        if (!player.destination) visitPlace(errand);
      } else if ('hero' in errand) visitTomb(errand);
      else if ('leadsOut' in errand) visitDoor();
      else if ('visit' in errand) errand.visit();
      else pickHerb(errand as Herb);
    }
    else if (!player.destination) errand = undefined;
  };

  /** Đi nơi khác thì thôi mọi cuộc trò chuyện, mua bán đang mở. */
  const closeTalks = () => {
    for (const panel of [choice, postings, passage, dialogue, will, fortune, stall, hammer, hub]) panel.close();
    folio.fold();
  };
  attachControls(view, camera, {
    onChange: refresh,
    onPan() {
      following = false;
    },
    onTap(x, y, touch) {
      if (me.dead && !me.fleeing) return;
      if (me.brew || me.forge) return hud.showNotice('Đang giữ lửa, rời lò là hỏng. Muốn bỏ thì bấm × trên bảng');
      if (me.seal) return hud.showNotice('Đang phá cấm chế, rời tay là hỏng. Muốn bỏ thì bấm × trên bảng');
      if (auction.lot) return hud.showNotice('Đang đấu giá, đi khỏi là nhường. Muốn bỏ thì bấm Nhường món này');
      if (alchemy.open) return alchemy.toggle(false);
      // Gương trăng đang chiếu thì chạm là chỉ chỗ rọi, không phải bước đi.
      if (touch && combat.shining) return;
      const [wx, wy] = camera.toWorld(x, y);
      if (me.spirit) {
        // Nguyên anh không nói chuyện, không hái được gì, chỉ bay.
        errand = undefined;
        const host = hostAt(wx, wy, touch ? GRAB_TOUCH : undefined);
        if (host) {
          if (me.pursue(host, Math.random)) hud.showNotice('Hồn phách cao nhân vững như núi, không nhập vào được. Tìm người khác mau');
          return refresh();
        }
        const end = me.walkTo({ x: wx, y: wy });
        if (!me.fleeing && Math.hypot(end.x - wx, end.y - wy) > NEAR_ENOUGH) hud.showNotice('Nguyên anh chỉ rời thân xác được tới đó');
        return refresh();
      }
      // Thu nhỏ thành bản đồ thì nhấp vào địa danh là đi tới đúng nơi đó.
      const goal = mapView.siteAt(x, y);
      if (goal) {
        errand = undefined;
        closeTalks();
        select(goal);
        const end = me.walkTo(goal);
        const there = Math.hypot(end.x - goal.x, end.y - goal.y) < SITE_REACH;
        return hud.showNotice(there ? `Đang tới ${goal.name}` : `Không đi bộ tới ${goal.name} được, sẽ dừng ở chỗ gần nhất`);
      }
      const local = localAt(wx, wy);
      const target = local ? undefined : targetAt(wx, wy, touch ? GRAB_TOUCH : undefined);
      const herb = local || target ? undefined : herbAt(wx, wy);
      const tomb = local || target || herb ? undefined : tombAt(wx, wy);
      const place = local || target || herb || tomb ? undefined : placeAt(wx, wy);
      const door = local || target || herb || tomb || place ? undefined : doorAt(wx, wy);
      const thing = local || target || herb || tomb || place || door ? undefined : fixtureAt(wx, wy);
      errand = local?.who ?? herb ?? tomb ?? place ?? door ?? thing;
      closeTalks();
      if (target) {
        select(undefined);
        pickTarget(target);
        return;
      }
      if (local) {
        select(undefined);
        combat.lock.release();
        // Dừng ngay bên cạnh, mặt quay về phía đó.
        me.walkTo({ x: local.who.x + (player.x < local.who.x ? -18 : 18), y: local.who.y + 4 });
        return;
      }
      if (herb) {
        select(undefined);
        me.walkTo(herb);
        return;
      }
      if (tomb) {
        select(undefined);
        // Đứng trước bia mà đọc.
        me.walkTo({ x: tomb.x, y: tomb.y + 10 });
        return;
      }
      if (place) {
        select(undefined);
        // Trước cửa hang thì đứng lùi lại, chừa chỗ cho con canh lao ra.
        me.walkTo({ x: place.x, y: place.y + (place.kind === 'cave' ? 36 : 14) });
        return;
      }
      if (door) {
        select(undefined);
        me.walkTo({ x: door.x, y: door.y + 12 });
        return;
      }
      if (thing) {
        select(undefined);
        me.walkTo({ x: thing.x, y: thing.y + thing.front });
        return;
      }
      const reach = Math.max(16, SITE_REACH * camera.zoom);
      const distance = (s: Site) => {
        const [sx, sy] = camera.toScreen(s.x, s.y);
        return Math.hypot(sx - x, sy - y);
      };
      const nearest = [...known].sort((a, b) => distance(a) - distance(b))[0];
      select(nearest && distance(nearest) < reach ? nearest : undefined);

      const end = me.walkTo({ x: wx, y: wy });
      if (Math.hypot(end.x - wx, end.y - wy) > NEAR_ENOUGH) {
        hud.showNotice('Không đi bộ tới đó được, sẽ dừng ở chỗ gần nhất');
      } else {
        hud.hideNotice();
      }
    },
    isSteering: () => combat.shining,
    onHover(x, y) {
      const [wx, wy] = camera.toWorld(x, y);
      pointer = [x, y];
      steered = true;
      if (me.fleeing) {
        const host = hostAt(wx, wy);
        view.style.cursor = host ? 'pointer' : '';
        return hud.showBiome(host ? `${host.title} (nhấp để đoạt xá)` : 'Nhấp để đưa nguyên anh tới');
      }
      const goal = mapView.siteAt(x, y);
      if (goal) {
        view.style.cursor = 'pointer';
        return hud.showBiome(`${goal.name} (nhấp để đi tới)`);
      }
      const local = localAt(wx, wy);
      const target = local ? undefined : targetAt(wx, wy);
      const herb = local || target ? undefined : herbAt(wx, wy);
      const tomb = local || target || herb ? undefined : tombAt(wx, wy);
      const place = local || target || herb || tomb ? undefined : placeAt(wx, wy);
      const door = local || target || herb || tomb || place ? undefined : doorAt(wx, wy);
      const thing = local || target || herb || tomb || place || door ? undefined : fixtureAt(wx, wy);
      view.style.cursor = local || target || herb || tomb || place || door || thing ? 'pointer' : '';
      if (local) return hud.showBiome(local.label);
      if (target instanceof Rover && target.rapt) return hud.showBiome(`${target.name}, đang độ kiếp (nhấp để bắt chuyện)`);
      if (target && target === escort?.rover && escort.going) return hud.showBiome(`${target.name}, bạn đang hộ tống`);
      if (target && target === bout?.rover) return hud.showBiome(`${target.name}, đang luận bàn với bạn`);
      if (target instanceof Rover && hub.isPupil(target)) return hud.showBiome(`${target.name}, đệ tử ${sects.own?.name ?? ''} (nhấp để gặp)`);
      if (target?.peaceful) return hud.showBiome(target instanceof Rover && isFamiliar(target) ? `${target.name}, ${tiesOf(target)} (nhấp để bắt chuyện)` : 'Tu sĩ qua đường (nhấp để bắt chuyện)');
      if (target) return hud.showBiome(`${target.name} (${combat.lock.target === target ? 'nhấp để bỏ khoá' : 'nhấp để khoá'})`);
      if (herb) return hud.showBiome(`${herb.name} (nhấp để hái)`);
      if (tomb) return hud.showBiome(`Mộ ${tomb.name} (nhấp để đọc bia)`);
      if (place) return hud.showBiome(`${FORTUNE_NAMES[place.kind]} (nhấp để tới xem)`);
      if (door) return hud.showBiome(door.leadsOut ? 'Lối ra (nhấp để rời bí cảnh)' : 'Cửa bí cảnh (nhấp để tới xem)');
      if (thing) return hud.showBiome(`${thing.label()} (nhấp để tới xem)`);
      const biome = map.biomeAt(wx, wy);
      hud.showBiome(!biome ? 'Ngoài thế giới' : exploration.isExplored(wx, wy) ? biome.name : 'Chưa khám phá');
    },
  });

  /** Việc lớn thì gửi lên mạng ngay, không chờ tới lượt. Trả về true nếu đã ghi được trên máy này. */
  const save = (urgent = false): boolean => {
    if (me.dead && !me.fleeing) return false;
    const text = writeSave(me, exploration, { slain: wilds.remembered(me.ageDays), picked: garden.remembered(me.ageDays), trade: market.remembered(), auction: auction.remembered(), peers: peers.record(), tombs, realm: realm.next, bounties: bounties.remembered(), sects: sects.remembered(), tourney: tourney.record });
    // Không để một bản lưu đọc không được đè lên bản còn tốt.
    try {
      readSave(text);
    } catch (error) {
      console.error('Bản lưu vừa tạo bị hỏng, không ghi', error);
      return false;
    }
    const problem = slot.write(text);
    if (problem === 'other-tab') {
      cloud.stop('Game đang mở ở một tab khác');
      hud.showNotice('Game đang mở ở một tab khác, tab này thôi lưu');
    }
    if (problem === 'unavailable') hud.showNotice('Trình duyệt không cho lưu, tiến trình sẽ mất khi đóng trang');
    cloud.offer(text, urgent);
    return !problem;
  };
  cloud.feat = () => ({ hero: me.hero, stage: me.stage.id, progress: me.progress, age: me.age });
  cloud.onProblem = (text) => hud.showNotice(text);
  const saveAndSend = () => {
    save();
    cloud.flush();
  };
  // Trên điện thoại, chuyển ứng dụng có khi là lần cuối trang còn chạy.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) saveAndSend();
  });
  window.addEventListener('pagehide', saveAndSend);

  const panel = new CharacterPanel(me, {
    onRename: () => save(),
    onTrain() {
      save();
      explore();
      refresh();
    },
    onCard: () => folio.toggle('sheet'),
    onRead: () => void readOn(),
    onSect: () => hub.showWorld(),
    async onRestart() {
      // Bỏ nhân vật thì không có mộ mới, nhưng mộ của các đời trước vẫn còn.
      if (tombs.length) heirlooms.write(JSON.stringify(tombs));
      const left = hub.bequest();
      if (left) estate.write(left);
      slot.clear();
      await cloud.clear();
      location.reload();
    },
  });
  const circle = new PeersList();
  /** Tin đồn về những chỗ chưa tìm ra, để xem lại trong bảng nhân vật. */
  const hearsay = () => [...arena.rumours, ...fortuneTalk()];
  const fortuneTalk = () =>
    me.fortunes.told.flatMap(({ id, at }) => {
      const place = places.find((p) => p.id === id);
      return place && isUntouched(place) && !exploration.isExplored(place.x, place.y) ? { text: describeHearsay(place, home, map.regions), at } : [];
    });
  const artFailures: Record<ArtFailure, string> = {
    locked: 'Kỹ năng này chưa mở',
    cooldown: 'Kỹ năng chưa hồi xong',
    mana: 'Không đủ linh lực',
    'full-health': 'Khí huyết đang đầy',
    'no-room': 'Bị chặn, không lướt được',
    'no-target': 'Không có yêu thú nào ở gần',
    'not-hidden': 'Phải đang liễm tức mới dùng được',
    flying: 'Phải đáp xuống mới dùng được',
    away: 'Nguyên anh đang ở ngoài, gọi nó về đã',
    'no-brand': 'Chưa có kiếm ấn nào ở gần, chém trúng mới để lại ấn',
    weak: 'Khí huyết quá thấp, đốt nữa là nguy',
    clash: 'Cuồng Huyết Đan còn tác dụng, chưa đốt khí huyết được',
    'no-mark': 'Chưa có kẻ nào còn dấu thần thức trong 40 mét, ấn E quét trước đã',
    sense: 'Thần thức chưa đủ, chờ hồi lại',
  };
  const soulFailures: Record<SoulFailure, string> = {
    locked: 'Kỹ năng này chưa mở',
    flying: 'Phải đáp xuống, tìm chỗ an toàn cho thân xác đã',
    busy: 'Đang bận việc khác, nguyên anh không rời thân xác được',
    energy: 'Thần thức chưa đủ để xuất khiếu, chờ hồi lại',
    veiled: 'Màn sương bí cảnh chặn lại, nguyên anh không rời đi được',
  };
  const refineFailures: Record<RefineFailure, string> = {
    none: 'Không có yêu đan này',
    'no-technique': 'Chưa có công pháp, không biết cách luyện hoá',
    mortal: 'Phải vào Luyện Khí mới luyện hoá được yêu đan',
    peak: 'Tu vi đã đầy, luyện hoá lúc này chỉ phí',
    weak: 'Đang bị thương, luyện hoá lúc này rất nguy hiểm',
  };
  const pillFailures: Record<PillFailure, string> = {
    none: 'Không có viên đan này',
    mortal: 'Phàm nhân uống vào không chịu nổi, phải vào Luyện Khí đã',
    peak: 'Tu vi đã đầy, uống cũng phí',
    'full-health': 'Khí huyết đang đầy',
    'full-mana': 'Linh lực đang đầy',
    active: 'Viên trước còn tác dụng',
    clash: 'Đang có thứ khắc với viên này (Cuồng Huyết Đan, Kim Cương Đan hoặc Nhiên Huyết), chờ nó tan hết đã',
    'no-effect': 'Đã uống đủ 3 viên, uống nữa không có tác dụng',
    dulled: 'Đã uống 5 viên trong cảnh giới này, lên cảnh giới mới thì mới có tác dụng lại',
  };
  const inlay = (into: TreasureId, soul: ItemId) => {
    const whole = me.cycling;
    if (!me.inlay(into, soul)) return;
    hud.showNotice(me.cycling && !whole ? 'Đủ năm hệ, Ngũ Hành Luân Chuyển đã thành! Đánh mạnh hơn, đòn trúng người cũng nhẹ đi' : `Đã khảm ${itemById(soul).name} vào ${itemById(into).name}`);
  };
  const useItem = (id: ItemId) => {
    if (isTonic(id)) {
      if (arena.running) return hud.showNotice('Trên lôi đài cấm uống đan');
      const before = me.health;
      const failure = me.swallow(id);
      hud.showNotice(failure ? pillFailures[failure] : `Đã uống ${itemById(id).name}`);
      if (!failure) sounds.play(SIP);
      if (me.health > before) combat.effects.push({ kind: 'heal', x: player.x, y: player.y, amount: me.health - before });
    } else if (isTreasure(id)) {
      if (me.equip(id)) hud.showNotice(`Đang dùng ${itemById(id).name}${lockReason('fly', me) ? ', chờ Trúc Cơ là bay được' : ', ấn F để phi hành'}`);
    } else if (isGear(id)) {
      const worn = me.outfit[gearById(id)!.slot] === id;
      if (me.wearGear(id)) hud.showNotice(worn ? `Đã cởi ${itemById(id).name}` : `Đang mang ${itemById(id).name}`);
    } else if (readSoul(id)) {
      if (me.treasure) inlay(me.treasure.id, id);
    } else {
      const gained = me.yieldOf(id);
      const failure = me.refine(id);
      hud.showNotice(failure ? refineFailures[failure] : `Đã luyện hoá ${itemById(id).name}, tu vi +${gained}`);
    }
    save();
    refresh();
  };
  const sockets: SocketEvents = {
    onInlay(into, soul) {
      inlay(into, soul);
      save();
      refresh();
    },
    onPry(from, id) {
      if (me.pry(from, id)) hud.showNotice(`Đã tháo thú hồn ${elementById(id).name} khỏi ${itemById(from).name}`);
      save();
      refresh();
    },
    onLead(of, id) {
      if (me.setLead(of, id)) hud.showNotice(`Đòn đánh giờ mang hệ ${elementById(id).name}, khắc hệ ${elementById(elementById(id).beats).name}`);
      save();
      refresh();
    },
  };
  const bag = new BagPanel({ ...sockets, onUse: useItem });
  const sideFailures: Record<SideFailure | 'fighting', string> = {
    none: 'Trong túi không còn món này', level: 'Chưa mở ô phụ bảo này', rank: 'Chưa đủ cảnh giới để ngự món này', main: 'Món này đang là chủ bảo',
    fighting: 'Đang đánh nhau, yên rồi hãy đổi phụ bảo',
  };
  const kit = new KitPanel({
    ...sockets,
    onUse: useItem,
    onPet: () => folio.open('pet'),
    onSide(slot, id) {
      const former = me.sides[slot];
      const failure = combat.setSide(slot, id);
      hud.showNotice(failure ? sideFailures[failure] : id ? `${itemById(id).name} giờ là phụ bảo, bay quanh người` : `Đã gỡ ${former ? itemById(former).name : 'phụ bảo'}`);
      save();
      refresh();
    },
  });
  /** Bảng rộng che giữa màn hình: đang dở tay thì không mở, còn không thì cất các bảng khác đi. */
  const clearDesk = () => {
    if (me.occupied || auction.lot) {
      hud.showNotice('Đang dở tay, xong việc này đã');
      return false;
    }
    closeTalks();
    alchemy.toggle(false);
    breaking.toggle(false);
    return true;
  };
  const folio = new Folio([
    {
      id: 'bag', name: 'Túi đồ', key: 'L', icon: bagIcon, panel: bag,
      prepare() {
        // Túi đồ mở ra thì lò phải cất đi, mà cất lúc đang giữ lửa là hỏng mẻ; muốn bỏ thì đóng bảng.
        if (me.brew || me.forge) return false;
        alchemy.toggle(false);
        return true;
      },
    },
    { id: 'kit', name: 'Trang bị', key: 'K', icon: () => itemIcon('turtle-armour'), panel: kit, wide: true, waiting: () => me.sideWaiting, prepare: clearDesk },
    { id: 'sheet', name: 'Bảng nhân vật', key: 'C', icon: () => portrait(heroSprite(me.look, me.robe)), panel, waiting: () => me.traitsLeft > 0 },
    { id: 'arts', name: 'Kỹ năng công pháp', icon: () => pixelCanvas(ICONS['sword-wave'].rows, ICONS['sword-wave'].colors), panel: arts, wide: true, ready: () => me.technique !== undefined && !me.dead, waiting: () => me.unread !== undefined, prepare: () => !readOn() && clearDesk() },
    { id: 'pet', name: 'Linh thú', icon: () => petIcon(me.pet!), panel: { get open() { return stable.open; }, toggle: (open) => (open ? tendPet() : stable.close()) }, wide: true, ready: () => me.pet !== undefined && !me.dead, prepare: clearDesk },
  ]);
  element('#bag-open').addEventListener('click', () => folio.toggle('bag'));
  const stoke = () => {
    const former = me.natal;
    const forged = me.temper();
    if (forged) {
      const { name } = itemById(forged.base);
      if (forged.success) combat.effects.push({ kind: 'ascend', x: player.x, y: player.y });
      else sounds.play(SPOILED);
      hud.showNotice(forged.success ? `${former ? `${itemById(former.id).name} đã tan vào ${name}, bản mệnh giữ nguyên cấp ${natalLevel(former)}! Ấn 4 để ra đòn mới` : `${name} đã thành pháp bảo bản mệnh! Ấn 4 để ra đòn mới, ngồi thiền để ôn dưỡng nó`}` : `Lửa không đều, nguyên liệu hỏng hết. ${former ? `${itemById(former.id).name} bản mệnh và ${name} đều còn` : `Phôi ${name} vẫn còn`}`);
      save();
      return refresh();
    }
    const batch = me.stoke();
    if (!batch) return;
    const { name } = itemById(batch.recipe.pill);
    sounds.play(batch.hits ? EARNED : SPOILED);
    hud.showNotice(batch.hits ? `Thành đan: ${batch.hits} viên ${name}` : 'Lửa sai cả ba lần, mẻ đan thành tro');
    save();
    refresh();
  };
  const alchemy = new AlchemyPanel({
    onStart(recipe) {
      errand = undefined;
      me.startBrew(recipe, Math.random);
      save();
      refresh();
    },
    onMerge(soul) {
      const better = me.merge(soul);
      if (better) hud.showNotice(`Đã ghép thành ${itemById(better).name}`);
      save();
      refresh();
    },
    onForge(base) {
      errand = undefined;
      me.startForge(base, Math.random);
      save();
      refresh();
    },
    onStoke: stoke,
    onAbandon: () => me.stopMeditating(),
  });
  let dev: DevPanel | undefined;
  const stall = new MarketPanel(market, {
    onBuy(offer) {
      if (!market.buy(me, offer)) return;
      const { name } = itemById(offer.item);
      // Món đầu tiên thì dùng luôn, khỏi phải mở túi.
      if (isTreasure(offer.item) && !me.treasure) me.equip(offer.item);
      if (isGear(offer.item) && !me.outfit[gearById(offer.item)!.slot]) me.wearGear(offer.item);
      hud.showNotice(isGear(offer.item) ? `Đã mua ${name}${me.outfit[gearById(offer.item)!.slot] === offer.item ? ' và mang luôn lên người' : '. Ấn K mở Trang bị để so và thay'}` : isTreasure(offer.item) ? `Đã mua ${name}. ${me.treasure?.id !== offer.item ? 'Ấn K mở Trang bị để so và đổi sang món này' : lockReason('fly', me) ? 'Đạt Trúc Cơ là phi hành được' : 'Ấn F để phi hành'}` : `Đã mua ${name}`);
      save();
      refresh();
    },
    onSell(item, count) {
      const earned = market.sell(me, item, count);
      if (earned) hud.showNotice(`Bán ${itemById(item).name}, được ${earned} linh thạch`);
      save();
      refresh();
    },
  });
  const bid = () => {
    auction.bid(me);
    refresh();
  };
  const hammer = new AuctionPanel(auction, {
    onBegin(item) {
      // Lưu ngay, để tải lại trang không đấu lại được món này.
      if (auction.begin(item, me)) save();
      refresh();
    },
    onBid: bid,
    onLeave() {
      auction.leave();
      save();
      refresh();
    },
  });
  /** Món vừa đấu và giá cuối, để báo sau khi búa chốt. */
  const hearAuction = (seconds: number) => {
    const { lot } = auction;
    if (!lot) return;
    const { name } = itemById(lot.item);
    const said: Partial<Record<AuctionEvent, () => void>> = {
      won() {
        if (isTreasure(lot.item) && !me.treasure) me.equip(lot.item);
        hud.showNotice(`Búa đã gõ! ${name} về tay bạn với giá ${lot.price.toLocaleString('vi')} linh thạch${isTreasure(lot.item) && me.treasure?.id !== lot.item ? '. Ấn K mở Trang bị để so và đổi sang món này' : ''}`);
        save(true);
      },
      lost() {
        const { leader } = lot;
        hud.showNotice(`${name} về tay ${leader && leader !== 'player' ? leader.design.name : 'người khác'} với giá ${lot.price.toLocaleString('vi')} linh thạch`);
        save();
      },
    };
    for (const event of auction.update(seconds, me)) {
      if (event !== 'bid') sounds.play(KNOCK);
      said[event]?.();
    }
  };
  const push = () => {
    me.pushBreak(Math.random);
    refresh();
  };
  const breaking = new BreakPanel({
    onStart(usePill) {
      errand = undefined;
      const gate = me.gate;
      // Đã mời trưởng lão thì người mang ơn để dành lần sau.
      if (me.startBreak(usePill, Math.random) && gate !== 'minor' && !hub.summonWard()) callSentinel();
      save();
      refresh();
    },
    onPush: push,
    onAbandon: () => me.stopMeditating(),
  });
  const openAlchemy = () => {
    // Bấm nhầm phím giữa chừng không được làm hỏng mẻ đan hay lần đột phá; muốn bỏ thì đóng bảng.
    if (me.dead || me.occupied || auction.lot) return;
    fortune.close();
    postings.close();
    breaking.toggle(false);
    dialogue.close();
    stall.close();
    hammer.close();
    folio.close();
    alchemy.toggle();
  };
  element('#bag-alchemy').addEventListener('click', openAlchemy);
  /** Boss nổi giận nhuộm cả trời: đậm tới đâu, từ 0 tới 1, và màu gì. */
  let wrath = 0;
  let wrathTint: readonly [number, number, number] = [1, 1, 1];
  const meetBosses = () => {
    for (const boss of dens.update([player, eye], me.ageDays, sense.span)) {
      const { design } = boss;
      me.battles++;
      const relic = rollRelic(design, me.bag, Math.random);
      // Thần khí thì lần nào hạ cũng rơi, miễn là chưa có.
      const heirloom = me.bag[relicOf(design.id)] ? undefined : relicOf(design.id);
      const finds = [...(heirloom ? [heirloom] : []), ...(relic ? [relic] : [])];
      const named = finds.map((id) => itemById(id).name).join(' và ');
      [...design.loot, ...finds.map((item) => ({ item, count: 1 }))].forEach(({ item, count }, i) => {
        me.take(item, count);
        combat.effects.push({ kind: 'note', x: boss.x, y: boss.y - i * 13, text: `+${count} ${itemById(item).name}` });
      });
      // Chờ nó gục xuống rồi mới hiện bảng mừng.
      if (me.triumph(design.id)) setTimeout(() => hud.showAscension(`${me.name} đã hạ được ${design.name}, và lấy được ${design.trophy.name}: từ nay ${design.trophy.text}.${finds.length ? ` Trong hang còn có ${named}, mở Túi đồ để dùng.` : ''} Khoảng mười năm nữa nó sẽ sống lại, nhưng lúc đó chỉ còn đồ rơi, không có phần thưởng này nữa.`, 'Trảm yêu'), 1600);
      else hud.showNotice(`Lại hạ được ${design.name}${finds.length ? `, nhặt được ${named}` : ''}. Mười năm nữa nó mới sống lại`);
      save(true);
    }
    for (const { alarm, design, lair, hostile, down } of dens.bosses) {
      if (alarm && !met.has(design.name)) {
        met.add(design.name);
        hud.showNotice(`${design.name}! ${design.tip}`);
      } else if (!hostile && !down && !met.has(design.id) && Math.hypot(lair.x - player.x, lair.y - player.y) < design.arena + 120) {
        met.add(design.id);
        hud.showNotice(design.warning);
      }
    }
  };
  /** Kiếp tu đang đòi linh thạch mà người chơi nhìn thấy. */
  const mugger = () => (me.dead ? undefined : roads.rovers.find((r) => r.bargains && canSee(r)));
  const payToll = () => {
    const robber = mugger();
    const paid = robber?.settle(me);
    if (!paid) return;
    if (combat.lock.target === robber) combat.lock.release();
    // Đền cho người mang thù thì xoá thù, lời báo ở chỗ đó.
    if (!robber!.verdict) hud.showNotice(`Đã nộp ${paid} linh thạch cho ${robber!.name}`);
    save();
    refresh();
  };
  const toll = new TollPanel(payToll);
  /** Người vừa nói chuyện với mình, còn đứng chờ nghe thêm chừng này giây. */
  let confidant: { rover: Rover; left: number } | undefined;
  /** Người đó đang cần một viên đan. */
  const needy = () => {
    const rover = confidant?.rover;
    const pill = rover?.design.peer && !me.dead && !mugger() ? peers.wants(rover.design.peer.id) : undefined;
    return rover && pill ? { rover, pill } : undefined;
  };
  const giveGift = () => {
    const want = needy();
    if (!want || !me.bag[want.pill]) return;
    const { rover, pill } = want;
    const { id } = rover.design.peer!;
    const thanks = peers.gift(id, STAGES.indexOf(me.stage));
    if (!thanks) return;
    me.take(pill, -1);
    rover.reply(thanks, peers.linesFor(id, STAGES.indexOf(me.stage)));
    combat.effects.push({ kind: 'note', x: player.x, y: player.y, text: `-1 ${itemById(pill).name}` });
    hud.showNotice(peers.byId(id)?.bond?.kind === 'favour' ? `${rover.name} mang ơn bạn. Dùng đan xong mà gặp lại thì sẽ đền đáp` : `${rover.name} nhận đan, từ nay thôi thù bạn`);
    save();
    refresh();
  };
  /** Trận luận bàn đang diễn ra. */
  let bout: Bout | undefined;
  /** Người đang đứng nói chuyện mà chịu luận bàn. */
  const sparer = () => {
    const rover = confidant?.rover;
    return rover?.design.peer && !bout && !hub.engaged && !arena.running && !me.dead && !me.flying && !me.spirit && !me.occupied && !mugger() && !vigil?.going && !escort?.going && peers.spars(rover.design.peer.id) ? rover : undefined;
  };
  const startBout = () => {
    const rover = sparer();
    if (!rover?.challenge()) return;
    peers.beginSpar(rover.design.peer!.id);
    me.stopMeditating();
    bout = new Bout(me, rover);
    confidant = undefined;
    combat.lock.hold(rover);
    hud.showNotice(`Luận bàn với ${rover.name}: ai còn một phần năm khí huyết trước thì thua, không ai chết cả`);
    save();
    refresh();
  };
  /** Trận luận bàn vừa xong thì trả khí huyết, chia phần thưởng. */
  const keepBout = () => {
    const outcome = bout?.update();
    if (!bout || !outcome) return;
    const { rover } = bout;
    const { id } = rover.design.peer!;
    const mine = STAGES.indexOf(me.stage);
    bout = undefined;
    if (combat.lock.target === rover) combat.lock.release();
    const { insight, item } = peers.endSpar(id, outcome, mine);
    if (outcome === 'won') me.battles++;
    const gained = insight && !me.gate && !me.peaked && me.stage.level ? me.ripen(insight) : 0;
    if (item) me.take(item);
    rover.relearn(peers.linesFor(id, mine), 1);
    [...(gained ? [`+${gained} tu vi`] : []), ...(item ? [`+1 ${itemById(item).name}`] : [])].forEach((text, i) => combat.effects.push({ kind: 'note', x: player.x, y: player.y - i * 8, text }));
    const learnt = gained ? `, cảm ngộ được ${gained} tu vi` : '';
    hud.showNotice(outcome === 'won' ? `Thắng ${rover.name}${learnt}${item ? `. Lần đầu thua bạn, ${rover.name} tặng một ${itemById(item).name}` : ''}` : outcome === 'lost' ? `${rover.name} thu kiếm, bạn thua trận này${learnt}. Khí huyết đã được trả lại` : `Trận luận bàn với ${rover.name} bỏ dở`);
    save(true);
    refresh();
  };
  const gift = new GiftPanel(giveGift, startBout);
  const verdicts: Record<Verdict, (name: string) => string | undefined> = {
    wronged: () => undefined,
    escaped: (name) => `${name} chạy thoát và ghi thù bạn. Khi nào hơn bậc bạn thì sẽ tìm tới`,
    paid: (name) => `${name} nhận tiền đền, từ nay thôi thù bạn`,
    spared: (name) => `${name} thua mà được tha mạng, từ nay thôi thù bạn`,
  };
  /** Ân oán: ai vừa bị đánh, vừa thôi thù, vừa gặp lại để trả ơn. */
  const settleScores = (seconds: number) => {
    keepBout();
    const mine = STAGES.indexOf(me.stage);
    for (const rover of roads.rovers) {
      const { verdict, greeted } = rover;
      const id = rover.design.peer?.id;
      rover.verdict = undefined;
      rover.greeted = false;
      if (id === undefined) continue;
      if (verdict) {
        if (verdict === 'wronged') peers.wrong(id, mine);
        else if (verdict !== 'escaped') {
          peers.forgive(id);
          peers.meet(id, mine);
          if (combat.lock.target === rover) combat.lock.release();
        }
        // Vừa làm hoà thì khỏi chào như người lâu ngày gặp lại.
        rover.relearn(peers.linesFor(id, mine), verdict === 'paid' || verdict === 'spared' ? 1 : 0);
        const words = verdicts[verdict](rover.name);
        if (words && !rover.down) hud.showNotice(words);
        save();
      }
      if (!greeted) continue;
      confidant = { rover, left: CONFIDE_SECONDS };
      const thanks = peers.repay(id);
      if (thanks) {
        me.stones += thanks.stones;
        if (thanks.item) me.take(thanks.item);
        rover.reply([thanks.words], peers.linesFor(id, mine));
        const present = thanks.item && itemById(thanks.item).name;
        [`+${thanks.stones} linh thạch`, ...(present ? [`+1 ${present}`] : [])].forEach((text, i) => combat.effects.push({ kind: 'note', x: player.x, y: player.y - i * 8, text }));
        hud.showNotice(`${rover.name} trả ơn năm xưa: ${thanks.stones} linh thạch${present ? ` và một ${present}` : ''}`);
        save();
      }
      peers.meet(id, mine);
    }
    if (!confidant) return;
    const { rover } = confidant;
    confidant.left -= seconds;
    if (confidant.left <= 0 || !rover.peaceful || Math.hypot(rover.x - player.x, rover.y - player.y) > CONFIDE_REACH) confidant = undefined;
    // Còn chuyện để nói thì người ta đứng lại chờ.
    else if (needy() || sparer()) rover.await(0.5);
  };
  /** Người tới canh cho lần đột phá đang diễn ra. */
  let sentinel: Rover | undefined;
  const standable = (spots: { x: number; y: number }[]) => spots.find((p) => land.canStand(p.x, p.y));
  const around = (radius: number) => standable(Array.from({ length: 12 }, (_, i) => ({ x: player.x + Math.cos((i * Math.PI) / 6) * radius, y: player.y + Math.sin((i * Math.PI) / 6) * radius })));
  /** Ai từng được hộ pháp thì tới canh một lần cho người chơi phá cửa ải lớn. */
  const callSentinel = () => {
    const mine = STAGES.indexOf(me.stage);
    const design = peers.sentinel(mine, roads.peers);
    const seat = design && standable([-1, 1].map((side) => ({ x: player.x + side * 34, y: player.y + 4 })));
    if (!seat) return;
    const id = design.peer!.id;
    const here = roads.rovers.find((r) => r.design.peer?.id === id);
    if (here && !here.peaceful) return;
    sentinel = here ?? roads.bring(design, [around(150) ?? seat]);
    if (!here) combat.effects.push({ kind: 'blink', x: sentinel.x, y: sentinel.y });
    sentinel.settleAt(seat);
    peers.fulfil(id);
    peers.meet(id, mine);
    sentinel.reply(LINES.sentinel, peers.linesFor(id, mine));
    me.warded = true;
    hud.showNotice(`${sentinel.name} nhớ ơn hộ pháp, tới canh cho bạn. Động tĩnh chỉ còn một nửa, ít yêu thú nhận ra hơn`);
  };
  const BREAKING: Record<GreatGate, string> = { major: 'Trúc Cơ', core: 'kết Kim Đan', soul: 'kết Nguyên Anh' };
  /** Người chơi rảnh tay được bao nhiêu giây rồi; đủ lâu thì người đang chờ mới độ kiếp. */
  let idle = 0;
  const IDLE_SECONDS = 6;
  const atEase = () => !me.dead && !me.spirit && !me.flying && !me.occupied && !me.feigning && !combat.fighting && !dialogue.open && !auction.lot && !dens.fighting && !ascent.busy && !realm.trip && !escort?.going && !hub.engaged && !arena.running && !hunted();
  const canCall = () =>
    atEase() && !me.meditating && !roads.isCalm(player) && !roads.rovers.some((r) => r.hostile || r.tracking);
  /** Chỉ để hỏi chỗ nào bị cây che; vẽ mặt đất là việc của luồng nền. Nạp khi có người chờ độ kiếp, thường là lúc đang thiền, nên không làm khựng hình. */
  let painter: DetailPainter | undefined;
  let fetching = false;
  const fetchPainter = () => {
    if (fetching) return;
    fetching = true;
    void import('./render/detail/painter.ts').then((m) => (painter = new m.DetailPainter(map)));
  };
  const openVigil = (seconds: number) => {
    if (peers.calling) fetchPainter();
    idle = peers.calling && canCall() ? idle + seconds : 0;
    if (idle < IDLE_SECONDS) return;
    idle = 0;
    const mine = STAGES.indexOf(me.stage);
    const seat = findSeat(player, { navigator, canStand: land.canStand, isCalm: (p) => roads.isCalm(p), dens: land.dens ?? [], isHidden: (x, y) => painter?.isHidden(x, y) ?? false }, Math.random);
    const design = seat && peers.caller(mine);
    const kind = design && peers.begin();
    if (!kind) return;
    vigil = new Vigil(roads.bring(design, [seat]), kind, mine, land.canStand, Math.random);
    Object.assign(altar, vigil.seat);
    hud.showNotice(`Chân trời phía ${whereabouts(player, altar, map.regions).wind} loé sáng, có người sắp ${BREAKING[kind]}. Tới kịp thì hộ pháp giúp được, không thì cứ mặc họ`);
    save();
  };
  const closeVigil = ({ rover, kind, ending, kept, started }: Vigil) => {
    const { name, design } = rover;
    const id = design.peer!.id;
    const mine = STAGES.indexOf(me.stage);
    const passed = peers.conclude(ending === 'watched' ? kept : 0, ending === 'broken' || ending === 'betrayed');
    rover.emerge(passed);
    const now = peers.byId(id);
    if (now) rover.grow(now.rank);
    if (passed) rite.celebrate(kind, () => {});
    const result = passed ? `${name} đã ${BREAKING[kind]} thành công` : `${name} ${BREAKING[kind]} không thành`;
    if (ending === 'betrayed') hud.showNotice(`${name} bị bạn đánh gãy lúc xung quan${rover.down ? '' : ', và ghi thù bạn'}`);
    else if (ending !== 'ignored' && kept) {
      const owed = peers.thank(id, passed, mine);
      if (design.peer) design.peer.grudging = false;
      rover.reply(owed ? (passed ? LINES.warded : LINES.consoled) : LINES.reconciled, peers.linesFor(id, mine));
      hud.showNotice(`${result}, bạn giữ trọn ${kept}/${WAVE_COUNT} đợt. ${owed ? 'Họ mang ơn bạn: gặp lại sẽ đền đáp, và hứa tới canh một lần khi bạn phá cửa ải lớn' : 'Họ từ nay thôi thù bạn'}`);
    } else {
      rover.say(passed ? LINES.outlived : LINES.foundered);
      if (started) hud.showNotice(`${result}. Bạn không giữ được đợt nào nên họ không mang ơn`);
      else if (!hunted()) hud.showNotice(`Chân trời đã lặng. Người độ kiếp ${passed ? 'đã qua được' : 'không qua được'}`);
    }
    save();
  };
  /** Đồng đạo độ kiếp ở gần đây. */
  const keepVigil = (seconds: number) => {
    if (sentinel && !me.trial) {
      if (!me.dead && sentinel.peaceful) sentinel.say(ascent.triumphant ? LINES.relieved : LINES.sorry);
      sentinel = undefined;
    }
    if (!vigil) return openVigil(seconds);
    const { going } = vigil;
    me.battles += vigil.update(seconds, player, !me.dead && !me.spirit).length;
    if (going && !vigil.going) closeVigil(vigil);
    if (!vigil.going && !vigil.beasts.length) vigil = undefined;
  };
  /** Nơi việc treo thưởng đang nhận chỉ tới: con ác thú, thương nhân đang đi cùng, hoặc tấm bảng lúc đã xong việc. */
  const bountyTarget = () => (me.dead || realm.trip ? undefined : escort?.going ? escort.rover : bounties.target(me));
  const pay = ({ stones, item }: { stones: number; item?: ItemId }) =>
    [`+${stones} linh thạch`, ...(item ? [`+1 ${itemById(item).name}`] : [])].forEach((text, i) => combat.effects.push({ kind: 'note', x: player.x, y: player.y - i * 8, text }));
  /** Đường hộ tống từ từng tấm bảng, tính một lần. */
  const trails = new Map<string, { x: number; y: number }[]>();
  const takeJob = (kind: JobKind, site: string) => {
    if (arena.running) return hud.showNotice('Đang dự đại hội, xong đã rồi hãy nhận việc');
    if (kind === 'escort' && hub.engaged) return hud.showNotice('Đang dở việc tông môn, xong đã rồi hãy nhận hộ tống');
    const job = bounties.take(me, kind, peers.clock, site);
    if (!job) return;
    if (job.kind === 'escort') {
      const from = boards.find((b) => b.id === site)!;
      const trail = trails.get(site) ?? journeyFrom({ navigator, routes: map.routes, costAt: (x, y) => map.moveCostAt(x, y) }, from, sites.find((s) => s.id === job.to)!, { x: from.board.x, y: from.board.y + 20 });
      trails.set(site, trail);
      escort = new Escort(trail, job.rank, { canStand: land.canStand, isCalm: (p) => roads.isCalm(p), bring: (design, path) => roads.bring(design, path) }, Math.random);
      postings.close();
      hud.showNotice(`${escort.rover.name} đang chờ gần đây. Đi sát bên, tụt lại thì họ dừng chờ; bỏ đi quá xa là hỏng việc`);
    } else if (job.kind === 'hunt') {
      postings.close();
      hud.showNotice(`Đã nhận việc. Theo mũi tên màu cam mà tìm ${quarryName(job)}`);
    } else hud.showNotice('Đã nhận việc. Hái đủ thì mang về đây nộp');
    save();
    refresh();
  };
  const collectJob = () => {
    const paid = bounties.collect(me);
    if (!paid) return;
    pay(paid);
    hud.showNotice(`Lĩnh thưởng ${describeGifts(paid.stones, paid.item ? [{ item: paid.item, count: 1 }] : [])}`);
    save(true);
    refresh();
  };
  const dropJob = () => {
    if (escort?.going) escort.abandon();
    else {
      bounties.drop();
      hud.showNotice('Đã bỏ việc. Tờ này năm nay không dán lại nữa');
    }
    save();
    refresh();
  };
  const postings = new BountyPanel(me, bounties, map, { onTake: takeJob, onCollect: collectJob, onDrop: dropJob });
  const visitBoard = (site: string) => {
    errand = undefined;
    player.stop();
    for (const close of [panel, bag, alchemy, breaking]) close.toggle(false);
    stall.close();
    dialogue.close();
    postings.show(peers.clock, site);
    refresh();
  };
  /** Mở một bảng chọn trước một vật: dừng bước và đóng các bảng khác. */
  const settleAt = () => {
    errand = undefined;
    player.stop();
    for (const close of [panel, bag, alchemy, breaking]) close.toggle(false);
    for (const close of [stall, hammer, fortune, postings, dialogue, hub]) close.close();
  };
  const visitTamer = () => {
    settleAt();
    choice.show(() => tamerMenu(me, (design) => {
      if (!adopt(me, design)) return;
      hud.showNotice(`${design.name} từ nay đi theo bạn. Mở bảng nhân vật (C), bấm thẻ Linh thú để cho ăn`);
      save(true);
      refresh();
    }), tamer, TRADE_REACH);
    refresh();
  };
  const tendPet = () => {
    let armed = 0;
    stable.show(() => petMenu(me, performance.now() < armed, {
      onCall(out) {
        me.callPet(out);
        save();
        refresh();
      },
      onFeed(item) {
        const { level } = me.pet!;
        if (!feed(me, item)) return;
        if (me.pet!.level > level) report['pet-grown']();
        save();
        refresh();
      },
      onRelease() {
        if (performance.now() >= armed) {
          armed = performance.now() + 4000;
          return;
        }
        hud.showNotice(`${petDesign(me.pet!.kind).name} ngoái lại nhìn bạn một lần, rồi chạy về phía rừng`);
        me.keepPet(undefined);
        stable.close();
        save(true);
        refresh();
      },
    }));
  };
  const isFound = (s: Station) => exploration.isExplored(s.x, s.y);
  const visitStation = (here: Station) => {
    if (hub.battle) return hud.showNotice('Giữa chiến trận, viên đá không sáng lên. Muốn đi thì bấm Rút lui');
    if (arena.running) return hud.showNotice('Đang dự đại hội, chưa đi đâu được');
    settleAt();
    choice.show(() => {
      const others = [...(me.abode ? [stationOf(me.abode)] : []), ...stations].filter((s) => s.id !== here.id);
      const found = others.filter((s) => s.id === ABODE_STATION || isFound(s));
      return stationMenu(me, here, found, others.length - found.length, { fighting: combat.fighting, escorting: escort?.going ?? false }, (to) => {
        const from = { x: player.x, y: player.y };
        if (escort?.going || !travel(me, here, to, combat.fighting)) return;
        combat.effects.push({ kind: 'blink', ...from });
        arrive();
        hud.showNotice(to.id === ABODE_STATION ? 'Trận sáng lên, bạn đã về tới động phủ' : `Trận sáng lên, bạn đã ở ${to.name}`);
      });
    }, here, FORTUNE_LEAVE);
    refresh();
  };
  const visitAbode = (site: AbodeSite) => {
    settleAt();
    const events: AbodeEvents = {
      onClaim(at) {
        if (!claim(me, at)) return;
        combat.effects.push({ kind: 'ascend', x: at.x, y: at.y + ABODE.array[1] });
        hud.showNotice('Tụ linh trận sáng trở lại, nơi này từ nay là nhà của bạn. Ngồi thiền giữa trận, trồng linh thảo ở bốn luống đất');
        save(true);
        refresh();
      },
      onUpgrade() {
        if (!upgrade(me)) return;
        combat.effects.push({ kind: 'ascend', x: site.x, y: site.y + ABODE.array[1] });
        hud.showNotice(`Tụ linh trận đã lên bậc ${me.abode!.level}`);
        save(true);
        refresh();
      },
      onSow(bed) {
        choice.show(() => sowMenu(me, bed, (herb) => {
          if (plant(me, bed, herb)) save();
          visitAbode(site);
        }, () => visitAbode(site)), site, FORTUNE_LEAVE);
      },
      onReap(bed) {
        const crop = reapBed(me, bed);
        if (!crop) return;
        combat.effects.push({ kind: 'note', x: player.x, y: player.y, text: `+${crop.count} ${itemById(crop.herb).name}` });
        save();
        refresh();
      },
    };
    choice.show(() => abodeMenu(me, site, events), site, FORTUNE_LEAVE);
    refresh();
  };
  /** Cây đang trồng trong động phủ, để vẽ: mới trồng thì một gốc, chín thì cả khóm. */
  let crops: Herb[] = [];
  let cropKey = '';
  const SPREAD = [[0, 9], [-14, 5], [14, 5], [-7, -4], [8, -4]];
  const growCrops = () => {
    const { abode } = me;
    const counts = abode?.plots.map((p) => (p ? [p.herb, growthOf(p, me.ageDays) >= 1 ? 5 : growthOf(p, me.ageDays) >= 0.5 ? 3 : 1] : [])) ?? [];
    const key = JSON.stringify([abode?.id, counts]);
    if (key === cropKey) return;
    cropKey = key;
    crops = counts.flatMap(([herb, count], i) => {
      const species = HERBS.find((h) => h.id === herb);
      const { x, y } = siteOf(abode!);
      const [dx, dy] = ABODE.beds[i];
      return species ? SPREAD.slice(0, count as number).map(([a, b], n) => ({ key: `trong${i}-${n}`, species, name: itemById(species.id).name, x: x + dx + a, y: y + dy + b })) : [];
    });
  };
  const escortNews: Record<EscortEnd, (name: string) => string> = {
    delivered: () => '',
    mauled: (name) => `Yêu thú cắn ${name} bị thương nặng, hàng đổ hết. Chuyến hộ tống hỏng rồi`,
    robbed: (name) => `Mất dấu bạn, kiếp tu quay sang vét sạch hàng của ${name}. Chuyến hộ tống hỏng rồi`,
    left: (name) => `Bạn bỏ ${name} lại giữa đường. Chuyến hộ tống hỏng rồi`,
    betrayed: () => 'Bạn ra tay với chính người thuê mình. Chuyến hộ tống coi như bỏ',
  };
  /** Việc treo thưởng: con ác thú, và chuyến hộ tống. */
  const keepBounties = (seconds: number) => {
    const slain = bounties.update([player, eye]);
    if (slain) {
      me.battles++;
      hud.showNotice(`Đã hạ ${slain.name}! Về bảng treo thưởng lĩnh công`);
      save(true);
    }
    if (!escort) return;
    const { going, ambushed, slack, rover } = escort;
    me.battles += escort.update(seconds, player, !me.dead).length;
    if (!ambushed && escort.ambushed) hud.showNotice(escort.ambushed === 'beasts' ? `Yêu thú lao ra, nhắm vào ${rover.name}! Đánh con nào thì con đó quay sang bạn` : 'Kiếp tu chặn đường! Hạ hắn, hoặc ấn G nộp linh thạch cho qua. Đừng bỏ chạy hay giấu khí tức, hắn sẽ cướp thương nhân');
    else if (escort.going && slack === undefined && escort.slack !== undefined) hud.showNotice(`Bạn đi quá xa ${rover.name} rồi, quay lại mau!`);
    if (going && !escort.going) {
      const paid = bounties.conclude(me, escort.ending!);
      if (paid) pay(paid);
      if (!me.dead) hud.showNotice(paid ? `Đã đưa ${rover.name} tới nơi bình an, được trả ${paid.stones} linh thạch` : escortNews[escort.ending!](rover.name));
      save(true);
    }
    if (!escort.going && !escort.beasts.length) escort = undefined;
  };
  /** Đưa khung nhìn theo người vừa bước qua cửa bí cảnh. */
  const arrive = () => {
    following = true;
    errand = undefined;
    combat.lock.release();
    for (const close of [alchemy, breaking, bag, panel]) close.toggle(false);
    fortune.close();
    postings.close();
    stall.close();
    hammer.close();
    dialogue.close();
    combat.effects.push({ kind: 'blink', x: player.x, y: player.y });
    explore();
    save(true);
    refresh();
  };
  const occupation = () =>
    realm.trip ? 'Đang ở trong bí cảnh.' : escort?.going ? 'Đang hộ tống người khác.' : bout ? 'Đang luận bàn.' : vigil?.going ? 'Gần đây đang có người độ kiếp.' : combat.fighting ? 'Đang đánh nhau.' : me.dead || me.spirit || me.flying || me.occupied ? 'Đang dở tay việc khác.' : undefined;
  const hub = new SectHub({
    me, sects, peers, roads, combat, map, home, navigator, chunks, mapView, hud, choice, canStand: land.canStand, canSee, save, refresh, arrive, atEase: () => atEase(),
    isKnown: (site) => known.has(site),
    settle: settleAt,
    busy: () => (arena.running ? 'Đang dự đại hội.' : occupation()),
  });
  const arena = new TourneyHub({
    me, sects, peers, roads, combat, map, home, hud, choice, tourney, centre: stage, save, refresh, arrive, settle: settleAt, atEase: () => atEase(),
    busy: () => (hub.engaged ? 'Đang dở việc tông môn.' : occupation()),
  });
  combat.side.barred = () => arena.running;
  const passage = new RealmPanel(me, realm, {
    onEnter() {
      if (hub.engaged) return hud.showNotice('Đang dở việc tông môn, xong đã rồi hãy vào');
      if (arena.running) return hud.showNotice('Đang dự đại hội, xong đã rồi hãy vào');
      if (!realm.enter(me, peers.clock, Math.random)) return;
      arrive();
      hud.showNotice('Linh khí ập vào mặt! Theo mũi tên tới linh nhãn gần nhất, hạ đàn yêu thú giữ nó rồi ngồi xuống');
    },
    onLeave() {
      if (!realm.leave(me)) return;
      arrive();
      hud.showNotice(`Đã rời bí cảnh. Khoảng ${REALM_YEARS} năm nữa cửa mới mở lại`);
    },
  });
  const visitDoor = () => {
    errand = undefined;
    player.stop();
    passage.show();
    refresh();
  };
  const realmNews: Record<RealmEvent, () => void> = {
    opened: () => hud.showNotice('Linh nhãn đã thông! Tới giữa nền đá ngồi thiền, linh khí ở đó dày gấp ba linh địa'),
    dried: () => hud.showNotice('Linh nhãn này đã cạn, tới linh nhãn kế tiếp thôi. Đàn sau dữ hơn đàn trước'),
    finished() {
      const pill = REALM_PILLS[realmOf(me.stage)];
      me.take(pill);
      combat.effects.push({ kind: 'note', x: player.x, y: player.y, text: `+1 ${itemById(pill).name}` });
      hud.showNotice(`Cả ba linh nhãn đã cạn. Dưới đáy còn lại một ${itemById(pill).name}`);
      save(true);
    },
    fading: () => hud.showNotice('Bí cảnh sắp khép, còn 30 giây'),
    expelled() {
      arrive();
      hud.showNotice(`Bí cảnh đã khép, bạn bị đẩy ra ngoài. Khoảng ${REALM_YEARS} năm nữa cửa mới mở lại`);
    },
    perished: () => {
      following = true;
    },
  };
  /** Rảnh tay được bao nhiêu giây rồi thì cửa bí cảnh mới hiện; và mũi tên còn chỉ về cửa bao nhiêu giây nữa. */
  let waiting = 0;
  let pointing = 0;
  const GATE_IDLE = 4;
  const GATE_POINTING = 90;
  let announced = false;
  const openRealm = (seconds: number) => {
    if (!realm.isDue(me, peers.clock)) return;
    fetchPainter();
    waiting = atEase() && !vigil ? waiting + seconds : 0;
    if (waiting < GATE_IDLE) return;
    waiting = 0;
    // Cửa cao hơn người nên phần trên cũng không được khuất sau tán cây.
    const isHidden = (x: number, y: number) => (painter?.isHidden(x, y) || painter?.isHidden(x, y - 34)) ?? false;
    const at = findSeat(player, { navigator, canStand: land.canStand, isCalm: (p) => map.isPaved(p.x, p.y), dens: land.dens ?? [], isHidden }, Math.random);
    if (!at) return;
    realm.open(at);
    pointing = GATE_POINTING;
    if (announced) return;
    announced = true;
    hud.showNotice(`Linh khí dồn về phía ${whereabouts(player, at, map.regions).wind}: cửa bí cảnh đã mở! Chuẩn bị xong hãy tới, cửa sẽ chờ`);
  };
  /** Bí cảnh: mở cửa, chuyến đang đi, và màn sương chặn người bay tới từ ngoài. */
  const keepRealm = (seconds: number) => {
    const { events, felled } = realm.update(seconds, me);
    me.battles += felled;
    for (const event of events) realmNews[event]();
    pointing = Math.max(0, pointing - seconds);
    if (!realm.trip) {
      for (const who of [me.flying && !me.landing ? player : undefined, me.spirit]) {
        if (!who || !realm.repel(who)) continue;
        who.stop();
        hud.showNotice('Màn sương dày đặc cuốn ngược trở ra, không bay vào được');
      }
      // Không ai tới đảo bằng cách nào khác ngoài cửa.
      if (!me.flying && !me.dead && onIsle(realm.isle, player.x, player.y)) Object.assign(player, player.ground);
      realm.fade(player);
      if (!realm.gate) openRealm(seconds);
    } else announced = false;
    const at = realm.gate ?? (realm.trip && { x: realm.isle.entry.x, y: realm.isle.entry.y - 14 });
    if (!at) doorway = undefined;
    else if (doorway?.x !== at.x || doorway.y !== at.y) doorway = { ...at, leadsOut: realm.trip !== undefined };
    gates.sync(doorway ? [doorway] : []);
    gateNames.sync(doorway ? [doorway] : []);
    eyesBelow.sync(realm.trip?.eyes ?? []);
    eyesAbove.sync(realm.trip?.eyes ?? []);
    passage.update(doorway !== undefined && Math.hypot(doorway.x - player.x, doorway.y - player.y) < FORTUNE_LEAVE);
  };
  const gates = new ActorPool(mapView, (door: Doorway) => new GateView(door));
  const gateNames = new ActorPool(mapView, (door: Doorway) => new NamePlate(door, () => canSee(door), door.leadsOut ? 'Lối ra' : 'Cửa bí cảnh'));
  const eyesBelow = new ActorPool(mapView, (eye: Eye) => new EyeView(eye, 'ground'));
  const eyesAbove = new ActorPool(mapView, (eye: Eye) => new EyeView(eye, 'plume'));
  const wrest = () => {
    me.wrest();
    refresh();
  };
  const struggle = new StrugglePanel(wrest);
  /** Năm vừa rồi đã nghe ngóng chưa. */
  let gossiped = peers.clock;
  /** Sang năm mới thì có khi nghe được tin về một chỗ có cơ duyên; trả về true nếu có. */
  const hearFortunes = (): boolean => {
    if (gossiped === peers.clock) return false;
    gossiped = peers.clock;
    const place = hearOf(me, places, peers.clock, (p) => exploration.isExplored(p.x, p.y));
    if (place && !hunted()) hud.showNotice(`Nghe đồn ${describeHearsay(place, home, map.regions)}`);
    return place !== undefined;
  };
  /** Đồng đạo sống theo tuổi của người chơi: tu luyện, đột phá, chết, và tin đồn về họ. */
  const livePeers = () => {
    // Xem trước khi Roads dọn xác: người bị đoạt xá biến mất ngay.
    for (const { down, design } of roads.rovers) if (down && design.peer) peers.slay(design.peer.id);
    const news = peers.pass(me.ageDays, roads.peers, STAGES.indexOf(me.stage));
    for (const rover of roads.rovers) {
      const peer = rover.design.peer && peers.byId(rover.design.peer.id);
      if (peer) rover.grow(peer.rank);
    }
    // Đang nguy thì đừng che câu báo khác; tin vẫn còn trong bảng nhân vật.
    const latest = news.at(-1);
    const heard = hub.hear(sects.pass(peers.clock, STAGES.indexOf(me.stage)), hunted()) || arena.hear(hunted()) || hearFortunes();
    if (latest && !heard && !hunted()) hud.showNotice(`Nghe đồn ${describeRumour(latest)}`);
  };
  const meetRovers = (seconds: number) => {
    for (const rover of roads.update(seconds, [player, eye], STAGES.indexOf(me.stage), sense.span, me.sin, me.stealth)) {
      const { stones, items } = rollSpoils(rover.design, Math.random);
      const before = me.sin;
      const sin = me.stain(rover.design.kind);
      // Giết người vô tội không tính là thực chiến.
      if (!sin) me.battles++;
      else if (before < HUNTED_FROM && me.sin >= HUNTED_FROM) hud.showNotice('Sát nghiệp đã nặng. Từ giờ có người truy sát bạn, kiếp tu cũng tìm tới nhiều hơn');
      me.stones += stones;
      for (const id of items) me.take(id);
      [`+${stones} linh thạch`, ...items.map((id) => `+1 ${itemById(id).name}`), ...(sin ? [`+${sin} sát nghiệp`] : [])].forEach((text, i) => combat.effects.push({ kind: 'note', x: rover.x, y: rover.y - i * 8, text }));
      hub.onFelled(rover);
      save();
    }
    travellers.sync(roads.rovers);
    if (hailed && (!hailed.peaceful || combat.lock.target !== hailed)) hailed = undefined;
    if (hailed && Math.hypot(hailed.x - player.x, hailed.y - player.y) < TALK_REACH + 12) {
      if (hub.isPupil(hailed) && sects.leads) hub.greetPupil(hailed);
      else hailed.tell();
      hailed = undefined;
    }
    settleScores(seconds);
    travellerNames.sync(roads.rovers.filter((r) => !r.down && (arena.names(r) ?? (isFamiliar(r) || hub.isPupil(r) || (r === escort?.rover && escort.going)))));
  };
  /** Những loài và boss đã báo mẹo trong lần chơi này. */
  const met = new Set<string>();
  const meetKeepers = () => {
    for (const { lair, beast } of keepers.update(eye)) {
      me.battles++;
      const words = reap(lair.place, 'enter', lair.soul, beast);
      if (words) hud.showNotice(words);
    }
  };
  const meetBeasts = () => {
    for (const beast of wilds.update(player, me.ageDays, sense.span, me.spirit)) {
      me.battles++;
      const loot = rollLoot(beast.species, Math.random, beast.chief);
      loot.forEach((id, i) => {
        me.take(id);
        combat.effects.push({ kind: 'note', x: beast.x, y: beast.y - i * 8, text: `+1 ${itemById(id).name}` });
      });
      save();
    }
    meetKeepers();
    meetBosses();
    herd.sync([...beasts(), ...dens.targets, ...hub.props]);
    puddles.sync([...dens.bosses, ...roads.rovers].flatMap((b) => b.pools));
    rifts.sync(dens.bosses.flatMap((b) => b.rifts));
    for (const beast of beasts()) {
      const { alarm, species, name, chief } = beast;
      if (!alarm || met.has(name) || vigil?.beasts.includes(beast) || escort?.beasts.includes(beast) || realm.beasts.includes(beast)) continue;
      met.add(name);
      hud.showNotice(`${name} đã phát hiện ra bạn! ${species.epithet ? 'Chính là con đang bị treo thưởng! ' : chief ? `Con này to khoẻ hơn hẳn đồng loại, ${keepers.beasts.includes(beast) ? 'chạy đủ xa thì nó về hang' : 'nhưng hạ được thì đồ rơi cũng quý hơn'}. ` : ''}${species.tip}`);
    }
  };
  /** Báo vì sao còn khoá; trả về true nếu khoá. */
  const isLocked = (id: SkillId) => {
    const reason = lockReason(id, me);
    if (reason) hud.showNotice(reason);
    return reason !== undefined;
  };
  /** byKey: dùng bằng phím thì con trỏ còn ở trên bản đồ, nhắm theo nó được. */
  const useSkill = (id: SkillId, byKey = false) => {
    if (me.dead || isLocked(id) || auction.lot) return;
    if (isAway(id, me)) return hud.showNotice(artFailures.away);
    const banned = arena.ban(id);
    if (banned) return hud.showNotice(banned);
    if (id === 'meditate' && me.occupied) return;
    if (id === 'fly') {
      errand = undefined;
      if (me.flying) me.land();
      else if (me.outside) hud.showNotice(hub.grounded ?? 'Trong bí cảnh không bay được, màn sương ép sát mặt đất');
      else if (me.takeOff()) hud.showNotice('Không đủ linh lực để bay lên');
      else {
        stall.close();
        hammer.close();
        dialogue.close();
        alchemy.toggle(false);
        breaking.toggle(false);
      }
      return refresh();
    }
    if (id === 'soul') {
      const failure = me.soulBlock;
      errand = undefined;
      if (me.spirit) me.stopMeditating();
      else if (failure) hud.showNotice(soulFailures[failure]);
      else if (me.project()) {
        sounds.play(CAST);
        following = true;
        stall.close();
        hammer.close();
        dialogue.close();
        alchemy.toggle(false);
        breaking.toggle(false);
        hud.showNotice('Nguyên anh đã rời xác, nhấp chỗ muốn bay tới. Dùng lại Xuất khiếu để về ngay');
      }
      return refresh();
    }
    if (id === 'scan') {
      if (!me.scan() && !sense.waving) hud.showNotice(`Thần thức chưa đủ, quét một lần tốn ${WAVE_COST}`);
      return refresh();
    }
    if (isGrounded(id, me)) return hud.showNotice(me.soaring ? 'Đang ngự không, chỉ ra được đòn pháp bảo và thuấn di. Ấn F để đáp' : 'Đang phi hành, ấn F để đáp xuống đã');
    if (id === 'jump') {
      me.jump();
      return refresh();
    }
    errand = undefined;
    if (id === 'attack') {
      const spared = combat.press();
      if (spared) hud.showNotice(`${spared.name} không gây sự với bạn. Ấn đánh lần nữa nếu thật muốn ra tay`);
    } else if (id === 'meditate') {
      if (canBreak(me)) {
        dialogue.close();
        stall.close();
        hammer.close();
        alchemy.toggle(false);
        fortune.close();
        postings.close();
        folio.close();
        breaking.toggle();
      } else if (me.meditating) me.stopMeditating();
      else if (me.meditate()) hud.showNotice(canBreak(me) ? 'Ngồi xuống hồi khí huyết và linh lực. Ấn Z lần nữa để mở bảng đột phá' : me.gate && !me.nurturing ? 'Ngồi xuống dưỡng thương trước khi đột phá' : me.nurturing && (me.gate || me.peaked) ? `Ngồi xuống ôn dưỡng pháp bảo bản mệnh, linh khí ở đây ${describeQi(me.qi)}` : me.peaked ? 'Ngồi xuống dưỡng thương và hồi linh lực' : me.stage.level ? `Bắt đầu thiền định, linh khí ở đây ${describeQi(me.qi)}` : 'Ngồi yên dẫn khí nhập thể…');
      else if (me.meditationBlock === 'peak') hud.showNotice(me.natal && natalLevel(me.natal) < NATAL_TOP ? 'Ở đây không có linh khí để ôn dưỡng pháp bảo' : 'Khí huyết và linh lực đang đầy. Con đường sau Nguyên Anh chưa có trong bản này');
      else hud.showNotice('Không ngồi thiền ở đây được');
    } else if (id === 'hide') {
      if (!me.setHiding(!me.hiding)) hud.showNotice('Không đủ linh lực');
    } else {
      const [x, y] = byKey && pointer ? camera.toWorld(...pointer) : [];
      steered = byKey;
      const failure = combat.useArt(id as ArtSlot, x === undefined || y === undefined ? undefined : { x, y });
      if (failure) hud.showNotice(artFailures[failure]);
      else sounds.play(CAST);
    }
    refresh();
  };
  const skills = new SkillBar((id) => useSkill(id));
  /** Hai bảng ở góc phải nằm cùng một chỗ nên chỉ mở một. */
  const clearCorner = () => {
    for (const other of [guide, news, soundPanel]) other.toggle(false);
  };
  const guide = new Guide(clearCorner);
  const stele = new StelePanel(me, cloud, {
    beforeOpen: clearCorner,
    beforeCarve: () => save(true),
    onHurt: () => hud.showNotice('Đang bị đánh! Đã đóng Thiên Khung Bảng'),
  });
  const soundPanel = new SoundPanel({
    beforeOpen: clearCorner,
    onChange: (settings) => sounds.tuneTo(settings),
    onTry: () => sounds.play({ voice: 'hit' }),
  });
  const sounds = new Speaker(soundPanel.settings);
  // Ô kỹ năng đã có tiếng của đòn đánh, không kêu thêm tiếng bấm nút.
  document.addEventListener('click', ({ target }) => target instanceof Element && target.closest('button, summary') && !target.closest('#skills') && sounds.play(TAP), { capture: true });
  const news = new NewsPanel(born !== undefined, {
    beforeOpen: clearCorner,
    onFresh: (title) => hud.showNotice(`Game vừa cập nhật: ${title}. Bấm cái chuông để xem`),
    onReload() {
      if (me.occupied) return hud.showNotice('Đang dở tay, tải lại lúc này là hỏng. Làm xong rồi hãy tải lại');
      save(true);
      location.reload();
    },
  });
  /** Mở bảng bằng phím thì cũng kêu như bấm nút. */
  const turnTo = (page: PageId) => {
    folio.toggle(page);
    sounds.play(TAP);
  };
  const hotkeys: Record<string, () => void> = {
    // Phím của từng kỹ năng khai báo trong SKILLS; Space còn việc khác nên ghi đè ở dưới, phím giữ thì có attachHold lo.
    ...Object.fromEntries(SKILLS.filter((s) => !s.hold).map((s) => [s.code, () => useSkill(s.id, true)])),
    Space: () => (me.brew || me.forge ? stoke() : me.trial ? push() : me.seal ? strikeSeal() : me.resistance ? wrest() : auction.lot ? bid() : useSkill('jump')),
    KeyL: () => turnTo('bag'),
    KeyK: () => turnTo('kit'),
    KeyG: () => (mugger() ? payToll() : giveGift()),
    KeyR: () => useItem('mend-pill'),
    KeyT: () => useItem('mana-pill'),
    KeyC: () => turnTo('sheet'),
    KeyM: () => hud.showNotice(soundPanel.flip() ? 'Đã bật tiếng' : 'Đã tắt tiếng, ấn M để bật lại'),
    // Phím cũ của túi đồ, giữ lại cho người quen tay.
    KeyB: () => turnTo('bag'),
    Escape() {
      alchemy.toggle(false);
      breaking.toggle(false);
      folio.close();
      guide.toggle(false);
      stele.toggle(false);
      news.toggle(false);
      soundPanel.toggle(false);
      stall.close();
      hammer.close();
      dialogue.close();
      book.close();
      will.close();
      fortune.close();
      passage.close();
      postings.close();
      choice.close();
      hub.close();
    },
  };
  // Thiên Khung Bảng che hết màn hình: chỉ còn phím đóng, kẻo ra đòn mà không thấy.
  attachHotkeys(Object.fromEntries(Object.entries(hotkeys).map(([code, act]) => [code, () => (stele.open && code !== 'Escape' ? undefined : act())])));
  attachHold(
    skills.button('guard'),
    'KeyW',
    () => {
      if (stele.open) return;
      if (me.spirit) return useSkill('guard');
      me.setGuard(true);
      errand = undefined;
      refresh();
    },
    () => {
      me.setGuard(false);
      refresh();
    },
  );
  /** Chiếu hiệu ứng lên cảnh giới mới, xong mới hiện bảng chúc mừng để không che mất. */
  const ascend = (kind: GreatGate, text: string, title?: string, then?: () => void) => ascent.celebrate(kind, () => hud.showAscension(text, title, then));
  /** Nhắc còn điểm chưa cộng, nối vào sau câu báo lên tầng. */
  const spare = () => (me.traitsLeft ? `. Còn ${me.traitsLeft} điểm thuộc tính, ấn C để cộng` : '');
  const report: Record<CultivatorEvent, () => void> = {
    advanced: () => hud.showNotice(me.stage.level === 1 ? 'Dẫn khí thành công! Đã vào Luyện Khí, mở Thiền định, Liễm tức, Quét thần thức (E) và kỹ năng công pháp' : `Tu vi tăng tiến: ${me.stage.name}${spare()}`),
    peaked: () => hud.showNotice('Nguyên Anh đại viên mãn! Con đường sau Nguyên Anh chưa có trong bản này'),
    bottleneck: () => hud.showNotice(me.gate === 'major' ? 'Luyện Khí đại viên mãn, đã sẵn sàng đột phá Trúc Cơ. Ấn Z để xem cơ hội' : me.gate === 'core' ? 'Trúc Cơ viên mãn, đã sẵn sàng kết Kim Đan. Ấn Z để xem cơ hội' : me.gate === 'soul' ? (me.breakBlock === 'natal' ? 'Kim Đan viên mãn, nhưng muốn kết anh thì pháp bảo bản mệnh phải đạt cấp 3' : 'Kim Đan viên mãn, đã sẵn sàng kết Nguyên Anh. Ấn Z để xem cơ hội') : 'Chạm bình cảnh! Ngồi thêm tu vi cũng không tăng, ấn Z để đột phá'),
    'broke-through'() {
      combat.effects.push({ kind: 'ascend', x: player.x, y: player.y });
      hud.showNotice(`Đột phá thành công: ${me.stage.name}${me.stage.tier === TIERS ? '. Tích đầy tầng này là tới tận cùng cảnh giới' : ''}${spare()}`);
      save(true);
    },
    founded() {
      ascend('major', `${me.name} Trúc Cơ năm ${Math.floor(me.age)} tuổi, thọ nguyên nay là ${me.lifespan} năm. ${me.treasure ? 'Ấn F để ngự pháp bảo phi hành' : 'Có pháp bảo thì phi hành được, hãy tìm mua ở Phường thị Bến Đá'}. Thần thức đã đủ mạnh để đọc phần chữ ẩn trong sách: có ba thiên, chỉ đọc được một.`, undefined, readOn);
      save(true);
    },
    'core-formed'() {
      ascend('core', `${me.name} kết Kim Đan năm ${Math.floor(me.age)} tuổi, thọ nguyên nay là ${me.lifespan} năm. Từ nay ấn F là ngự không mà bay, không cần pháp bảo, và ra được đòn pháp bảo từ trên trời. Ấn L mở túi đồ, bấm Luyện đan để luyện một pháp bảo thành bản mệnh, và ấn K để gắn một pháp bảo khác làm phụ bảo bay quanh người. Trong sách lại hiện thêm ba thiên, chỉ đọc được một. Kim Đan cũng có mười tầng, phía trước là Nguyên Anh.`, 'Kết đan thành công', readOn);
      save(true);
    },
    'soul-formed'() {
      ascend('soul', `${me.name} kết Nguyên Anh năm ${Math.floor(me.age)} tuổi, thọ nguyên nay là ${me.lifespan} năm. Ấn V cho nguyên anh xuất khiếu đi do thám, ấn D để thuấn di, và mang được thêm một phụ bảo nữa (phím K). ${me.possessed ? 'Nhưng đã đoạt xá một lần nên thân xác bị huỷ vẫn là chết hẳn.' : 'Từ nay thân xác bị huỷ chưa phải là hết: nguyên anh bay kịp tới linh địa thì dựng lại được, hoặc đoạt xá một tu sĩ qua đường.'} Sách lại hiện ba thiên cuối, chỉ đọc được một. Nguyên Anh vẫn còn mười tầng để tu tiếp.`, 'Kết anh thành công', readOn);
      save(true);
    },
    'death-defied': () => hud.showNotice('Bất Diệt Thể giữ lại một hơi thở cuối! Ba phút nữa mới cứu được lần nữa'),
    'seal-failed': () => hud.showNotice(`Cấm chế dội ngược, mất ${SEAL.wound * 100}% khí huyết! Một năm nữa nó mới yên lại`),
    'stele-broken': () => hud.showNotice('Mạch suy nghĩ đứt đoạn, phải ngồi lại từ đầu'),
    'stele-read'() {
      const steles = stelesRead(me.fortunes);
      combat.effects.push({ kind: 'ascend', x: player.x, y: player.y });
      hud.showNotice(`Đã ngộ ra đạo lý trên bia: từ nay mọi lần đột phá +${STELE.odds}%${steles > 1 ? `, ${steles} tấm bia cộng lại là +${steles * STELE.odds}%` : ''}`);
      save(true);
      refresh();
    },
    'deathless-ready': () => hud.showNotice('Bất Diệt Thể đã ngưng tụ lại'),
    'soul-startled': () => hud.showNotice('Thân xác bị đánh! Nguyên anh đã quay về'),
    'soul-drained': () => hud.showNotice('Thần thức đã cạn, nguyên anh quay về thân xác'),
    'soul-escaped'() {
      following = true;
      // Kẻ tới trả thù đã huỷ được thân xác này, coi như xong nợ.
      for (const { design, hostile } of roads.rovers) if (design.kind === 'avenger' && design.peer && hostile) peers.forgive(design.peer.id);
      errand = undefined;
      combat.effects.push({ kind: 'blast', x: player.x, y: player.y });
      folio.close();
      for (const close of [alchemy, breaking, guide, stele, news, soundPanel]) close.toggle(false);
      hud.showNotice(`Thân xác đã bị huỷ, còn ${ESCAPE_SECONDS} giây! ${me.haven ? 'Nhấp theo mũi tên để tới linh địa, hoặc nhấp vào một tu sĩ qua đường để đoạt xá' : 'Quanh đây không có linh địa, chỉ còn cách nhấp vào một tu sĩ qua đường để đoạt xá'}`);
      save(true);
    },
    'soul-resisted': () => hud.showNotice(`${me.prey?.name} mạnh hơn bạn và đang chống cự! Bấm đúng lúc vạch vào vùng vàng`),
    'soul-slipped': () => hud.showNotice(`Trượt, mất ${SEIZE_SLIP} giây`),
    possessed() {
      following = true;
      hud.hideNotice();
      const sprite = heroSprite(me.look, me.robe);
      self.wear(sprite);
      combatView.hero = sprite;
      panel.drawPortrait(me);
      combat.effects.push({ kind: 'ascend', x: player.x, y: player.y });
      explore();
      hud.showAscension(`Hồn phách kẻ kia đã tan, thân xác này nay là của ${me.name}. Tu vi giờ là ${me.stage.name}${me.stage.level < SOUL_LEVEL ? `, còn sống được ${Math.floor(me.lifespan - me.age)} năm nữa nếu không kết anh lại` : ''}. Đời này chỉ đoạt xá được một lần: từ nay thân xác bị huỷ là chết hẳn, nguyên anh không thoát ra được nữa.${me.sin >= HUNTED_FROM ? ' Sát nghiệp đã nặng, sẽ có người truy sát.' : ''}`, 'Đoạt xá thành công');
      save(true);
    },
    reborn() {
      following = true;
      combat.effects.push({ kind: 'ascend', x: player.x, y: player.y });
      hud.showAscension(`Nguyên anh mượn linh khí nơi đây dựng lại thân xác, hao tổn ${REBIRTH_YEARS} năm tuổi thọ. Tu vi lùi về ${me.stage.name}, chỉ còn sống được ${Math.floor(me.lifespan - me.age)} năm nữa nếu không kết anh lại.`, 'Thoát xác thành công');
      save(true);
    },
    'pet-grown'() {
      if (!me.pet) return;
      const at = combat.pets.companion ?? player;
      combat.effects.push({ kind: 'ascend', x: at.x, y: at.y });
      hud.showNotice(`${petDesign(me.pet.kind).name} đã lớn thành ${PET_STAGES[me.pet.level - 1]}`);
      save();
    },
    'natal-grown'() {
      if (!me.natal) return;
      combat.effects.push({ kind: 'ascend', x: player.x, y: player.y });
      hud.showNotice(`${itemById(me.natal.id).name} bản mệnh đã lên cấp ${natalLevel(me.natal)}`);
      save(true);
    },
    'forge-spoiled': () => hud.showNotice(`Bỏ dở giữa chừng, nguyên liệu hỏng hết, chỉ còn lại ${me.natal ? 'phôi và bản mệnh cũ' : 'phôi'}`),
    'break-failed'() {
      hud.showNotice(`Đột phá thất bại, tu vi lùi về ${me.stage.name.replace(/ \(.*/, '')}. ${me.failures <= 3 ? 'Nhưng bạn đã hiểu ra đôi điều, lần sau cơ hội +10%' : 'Hãy dưỡng thương rồi thử lại'}`);
      save(true);
    },
    'tonic-ended': () => hud.showNotice('Đan dược đã hết tác dụng'),
    aging: () => hud.showNotice(`Thọ nguyên chỉ còn ${Math.ceil(me.lifespan - me.age)} năm. ${me.stage.level >= SOUL_LEVEL ? 'Diên Thọ Đan' : me.stage.level >= CORE_LEVEL ? 'Kết Nguyên Anh hoặc Diên Thọ Đan' : me.stage.level >= FOUNDATION_LEVEL ? 'Kết Kim Đan hoặc Diên Thọ Đan' : 'Đột phá Trúc Cơ hoặc Diên Thọ Đan'} mới giúp sống thêm được`),
    'brew-spoiled': () => hud.showNotice('Bỏ dở giữa chừng, mẻ đan hỏng mất'),
    'flight-drained': () => hud.showNotice('Linh lực đã cạn, đang tìm chỗ đáp'),
    'mana-drained': () => hud.showNotice('Linh lực đã cạn, không giấu được khí tức nữa'),
    died() {
      const yard = { home, canStand: land.canStand, biomeAt: land.biomeAt, havens: map.havens, dens: homes.map((h) => h.at), isPaved: (x: number, y: number) => map.isPaved(x, y), roads: map.roads, navigator };
      heirlooms.write(JSON.stringify(gather(tombs, [bury(me, combat.lastFoe, graveSite(player, yard, tombs))])));
      const left = hub.bequest();
      if (left) estate.write(left);
      slot.clear();
      void cloud.clear();
      stele.toggle(false);
      book.close();
      folio.close();
      will.close();
      fortune.close();
      const end = `${me.name} dừng bước ở ${me.stage.name}, hưởng thọ ${Math.floor(me.age)} tuổi, để lại một ngôi mộ chờ đời sau tìm tới.${sects.own ? ` ${sects.own.name} vẫn còn đó, nhân vật sau tìm về được.` : ''}`;
      if (me.age >= me.lifespan) hud.showDeath('Toạ hoá', end);
      else if (me.possessed && me.stage.level >= SOUL_LEVEL) hud.showDeath('Hồn phi phách tán', `${combat.lastFoe ?? 'Yêu thú'} đã hạ gục bạn. Đã đoạt xá một lần, nguyên anh gắn chặt với thân xác này nên không thoát ra được nữa. ${end}`);
      else if (me.stage.level >= SOUL_LEVEL) hud.showDeath('Hồn phi phách tán', `${combat.lastFoe ?? 'Yêu thú'} đã huỷ thân xác, nguyên anh không kịp tìm được chỗ nương thân. ${end}`);
      else hud.showDeath('Bỏ mạng', `${combat.lastFoe ?? 'Yêu thú'} đã hạ gục bạn. ${end}`);
    },
  };

  app.renderer.on('resize', () => {
    camera.resize(app.screen.width, app.screen.height);
    refresh();
  });
  // Thanh kỹ năng cao thấp tuỳ màn hình; tên địa danh phải nằm trên nó.
  new ResizeObserver(([bar]) => {
    const height = Math.ceil(bar.target.getBoundingClientRect().height);
    mapView.bottomInset = height + 10;
    document.documentElement.style.setProperty('--bar', `${height}px`);
    refresh();
  }).observe(element('#skills'));
  camera.resize(app.screen.width, app.screen.height);
  camera.centerOn(eye.x, eye.y, comfortableZoom(sense.range));
  explore();
  let sinceSave = 0;
  const ear = new Ear();
  const mood = new Mood();
  /** Đang chạy bù quãng người chơi không nhìn màn hình: im lặng. */
  let away = false;
  /** Nghe xem bước vừa rồi có gì cần kêu. Gọi trước khi phần vẽ dọn `effects` đi. */
  const listen = (seconds: number) => {
    const scene = { effects: combat.effects, targets: combat.targets, leaping: player.lift > 0 || player.dashing, flying: me.flying, waving: sense.spreading, gauge: me.trial ?? me.seal ?? me.brew ?? me.forge ?? me.resistance, bolts: ascent.bolts + rite.bolts };
    for (const cue of ear.listen(scene)) {
      const dx = (cue.x ?? eye.x) - eye.x, dy = (cue.y ?? eye.y) - eye.y;
      // Nhìn không tới thì cũng không nghe thấy, kẻo tiếng động làm lộ thứ còn trong bóng tối.
      const clear = sense.clarityAt(dx, dy);
      sounds.play({ ...cue, gain: (cue.gain ?? 1) * clear * (1 - 0.6 * Math.min(1, Math.hypot(dx, dy) / sense.span)) }, Math.max(-0.7, Math.min(0.7, dx / sense.span)));
    }
    const { tunes } = mood;
    mood.update(seconds, realm.trip ? 'stream' : placeOf(eye.x, eye.y, (x, y) => map.biomeAt(x, y), mapView.sky.lamps > 0.5), me.meditating && !me.dead);
    sounds.setPlace(mood.place);
    if (mood.tunes > tunes) sounds.startTune();
    if (!me.meditating) sounds.stopTune();
  };
  /** Luật chơi trôi đi một bước, không vẽ gì. */
  const advance = (seconds: number) => {
    const walking = me.eye.destination !== undefined || player.dashing;
    const { visionChanged, events } = me.update(seconds);
    if (!me.dead || me.fleeing) meetBeasts();
    livePeers();
    meetRovers(seconds);
    garden.update(eye, me.ageDays, sense.span);
    companions.sync([...(combat.pets.companion ? [combat.pets.companion] : []), ...(canSee(tamer) ? cubs : [])]);
    growCrops();
    plants.sync([...garden.herbs, ...crops]);
    if (!dialogue.open && !choice.open) speaker = undefined;
    townsfolk.update(seconds, eye, speaker ?? (errand instanceof Character ? errand : undefined), sense.span);
    crowd.sync(townsfolk.near);
    crowdNames.sync(townsfolk.near);
    const [aimX, aimY] = combat.shining && steered && pointer ? camera.toWorld(...pointer) : [];
    combat.aim = aimX === undefined || aimY === undefined ? undefined : { x: aimX, y: aimY };
    scan.update(seconds, me, combat.targets, garden.herbs, lairs());
    combat.update(seconds);
    hearAuction(seconds);
    const pet = combat.pets.companion;
    const animating = (pet && (pet.moving || pet.lunging || pet.threat > 0 || pet.kind === 'eagle')) || scan.marks.size > 0 || townsfolk.near.some((f) => f.moving && canSee(f.who)) || ascent.busy || rite.busy || vigil !== undefined || escort !== undefined || hub.engaged || arena.running || realm.trip !== undefined || (realm.gate !== undefined && canSee(realm.gate)) || me.trial !== undefined || me.seal !== undefined || me.pondering !== undefined || combat.lock.target !== undefined || me.spirit !== undefined || combatView.busy || relics.busy || wrath > 0 || beasts().some(canSee) || dens.targets.some(canSee) || roads.rovers.some((r) => r.moving && canSee(r)) || me.feigning || combat.effects.length > 0 || player.swinging > 0 || player.lift > 0 || player.altitude > 0;
    if (!away) listen(seconds);
    combatView.tick(seconds);
    relics.tick(seconds);
    runErrand();
    for (const event of events) {
      report[event]();
      const cue = EVENTS[event];
      if (cue && !away) sounds.play(cue);
    }
    if (me.dead) ascent.cancel();
    ascent.tick(seconds, me.trial);
    keepVigil(seconds);
    keepBounties(seconds);
    keepRealm(seconds);
    hub.update(seconds);
    arena.update(seconds);
    rite.tick(seconds, vigil?.going ? vigil : undefined);
    sinceReveal += seconds;
    // Sóng đang lan thì khung hình nào vùng nhìn cũng đổi, mở sương thưa hơn cho nhẹ.
    if ((visionChanged && (!sense.waving || sinceReveal >= WAVE_SECONDS)) || (walking && me.eye.travelled - revealedAt >= REVEAL_STEP)) explore();
    return { walking, visionChanged, animating };
  };
  const autosave = (seconds: number) => {
    sinceSave += seconds;
    if (sinceSave < SAVE_SECONDS) return;
    sinceSave = 0;
    save();
  };
  /** Mấy giây từ lần vẽ gần nhất. */
  let sinceDraw = 0;
  /** Lần cuối luật chơi chạy, để lúc vắng mặt không tính trùng quãng nào. */
  let ranAt = performance.now();
  /** Tuổi và đồng hồ lúc trình duyệt thôi vẽ; chỉ có khi lúc đó đang ngồi thiền. */
  let left: { ageDays: number; at: number } | undefined;
  const hunted = () => [...beasts(), ...dens.targets, ...roads.rovers].some((b) => b.alarm);
  // Không hỏi document.hidden: có nơi cửa sổ bị che, trình duyệt thôi vẽ mà vẫn báo là đang hiện.
  const catchUp = () => {
    const now = performance.now();
    if (now - ranAt < STALL_MS) return;
    if (me.meditating) left ??= { ageDays: me.ageDays, at: ranAt };
    away = true;
    const spent = sitAway(me, (now - ranAt) / 1000, hunted, advance);
    away = false;
    ranAt = now;
    if (spent) autosave(spent);
  };
  setInterval(catchUp, 1000);
  const welcomeBack = ({ ageDays, at }: { ageDays: number; at: number }) => {
    if (me.dead || performance.now() - at < 5000) return;
    const sat = `Lúc bạn vắng mặt, nhân vật đã ngồi thiền ${((me.ageDays - ageDays) / 365).toLocaleString('vi', { maximumFractionDigits: 1 })} năm`;
    if (canSitAway(me, hunted())) hud.showNotice(sat);
    else hud.showNotice(`${sat}, rồi dừng lại vì ${hunted() ? 'có kẻ phát hiện ra bạn' : me.gate ? 'đã chạm bình cảnh' : me.peaked ? 'tu vi đã viên mãn' : me.lifespan - me.age <= 10 ? 'thọ nguyên sắp cạn' : 'bị ngắt giữa chừng'}`);
  };
  /** Lúc đột phá thì khung nhìn đẩy nhân vật lên chừng này pixel màn hình, để bảng không che mất thiên kiếp. */
  let raised = 0;
  const raise = (seconds: number) => {
    const middle = app.screen.height / 2;
    const wanted = me.trial ? Math.max(0, Math.min(middle - 90, middle + 80 - breaking.top)) : 0;
    raised += (wanted - raised) * Math.min(1, seconds * 5);
    if (Math.abs(wanted - raised) < 0.5) raised = wanted;
  };
  const stillness = matchMedia('(prefers-reduced-motion: reduce)');
  mapView.addActor(new OmenView(() => (vigil?.going ? altar : undefined), () => stillness.matches));
  mapView.addActor(new OmenView(() => (realm.trip ? realm.target : pointing ? realm.gate : undefined), () => stillness.matches, REALM_COLOR, 'arch'));
  // Việc đã nhận không có hạn, nên lúc ngồi thiền thì mũi tên ẩn đi cho đỡ vướng.
  mapView.addActor(new OmenView(() => (me.meditating ? undefined : bountyTarget()), () => stillness.matches, BOUNTY_COLOR, 'scroll'));
  mapView.addActor(new OmenView(() => (me.dead ? undefined : hub.mark), () => stillness.matches, SECT_COLOR, 'banner'));
  mapView.addActor(new OmenView(() => arena.mark, () => stillness.matches, TOURNEY_COLOR, 'banner'));
  app.ticker.add((ticker) => {
    fog.drift(ticker.elapsedMS / 1000);
    // Chuyển tab rồi quay lại không làm nhân vật nhảy một quãng dài.
    const seconds = Math.min(ticker.elapsedMS / 1000, LONGEST_STEP);
    const furious = dens.fighting?.enraged ? dens.fighting : undefined;
    if (furious) wrathTint = furious.gloom;
    wrath = Math.max(0, Math.min(1, wrath + (furious ? seconds : -seconds) / 1.5));
    mapView.gloom.amount = stillness.matches ? 0 : Math.max(ascent.gloom, wrath, relics.gloom, canSee(altar) ? rite.gloom : 0);
    mapView.gloom.tint = ascent.gloom ? ascent.shadow : rite.gloom > Math.max(relics.gloom, wrath) ? rite.shadow : relics.gloom > wrath ? relics.shadow : wrathTint;
    mapView.breathe(seconds, me.meditating);
    catchUp();
    ranAt = performance.now();
    if (left) {
      welcomeBack(left);
      left = undefined;
      refresh();
    }
    const { walking, visionChanged, animating } = advance(seconds);
    panel.update(me, hub.standing, arena.title);
    hub.draw(arena.reminder, arena.bar);
    circle.update(peers, hearsay);
    bag.update(me);
    kit.update(me);
    stable.update();
    folio.update();
    alchemy.update(me);
    breaking.update(me);
    const keeper = stall.merchant && standOf(stall.merchant);
    if (keeper && (me.dead || Math.hypot(keeper.x - player.x, keeper.y - player.y) > TRADE_REACH)) stall.close();
    stall.update(me);
    will.update(TRADE_REACH);
    fortune.update(FORTUNE_LEAVE);
    choice.update();
    postings.update(peers.clock, boards.some(({ id, board }) => id === postings.site && Math.hypot(board.x - player.x, board.y - player.y) < TRADE_REACH), escort?.going ? escort : undefined);
    if (hammer.open && (me.dead || Math.hypot(crier.x - player.x, crier.y - player.y) > TRADE_REACH)) hammer.close();
    hammer.update(me);
    dev?.update();
    autosave(seconds);
    skills.update(me, combat);
    toll.update(me, mugger(), escort?.robber !== undefined && escort.robber === mugger());
    gift.update(me, needy(), sparer());
    struggle.update(me);
    stele.update(me);
    hud.showBoss(me.dead ? undefined : dens.fighting);
    hud.offerFollow(!following);
    raise(seconds);
    sinceDraw += seconds;
    // Chỉ có phụ bảo lượn quanh người thì vẽ thưa thôi cho nhẹ máy.
    const drifting = combat.side.shown.length > 0 && !stillness.matches && sinceDraw >= DRIFT_SECONDS;
    if (!dirty && raised === 0 && !walking && !visionChanged && !me.meditating && !animating && !drifting) return;
    sinceDraw = 0;
    if (following) camera.centerOn(eye.x, eye.y + raised / camera.zoom);
    dirty = false;
    if (ascent.busy) ascent.draw(stillness.matches);
    if (rite.busy && canSee(altar)) rite.draw(stillness.matches);
    if (relics.busy) relics.draw(stillness.matches);
    mapView.update();
    minimap.update();
  });
  if (opening) hud.showNotice(opening);
  else if (isLayoutNew() && loaded && me.technique && matchMedia('(hover: hover)').matches) hud.showNotice('Uy áp đã bỏ, phím A không dùng nữa. Phím T uống nhanh Hồi Linh Đan, thuấn di ở phím D, phím L mở túi đồ');
  else if (saveBroken) hud.showNotice('Không đọc được bản lưu cũ, bắt đầu lại từ đầu');
  else if (deserted) hud.showNotice(`Trận đại chiến lần trước bỏ dở, ${sects.nameOf(deserted.sect)} đã thua. Coi như bạn rút lui giữa trận`);
  else if (tourney.lapsed) hud.showNotice(`Bạn bỏ dở đại hội giữa chừng nên bị xử thua${tourney.lapsed.stones ? `, vẫn được lĩnh ${tourney.lapsed.stones} linh thạch của á quân` : ''}`);
  else if (bounties.lapsed) hud.showNotice('Chuyến hộ tống lần trước bỏ dở giữa đường, thương nhân đã tự đi tiếp');
  else if (loaded && me.unread) hud.showNotice('Cuốn sách của tiên nhân vừa hiện thêm chữ. Ấn C rồi bấm thẻ Kỹ năng công pháp để đọc');
  else if (loaded && me.technique) hud.showNotice(`Chào mừng trở lại, ${me.name}`);
  else hud.showNotice(`Ông lão trong làng có chuyện muốn nói với bạn${tombs.some((t) => !t.taken) ? ', có cả chuyện một ngôi mộ mới' : ''}`);
  hud.showBiome('Nhấp để đi, kéo để xem, cuộn để zoom');
  // Lưu ngay để tải lại trang không phải tạo nhân vật lần nữa.
  if ((born || buried.length || estate.read() !== null) && save(true)) {
    heirlooms.clear();
    estate.clear();
  }

  // Chỉ có ở bản dev: nút Dev trong bảng nhân vật, và biến game cho skill playtest đọc trạng thái.
  if (import.meta.env.DEV) {
    dev = new DevPanel(me, (stage) => {
      me.setStage(stage);
      explore();
      following = true;
      camera.centerOn(player.x, player.y, comfortableZoom(sense.range));
      refresh();
    });
    Object.assign(window, { game: { app, sounds, mood, ascent, rite, get vigil() { return vigil; }, realm, camera, map, mapView, chunks, exploration, player, sense, me, combat, dummy, elder, wilds, dens, roads, peers, garden, market, auction, bazaar, townsfolk, tombs, places, keepers, bounties, boards, stations, fixtures, sects, hub, tourney, arena, stage, get bout() { return bout; }, get escort() { return escort; } } });
  }
}

start().catch((error: unknown) => {
  console.error(error);
  element('#biome').classList.add('failed');
  element('#biome').textContent = `Không mở được bản đồ: ${error instanceof Error ? error.message : String(error)}`;
});
