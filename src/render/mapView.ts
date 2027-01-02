/** Vẽ bản đồ bằng PixiJS. Thứ tự lớp: ảnh toàn cảnh → mặt đất chi tiết → quầng đèn → nhân vật (tự che theo depth) → sương mù → tên địa danh. */
import { type Application, Assets, Container, Graphics, Sprite, Text, type Texture } from 'pixi.js';
import { DETAIL, type Site, type SiteType, type WorldMap } from '../world/map.ts';
import { extentOf, hasOwnLayout, siteLayout } from '../world/buildings.ts';
import type { Camera } from './camera.ts';
import type { ChunkLayer } from './chunkLayer.ts';
import type { Fog } from './fog.ts';
import { LampLight } from './lampLight.ts';
import { drawOutline, type Shape } from './outline.ts';
import { arrange, type Box, CHART_ZOOM, ICON_PIXEL, ICON_SIZE, SITE_ICONS, SITE_RANK } from './siteMarks.ts';
import { type Light, Sky } from './sky.ts';

/** Thứ chuyển động trên bản đồ. body nằm dưới sương, marks nằm trên màn hình. */
export interface ActorView {
  /** Đặt zIndex bằng toạ độ y của chân, để ai đứng dưới thì che người đứng trên. */
  readonly body: Container;
  readonly marks: Container;
  /** Hình đang hiện, để viền khi có dấu thần thức; bỏ trống nếu lúc này không thấy được. */
  readonly shape?: Shape;
  update(camera: Camera): void;
}

/** Từ mức zoom này ẩn tên vùng. */
const REGION_NAME_ZOOM = 0.1;
/** Khung bao địa danh quanh tâm: nửa bề rộng, phía trên, phía dưới. */
const FRAMES: Record<Exclude<SiteType, 'city'>, [number, number, number]> = {
  village: [238, 156, 156],
  sect: [208, 218, 172],
  ruin: [128, 132, 110],
  port: [136, 110, 180],
  cult: [248, 300, 284],
};
/** Địa danh có bố cục riêng thì khung theo khuôn viên. */
function ownFrame({ id, type, size }: Site): [number, number, number] {
  const { x, y, w, h } = extentOf(siteLayout(type, size, id));
  return [Math.max(-x, x + w), -y, y + h + 10];
}
const ownFrames = new Map<string, [number, number, number]>();
const frameOf = (site: Site) => {
  const { id, type, size } = site;
  if (hasOwnLayout(id)) {
    if (!ownFrames.has(id)) ownFrames.set(id, ownFrame(site));
    return ownFrames.get(id)!;
  }
  return type === 'city' ? [92 * size + 56, 76 * size + 90, 76 * size + 70] : FRAMES[type];
};

export function loadOverview(baseUrl: string): Promise<Texture> {
  // Phóng to thì giữ cạnh pixel sắc, thu nhỏ thì làm mượt để cây không nhấp nháy.
  return Assets.load<Texture>({
    src: `${baseUrl}overview.png`,
    data: {
      autoGenerateMipmaps: true,
      magFilter: 'nearest',
      minFilter: 'linear',
      mipmapFilter: 'linear',
    },
  });
}

/** Biểu tượng pixel của một loại địa danh, tâm ở (0, 0). */
function drawIcon(type: SiteType): Graphics {
  const { rows, colors } = SITE_ICONS[type];
  const icon = new Graphics();
  rows.forEach((row, j) => [...row].forEach((ch, i) => {
    if (ch in colors) icon.rect((i - row.length / 2) * ICON_PIXEL, (j - rows.length / 2) * ICON_PIXEL, ICON_PIXEL, ICON_PIXEL).fill(colors[ch]);
  }));
  return icon;
}

export const makeLabel = (text: string, fill: string) => {
  const label = new Text({
    text,
    resolution: window.devicePixelRatio * 1.5,
    style: {
      fontFamily: 'system-ui, sans-serif',
      fontSize: 18,
      fontWeight: '600',
      fill,
      stroke: { color: '#16283f', width: 4, join: 'round' },
    },
  });
  label.anchor.set(0.5);
  return label;
};

export class MapView {
  selected: Site | undefined;
  /** Phần đáy màn hình bị thanh kỹ năng che, tính bằng pixel màn hình. */
  bottomInset = 0;
  /** Màu dấu thần thức của một thứ; không có dấu thì undefined. */
  markOf: (thing: Shape['at']) => string | undefined = () => undefined;

