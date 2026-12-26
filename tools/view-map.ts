/**
 * Xem bản đồ đã build dưới dạng ảnh. Toạ độ là toạ độ bản thiết kế, như trong data/:
 *   npm run view-map                      toàn cảnh
 *   npm run view-map -- thien-do          mặt đất chi tiết quanh một địa danh
 *   npm run view-map -- 1450,610 150      quanh một toạ độ, khung rộng 150 ô thiết kế
 */
import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { DetailPainter } from '../src/render/detail/painter.ts';
import { DETAIL, WorldMap } from '../src/world/map.ts';
import { OUTPUT_DIR } from './build-map/output.ts';
import { crop, readPng, savePreview } from './png.ts';

const [target, size = '110'] = process.argv.slice(2);

if (!target) {
  const img = readPng(new URL('overview.png', OUTPUT_DIR));
  savePreview('map.png', crop(img, 0, 0, img.width, img.height, 0.75));
} else {
  const file = (name: string) => readFileSync(new URL(name, OUTPUT_DIR));
  const map = new WorldMap(JSON.parse(file('map.json').toString()), inflateSync(file('biomes.bin')));
  const site = map.sites.find((s) => s.id === target);
  const [x, y] = site ? [site.x, site.y] : target.split(',').map((v) => Number(v) * DETAIL);
  const w = Math.min(Number(size) * DETAIL, map.width);
  const h = Math.min(Math.round(w * 0.7), map.height);
  if (!Number.isFinite(x) || !Number.isFinite(y) || !(w > 0)) {
    console.error(`Không hiểu "${target}". Dùng toạ độ x,y hoặc một mã: ${map.sites.map((s) => s.id).join(', ')}`);
    process.exit(1);
  }
  const left = Math.max(0, Math.min(map.width - w, Math.round(x - w / 2)));
  const top = Math.max(0, Math.min(map.height - h, Math.round(y - h / 2)));
  const picture = new DetailPainter(map).paint(left, top, w, h);
  const img = { width: w, height: h, data: picture.pixels };
  savePreview(`map-${target.replace(',', '-')}.png`, crop(img, 0, 0, w, h, Math.max(1, Math.round(1200 / w))));
}
