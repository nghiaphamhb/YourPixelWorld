/** Luồng nền vẽ từng khung mặt đất, để màn hình không khựng khi nhân vật đi tới chỗ mới. */
import { WorldMap, type MapFiles } from '../../world/map.ts';
import { DetailPainter, type Picture } from './painter.ts';

export interface PaintRequest {
  id: number;
  x: number;
  y: number;
  size: number;
}

export interface PaintReply {
  id: number;
  picture: Picture;
}

let painter: DetailPainter;

self.onmessage = ({ data }: MessageEvent<MapFiles | PaintRequest>) => {
  if ('biomeIds' in data) {
    painter = new DetailPainter(new WorldMap(data.data, data.biomeIds));
    return;
  }
  const picture = painter.paint(data.x, data.y, data.size, data.size);
  // Mã chuyển động đi nhờ kênh alpha, shader khỏi phải đọc thêm một ảnh nữa.
  picture.live.forEach((kind, p) => (picture.pixels[p * 4 + 3] = kind));
  const reply: PaintReply = { id: data.id, picture };
  self.postMessage(reply, { transfer: [picture.pixels.buffer, picture.depth.buffer] });
};
