/**
 * Đo cân bằng, không cần mở game: ngồi thiền bao lâu, và đánh yêu thú còn lại bao nhiêu máu.
 * Chạy: npm run balance
 */
import { Beast } from '../src/sim/beast.ts';
import { Character } from '../src/sim/character.ts';
import { Combat } from '../src/sim/combat.ts';
import { nextStage, stageById, STAGES, type Stage } from '../src/sim/cultivation.ts';
import { POOR_ROOT, rootById } from '../src/sim/origins.ts';
import { Cultivator } from '../src/sim/cultivator.ts';
import { Navigator } from '../src/sim/navigator.ts';
import { SPECIES, type Species } from '../src/sim/species.ts';
import { SpiritSense } from '../src/sim/spiritSense.ts';
import { REACH } from '../src/sim/targetLock.ts';
import { TECHNIQUES, type Technique } from '../src/sim/techniques.ts';
import { natalLevel } from '../src/sim/treasures.ts';

/** Chỉ số lúc mở đầu, giống trong main.ts. */
const STATS = { bone: 8, wit: 11, soul: 12, agility: 10 };
const START_AGE = 16;
const STEP = 1 / 60;
const LONGEST_FIGHT = 120;

const flat = new Navigator(4000, 3200, () => 1);

function hero(stage: Stage, technique: Technique, qi = 1, root = POOR_ROOT): Cultivator {
  const body = new Character({ x: 1000, y: 1000 }, flat, () => 1);
  const me = new Cultivator({ name: '', origin: '', age: START_AGE, root, stats: STATS }, stage, body, new SpiritSense(stage), () => ({ key: 'grassland', qi }));
  me.learn(technique);
  me.health = me.maxHealth;
  me.mana = me.maxMana;
  return me;
}

/** Ngồi một mạch hết mười tầng của một cảnh giới, bắt đầu ở tuổi age, coi như mọi bình cảnh đều qua ngay. */
function sitRealm(first: string, last: 'core' | 'soul' | undefined, technique: Technique, qi: number, age: number, root = POOR_ROOT): string {
  const me = hero(stageById(first), technique, qi, root);
  // Kim Đan thì ôn dưỡng bản mệnh cùng lúc, bắt đầu từ cấp 1.
  if (first.startsWith('kim-dan')) me.natal = { id: 'flying-sword', nurture: 0 };
  me.ageDays = age * 365;
  let seconds = 0;
  while (!me.dead && !(me.peaked || (me.gate && me.gate === last))) {
    if (me.gate) me.setStage(nextStage(me.stage)!);
    if (!me.meditating) me.meditate();
    me.update(0.25);
    seconds += 0.25;
  }
  return `${(seconds / 60).toFixed(0)} phút, ${me.dead ? `chết ở ${me.stage.name}` : `đầy tầng 10${me.natal ? `, bản mệnh cấp ${natalLevel(me.natal)}` : ''}`}, ${Math.floor(me.age)}/${me.lifespan} tuổi`;
}

/** Ngồi một mạch từ tầng 1 tới đại viên mãn, coi như mọi bình cảnh đều qua ngay. */
function sit(technique: Technique, qi: number, root = POOR_ROOT): string {
  const me = hero(STAGES[1], technique, qi, root);
  let seconds = 0;
  let late = 0;
  while (!me.dead && me.gate !== 'major') {
    if (me.gate) me.setStage(nextStage(me.stage)!);
    if (!me.meditating) me.meditate();
    me.update(0.25);
    seconds += 0.25;
    if (me.stage.level >= 7) late += 0.25;
  }
  const end = me.dead ? `chết ở tầng ${me.stage.level}` : 'tới đại viên mãn';
  return `${(seconds / 60).toFixed(0)} phút (hậu kỳ ${(late / 60).toFixed(0)}), ${end}, ${Math.floor(me.age)}/${me.lifespan} tuổi`;
}

