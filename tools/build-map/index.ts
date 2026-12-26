/** npm run build-map: đọc data/, ghi public/map/. */
import { mkdirSync, writeFileSync } from 'node:fs';
import { buildMap } from './build.ts';
import { OUTPUT_DIR, outputFiles } from './output.ts';

const start = performance.now();
const map = buildMap();
mkdirSync(OUTPUT_DIR, { recursive: true });
for (const [name, content] of Object.entries(outputFiles(map))) {
  writeFileSync(new URL(name, OUTPUT_DIR), content);
  console.log(`public/map/${name}  ${(content.length / 1024).toFixed(0)} KB`);
}
for (const s of map.places) {
  if (s.moved > 0) console.log(`${s.name}: dời ${s.moved} px tới ${s.x},${s.y}`);
}
console.log(`Xong trong ${((performance.now() - start) / 1000).toFixed(1)} giây`);
