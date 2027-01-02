/** Luồng nền vẽ từng khung mặt đất, để màn hình không khựng khi nhân vật đi tới chỗ mới. */
import { WorldMap, type MapFiles } from '../../world/map.ts';
import { DetailPainter, type Picture } from './painter.ts';

export interface PaintRequest {
  id: number;
  /** Lượt dựng nhà lúc xin vẽ; trả lại nguyên để bỏ những ô vẽ theo hình cũ. */
  age: number;
  x: number;
  y: number;
  size: number;
}

/** Sơn môn vừa dựng thêm nhà (`WorldMap.rebuild`). */
export interface RebuildOrder {
  parts: readonly string[];
  figure?: string;
}

export interface PaintReply {
  id: number;
  age: number;
  picture: Picture;
}

let painter: DetailPainter;
let map: WorldMap;

self.onmessage = ({ data }: MessageEvent<MapFiles | PaintRequest | RebuildOrder>) => {
  if ('biomeIds' in data) {
    map = new WorldMap(data.data, data.biomeIds);
    painter = new DetailPainter(map);
    return;
  }
  if ('parts' in data) return map.rebuild(data.parts, data.figure);
  const picture = painter.paint(data.x, data.y, data.size, data.size);
  // Mã chuyển động đi nhờ kênh alpha, shader khỏi phải đọc thêm một ảnh nữa.
  picture.live.forEach((kind, p) => (picture.pixels[p * 4 + 3] = kind));
  const reply: PaintReply = { id: data.id, age: data.age, picture };
  self.postMessage(reply, { transfer: [picture.pixels.buffer, picture.depth.buffer] });
};
