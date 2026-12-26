import { Application } from 'pixi.js';
import { attachFocusControls } from './input/focusControls.ts';
import { attachControls } from './input/controls.ts';
import { attachHold } from './input/holdControls.ts';
import { attachHotkeys } from './input/hotkeys.ts';
import { Camera } from './render/camera.ts';
import { ELDER_SPRITE, SWORDSMAN } from './render/characterSprites.ts';
import { CharacterView } from './render/characterView.ts';
import { Herd } from './render/beastView.ts';
import { CombatView } from './render/combatView.ts';
import { ChunkLayer } from './render/chunkLayer.ts';
import { comfortableZoom, FocusView } from './render/focusView.ts';
import { Fog } from './render/fog.ts';
import { loadOverview, MapView } from './render/mapView.ts';
import { Character } from './sim/character.ts';
import { Combat, type ArtFailure, type ArtSlot, type Target } from './sim/combat.ts';
import { POOR_ROOT, stageById, STAGES } from './sim/cultivation.ts';
import { Cultivator, type RefineFailure, type CultivatorEvent } from './sim/cultivator.ts';
import { Exploration } from './sim/exploration.ts';
import { Navigator } from './sim/navigator.ts';
import { applySave, readSave, writeSave } from './sim/saveGame.ts';
import { lockReason, type SkillId } from './sim/skills.ts';
import { SpiritSense } from './sim/spiritSense.ts';
import { TrainingDummy } from './sim/trainingDummy.ts';
import { itemById, type ItemId } from './sim/items.ts';
import { rollLoot, type SpeciesId } from './sim/species.ts';
import { Wilds } from './sim/wilds.ts';
import { BOOK_STORY, DUMMY, ELDER, elderAdvice } from './sim/village.ts';
import { SaveSlot } from './storage/saveSlot.ts';
import { CharacterPanel, describeQi } from './ui/characterPanel.ts';
import { BagList } from './ui/bagList.ts';
import { Dialogue } from './ui/dialogue.ts';
import { Guide } from './ui/guide.ts';
import { element, Hud } from './ui/hud.ts';
import { Minimap } from './ui/minimap.ts';
import { SkillBar } from './ui/skillBar.ts';
import { TechniqueBook } from './ui/techniqueBook.ts';
import { loadMapFiles, WorldMap, type Site } from './world/map.ts';