  /** Trời tối lại vì thiên kiếp hay tâm ma: màu nhân thêm vào mặt đất, và phủ tới đâu (0 tới 1). */
  readonly gloom: { amount: number; tint: readonly [number, number, number] } = { amount: 0, tint: [1, 1, 1] };
  readonly sky = new Sky();
  private readonly backdrop: Sprite;
  private readonly lamps: LampLight;
  private readonly still = matchMedia('(prefers-reduced-motion: reduce)');
  /** Số giây nước đã chảy, cây đã lay. */
  private flowed = 0;
  private readonly app: Application;
  private readonly camera: Camera;
  private readonly world = new Container();
  private readonly overlay = new Container();
  private readonly chunks: ChunkLayer;
  private readonly fog: Fog;
  private readonly actors = new Container({ sortableChildren: true });
  /** Địa danh nào người chơi đã biết. */
  private readonly isKnown: (site: Site) => boolean;
  private readonly frame = new Graphics();
  private readonly outlines = new Graphics();
  private readonly regions: { x: number; y: number; label: Text }[];
  private readonly views: ActorView[] = [];
  /** Xếp theo độ quan trọng. */
  private readonly sites: { site: Site; label: Text; icon: Graphics }[];
  /** Chỗ nhấp được của từng địa danh lúc thu nhỏ, theo pixel màn hình. */
  private spots: { site: Site; box: Box }[] = [];

  constructor(app: Application, map: WorldMap, overview: Texture, chunks: ChunkLayer, fog: Fog, camera: Camera, isKnown: (site: Site) => boolean) {
    this.app = app;
    this.camera = camera;
    this.chunks = chunks;
    this.fog = fog;
    this.isKnown = isKnown;
    this.backdrop = new Sprite(overview);
    this.backdrop.scale.set(DETAIL);
    this.lamps = new LampLight(map.buildings);
    this.world.addChild(this.backdrop, chunks.container, this.lamps.container, this.actors, fog.mesh);

    this.regions = map.regions.map(({ name, x, y }) => ({ x, y, label: makeLabel(name, '#ffe9b0') }));
    this.sites = [...map.sites].sort((a, b) => SITE_RANK[a.type] - SITE_RANK[b.type]).map((site) => {
      const label = makeLabel(site.name, '#ffffff');
      label.scale.set(0.75);
      return { site, label, icon: drawIcon(site.type) };
    });
    this.overlay.addChild(
      ...this.regions.map((r) => r.label),
      ...this.sites.flatMap((s) => [s.icon, s.label]),
      this.frame,
      this.outlines,
    );
    app.stage.addChild(this.world, this.overlay);
  }

  /** Gọi mỗi khung hình, kể cả khi không ai đi đâu: trời đổi, nước chảy, cây lay. */
  breathe(seconds: number, sitting: boolean): void {
    const { sky, still } = this;
    if (!still.matches) this.flowed += seconds;
    sky.advance(seconds, sitting && !still.matches);
    const { amount, tint } = this.gloom;
    const ground = sky.light.map((v, i) => v * (1 - amount * (1 - tint[i]))) as Light;
    this.chunks.setAir(this.flowed, ground, sky.lamps);
    this.lamps.update(this.camera, this.chunks.container.visible ? sky.lamps : 0);
    this.backdrop.tint = ground;
    // Người và yêu thú chỉ tối đi một nửa, đêm vẫn phải thấy rõ mà đánh.
    this.actors.tint = sky.light.map((v) => (v + 1) / 2);
  }

  /** Địa danh vừa được đặt tên mới. */
  rename(site: Site): void {
    const entry = this.sites.find((s) => s.site === site);
    if (entry) entry.label.text = site.name;
  }

  addActor(view: ActorView): void {
    this.views.push(view);
    this.actors.addChild(view.body);
    this.overlay.addChild(view.marks);
  }

  removeActor(view: ActorView): void {
    this.views.splice(this.views.indexOf(view), 1);
    this.actors.removeChild(view.body);
    this.overlay.removeChild(view.marks);
  }

