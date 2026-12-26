import { Application } from 'pixi.js';
import { attachFocusControls } from './input/focusControls.ts';
import { attachControls } from './input/controls.ts';
import { attachHotkeys } from './input/hotkeys.ts';
import { Camera } from './render/camera.ts';
import { SWORDSMAN } from './render/characterSprites.ts';
import { CharacterView } from './render/characterView.ts';
import { ChunkLayer } from './render/chunkLayer.ts';
import { comfortableZoom, FocusView } from './render/focusView.ts';
import { Fog } from './render/fog.ts';
import { loadOverview, MapView } from './render/mapView.ts';
import { Character } from './sim/character.ts';
import { POOR_ROOT, stageById, STAGES } from './sim/cultivation.ts';
import { Cultivator, type CultivatorEvent } from './sim/cultivator.ts';
import { Exploration } from './sim/exploration.ts';
import { Navigator } from './sim/navigator.ts';
import { applySave, readSave, writeSave } from './sim/saveGame.ts';
import type { SkillId } from './sim/skills.ts';
import { SpiritSense } from './sim/spiritSense.ts';
import { SaveSlot } from './storage/saveSlot.ts';
import { CharacterPanel, describeQi } from './ui/characterPanel.ts';
import { Guide } from './ui/guide.ts';
import { element, Hud } from './ui/hud.ts';
import { Minimap } from './ui/minimap.ts';
import { SkillBar } from './ui/skillBar.ts';
import { loadMapFiles, WorldMap, type Site } from './world/map.ts';

const START_SITE = 'lang-thanh-thach';
const START_STAGE = 'luyen-khi-1';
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
  const me = new Cultivator(identity, stageById(START_STAGE), player, sense, (x, y) => map.biomeAt(x, y)?.qi ?? 0);
  if (loaded) applySave(loaded, me, exploration, (x, y) => map.moveCostAt(x, y) > 0);
  const fog = new Fog(exploration, sense, player);
  const mapView = new MapView(app, map, overview, chunks, fog, camera, (site) => known.has(site));
  mapView.addCharacter(new CharacterView(player, (x, y, footY) => chunks.isCovered(x, y, footY), SWORDSMAN));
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

  attachControls(view, camera, {
    onChange: refresh,
    onPan() {
      following = false;
    },
    onTap(x, y) {
      const reach = Math.max(16, SITE_REACH * camera.zoom);
      const distance = (s: Site) => {
        const [sx, sy] = camera.toScreen(s.x, s.y);
        return Math.hypot(sx - x, sy - y);
      };
      const nearest = [...known].sort((a, b) => distance(a) - distance(b))[0];
      select(nearest && distance(nearest) < reach ? nearest : undefined);

      const [wx, wy] = camera.toWorld(x, y);
      if (me.dead) return;
      const end = me.walkTo({ x: wx, y: wy });
      if (Math.hypot(end.x - wx, end.y - wy) > NEAR_ENOUGH) {
        hud.showNotice('Không đi bộ tới đó được, sẽ dừng ở chỗ gần nhất');
      } else {
        hud.hideNotice();
      }
    },
    onHover(x, y) {
      const [wx, wy] = camera.toWorld(x, y);
      const biome = map.biomeAt(wx, wy);
      hud.showBiome(!biome ? 'Ngoài thế giới' : exploration.isExplored(wx, wy) ? biome.name : 'Chưa khám phá');
    },
  });

  const save = () => {
    if (me.dead) return;
    const problem = slot.write(writeSave(me, exploration));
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
  const useSkill = (id: SkillId) => {
    if (me.dead) return;
    if (id === 'meditate') {
      if (me.meditating) me.stopMeditating();
      else if (me.meditate()) hud.showNotice(`Bắt đầu thiền định, linh khí ở đây ${describeQi(me.qi)}`);
      else if (me.meditationBlock === 'peak') hud.showNotice('Tu vi đã đầy, phải đột phá mới tiến thêm được');
      else hud.showNotice('Không ngồi thiền ở đây được');
    } else if (id === 'hide') {
      if (!me.setHiding(!me.hiding)) hud.showNotice(me.maxMana ? 'Không đủ linh lực' : 'Phàm nhân chưa có linh lực');
    }
    refresh();
  };
  const skills = new SkillBar(useSkill);
  const guide = new Guide();
  attachHotkeys({
    Digit1: () => useSkill('meditate'),
    Digit2: () => useSkill('hide'),
    KeyC: () => panel.toggle(),
    Escape() {
      panel.toggle(false);
      guide.toggle(false);
    },
  });
  attachFocusControls(view, skills.button('focus'), {
    onFocus(angle) {
      if (me.dead) return;
      if (!me.focus(angle ?? (player.facingLeft ? Math.PI : 0))) {
        hud.showNotice(sense.blocked === 'no-sense' ? 'Phàm nhân chưa có thần thức' : 'Thần thức đã cạn, chờ hồi lại');
        return;
      }
      following = true;
      refresh();
    },
    onAim: (angle) => sense.aimAt(angle),
    onRelease: () => sense.release(),
  });
  const report: Record<CultivatorEvent, () => void> = {
    advanced: () => hud.showNotice(`Tu vi tăng tiến: ${me.stage.name}`),
    peak: () => hud.showNotice('Luyện Khí đại viên mãn! Muốn lên Trúc Cơ phải đột phá, bản này chưa có'),
    'sense-drained': () => hud.showNotice('Thần thức đã cạn'),
    'mana-drained': () => hud.showNotice('Linh lực đã cạn, không giấu được khí tức nữa'),
    died() {
      slot.clear();
      hud.showDeath(`${me.name} dừng bước ở ${me.stage.name}, hưởng thọ ${Math.floor(me.age)} tuổi.`);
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
    const walking = player.destination !== undefined;
    // Chuyển tab rồi quay lại không làm nhân vật nhảy một quãng dài.
    const seconds = Math.min(ticker.elapsedMS, 250) / 1000;
    const { visionChanged, events } = me.update(seconds);
    for (const event of events) report[event]();
    sinceReveal += seconds;
    const waved = sense.focusing && sinceReveal >= WAVE_SECONDS;
    if (visionChanged || waved || (walking && player.travelled - revealedAt >= REVEAL_STEP)) explore();
    panel.update(me);
    sinceSave += seconds;
    if (sinceSave >= SAVE_SECONDS) {
      sinceSave = 0;
      save();
    }
    skills.update(me);
    hud.offerFollow(!following);
    const leading = focusView.update(camera, sense, player);
    if (!dirty && !walking && !leading && !visionChanged && !me.meditating) return;
    if (following && !leading) camera.centerOn(player.x, player.y);
    dirty = false;
    mapView.update();
    minimap.update();
  });
  if (saveBroken) hud.showNotice('Không đọc được bản lưu cũ, bắt đầu lại từ đầu');
  else if (loaded) hud.showNotice(`Chào mừng trở lại, ${me.name}`);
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
    Object.assign(window, { game: { app, camera, map, mapView, chunks, exploration, player, sense, me } });
  }
}

start().catch((error: unknown) => {
  console.error(error);
  element('#biome').classList.add('failed');
  element('#biome').textContent = `Không mở được bản đồ: ${error instanceof Error ? error.message : String(error)}`;
});
