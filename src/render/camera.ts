/** Khung nhìn: (x, y) là điểm bản đồ ở giữa màn hình, zoom là số pixel màn hình trên một pixel bản đồ. */
export const MAX_ZOOM = 10;
/** Zoom vừa mắt khi thần thức là 240; thần thức rộng hơn thì lùi ra. */
const NEAR_ZOOM = 3;
const NEAR_RANGE = 240;

export const comfortableZoom = (range: number) => Math.min(NEAR_ZOOM, NEAR_ZOOM * Math.sqrt(NEAR_RANGE / range));

export class Camera {
  x: number;
  y: number;
  zoom = 1;
  viewWidth = 1;
  viewHeight = 1;
  readonly worldWidth: number;
  readonly worldHeight: number;

  constructor(worldWidth: number, worldHeight: number) {
    this.worldWidth = worldWidth;
    this.worldHeight = worldHeight;
    this.x = worldWidth / 2;
    this.y = worldHeight / 2;
  }

  /** Mức thu nhỏ nhất: thấy trọn bản đồ. */
  get minZoom(): number {
    return Math.min(this.viewWidth / this.worldWidth, this.viewHeight / this.worldHeight);
  }

  resize(width: number, height: number): void {
    this.viewWidth = Math.max(1, width);
    this.viewHeight = Math.max(1, height);
    this.clamp();
  }

  /** Lấp kín màn hình, không hở viền. */
  cover(): void {
    this.zoom = Math.max(this.viewWidth / this.worldWidth, this.viewHeight / this.worldHeight);
    this.clamp();
  }

  fit(): void {
    this.zoom = this.minZoom;
    this.clamp();
  }

  centerOn(x: number, y: number, zoom = this.zoom): void {
    this.x = x;
    this.y = y;
    this.zoom = zoom;
    this.clamp();
  }

  /** Dời theo pixel màn hình. */
  panBy(dx: number, dy: number): void {
    this.centerOn(this.x - dx / this.zoom, this.y - dy / this.zoom);
  }

  /** Phóng to quanh một điểm màn hình: điểm bản đồ dưới con trỏ đứng yên. */
  zoomAt(factor: number, sx = this.viewWidth / 2, sy = this.viewHeight / 2): void {
    const next = this.limitZoom(this.zoom * factor);
    const shift = 1 / this.zoom - 1 / next;
    this.centerOn(
      this.x + (sx - this.viewWidth / 2) * shift,
      this.y + (sy - this.viewHeight / 2) * shift,
      next,
    );
  }

  toScreen(x: number, y: number): [number, number] {
    return [this.viewWidth / 2 + (x - this.x) * this.zoom, this.viewHeight / 2 + (y - this.y) * this.zoom];
  }

  toWorld(sx: number, sy: number): [number, number] {
    return [this.x + (sx - this.viewWidth / 2) / this.zoom, this.y + (sy - this.viewHeight / 2) / this.zoom];
  }

  private limitZoom(zoom: number): number {
    return Math.max(this.minZoom, Math.min(MAX_ZOOM, zoom));
  }

  private clamp(): void {
    this.zoom = this.limitZoom(this.zoom);
    const axis = (value: number, view: number, world: number) => {
      const half = view / this.zoom / 2;
      return half * 2 >= world ? world / 2 : Math.max(half, Math.min(world - half, value));
    };
    this.x = axis(this.x, this.viewWidth, this.worldWidth);
    this.y = axis(this.y, this.viewHeight, this.worldHeight);
  }
}
