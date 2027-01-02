/**
 * Mặt đất chi tiết, chỉ có ở phần đã khám phá quanh chỗ đang nhìn. Đi tới đâu thì xin
 * luồng nền vẽ thêm tới đó, đi xa rồi thì bỏ. Ô chưa vẽ xong để lộ ảnh toàn cảnh nằm bên dưới.
 */
import { BufferImageSource, Container, Mesh, type MeshGeometry, type Shader } from 'pixi.js';
import type { MapFiles } from '../world/map.ts';
import type { Camera } from './camera.ts';
import type { Light } from './sky.ts';
import { CHUNK, chunkId, chunkOrigin, chunksFor } from './chunkPlan.ts';
import { airUniforms, chunkGeometry, chunkShader } from './chunkShader.ts';
import type { PaintReply, PaintRequest, RebuildOrder } from './detail/worker.ts';

/** Zoom nhỏ hơn mức này thì chỉ dùng ảnh toàn cảnh. */
export const DETAIL_ZOOM = 0.4;
/** Số ô giữ lại ngoài những ô đang cần; mỗi ô tốn khoảng 0,3 MB. */
const SPARE = 60;
/** Số việc giao trước cho mỗi luồng nền. Ít thì đổi hướng xem là vẽ ngay chỗ mới. */
const QUEUED = 2;

interface Chunk {
  mesh: Mesh<MeshGeometry, Shader>;
  source: BufferImageSource;
  depth: Uint8Array;
}

export class ChunkLayer {
  readonly container = new Container();
  private readonly air = airUniforms();
  private readonly geometry = chunkGeometry();

  /** Ô dùng gần đây nhất nằm cuối. */
  private readonly chunks = new Map<number, Chunk>();
  private readonly workers: { worker: Worker; busy: number }[] = [];
  private readonly requested = new Set<number>();
  private wanted: number[] = [];
  /** Tăng mỗi lần có nhà dựng thêm; ô xin vẽ từ trước thì bỏ. */
  private age = 0;
  private readonly isOpen: (x: number, y: number, size: number) => boolean;
  private readonly onReady: () => void;

  /** isOpen: khung size×size có góc ở (x, y) có chỗ nào nhìn thấy được không. */
  constructor(files: MapFiles, isOpen: (x: number, y: number, size: number) => boolean, onReady: () => void) {
    this.isOpen = isOpen;
    this.onReady = onReady;
    const count = Math.max(1, Math.min(3, (navigator.hardwareConcurrency || 2) - 1));
    for (let i = 0; i < count; i++) {
      const worker = new Worker(new URL('./detail/worker.ts', import.meta.url), { type: 'module' });
      const entry = { worker, busy: 0 };
      worker.onmessage = ({ data }: MessageEvent<PaintReply>) => {
        entry.busy--;
        this.receive(data);
      };
      worker.onerror = (e) => console.error('Luồng vẽ mặt đất bị lỗi:', e.message);
      worker.postMessage(files);
      this.workers.push(entry);
    }
  }

  get count(): number {
    return this.chunks.size;
  }

  /** Gọi mỗi khung hình: time là số giây để nước chảy, cây lay. */
  setAir(time: number, light: Light, lamps: number): void {
    const { uniforms } = this.air;
    uniforms.uTime = time;
    uniforms.uLamps = lamps;
    uniforms.uLight.set(light);
  }

  update(camera: Camera): void {
    this.container.visible = camera.zoom >= DETAIL_ZOOM;
    this.wanted = this.container.visible ? chunksFor(camera).filter((id) => this.isOpen(...chunkOrigin(id), CHUNK)) : [];
    // Mỗi ô là một lượt vẽ riêng, nên ô để dành thì ẩn đi.
    for (const { mesh } of this.chunks.values()) mesh.visible = false;
    for (const id of this.wanted) {
      const chunk = this.chunks.get(id);
      if (!chunk) continue;
      chunk.mesh.visible = true;
      this.chunks.delete(id);
      this.chunks.set(id, chunk);
    }
    this.request();
  }

  /** Pixel (x, y) có bị cây hay nhà che, với người đứng ở hàng footY? */
  isCovered(x: number, y: number, footY: number): boolean {
    if (!this.container.visible || x < 0 || y < 0) return false;
    const chunk = this.chunks.get(chunkId(Math.floor(x / CHUNK), Math.floor(y / CHUNK)));
    const d = chunk?.depth[(y % CHUNK) * CHUNK + (x % CHUNK)] ?? 0;
    return d > 0 && y + d - 1 > footY;
  }

  /** Nhà quanh chỗ này vừa đổi hình: vẽ lại các ô ở đó. */
  rebuild(order: RebuildOrder, at: { x: number; y: number }, reach: number): void {
    this.age++;
    for (const { worker } of this.workers) worker.postMessage(order);
    for (const [id, chunk] of this.chunks) {
      const [x, y] = chunkOrigin(id);
      if (x > at.x + reach || y > at.y + reach || x + CHUNK < at.x - reach || y + CHUNK < at.y - reach) continue;
      this.drop(id, chunk);
    }
    this.onReady();
  }

  private request(): void {
    for (const id of this.wanted) {
      if (this.chunks.has(id) || this.requested.has(id)) continue;
      const free = this.workers.reduce((a, b) => (b.busy < a.busy ? b : a));
      if (free.busy >= QUEUED) return;
      const [x, y] = chunkOrigin(id);
      const message: PaintRequest = { id, age: this.age, x, y, size: CHUNK };
      free.worker.postMessage(message);
      free.busy++;
      this.requested.add(id);
    }
  }

  private receive({ id, age, picture }: PaintReply): void {
    this.requested.delete(id);
    if (age !== this.age) return this.onReady();
    const source = new BufferImageSource({
      resource: picture.pixels,
      width: picture.width,
      height: picture.height,
      format: 'rgba8unorm',
      magFilter: 'nearest',
      minFilter: 'linear',
      // Alpha ở đây là mã chuyển động, không phải độ trong suốt.
      alphaMode: 'no-premultiply-alpha',
    });
    const mesh = new Mesh({ geometry: this.geometry, shader: chunkShader(source, chunkOrigin(id), this.air) });
    mesh.position.set(...chunkOrigin(id));
    this.container.addChild(mesh);
    this.chunks.set(id, { mesh, source, depth: picture.depth });
    this.dropOld();
    this.request();
    this.onReady();
  }

  private dropOld(): void {
    const needed = new Set(this.wanted);
    for (const [id, { mesh, source }] of this.chunks) {
      if (this.chunks.size <= needed.size + SPARE) return;
      if (needed.has(id)) continue;
      this.drop(id, { mesh, source });
    }
  }

  private drop(id: number, { mesh, source }: Pick<Chunk, 'mesh' | 'source'>): void {
    const { shader } = mesh;
    mesh.destroy();
    shader?.destroy();
    source.destroy();
    this.chunks.delete(id);
  }
}