/** Người chơi chỉ dùng đòn thường; guards là biết giữ W khi yêu thú sắp ra đòn. Loài đi cả đàn thì gặp cả đàn. */
function fight(species: Species, stage: Stage, technique: Technique, guards: boolean): string {
  const me = hero(stage, technique);
  const { body } = me;
  const pack = Array.from({ length: species.flock?.[0] ?? 1 }, (_, i) => new Beast(species, `b${i}`, { x: 1080 + i * 9, y: 1000 }, 0, () => true));
  const combat = new Combat(me, () => pack.flatMap((b) => [b, ...b.images]));
  const soon = (b: Beast) => b.rushing || (b.threat > 0 && b.threat * species.windup < 0.25);
  let time = 0;
  for (; time < LONGEST_FIGHT && !me.dead && pack.some((b) => !b.down); time += STEP) {
    const danger = guards && pack.some(soon);
    const beast = pack.filter((b) => !b.down).sort((a, b) => Math.hypot(a.x - body.x, a.y - body.y) - Math.hypot(b.x - body.x, b.y - body.y))[0];
    if (danger !== me.guarding) me.setGuard(danger);
    if (!me.guarding && body.swinging <= 0) {
      const dx = beast.x - body.x;
      if (Math.abs(dx) < REACH + species.girth - 2 && Math.abs(beast.y - body.y) < 9) {
        body.stop();
        body.facingLeft = dx < 0;
        combat.attack();
      } else me.walkTo({ x: beast.x - Math.sign(dx || 1) * (REACH + species.girth - 10), y: beast.y });
    }
    me.update(STEP);
    combat.update(STEP);
    combat.effects = [];
  }
  if (me.dead) return 'chết';
  const health = `${Math.round((me.health / me.maxHealth) * 100)}%`;
  return pack.every((b) => b.down) ? `${health} ${Math.round(time)}s` : `hoà ${health}`;
}

console.log('NGỒI THIỀN, thời gian thật');
for (const technique of TECHNIQUES) {
  for (const [place, qi] of [['đồng cỏ, qi 1', 1], ['linh địa, qi 4', 4]] as const) console.log(`  ${technique.name}, ${place}: ${sit(technique, qi)}`);
}
console.log('\nNGỒI THIỀN TRÚC CƠ, mười tầng');
for (const technique of TECHNIQUES) {
  for (const [place, qi, age] of [['đồng cỏ, qi 1, từ 95 tuổi', 1, 95], ['linh địa, qi 4, từ 40 tuổi', 4, 40]] as const) console.log(`  ${technique.name}, ${place}: ${sitRealm('truc-co-1', 'core', technique, qi, age)}`);
}
console.log('\nNGỒI THIỀN KIM ĐAN, mười tầng');
for (const technique of TECHNIQUES) {
  for (const [place, qi, age] of [['đồng cỏ, qi 1, từ 120 tuổi', 1, 120], ['linh địa, qi 4, từ 80 tuổi', 4, 80]] as const) console.log(`  ${technique.name}, ${place}: ${sitRealm('kim-dan-1', 'soul', technique, qi, age)}`);
}
console.log('\nNGỒI THIỀN NGUYÊN ANH, mười tầng');
for (const technique of TECHNIQUES) console.log(`  ${technique.name}, linh địa, qi 4, từ 130 tuổi: ${sitRealm('nguyen-anh-1', undefined, technique, 4, 130)}`);

// Mọi hệ của Thiên linh căn tu nhanh như nhau ở đất không hợp hệ, nên đo một hệ là đủ.
const HEAVENLY = rootById('kim');
console.log('\nTHIÊN LINH CĂN');
for (const technique of TECHNIQUES) {
  console.log(`  ${technique.name}, Luyện Khí, đồng cỏ: ${sit(technique, 1, HEAVENLY)}`);
  console.log(`  ${technique.name}, Luyện Khí, linh địa: ${sit(technique, 4, HEAVENLY)}`);
  console.log(`  ${technique.name}, Trúc Cơ, linh địa: ${sitRealm('truc-co-1', 'core', technique, 4, 30, HEAVENLY)}`);
  console.log(`  ${technique.name}, Kim Đan, linh địa: ${sitRealm('kim-dan-1', 'soul', technique, 4, 50, HEAVENLY)}`);
}

/** Thứ tự trong STAGES: Luyện Khí từ 1, Trúc Cơ từ 11, Kim Đan từ 21, Nguyên Anh từ 31. */
const levels = [0, 1, 3, 5, 7, 10, 11, 17, 21, 27, 31, 40];
console.log('\nĐẤU MỘT CON bằng đòn thường: máu còn lại và số giây');
for (const technique of TECHNIQUES) {
  for (const guards of [false, true]) {
    console.log(`\n${technique.name}, ${guards ? 'biết đỡ' : 'lao vào chém'}`);
    console.log('  ' + ['', ...levels.map((l) => (l === 0 ? 'phàm nhân' : `${['LK', 'TC', 'KĐ', 'NA'][Math.floor((l - 1) / 10)]} tầng ${STAGES[l].tier}`))].map((s, i) => s.padEnd(i ? 11 : 17)).join(''));
    for (const species of [...SPECIES].sort((a, b) => a.health * a.damage - b.health * b.damage)) {
            const name = species.flock ? `${species.name} ×${species.flock[0]}` : species.name;
      console.log('  ' + [name, ...levels.map((l) => fight(species, STAGES[l], technique, guards))].map((s, i) => s.padEnd(i ? 11 : 17)).join(''));
    }
  }
}
