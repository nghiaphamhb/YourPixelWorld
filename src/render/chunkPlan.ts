/** Chọn những ô mặt đất cần có cho một khung nhìn. Tách riêng để test được. */
export const CHUNK = 256;
/** Nạp trước chừng này pixel ngoài mép màn hình, để đi tới là đã có sẵn. */
const AHEAD = 160;

export interface ViewArea {
  x: number;
  y: number;
  zoom: number;
  viewWidth: number;
  viewHeight: number;
  worldWidth: number;
  worldHeight: number;
}

export const chunkId = (column: number, row: number) => row * 4096 + column;
export const chunkOrigin = (id: number): [number, number] => [(id % 4096) * CHUNK, Math.floor(id / 4096) * CHUNK];

/** Số hiệu các ô cần có, ô gần tâm khung nhìn (nơi nhân vật đứng) đứng trước. */
export function chunksFor(view: ViewArea): number[] {
  const halfWidth = view.viewWidth / view.zoom / 2 + AHEAD;
  const halfHeight = view.viewHeight / view.zoom / 2 + AHEAD;
  const last = (world: number) => Math.ceil(world / CHUNK) - 1;
  const x0 = Math.max(0, Math.floor((view.x - halfWidth) / CHUNK));
  const x1 = Math.min(last(view.worldWidth), Math.floor((view.x + halfWidth) / CHUNK));
  const y0 = Math.max(0, Math.floor((view.y - halfHeight) / CHUNK));
  const y1 = Math.min(last(view.worldHeight), Math.floor((view.y + halfHeight) / CHUNK));
  const found: { id: number; distance: number }[] = [];
  for (let row = y0; row <= y1; row++) {
    for (let column = x0; column <= x1; column++) {
      const distance = Math.hypot((column + 0.5) * CHUNK - view.x, (row + 0.5) * CHUNK - view.y);
      found.push({ id: chunkId(column, row), distance });
    }
  }
  return found.sort((a, b) => a.distance - b.distance).map((c) => c.id);
}
