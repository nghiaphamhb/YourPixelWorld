/**
 * npm run view-sprites: vẽ mọi hình pixel ra hai ảnh.
 *   sprites.png            khi xem gần: mỗi hàng một vùng đất, rồi nhà cửa và nhân vật
 *   sprites-overview.png   trên ảnh toàn cảnh
 */
import { BEAST_SPRITES } from '../src/render/beastSprites.ts';
import { TREASURE_SPRITES } from '../src/render/treasureSprites.ts';
import { ITEM_SPRITES } from '../src/render/itemSprites.ts';
import { DUMMY_SPRITE, SOUL_SPRITE } from '../src/render/characterSprites.ts';
import { heroSprite, LOOKS, PEOPLE, ROBES, spriteOf } from '../src/render/people.ts';
import { buildingStamp } from '../src/render/detail/buildingStamps.ts';
import { FLORA } from '../src/render/detail/plants.ts';
import { hex, NONE, Stamp } from '../src/render/detail/stamp.ts';
import { siteLayout } from '../src/world/buildings.ts';
import { ESTATES } from '../src/world/estates.ts';
import { flatten, MapCanvas } from './build-map/canvas.ts';
import { biomes } from './build-map/design.ts';
import { drawPlant, FLORA as OVERVIEW_FLORA, layoutSprite } from './build-map/sprites.ts';
import { crop, savePreview } from './png.ts';

function draw(c: MapCanvas, s: Stamp, x: number, y: number): void {
  s.pixels.forEach((color, p) => {
    if (color === NONE) return;
    c.putObject(x + (p % s.width), y - s.height + 1 + Math.floor(p / s.width), [color >> 16, (color >> 8) & 255, color & 255]);
  });
}

function save(name: string, c: MapCanvas, scale: number): void {
  savePreview(name, crop({ width: c.width, height: c.height, data: flatten(c.ground, c.objects) }, 0, 0, c.width, c.height, scale));
}

const flora = Object.entries(FLORA);
const buildings = new Map(
  (['village', 'sect', 'city', 'ruin', 'port'] as const)
    .flatMap((type) => siteLayout(type, 2).buildings)
    .concat(Object.values(ESTATES).flatMap((layout) => layout().buildings))
    .map((b) => [`${b.kind} ${b.kind === 'wall' ? b.w > b.d : b.w} ${b.roof}`, buildingStamp(b)]),
);
const stampOf = (rows: string[], colors: Record<string, string>) => {
  const s = new Stamp(rows[0].length, rows.length);
  s.rows(0, 0, rows, Object.fromEntries(Object.entries(colors).map(([k, v]) => [k, hex(v)])));
  return s;
};
const people = [
  // Người chơi: mọi dáng của từng kiểu, rồi các màu áo.
  ...LOOKS.flatMap((look) => {
    const s = heroSprite(look.id, 'blue');
    return [s.idle, s.walk[0], s.walk[2], s.sit, s.guard, ...s.strike].map((rows) => stampOf(rows, s.colors)).concat(ROBES.slice(1).map((robe) => heroSprite(look.id, robe.id)).map((o) => stampOf(o.idle, o.colors)));
  }),
  ...Object.keys(PEOPLE).map(spriteOf).map((s) => stampOf(s.idle, s.colors)),
  stampOf(DUMMY_SPRITE.rows, DUMMY_SPRITE.colors),
  stampOf(SOUL_SPRITE.rows, SOUL_SPRITE.colors),
  ...Object.values(TREASURE_SPRITES).map((t) => stampOf(t.rows, t.colors)),
  ...Object.values(ITEM_SPRITES).map((i) => stampOf(i.rows, i.colors)),
  ...Object.values(BEAST_SPRITES).flatMap((b) => [...b.walk, b.strike].map((rows) => stampOf(rows, b.colors))),
];

const ROW = 100;
const near = new MapCanvas(1300, flora.length * ROW + 1500);
near.groundRect(0, 0, near.width, near.height, '86ba4d');
flora.forEach(([key, { plants }], i) => {
  near.groundRect(0, i * ROW, near.width, ROW, biomes.find((b) => b.key === key)!.color);
  let x = 4;
  for (const [{ stamps }] of plants) {
    for (const s of stamps) {
      draw(near, s, x, i * ROW + ROW - 3);
      x += s.width + 2;
    }
  }
});
let x = 4;
let y = flora.length * ROW + 250;
for (const s of [...people, ...buildings.values()]) {
  if (x + s.width > near.width) {
    x = 4;
    y += 250;
  }
  draw(near, s, x, y);
  x += s.width + 4;
}
save('sprites.png', near, 1);

const far = new MapCanvas(230, 92);
far.groundRect(0, 0, far.width, far.height, '86ba4d');
Object.entries(OVERVIEW_FLORA).forEach(([key, { plants }], i) => {
  const left = (i % 7) * 32 + 4;
  const top = Math.floor(i / 7) * 16 + 4;
  far.groundRect(left, top, 28, 12, biomes.find((b) => b.key === key)!.color);
  plants.forEach((p, j) => drawPlant(far, left + 7 + j * 13, top + 9, p));
});
(['village', 'sect', 'city', 'ruin', 'port'] as const).forEach((type, i) => layoutSprite(far, 24 + i * 45, 70, siteLayout(type, 2)));
save('sprites-overview.png', far, 5);