  /** Tên nằm dưới chân địa danh; đang đứng trong địa danh mà chỗ đó ở ngoài màn hình thì kéo vào mép. */
  private namePlace(site: Site, halfLabel: number, x: number, y: number): [number, number] {
    const { viewWidth, viewHeight, zoom } = this.camera;
    const [half, above, below] = frameOf(site).map((v) => v * zoom);
    const lowest = Math.max(viewHeight - this.bottomInset - 20, y - above);
    const room = Math.max(0, half - halfLabel);
    const inside = Math.min(Math.max(x, halfLabel + 10), viewWidth - halfLabel - 10);
    return [Math.min(Math.max(inside, x - room), x + room), Math.min(y + below + 14, lowest)];
  }

  /** Địa danh có biểu tượng hay tên nằm ở điểm màn hình này; chỉ có lúc thu nhỏ. */
  siteAt(x: number, y: number): Site | undefined {
    return this.spots.find(({ box }) => Math.abs(box.x - x) * 2 <= box.w && Math.abs(box.y - y) * 2 <= box.h)?.site;
  }

  /** Thu nhỏ thì mỗi địa danh một biểu tượng, tên xếp cho khỏi đè nhau; tên vùng nhường chỗ. */
  private chart(): void {
    const { camera, selected } = this;
    const sites = this.sites.filter((s) => this.isKnown(s.site));
    // Nơi đang chọn thì được xếp chỗ trước.
    sites.sort((a, b) => Number(b.site === selected) - Number(a.site === selected));
    const regions = camera.zoom < REGION_NAME_ZOOM ? this.regions : [];
    const boxOf = (label: Text, [x, y]: [number, number]): Box => ({ x, y, w: label.width, h: label.height });
    const { icons, names, regions: titles } = arrange(
      sites.map(({ site, label }) => boxOf(label, camera.toScreen(site.x, site.y))),
      regions.map(({ x, y, label }) => boxOf(label, camera.toScreen(x, y))),
      camera.viewWidth,
    );
    this.spots = [];
    const show = (label: Text, box: Box | undefined) => {
      label.visible = box !== undefined;
      if (box) label.position.set(Math.round(box.x), Math.round(box.y));
    };
    sites.forEach(({ site, label, icon }, i) => {
      const [x, y] = camera.toScreen(site.x, site.y);
      icon.visible = icons[i];
      icon.position.set(Math.round(x), Math.round(y));
      show(label, names[i]);
      if (icons[i]) this.spots.push({ site, box: { x, y, w: ICON_SIZE + 8, h: ICON_SIZE + 8 } });
      if (names[i]) this.spots.push({ site, box: names[i] });
    });
    regions.forEach(({ label }, i) => show(label, titles[i]));
  }

  /** Gọi sau mỗi lần khung nhìn hoặc lựa chọn thay đổi. */
  update(): void {
    const { camera } = this;
    const dpr = this.app.renderer.resolution;
    const [left, top] = camera.toScreen(0, 0);
    this.world.scale.set(camera.zoom);
    this.world.position.set(Math.round(left * dpr) / dpr, Math.round(top * dpr) / dpr);

    this.chunks.update(camera);
    this.fog.update(camera);
    this.outlines.clear();
    for (const v of this.views) {
      v.update(camera);
      const color = v.shape && this.markOf(v.shape.at);
      if (v.shape && color) drawOutline(this.outlines, v.shape, camera, color);
    }
    for (const { label } of this.regions) {
      label.visible = false;
      label.scale.set(camera.zoom < 0.0375 ? 0.75 : 1);
    }
    const charted = camera.zoom < CHART_ZOOM;
    for (const { site, label, icon } of this.sites) {
      label.style.fill = site === this.selected ? '#ffcf6b' : '#ffffff';
      icon.visible = false;
      label.visible = !charted && this.isKnown(site);
      if (label.visible) label.position.set(...this.namePlace(site, label.width / 2, ...camera.toScreen(site.x, site.y)));
    }
    this.spots = [];
    if (charted) this.chart();

    this.frame.clear();
    if (this.selected) {
      const [x, y] = camera.toScreen(this.selected.x, this.selected.y);
      // Thu nhỏ thì khung vừa ôm biểu tượng.
      const [half, above, below] = frameOf(this.selected).map((v) => Math.max(charted ? ICON_SIZE / 2 + 3 : 9, v * camera.zoom));
      this.frame.rect(x - half, y - above, half * 2, above + below).stroke({ color: '#ffcf6b', width: 2 });
    }
  }
}
