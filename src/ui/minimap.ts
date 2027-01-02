/** Bản đồ nhỏ: khung trắng là phần đang nhìn, chấm vàng là nhân vật, bấm hoặc kéo để nhảy tới. */
import type { Camera } from '../render/camera.ts';

interface Position {
  x: number;
  y: number;
}

export class Minimap {
  private readonly canvas: HTMLCanvasElement;
  private readonly camera: Camera;
  private readonly player: Position;
  private readonly background: HTMLCanvasElement;
  private readonly fog: HTMLCanvasElement;
  /** Những chỗ còn dấu thần thức, và màu của dấu. */
  private readonly spots: () => { x: number; y: number; color: string; size?: number }[];

  constructor(canvas: HTMLCanvasElement, overview: CanvasImageSource, fog: HTMLCanvasElement, camera: Camera, player: Position, spots: Minimap['spots'], onJump: () => void) {
    this.spots = spots;
    this.canvas = canvas;
    this.camera = camera;
    this.fog = fog;
    this.player = player;
    this.background = document.createElement('canvas');
    this.background.width = canvas.width;
    this.background.height = canvas.height;
    const ctx = this.background.getContext('2d')!;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(overview, 0, 0, canvas.width, canvas.height);

    const jump = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      // Khung viền không thuộc bản đồ.
      camera.centerOn(
        ((e.clientX - r.left - canvas.clientLeft) / canvas.clientWidth) * camera.worldWidth,
        ((e.clientY - r.top - canvas.clientTop) / canvas.clientHeight) * camera.worldHeight,
      );
      onJump();
    };
    canvas.addEventListener('pointerdown', (e) => {
      canvas.setPointerCapture(e.pointerId);
      jump(e);
    });
    canvas.addEventListener('pointermove', (e) => {
      if (canvas.hasPointerCapture(e.pointerId)) jump(e);
    });
  }

  update(): void {
    const { camera, canvas } = this;
    const ctx = canvas.getContext('2d')!;
    const scale = canvas.width / camera.worldWidth;
    const w = camera.viewWidth / camera.zoom;
    const h = camera.viewHeight / camera.zoom;
    ctx.drawImage(this.background, 0, 0);
    ctx.drawImage(this.fog, 0, 0, canvas.width, canvas.height);
    for (const { x, y, color, size = 2 } of this.spots()) {
      ctx.fillStyle = color;
      ctx.fillRect(x * scale - size / 2, y * scale - size / 2, size, size);
    }
    ctx.fillStyle = '#160d08';
    ctx.fillRect(this.player.x * scale - 3.5, this.player.y * scale - 3.5, 7, 7);
    ctx.fillStyle = '#f0c060';
    ctx.fillRect(this.player.x * scale - 2, this.player.y * scale - 2, 4, 4);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.5;
    ctx.strokeRect((camera.x - w / 2) * scale, (camera.y - h / 2) * scale, w * scale, h * scale);
  }
}
