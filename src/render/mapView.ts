/** Vẽ bản đồ bằng PixiJS. Thứ tự lớp: ảnh toàn cảnh → mặt đất chi tiết → quầng đèn → nhân vật (tự che theo depth) → sương mù → tên địa danh. */
import { type Application, Assets, Container, Graphics, Sprite, Text, type Texture } from 'pixi.js';
import { DETAIL, type Site, type SiteType, type WorldMap } from '../world/map.ts';
import { extentOf, hasOwnLayout, siteLayout } from '../world/buildings.ts';
import type { Camera } from './camera.ts';
import type { ChunkLayer } from './chunkLayer.ts';
import type { Fog } from './fog.ts';
import { LampLight } from './lampLight.ts';
import { drawOutline, type Shape } from './outline.ts';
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

/** Từ mức zoom này hiện tên địa danh, dưới mức này chỉ hiện chấm. */
const SITE_NAME_ZOOM = 0.05;
/** Từ mức zoom này ẩn tên vùng. */
const REGION_NAME_ZOOM = 0.1;
/** Khung bao địa danh quanh tâm: nửa bề rộng, phía trên, phía dưới. */
const FRAMES: Record<Exclude<SiteType, 'city'>, [number, number, number]> = {
  village: [238, 156, 156],
  sect: [208, 218, 172],
  ruin: [128, 132, 110],
  port: [136, 110, 180],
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
  private readonly sites: { site: Site; label: Text; dot: Graphics }[];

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
    this.sites = map.sites.map((site) => {
      const label = makeLabel(site.name, '#ffffff');
      label.scale.set(0.75);
      const dot = new Graphics()
        .rect(-4, -4, 8, 8)
        .fill('#16283f')
        .rect(-2, -2, 4, 4)
        .fill(site.type === 'ruin' ? '#d79bff' : '#ffffff');
      return { site, label, dot };
    });
    this.overlay.addChild(
      ...this.regions.map((r) => r.label),
      ...this.sites.flatMap((s) => [s.dot, s.label]),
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
    for (const { x, y, label } of this.regions) {
      label.visible = camera.zoom < REGION_NAME_ZOOM;
      label.scale.set(camera.zoom < 0.0375 ? 0.75 : 1);
      label.position.set(...camera.toScreen(x, y));
    }
    const named = camera.zoom >= SITE_NAME_ZOOM;
    for (const { site, label, dot } of this.sites) {
      const [x, y] = camera.toScreen(site.x, site.y);
      const shown = this.isKnown(site);
      label.visible = shown && named;
      label.style.fill = site === this.selected ? '#ffcf6b' : '#ffffff';
      if (label.visible) label.position.set(...this.namePlace(site, label.width / 2, x, y));
      dot.visible = shown && !named;
      dot.position.set(x, y);
    }

    this.frame.clear();
    if (this.selected) {
      const [x, y] = camera.toScreen(this.selected.x, this.selected.y);
      const [half, above, below] = frameOf(this.selected).map((v) => Math.max(9, v * camera.zoom));
      this.frame.rect(x - half, y - above, half * 2, above + below).stroke({ color: '#ffcf6b', width: 2 });
    }
  }
}