const START_SITE = 'lang-thanh-thach';
const START_STAGE = 'pham-nhan';
const HERO = {
  name: 'Vô Danh',
  origin: 'Con nhà nông ở Làng Thanh Thạch',
  age: 16,
  root: POOR_ROOT,
  stats: { bone: 8, wit: 11, soul: 12, agility: 10 },
};
/** Dừng cách chỗ nhấp xa hơn số pixel bản đồ này thì báo là không tới được. */
const NEAR_ENOUGH = 60;
/** Nhấp cách tâm địa danh chừng này pixel bản đồ thì mở thẻ mô tả. */
const SITE_REACH = 40;
/** Đi được chừng này pixel thì mở thêm sương. */
const REVEAL_STEP = 12;
/** Đứng cách người khác chừng này pixel thì nói chuyện được. */
const TALK_REACH = 30;
/** Nhấp cách người hay cọc gỗ chừng này pixel bản đồ, hoặc màn hình, là trúng. */
const GRAB_WORLD = 12;
const GRAB_SCREEN = 20;
/** Độ rõ tối thiểu để coi là nhìn thấy. */
const VISIBLE = 0.3;
/** Đang tập trung thì viền gợn sóng, cứ chừng này giây mở sương lại một lần. */
const WAVE_SECONDS = 0.1;
/** Tự lưu sau mỗi chừng này giây. */
const SAVE_SECONDS = 5;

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
  const navigator = new Navigator(map.width, map.height, (x, y, size) => map.areaCost(x, y, size));
  // Tâm làng là sân trống.
  const player = new Character(home, navigator, (x, y) => map.moveCostAt(x, y));
  const sense = new SpiritSense(stageById(START_STAGE));
  const slot = new SaveSlot();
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
  const identity = loaded ? { ...loaded, age: 0 } : HERO;
  const me = new Cultivator(identity, stageById(START_STAGE), player, sense, (x, y) => map.biomeAt(x, y));
  if (loaded) applySave(loaded, me, exploration, (x, y) => map.moveCostAt(x, y) > 0);
  const fog = new Fog(exploration, sense, player);
  const mapView = new MapView(app, map, overview, chunks, fog, camera, (site) => known.has(site));
  const canSee = (p: { x: number; y: number }) => sense.clarityAt(p.x - player.x, p.y - player.y) > VISIBLE;
  mapView.isScanned = (at) => sense.focusing && at !== player && canSee(at);
  const isCovered = (x: number, y: number, footY: number) => chunks.isCovered(x, y, footY);
  const elder = new Character({ x: home.x + ELDER.dx, y: home.y + ELDER.dy }, navigator, () => 1);
  const dummy = new TrainingDummy({ x: home.x + DUMMY.dx, y: home.y + DUMMY.dy });
  const wilds = new Wilds(
    { biomeAt: (x, y) => map.biomeAt(x, y), canStand: (x, y) => map.moveCostAt(x, y) > 0, havens: sites.filter((s) => s.type !== 'ruin') },
    loaded?.slain,
  );
  const combat = new Combat(me, () => [dummy, ...wilds.beasts]);
  const herd = new Herd(wilds, mapView, isCovered);
  const combatView = new CombatView(combat, dummy, player, canSee);
  mapView.addActor(new CharacterView(player, isCovered, SWORDSMAN, () => 'player'));
  mapView.addActor(new CharacterView(elder, isCovered, ELDER_SPRITE, () => (!me.technique && canSee(elder) ? 'talk' : undefined)));
  mapView.addActor(combatView);
  /** Khung nhìn có đang bám theo nhân vật không. Tự kéo bản đồ thì thôi bám. */
  let following = true;

  const minimap = new Minimap(
    element<HTMLCanvasElement>('#minimap'),
    overview.source.resource,
    fog.canvas,
    camera,
    player,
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
      camera.centerOn(player.x, player.y, Math.max(camera.zoom, comfortableZoom(sense.range)));
      refresh();
    },
  });

  let revealedAt = 0;
  let sinceReveal = 0;
  /** Mở sương ở chỗ đang nhìn thấy và ghi nhận địa danh vừa thấy. */
  const explore = () => {
    const first = known.size === 0;
    revealedAt = player.travelled;
    sinceReveal = 0;
    exploration.reveal(player.x, player.y, sense);
    const found = sites.filter((s) => !known.has(s) && exploration.isExplored(s.x, s.y));
    if (!found.length) return;
    for (const s of found) known.add(s);
    if (!first) hud.showNotice(`Đã tìm ra ${found.map((s) => s.name).join(', ')}`);
  };

  /** Đang đi tới để nói chuyện với ông lão. */
  let visiting = false;
  /** Chỗ con trỏ đang chỉ trên màn hình. */
  let pointer: [number, number] | undefined;
  const isNear = (thing: { x: number; y: number }, x: number, y: number) =>
    canSee(thing) && Math.hypot(thing.x - x, thing.y - 8 - y) < Math.max(GRAB_WORLD, GRAB_SCREEN / camera.zoom);
  const thingAt = (x: number, y: number) => (isNear(elder, x, y) ? elder : combat.targets.find((t) => !t.down && isNear(t, x, y)));

  const book = new TechniqueBook((technique) => {
    if (!me.learn(technique)) return;
    if (!me.stage.level && me.meditate()) hud.showNotice(`Đã học ${technique.name}. Ngồi yên dẫn khí nhập thể…`);
    else hud.showNotice(`Đã học ${technique.name}`);
    save();
    refresh();
  });
  const dialogue = new Dialogue();
  const talk = () => {
    visiting = false;
    player.stop();
    player.facingLeft = elder.x < player.x;
    elder.facingLeft = !player.facingLeft;
    if (me.technique) dialogue.play(ELDER.name, ELDER_SPRITE, [elderAdvice(me)]);
    else dialogue.play(ELDER.name, ELDER_SPRITE, BOOK_STORY, () => book.show());
    refresh();
  };

  attachControls(view, camera, {
    onChange: refresh,
    onPan() {
      following = false;
    },
    onTap(x, y) {
      if (me.dead) return;
      const [wx, wy] = camera.toWorld(x, y);
      const thing = thingAt(wx, wy);
      visiting = thing === elder;
      dialogue.close();
      if (thing) {
        select(undefined);
        // Dừng ngay bên cạnh, mặt quay về phía đó.
        me.walkTo({ x: thing.x + (player.x < thing.x ? -18 : 18), y: thing.y + (thing === elder ? 4 : 0) });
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
    onHover(x, y) {
      const [wx, wy] = camera.toWorld(x, y);
      pointer = [x, y];
      const thing = thingAt(wx, wy);
      view.style.cursor = thing ? 'pointer' : '';
      if (thing) return hud.showBiome(thing === elder ? ELDER.name : (thing as Target).name);
      const biome = map.biomeAt(wx, wy);
      hud.showBiome(!biome ? 'Ngoài thế giới' : exploration.isExplored(wx, wy) ? biome.name : 'Chưa khám phá');
    },
  });

  const save = () => {
    if (me.dead) return;
    const problem = slot.write(writeSave(me, exploration, wilds.remembered(me.ageDays)));
    if (problem === 'other-tab') hud.showNotice('Game đang mở ở một tab khác, tab này thôi lưu');
    if (problem === 'unavailable') hud.showNotice('Trình duyệt không cho lưu, tiến trình sẽ mất khi đóng trang');
  };
  // Trên điện thoại, chuyển ứng dụng có khi là lần cuối trang còn chạy.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) save();
  });
  window.addEventListener('pagehide', save);

  const panel = new CharacterPanel(me, {
    onRename: save,
    onRestart() {
      slot.clear();
      location.reload();
    },
  });
  const focusView = new FocusView();
  const artFailures: Record<ArtFailure, string> = {
    locked: 'Kỹ năng này chưa mở',
    cooldown: 'Kỹ năng chưa hồi xong',
    mana: 'Không đủ linh lực',
    'full-health': 'Khí huyết đang đầy',
    'no-room': 'Bị chặn, không lướt được',
    'no-target': 'Không có yêu thú nào ở gần',
    'not-hidden': 'Phải đang liễm tức mới dùng được',
  };
  const refineFailures: Record<RefineFailure, string> = {
    none: 'Không có yêu đan này',
    'no-technique': 'Chưa có công pháp, không biết cách luyện hoá',
    mortal: 'Phải vào Luyện Khí mới luyện hoá được yêu đan',
    peak: 'Tu vi đã đầy, phải đột phá mới tiến thêm được',
    weak: 'Đang bị thương, luyện hoá lúc này rất nguy hiểm',
  };
  const bag = new BagList((id: ItemId) => {
    const failure = me.refine(id);
    hud.showNotice(failure ? refineFailures[failure] : `Đã luyện hoá ${itemById(id).name}, tu vi +${itemById(id).cultivation}`);
    save();
    refresh();
  });
  /** Những loài đã báo mẹo trong lần chơi này. */
  const met = new Set<SpeciesId>();
  const meetBeasts = () => {
    for (const beast of wilds.update(player, me.ageDays)) {
      const loot = rollLoot(beast.species, Math.random);
      loot.forEach((id, i) => {
        me.take(id);
        combat.effects.push({ kind: 'note', x: beast.x, y: beast.y - i * 8, text: `+1 ${itemById(id).name}` });
      });
      save();
    }
    herd.sync();
    for (const { alarm, species } of wilds.beasts) {
      if (!alarm || met.has(species.id)) continue;
      met.add(species.id);
      hud.showNotice(`${species.name} đã phát hiện ra bạn! ${species.tip}`);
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
    if (me.dead || isLocked(id)) return;
    if (id === 'jump') {
      me.jump();
      return refresh();
    }
    visiting = false;
    if (id === 'attack') {
      combat.attack();
    } else if (id === 'meditate') {
      if (me.meditating) me.stopMeditating();
      else if (me.meditate()) hud.showNotice(me.stage.level ? `Bắt đầu thiền định, linh khí ở đây ${describeQi(me.qi)}` : 'Ngồi yên dẫn khí nhập thể…');
      else if (me.meditationBlock === 'peak') hud.showNotice('Tu vi đã đầy, phải đột phá mới tiến thêm được');
      else hud.showNotice('Không ngồi thiền ở đây được');
    } else if (id === 'hide') {
      if (!me.setHiding(!me.hiding)) hud.showNotice('Không đủ linh lực');
    } else {
      const [x, y] = byKey && pointer ? camera.toWorld(...pointer) : [];
      const failure = combat.useArt(id as ArtSlot, x === undefined || y === undefined ? undefined : { x, y });
      if (failure) hud.showNotice(artFailures[failure]);
    }
    refresh();
  };
  const skills = new SkillBar((id) => useSkill(id));
  const guide = new Guide();
  attachHotkeys({
    Digit1: () => useSkill('meditate'),
    Digit2: () => useSkill('hide'),
    Space: () => useSkill('jump'),
    Digit3: () => useSkill('art1', true),
    Digit4: () => useSkill('art2', true),
    Digit5: () => useSkill('art3', true),
    KeyQ: () => useSkill('attack'),
    KeyC: () => panel.toggle(),
    Escape() {
      panel.toggle(false);
      guide.toggle(false);
      dialogue.close();
      book.close();
    },
  });
  attachHold(
    skills.button('guard'),
    'KeyW',
    () => {
      me.setGuard(true);
      visiting = false;
      refresh();
    },
    () => {
      me.setGuard(false);
      refresh();
    },
  );
  attachFocusControls(view, skills.button('focus'), {
    onFocus(angle) {
      if (me.dead || isLocked('focus')) return;
      visiting = false;
      if (!me.focus(angle ?? (player.facingLeft ? Math.PI : 0))) {
        hud.showNotice('Thần thức đã cạn, chờ hồi lại');
        return;
      }
      following = true;
      refresh();
    },
    onAim: (angle) => sense.aimAt(angle),
    onRelease: () => sense.release(),
  });
  const report: Record<CultivatorEvent, () => void> = {
    advanced: () => hud.showNotice(me.stage.level === 1 ? 'Dẫn khí thành công! Đã vào Luyện Khí, mở Thiền định, Liễm tức và kỹ năng công pháp' : `Tu vi tăng tiến: ${me.stage.name}`),
    peak: () => hud.showNotice('Luyện Khí đại viên mãn! Muốn lên Trúc Cơ phải đột phá, bản này chưa có'),
    'sense-drained': () => hud.showNotice('Thần thức đã cạn'),
    'mana-drained': () => hud.showNotice('Linh lực đã cạn, không giấu được khí tức nữa'),
    died() {
      slot.clear();
      const end = `${me.name} dừng bước ở ${me.stage.name}, hưởng thọ ${Math.floor(me.age)} tuổi.`;
      if (me.age >= me.lifespan) hud.showDeath('Toạ hoá', end);
      else hud.showDeath('Bỏ mạng', `${combat.lastFoe ?? 'Yêu thú'} đã hạ gục bạn. ${end}`);
    },
  };

  app.renderer.on('resize', () => {
    camera.resize(app.screen.width, app.screen.height);
    refresh();
  });
  camera.resize(app.screen.width, app.screen.height);
  camera.centerOn(player.x, player.y, comfortableZoom(sense.range));
  explore();
  let sinceSave = 0;
  app.ticker.add((ticker) => {
    fog.drift(ticker.elapsedMS / 1000);
    const walking = player.destination !== undefined || player.dashing;
    // Chuyển tab rồi quay lại không làm nhân vật nhảy một quãng dài.
    const seconds = Math.min(ticker.elapsedMS, 250) / 1000;
    const { visionChanged, events } = me.update(seconds);
    if (!me.dead) meetBeasts();
    combat.update(seconds);
    const animating = combatView.busy || wilds.beasts.some(canSee) || me.feigning || combat.effects.length > 0 || player.swinging > 0 || player.lift > 0;
    combatView.tick(seconds);
    if (visiting && Math.hypot(elder.x - player.x, elder.y - player.y) < TALK_REACH) talk();
    for (const event of events) report[event]();
    sinceReveal += seconds;
    const waved = sense.focusing && sinceReveal >= WAVE_SECONDS;
    if (visionChanged || waved || (walking && player.travelled - revealedAt >= REVEAL_STEP)) explore();
    panel.update(me);
    bag.update(me);
    sinceSave += seconds;
    if (sinceSave >= SAVE_SECONDS) {
      sinceSave = 0;
      save();
    }
    skills.update(me, combat);
    hud.offerFollow(!following);
    const leading = focusView.update(camera, sense, player);
    if (!dirty && !walking && !leading && !visionChanged && !me.meditating && !animating) return;
    if (following && !leading) camera.centerOn(player.x, player.y);
    dirty = false;
    mapView.update();
    minimap.update();
  });
  if (saveBroken) hud.showNotice('Không đọc được bản lưu cũ, bắt đầu lại từ đầu');
  else if (loaded && me.technique) hud.showNotice(`Chào mừng trở lại, ${me.name}`);
  else hud.showNotice('Ông lão trong làng có chuyện muốn nói với bạn');
  hud.showBiome('Nhấp để đi, kéo để xem, cuộn để zoom');

  // Chỉ có ở bản dev: ô đổi tu vi, và biến game cho skill playtest đọc trạng thái.
  if (import.meta.env.DEV) {
    panel.allowPicking(STAGES, (stage) => {
      me.setStage(stage);
      explore();
      following = true;
      camera.centerOn(player.x, player.y, comfortableZoom(sense.range));
      refresh();
    });
    Object.assign(window, { game: { app, camera, map, mapView, chunks, exploration, player, sense, me, combat, dummy, elder, wilds } });
  }
}

start().catch((error: unknown) => {
  console.error(error);
  element('#biome').classList.add('failed');
  element('#biome').textContent = `Không mở được bản đồ: ${error instanceof Error ? error.message : String(error)}`;
});
