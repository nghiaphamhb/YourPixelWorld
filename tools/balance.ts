/**
 * Đo cân bằng, không cần mở game: ngồi thiền bao lâu, và đánh yêu thú còn lại bao nhiêu máu.
 * Chạy: npm run balance
 */
import { Battle, RESPITE } from '../src/sim/battle.ts';
import { Beast } from '../src/sim/beast.ts';
import { CYCLE, ELEMENTS, OVERCOME, overcomes, soulId, type ElementId, type SoulGrade } from '../src/sim/beastSouls.ts';
import { covers } from '../src/sim/boss.ts';
import { wanted } from '../src/sim/bounties.ts';
import { Duty, DUTY_NAMES } from '../src/sim/duties.ts';
import { Escort } from '../src/sim/escort.ts';
import { BOSSES, type BossDesign, type BossId } from '../src/sim/bosses.ts';
import { createBoss } from '../src/sim/dens.ts';
import { Character } from '../src/sim/character.ts';
import { placesOf, type FortuneRank } from '../src/sim/fortunes.ts';
import { Keepers } from '../src/sim/keepers.ts';
import { Combat, type Target, type Zone } from '../src/sim/combat.ts';
import { nextStage, realmOf, stageById, STAGES, type Stage } from '../src/sim/cultivation.ts';
import { POOR_ROOT, rootById, ROOTS } from '../src/sim/origins.ts';
import { Cultivator } from '../src/sim/cultivator.ts';
import { Navigator, type Point } from '../src/sim/navigator.ts';
import { PEER_COUNT, Peers, type Peer } from '../src/sim/peers.ts';
import { Rover } from '../src/sim/rover.ts';
import { Vigil, WAVE_COUNT } from '../src/sim/vigil.ts';
import { meetRover, rollSpoils } from '../src/sim/rovers.ts';
import { DUTIES, Sects, type DutyKind, type WarKind } from '../src/sim/sects.ts';
import { SPECIES, type Species } from '../src/sim/species.ts';
import { SpiritSense } from '../src/sim/spiritSense.ts';
import { REACH } from '../src/sim/targetLock.ts';
import { Scan } from '../src/sim/scan.ts';
import { EYE_REACH, EYE_SECONDS, SecretRealm, TRIP_SECONDS } from '../src/sim/secretRealm.ts';
import { ART_SLOTS, GRADE_LEVELS } from '../src/sim/skills.ts';
import { GEAR, GEAR_SLOTS } from '../src/sim/gear.ts';
import { itemById, type GearId, type TreasureId } from '../src/sim/items.ts';
import { petCap, PETS, type PetKind } from '../src/sim/pet.ts';
import { SCRIPTURES, SPECIALS, TECHNIQUES, type Scripture, type Technique } from '../src/sim/techniques.ts';
import type { TraitId } from '../src/sim/traits.ts';
import { Match, type MatchEnd } from '../src/sim/match.ts';
import { clampToRing, inRing, type Ring } from '../src/sim/styles.ts';
import { mightAt, ROUNDS, starById, Tourney, type Entrant } from '../src/sim/tourney.ts';
import { fellow, fieldOf, gatherForces, raider } from '../src/sim/warband.ts';
import { natalLevel, NURTURE_MARKS, TREASURES, type Grade, type Treasure } from '../src/sim/treasures.ts';
import { DETAIL } from '../src/world/map.ts';
import { hash2 } from '../src/world/noise.ts';
import { sites } from './build-map/design.ts';

/** Điểm thuộc tính rải đều cho bốn thứ như một người chơi bình thường; thêm `-- khong-diem` thì đo như chưa cộng điểm nào, `-- don-diem` thì dồn vào sức đánh rồi tới khí huyết. */
const SPREAD: TraitId[] = process.argv.includes('khong-diem') ? [] : process.argv.includes('don-diem') ? ['might', 'bone'] : ['might', 'bone', 'soul', 'agility'];

function spend(me: Cultivator): void {
  if (process.argv.includes('don-diem')) for (const id of SPREAD) while (me.train(id));
  else for (let i = 0; SPREAD.length && me.traitsLeft; i++) me.train(SPREAD[i % SPREAD.length]);
}

/** Chỉ số lúc mở đầu, giống trong main.ts. */
const STATS = { bone: 8, wit: 11, soul: 12, agility: 10 };
const START_AGE = 16;
const STEP = 1 / 60;
const LONGEST_FIGHT = 120;
/** Thứ mặc thêm lên người máy trước mỗi trận: trang bị, linh thú. */
let outfit: ((me: Cultivator) => void) | undefined;
/** Người máy có ra cả ba kỹ năng công pháp không, hay chỉ chém thường. */
let fullKit = false;
/** Phụ bảo người máy mang theo, và có biết thuấn di xuyên qua kẻ địch không. */
let flank: TreasureId[] = [];
let agile = false;
/** Cộng dồn của những trận đang đo: số giây, sát thương gây ra, phần khí huyết đã mất, và phần linh lực còn lại nhân với số giây. */
const ledger = { time: 0, dealt: 0, lost: 0, mana: 0 };
/** Đổi số này là đổi vận may của người máy: đòn nào né kịp, đòn nào không. */
let luck = 0;

const flat = new Navigator(4000, 3200, () => 1);
const wide = new Navigator(8000, 3200, () => 1);
/** Làng Thanh Thạch, để biết hang nào hạng nào. */
const HOME = (({ x, y }) => ({ x: x * DETAIL, y: y * DETAIL }))(sites.find((s) => s.id === 'lang-thanh-thach')!);

function hero(stage: Stage, technique: Technique, qi = 1, root = POOR_ROOT, ground = flat): Cultivator {
  const body = new Character({ x: 1000, y: 1000 }, ground, () => 1);
  const me = new Cultivator({ name: '', origin: '', age: START_AGE, root, stats: STATS }, stage, body, new SpiritSense(stage), () => ({ key: 'grassland', qi }));
  me.learn(technique);
  spend(me);
  outfit?.(me);
  me.health = me.maxHealth;
  me.mana = me.maxMana;
  return me;
}

/** Ngồi một mạch hết mười tầng của một cảnh giới, bắt đầu ở tuổi age, coi như mọi bình cảnh đều qua ngay. */
function sitRealm(first: string, last: 'core' | 'soul' | undefined, technique: Technique, qi: number, age: number, root = POOR_ROOT, lore?: Stage): string {
  const me = hero(stageById(first), technique, qi, root);
  me.lore = lore;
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
function sit(technique: Technique, qi: number, root = POOR_ROOT, lore?: Stage): string {
  const me = hero(STAGES[1], technique, qi, root);
  me.lore = lore;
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
const parries = (scriptures: Scripture[]) => scriptures.some((s) => s.parry);

/** Kỹ năng của thiên có đáng ra lúc này không: nổ khi đã gần đủ ấn, đốt máu khi còn khoẻ, Niết Bàn khi đã mất gần nửa máu. */
function worthwhile({ art }: Scripture, me: Cultivator, combat: Combat, foe: Target): boolean {
  if (art.id === 'detonate') return (combat.brands.get(foe)?.count ?? 0) >= 4;
  if (art.id === 'nirvana') return me.health < me.maxHealth * 0.55;
  return art.id !== 'ignite' || me.health > me.maxHealth * 0.6;
}

/** Người có Thần Niệm Trảm thì hết dấu là quét lại. */
function marking(me: Cultivator): { isMarked: (t: Target) => boolean; update: (targets: Target[]) => void } {
  const scan = new Scan();
  return {
    isMarked: (t) => scan.marks.has(t),
    update(targets) {
      const blade = me.arts.some((a) => a.id === 'mindblade');
      if (!blade && !me.activeSides.includes('moon-mirror')) return;
      if (blade && !scan.marks.size) me.scan();
      scan.update(STEP, me, targets, []);
    },
  };
}

function fight(species: Species, stage: Stage, technique: Technique, guards: boolean, scriptures: Scripture[] = [], leaps = false, chief = false): string {
  const me = hero(stage, technique);
  study(me, scriptures);
  const { body } = me;
  const pack = Array.from({ length: species.flock?.[0] ?? 1 }, (_, i) => new Beast(species, `b${i}`, { x: 1080 + i * 9, y: 1000 }, 0, () => true, chief));
  const marks = marking(me);
  const combat = new Combat(me, () => pack.flatMap((b) => [b, ...b.images]), marks.isMarked);
  const assist = flanked(me, combat, pack);
  /** Người thật chỉ canh chuẩn được chừng một nửa số đòn: nửa kia thì giơ đỡ sớm, hoặc nhảy trượt. */
  let struck = 0;
  let warned = false;
  const sharp = () => !parries(scriptures) || hash2(struck, 3, 1 + luck * 7) > 0.5;
  const soon = (b: Beast) => b.rushing || (b.threat > 0 && b.threat * species.windup < (sharp() ? 0.25 : 0.5));
  let time = 0;
  for (; time < LONGEST_FIGHT && !me.dead && pack.some((b) => !b.down); time += STEP) {
    const alert = pack.some(soon);
    if (alert && !warned) struck++;
    warned = alert;
    if (leaps && alert && !me.nirvana && hash2(struck, 3, 2 + luck * 7) > 0.5 && body.lift === 0) me.jump();
    const danger = guards && alert && !me.nirvana;
    const beast = pack.filter((b) => !b.down).sort((a, b) => Math.hypot(a.x - body.x, a.y - body.y) - Math.hypot(b.x - body.x, b.y - body.y))[0];
    if (danger !== me.guarding) me.setGuard(danger);
    const near = Math.hypot(beast.x - body.x, beast.y - body.y) < 60;
    if (!me.guarding && near) performed(combat, beast, scriptures, (s) => worthwhile(s, me, combat, beast));
    assist(beast, !alert && near);
    if (!me.guarding && !me.nirvana && body.swinging <= 0 && !combat.flurry && !body.dashing) {
      const dx = beast.x - body.x;
      if (Math.abs(dx) < REACH + species.girth - 2 && Math.abs(beast.y - body.y) < 9) {
        body.stop();
        body.facingLeft = dx < 0;
        combat.attack();
      } else me.walkTo({ x: beast.x - Math.sign(dx || 1) * (REACH + species.girth - 10), y: beast.y });
    }
    me.update(STEP);
    marks.update(combat.targets);
    combat.update(STEP);
    combat.effects = [];
  }
  if (me.dead) return 'chết';
  const health = `${Math.round((me.health / me.maxHealth) * 100)}%`;
  return pack.every((b) => b.down) ? `${health} ${Math.round(time)}s` : `hoà ${health}`;
}

/** Mang phụ bảo vào trận và ghi sổ. Hàm trả về chạy mỗi bước: quét thần thức cho Minh Nguyệt Kính, thuấn di xuyên qua kẻ địch nếu đang yên. */
function flanked(me: Cultivator, combat: Combat, foes: Target[]): (foe: Target | undefined, calm: boolean) => void {
  flank.forEach((id, slot) => {
    me.take(id);
    const block = combat.setSide(slot, id);
    if (block) throw new Error(`Không mang được ${id}: ${block}`);
  });
  for (const foe of foes) {
    const hurt = foe.hurt.bind(foe);
    foe.hurt = (amount) => {
      const dealt = hurt(amount);
      ledger.dealt += dealt;
      return dealt;
    };
  }
  let { health } = me;
  return (foe, calm) => {
    ledger.time += STEP;
    ledger.mana += (me.mana / me.maxMana) * STEP;
    ledger.lost += Math.max(0, health - me.health) / me.maxHealth;
    health = me.health;
    if (!foe || foe.hidden || Math.hypot(foe.x - me.body.x, foe.y - me.body.y) > 120) return;
    if (me.activeSides.includes('moon-mirror') && !combat.side.rests['moon-mirror']) me.scan();
    if (!agile || !calm || me.guarding || me.nirvana) return;
    const away = Math.hypot(foe.x - me.body.x, foe.y - me.body.y) || 1;
    combat.useArt('blink', { x: foe.x + ((foe.x - me.body.x) / away) * (REACH + foe.girth), y: foe.y + ((foe.y - me.body.y) / away) * (REACH + foe.girth) });
  };
}

/** Đọc các thiên rồi gắn kỹ năng của chúng vào phím 1, 2. */
function study(me: Cultivator, scriptures: Scripture[]): void {
  scriptures.forEach((s, slot) => {
    me.study(s);
    me.assign(slot, s.art.id);
  });
  me.health = me.maxHealth;
}

/** Ra kỹ năng đầu tiên đang đáng ra mà dùng được; trả về false nếu không có. */
const performed = (combat: Combat, foe: Target, scriptures: Scripture[], ready: (s: Scripture) => boolean) =>
  scriptures.some((s, slot) => ready(s) && (combat.lock.hold(foe), combat.useArt(ART_SLOTS[slot])) === undefined);

/** Kỹ năng để giữ mình thì lúc mất máu mới dùng; kỹ năng trốn hay lừa thì người máy không biết dùng. */
const SHELTERS = new Set(['heal', 'flames', 'ice-shell', 'stone-skin', 'mist-form']);
const TRICKS = new Set(['bind', 'feign', 'dash', 'decoy', 'ambush']);
const kitted = (me: Cultivator, combat: Combat, foe: Target) =>
  fullKit && ART_SLOTS.some((slot, i) => {
    const art = me.loadout[i];
    if (!art || TRICKS.has(art.id) || (SHELTERS.has(art.id) && me.health > me.maxHealth * 0.7)) return false;
    combat.lock.hold(foe);
    return combat.useArt(slot, { x: foe.x, y: foe.y }) === undefined;
  });

function wield(me: Cultivator, treasure: Treasure, natal?: number): void {
  me.take(treasure.id);
  me.equip(treasure.id);
  if (natal) me.natal = { id: treasure.id, nurture: [0, ...NURTURE_MARKS][natal - 1] };
}

type Style = 'lao vào chém' | 'chỉ biết đỡ' | 'né được hai phần ba' | 'né mọi vùng đỏ';

/** Đánh boss bằng đòn thường, có pháp bảo thì hồi xong lúc nào ra đòn lúc đó: bao nhiêu lần thắng, còn bao nhiêu máu, mất bao lâu. */
function fightBoss(design: BossDesign, stage: Stage, technique: Technique, style: Style, treasure?: Treasure, natal?: number, scriptures: Scripture[] = []): string {
  const me = hero(stage, technique);
  study(me, scriptures);
  if (treasure) wield(me, treasure, natal);
  const { body } = me;
  const boss = createBoss(design, { x: 1100, y: 1000 }, () => true);
  const marks = marking(me);
  const combat = new Combat(me, () => [boss, ...boss.pack, ...boss.pillars], marks.isMarked);
  const assist = flanked(me, combat, [boss]);
  /** Nhiều vùng đỏ cùng lúc thì phải tìm chỗ trống, chứ không chỉ bước ra khỏi một vùng. */
  const crowded = () => boss.pools.length > 0 || design.id === 'stone-king' || design.id === 'void-beast' || design.id === 'beast-emperor';
  const dodges = style === 'né được hai phần ba' || style === 'né mọi vùng đỏ';
  /** Chỗ sẽ dính đòn, dính độc hoặc lọt vào khe nứt. */
  const unsafe = (p: Point, margin = 0) => boss.zones.some((z) => z.omen.kind !== 'wave' && covers(z.omen, p)) || boss.pools.some((pool) => covers({ kind: 'ring', ...pool, radius: pool.radius + margin }, p)) || boss.rifts.some((r) => Math.hypot(r.x - p.x, r.y - p.y) < 18);
  /** Chỗ an toàn gần nhất quanh người, ưu tiên phía ít phải đổi ý và không ra khỏi vòng đấu. Đã chọn thì đi tới nơi. */
  let haven: Point | undefined;
  const refuge = (): Point | undefined => {
    if (haven && !unsafe(haven, 3)) return haven;
    const cost = (p: Point) => Math.hypot(p.x - boss.x, p.y - boss.y) * -0.2 + Math.max(0, Math.hypot(p.x - boss.lair.x, p.y - boss.lair.y) - 200);
    for (let far = 16; far <= 128; far += 8) {
      const spots = Array.from({ length: 16 }, (_, i) => ({ x: body.x + Math.cos((i * Math.PI) / 8) * far, y: body.y + Math.sin((i * Math.PI) / 8) * far })).filter((p) => !unsafe(p, 5));
      if (spots.length) return (haven = spots.sort((a, b) => cost(a) - cost(b))[0]);
    }
    return undefined;
  };
  /** Đã gặp mấy vùng đỏ; chừng một phần ba số đó là không kịp né. */
  let seen = 0;
  let warned = false;
  /** Vòng lửa nào thì nhảy kịp: xét một lần lúc nó sắp tới chân. */
  const leapt = new Map<number, boolean>();
  /** Mép vòng lửa còn cách người chừng này; đã qua rồi thì là số âm. */
  const gapTo = (z: Zone) => (z.omen.kind === 'wave' ? Math.hypot(body.x - z.omen.x, (body.y - z.omen.y) / 0.8) - z.omen.radius : -1);
  /** Kỹ năng của thiên có đáng ra lúc này không: chém liền thì phải vừa tầm, nhảy vọt thì chỗ đáp phải yên. */
  const handy = ({ art }: Scripture) => {
    const [dx, dy] = [boss.x - body.x, boss.y - body.y];
    if (art.id === 'flurry') return Math.abs(dx) < REACH + boss.girth && Math.abs(dy) < 9;
    return Math.hypot(dx, dy) < 60 + boss.girth && (art.id !== 'vault' || !unsafe({ x: boss.x + Math.sign(dx || 1) * (REACH + boss.girth - 8), y: boss.y }, 5));
  };
  let time = 0;
  for (; time < 300 && !me.dead && !boss.down; time += STEP) {
    const wolves = boss.pack.filter((w) => !w.down);
    const bitten = wolves.some((w) => w.threat > 0 && w.threat * w.species.windup < 0.25);
    const inside = boss.zones.filter((z) => z.omen.kind !== 'wave' && covers(z.omen, body));
    const waves = boss.zones.map(gapTo).filter((gap) => gap >= 0);
    if (inside.length > 0 && !warned) seen++;
    warned = inside.length > 0;
    const early = parries(scriptures) && hash2(seen, 3, 1 + luck * 7) < 0.5 ? 0.7 : 0.3;
    const soon = inside.some((z) => z.left < early) || waves.some((gap) => gap < 20) || boss.lunging;
    const guard = !me.nirvana && style !== 'lao vào chém' && (bitten || (style === 'chỉ biết đỡ' && soon));
    if (guard !== me.guarding) me.setGuard(guard);
    const danger = dodges && inside.length > 0 && (style === 'né mọi vùng đỏ' || hash2(seen, 5, luck * 7) > 1 / 3);
    if (dodges && !me.guarding && !me.nirvana && body.lift === 0 && waves.some((gap) => gap < 12)) {
      // Mỗi vòng cách nhau hơn một giây, nên cứ mỗi giây tính là một vòng.
      const wave = Math.round(time);
      if (!leapt.has(wave)) leapt.set(wave, style === 'né mọi vùng đỏ' || hash2(wave, 9, luck * 7) > 1 / 3);
      if (leapt.get(wave)) me.jump();
    }
    assist(boss, !boss.zones.length && !boss.pools.length);
    const poisoned = dodges && boss.pools.some((pool) => covers({ kind: 'ring', ...pool }, body));
    if (!danger && !poisoned) haven = undefined;
    if (me.nirvana) {
      // Đang ngồi trong sen lửa thì không gì làm mất máu, cứ ngồi cho hết.
    } else if (crowded() && (danger || (poisoned && !inside.length))) {
      const spot = refuge();
      if (spot && (poisoned || inside.some((z) => z.left < 0.75))) me.walkTo(spot);
    } else if (danger) {
      // Người thật phản ứng chậm hơn máy một nhịp.
      if (inside.some((z) => z.left < 0.75)) {
        // Đường lao thì bước ngang ra, vòng tròn thì lùi thẳng khỏi tâm.
        const { omen } = inside[0];
        const [ax, ay] = omen.kind === 'lane' ? [-omen.dy, omen.dx] : [body.x - omen.x, body.y - omen.y || 1];
        const length = Math.hypot(ax, ay);
        const off = ((body.x - omen.x) * ax + (body.y - omen.y) * ay) / length;
        const home = (boss.lair.x - body.x) * ax + (boss.lair.y - body.y) * ay;
        const side = omen.kind === 'lane' && (Math.abs(off) < 4 ? home : off) < 0 ? -1 : 1;
        const best = { x: body.x + (ax / length) * side * 60, y: body.y + (ay / length) * side * 60 };
        me.walkTo(best);
      }
    } else if (combat.flurry || (scriptures.length && body.dashing)) {
      // Đang chém liền hay đang nhảy vọt thì để yên cho xong.
    } else if (!me.guarding && !boss.hidden && !boss.pillars.some((p) => !p.down) && performed(combat, boss, scriptures, (s) => handy(s) && worthwhile(s, me, combat, boss))) {
      // Đã ra kỹ năng của thiên.
    } else if (!me.guarding && !boss.hidden && !boss.pillars.some((p) => !p.down) && Math.hypot(boss.x - body.x, boss.y - body.y) < 80 && kitted(me, combat, boss)) {
      // Đã ra kỹ năng của công pháp.
    } else if (!me.guarding && combat.shining) {
      // Gương đang chiếu thì đứng yên mà rọi vào boss.
      body.stop();
      combat.aim = boss.hidden ? undefined : { x: boss.x, y: boss.y - boss.height * 0.3 };
    } else if (!me.guarding && treasure && !boss.hidden && Math.hypot(boss.x - body.x, boss.y - body.y) < 90 && combat.useArt('strike', { x: boss.x, y: boss.y }) === undefined) {
      body.stop();
    } else if (!me.guarding && body.swinging <= 0) {
      const pillar = boss.pillars.filter((p) => !p.down).sort((a, b) => Math.hypot(a.x - body.x, a.y - body.y) - Math.hypot(b.x - body.x, b.y - body.y))[0];
      const foe = pillar ?? wolves.find((w) => Math.hypot(w.x - body.x, w.y - body.y) < 40) ?? boss;
      if (pillar) combat.lock.hold(pillar);
      else combat.lock.release();
      const dx = foe.x - body.x;
      if (Math.abs(dx) < REACH + foe.girth - 2 && Math.abs(foe.y - body.y) < 9) {
        body.stop();
        body.facingLeft = dx < 0;
        combat.attack();
      } else {
        const sides = [-1, 1].map((side) => ({ x: foe.x + side * Math.sign(dx || 1) * (REACH + foe.girth - 10), y: foe.y }));
        const spot = dodges ? sides.slice(0, crowded() ? 2 : 1).find((p) => !unsafe(p)) : sides[0];
        /** Bước tới mà đường đi vướng vùng đỏ hay vũng độc thì đứng chờ. */
        const clear = (p: Point) => !crowded() || ![12, 24, 36].some((far) => {
          const away = Math.hypot(p.x - body.x, p.y - body.y) || 1;
          return far < away + 12 && unsafe({ x: body.x + ((p.x - body.x) / away) * Math.min(far, away), y: body.y + ((p.y - body.y) / away) * Math.min(far, away) });
        });
        if (spot && (!dodges || clear(spot))) me.walkTo(spot);
        else body.stop();
      }
    }
    me.update(STEP);
    marks.update(combat.targets);
    combat.update(STEP);
    combat.effects = [];
  }
  if (me.dead) return `chết, boss ${Math.round((boss.health / boss.maxHealth) * 100)}%`;
  return `${boss.down ? '' : 'hoà '}${Math.round((me.health / me.maxHealth) * 100)}% ${Math.round(time)}s`;
}

/** Đo ở những bậc quanh sức của từng boss. */
const BOSS_STAGES: Record<BossId, number[]> = { 'wolf-king': [7, 9, 10, 11, 14], 'toad-king': [11, 13, 15, 17, 20], 'ape-king': [17, 20, 22, 24, 27], 'stone-king': [21, 23, 25, 27, 30], 'void-beast': [23, 25, 28, 30, 31], 'beast-emperor': [33, 35, 37, 38, 40] };

/** Đo riêng boss: npm run balance -- boss, thêm mã boss thì chỉ đo con đó. */
function measureBosses(): void {
  const only = BOSSES.filter((b) => process.argv.includes(b.id));
  for (const design of only.length ? only : BOSSES) {
    console.log(`\n${design.name}, đòn thường: máu còn lại và số giây`);
    const stages = BOSS_STAGES[design.id];
    for (const technique of TECHNIQUES) {
      for (const style of ['lao vào chém', 'chỉ biết đỡ', 'né được hai phần ba', 'né mọi vùng đỏ'] as const) {
        console.log(`  ${`${technique.name}, ${style}`.padEnd(40)}` + stages.map((i) => `${STAGES[i].id}: ${fightBoss(design, STAGES[i], technique, style)}`.padEnd(38)).join(''));
      }
    }
  }
}

/** Dãy số giả ngẫu nhiên, để lần đo nào cũng ra như nhau. */
const dice = (seed: number) => {
  let n = 0;
  return () => hash2(seed, n++, 77);
};

/** Đấu với kiếp tu, mỗi người hơn mình một số bậc trong gaps, bằng đòn thường; hộ vệ và người truy sát đánh y như vậy. guards là biết giữ W khi nó sắp ra đòn, và bước ra khỏi đường kiếm. */
function fightRovers(rank: number, gaps: number[], technique: Technique, guards: boolean): string {
  const me = hero(STAGES[rank], technique);
  const { body } = me;
  const foes = gaps.map((gap, i) => {
    const theirs = Math.min(STAGES.length - 1, rank + gap);
    const design = { ...meetRover('robber', rank, dice(1)), rank: theirs, level: STAGES[theirs].level };
    return new Rover(design, [{ x: 1080 + i * 30, y: 1000 }], 0, 1, { navigator: flat, costAt: () => 1, isCalm: () => false }, dice(2 + i));
  });
  const combat = new Combat(me, () => foes);
  for (const foe of foes) foe.hurt(1);
  let time = 0;
  for (; time < LONGEST_FIGHT && !me.dead && foes.some((f) => !f.down); time += STEP) {
    const danger = guards && foes.some((f) => f.threat > 0 && f.threat < 0.4);
    const lane = foes.map((f) => f.omen).find((o) => o?.kind === 'lane' && covers(o, body));
    if (danger !== me.guarding) me.setGuard(danger);
    if (!me.guarding && body.swinging <= 0) {
      if (guards && lane) me.walkTo({ x: body.x, y: body.y + 30 });
      else combat.press();
    }
    me.update(STEP);
    combat.update(STEP);
    combat.effects = [];
  }
  const left = foes.reduce((sum, f) => sum + f.health, 0) / foes.reduce((sum, f) => sum + f.maxHealth, 0);
  return me.dead ? `chết, địch còn ${Math.round(left * 100)}%` : `${left ? 'hoà ' : ''}${Math.round((me.health / me.maxHealth) * 100)}% ${Math.round(time)}s`;
}

/** Đo riêng tu sĩ qua đường: npm run balance -- tu-si */
function measureRovers(): void {
  const ranks = [3, 6, 10, 14, 20, 25, 30, 35, 40];
  console.log('\nĐẤU KIẾP TU, NGƯỜI TRUY SÁT, HỘ VỆ bằng đòn thường: máu còn lại và số giây');
  for (const technique of TECHNIQUES) {
    for (const guards of [false, true]) {
      for (const gaps of [[1], [3], [0, 1]]) {
        const cells = ranks.map((rank) => `${STAGES[rank].id}: ${fightRovers(rank, gaps, technique, guards)}`);
        console.log(`  ${`${technique.name}, ${guards ? 'biết đỡ' : 'lao vào chém'}, ${gaps.length > 1 ? 'hai hộ vệ' : `hơn ${gaps[0]} bậc`}`.padEnd(46)}${cells.map((c) => c.padEnd(36)).join('')}`);
      }
    }
  }
  console.log('\nĐỒ RƠI, linh thạch trung bình');
  for (const kind of ['drifter', 'robber', 'merchant', 'guard'] as const) {
    console.log(`  ${kind}: ` + ranks.map((rank) => {
      const all = Array.from({ length: 200 }, (_, i) => rollSpoils(meetRover(kind, rank, dice(i)), dice(i + 500)).stones);
      return `${STAGES[rank].id} ${Math.round(all.reduce((a, b) => a + b) / all.length)}`;
    }).join(', '));
  }
}

/** Đo riêng đòn pháp bảo: npm run balance -- phap-bao, thêm mã pháp bảo hay mã boss thì chỉ đo những thứ đó. Sức tính bằng số nhát thường, lên bia đứng yên trước mặt. */
function measureTreasures(): void {
  const technique = TECHNIQUES[0];
  console.log('\nĐÒN PHÁP BẢO, đo ở tầng 5 Kim Đan, món Nguyên Anh thì ở tầng 5 Nguyên Anh: một lần ra đòn bằng mấy nhát thường (một bia, ba bia đứng gần), và mỗi phút');
  const picked = TREASURES.filter((t) => process.argv.includes(t.id));
  const treasures = picked.length ? picked : TREASURES;
  for (const treasure of treasures) {
    for (const natal of [undefined, 1, 3]) {
      const power = (count: number) => {
        const me = hero(stageById(treasure.grade === 3 ? 'nguyen-anh-5' : 'kim-dan-5'), technique);
        wield(me, treasure, natal);
        const bear = { ...SPECIES.find((s) => s.id === 'bear')!, health: 1e6, damage: 0, speed: 0 };
        const pack = Array.from({ length: count }, (_, i) => new Beast(bear, `b${i}`, { x: 1045 + i * 14, y: 1000 + (i % 2) * 10 }, 0, () => true));
        // Cộng dồn từng đòn, vì con bị cuốn ra xa thì về tổ và hồi đầy máu.
        let total = 0;
        for (const b of pack) {
          const hurt = b.hurt.bind(b);
          b.hurt = (amount) => {
            const dealt = hurt(amount);
            total += dealt;
            return dealt;
          };
        }
        const combat = new Combat(me, () => pack);
        combat.useArt('strike', { x: pack[0].x, y: pack[0].y });
        for (let t = 0; t < 16; t += STEP) {
          // Kiếm Hạp phải chém mới phóng kiếm; nhát chém thì không tính vào sức của đòn.
          if (combat.casket) {
            const before = total;
            combat.attack();
            total = before;
          }
          me.update(STEP);
          combat.update(STEP);
          combat.effects = [];
        }
        const { strike, attackPower } = me;
        return { hits: total / attackPower, strike: strike! };
      };
      const [one, three] = [power(1), power(3)];
      const each = 60 / one.strike.cooldown;
      console.log(`  ${`${one.strike.name}${natal ? `, bản mệnh cấp ${natal}` : ''}`.padEnd(32)}một ${one.hits.toFixed(1).padStart(5)}  ba ${three.hits.toFixed(1).padStart(5)}  mỗi phút ${(one.hits * each).toFixed(0).padStart(4)} / ${(three.hits * each).toFixed(0).padStart(4)}  linh lực ${one.strike.mana}, hồi ${one.strike.cooldown} giây`);
    }
  }
  console.log('\nĐẤU BOSS có dùng phím 4: máu còn lại và số giây');
  for (const [id, stageIndex] of [['ape-king', 22], ['stone-king', 25], ['void-beast', 28], ['beast-emperor', 38]] as const) {
    if (BOSSES.some((b) => process.argv.includes(b.id)) && !process.argv.includes(id)) continue;
    const design = BOSSES.find((b) => b.id === id)!;
    for (const style of ['né được hai phần ba', 'né mọi vùng đỏ'] as const) {
      const cell = (treasure?: Treasure, natal?: number) => TECHNIQUES.map((t) => fightBoss(design, STAGES[stageIndex], t, style, treasure, natal).padEnd(16)).join('');
      console.log(`  ${design.name}, ${STAGES[stageIndex].name}, ${style} (${TECHNIQUES.map((t) => t.name).join(' | ')})`);
      console.log(`    ${'không pháp bảo'.padEnd(34)}${cell()}`);
      for (const treasure of treasures.filter((t) => STAGES[stageIndex].level >= GRADE_LEVELS[t.grade])) for (const natal of [undefined, 1, 3]) console.log(`    ${`${(natal ? treasure.natalStrike : treasure.strike).name}${natal ? `, bản mệnh cấp ${natal}` : ''}`.padEnd(34)}${cell(treasure, natal)}`);
    }
  }
}

/** Khảm đầy món đang cầm bằng thú hồn cấp grade: Tạp linh căn lấy lần lượt các hệ trong order, Thiên linh căn thì hệ của mình. */
function adorn(me: Cultivator, grade: SoulGrade, order: readonly ElementId[]): void {
  for (const id of order) {
    me.take(soulId(id, grade));
    me.inlay(me.treasure!.id, soulId(id, grade));
  }
  me.health = me.maxHealth;
  me.mana = me.maxMana;
}

/** Phần sát thương do pháp bảo tung ra trong một trận, ước theo bảng đòn pháp bảo. */
const RELIC_SHARE = 0.4;

/**
 * Tạp linh căn so với Thiên linh căn khi cùng bậc: sức đánh × sức chịu đòn, lấy Thiên linh căn làm 100.
 * Không tính tốc độ tu luyện, linh lực và hồi khí huyết, nên hệ Thuỷ và Mộc trông yếu hơn thực tế; số đáng tin nhất là so với hệ mạnh nhất.
 */
function measureSouls(): void {
  const technique = TECHNIQUES[0];
  const all = ELEMENTS.map((e) => e.id);
  /** Hoả, Thổ, Kim trước, vì đánh mạnh và trâu là thứ ai cũng thiếu. */
  const order: ElementId[] = ['hoa', 'tho', 'kim', 'thuy', 'moc'];
  const worth = (me: Cultivator, foe?: ElementId) => {
    const hit = me.attackPower * (1 - RELIC_SHARE) + me.treasurePower * RELIC_SHARE;
    return hit * (overcomes(me.strikeElement, foe) ? 1 + OVERCOME : 1) * (me.maxHealth / (1 - (me.cycling ? CYCLE.armor : 0)));
  };
  console.log('\nTHÚ HỒN: sức đánh × sức chịu đòn của Tạp linh căn, Thiên linh căn cùng bậc là 100 (hệ mạnh nhất / trung bình năm hệ)');
  for (const [stage, treasure, grade] of [['truc-co-1', 'flying-sword', 1], ['truc-co-8', 'flying-sword', 2], ['kim-dan-5', 'mountain-seal', 2], ['kim-dan-8', 'mountain-seal', 3], ['nguyen-anh-1', 'sword-casket', 3], ['nguyen-anh-8', 'sword-casket', 3]] as const) {
    const make = (id: string, souls: boolean) => {
      const me = hero(stageById(stage), technique, 1, rootById(id));
      wield(me, TREASURES.find((t) => t.id === treasure)!);
      if (souls) adorn(me, grade, order);
      return me;
    };
    const mean = (values: number[]) => values.reduce((a, b) => a + b, 0) / values.length;
    const heavenly = ROOTS.filter((r) => r.heavenly);
    /** foes: gặp đều cả năm hệ. */
    const against = (souls: boolean) => {
      const each = heavenly.map((r) => mean(all.map((foe) => worth(make(r.id, souls), foe))));
      return [Math.max(...each), mean(each)];
    };
    const poor = make('tap', true);
    const best = mean(all.map((foe) => Math.max(...poor.elements.map((lead) => (poor.setLead(treasure, lead), worth(poor, foe))))));
    const share = (v: number, of: number[]) => ` ${of.map((o) => Math.round((v / o) * 100)).join(' / ')}`.padEnd(12);
    console.log(`  ${STAGES.find((s) => s.id === stage)!.name.padEnd(20)} chưa khảm${share(worth(make('tap', false)), against(false))}   khảm cấp ${grade}, không chọn hệ khắc${share(worth(poor), against(true))}   chọn đúng hệ${share(best, against(true))}`);
  }
}

/** Đo riêng đồng đạo: npm run balance -- dong-dao. Mốc năm là lúc Tạp linh căn ngồi suốt ở linh địa đầy Luyện Khí, Trúc Cơ, Kim Đan, và về sau. */
function measurePeers(): void {
  const worlds = 400;
  const marks = [17, 45, 82, 120, 160, 300];
  const all = Array.from({ length: worlds }, (_, i) => new Peers(`do-${i}`, START_AGE * 365));
  console.log(`\nĐỒNG ĐẠO, trung bình ${worlds} ván: số người ở mỗi cảnh giới, bậc người đứng đầu (kém / giữa / giỏi), tin đồn và người đã thay; phần đang cần đan, và phần hơn bậc người chơi chăm ngồi linh địa (ghi thù thì tìm tới được)`);
  /** Người chơi Tạp linh căn ngồi suốt ở linh địa thì tới mốc đó ở bậc này. */
  const mine = [10, 20, 30, 40, 40, 40];
  let told = 0;
  let from = 0;
  for (const mark of marks) {
    for (; from < mark; from++) for (const peers of all) told += peers.pass((START_AGE + from + 1) * 365).length;
    const realms = [0, 1, 2, 3].map((r) => (all.reduce((sum, p) => sum + p.living.filter((x) => realmOf(STAGES[x.rank]) === r).length, 0) / worlds).toFixed(1));
    const tops = all.map((p) => Math.max(...p.living.map((x) => x.rank))).sort((a, b) => a - b);
    const share = (is: (p: Peer, peers: Peers) => boolean) => `${Math.round((all.reduce((sum, peers) => sum + peers.living.filter((p) => is(p, peers)).length, 0) / worlds / PEER_COUNT) * 100)}%`;
    const gone = all.reduce((sum, p) => sum + p.record().next - p.living.length, 0) / worlds;
    console.log(`  năm ${String(mark).padEnd(4)} Luyện Khí ${realms[0]}, Trúc Cơ ${realms[1]}, Kim Đan ${realms[2]}, Nguyên Anh ${realms[3]}; ${[0.1, 0.5, 0.9].map((q) => STAGES[tops[Math.floor(q * worlds)]].id).join(' / ')}; ${(told / worlds).toFixed(1)} tin, ${gone.toFixed(1)} người; cần đan ${share((p, peers) => peers.wants(p.id) !== undefined)}, hơn bậc ${share((p) => p.rank > mine[marks.indexOf(mark)])}`);
  }
}

/**
 * Đo riêng các thiên trong phần chữ ẩn: npm run balance -- cong-phap, thêm 1 (Trúc Cơ) hoặc 2 (Kim Đan) thì chỉ đo bậc đó. So với cùng người đó khi chưa đọc thiên nào, không dùng kỹ năng nào khác.
 * Mỗi ô là nhiều trận với vận may khác nhau: số trận thắng, máu còn lại và số giây trung bình của những trận thắng; thua cả thì là máu boss còn lại.
 */
function measureScriptures(grade: Grade): void {
  const choices = [undefined, ...SCRIPTURES.filter((s) => s.grade === grade)];
  const label = (s: Scripture | undefined) => (s ? s.name : 'chưa đọc').padEnd(24);
  const games = 12;
  const cell = (play: () => string) => {
    const ends: string[] = [];
    for (luck = 0; luck < games; luck++) ends.push(play());
    luck = 0;
    const mean = (values: number[]) => Math.round(values.reduce((a, b) => a + b, 0) / (values.length || 1));
    const wins = ends.map((e) => /^(\d+)% (\d+)s$/.exec(e)).filter((m) => m !== null);
    if (!wins.length) return `thua, còn ${mean(ends.map((e) => Number(/boss (\d+)%/.exec(e)?.[1] ?? 100)))}%`.padEnd(18);
    return `${wins.length}/${games} ${mean(wins.map((m) => Number(m[1])))}% ${mean(wins.map((m) => Number(m[2])))}s`.padEnd(18);
  };
  const stages = { 1: ['truc-co-1', 'truc-co-5', 'truc-co-9'], 2: ['kim-dan-1', 'kim-dan-5', 'kim-dan-9'], 3: ['nguyen-anh-1', 'nguyen-anh-5', 'nguyen-anh-9'] }[grade].map(stageById);
  for (const [manner, guards, leaps] of [['biết đỡ', true, false], ['nhảy trúng một nửa', false, true]] as const) {
    console.log(`\nMỘT CON HAY MỘT ĐÀN, ${manner}: ${stages.map((s) => s.id).join(' | ')}`);
    for (const id of ({ 1: ['bear', 'bat', 'fiend', 'leopard'], 2: ['bat', 'fiend', 'leopard', 'wyrm'], 3: ['leopard', 'wyrm'] } as const)[grade]) {
      const species = SPECIES.find((s) => s.id === id)!;
      // Đỡ chuẩn không dùng khi chỉ nhảy, nên khỏi đo.
      for (const scripture of choices) if (!leaps || !scripture?.parry) console.log(`  ${species.name.padEnd(16)}${label(scripture)}${stages.map((s) => cell(() => fight(species, s, TECHNIQUES[0], guards, scripture ? [scripture] : [], leaps))).join('')}`);
    }
  }
  const dens: [BossId, number[]][] = grade === 1 ? [['toad-king', [15, 17]], ['ape-king', [22, 24]], ['stone-king', [25]]] : grade === 3 ? [['beast-emperor', [34, 38]]] : [['ape-king', [22, 24]], ['stone-king', [25]], ['void-beast', [28]], ['beast-emperor', [38]]];
  for (const [id, at] of dens) {
    const design = BOSSES.find((b) => b.id === id)!;
    console.log(`\n${design.name}: ${at.map((i) => STAGES[i].id).join(' | ')}`);
    for (const style of ['chỉ biết đỡ', 'né được hai phần ba', 'né mọi vùng đỏ'] as const) {
      for (const scripture of choices) console.log(`  ${style.padEnd(22)}${label(scripture)}${at.map((i) => cell(() => fightBoss(design, STAGES[i], TECHNIQUES[0], style, undefined, undefined, scripture ? [scripture] : []))).join('')}`);
    }
  }
}

/** Boss Kim Đan trở lên với người đã đọc đủ các thiên tới cảnh giới đó: trung bình mọi cách ghép, bên cạnh người chưa đọc gì. npm run balance -- cong-phap du */
function measurePairs(): void {
  const pairs = SCRIPTURES.filter((a) => a.grade === 1).flatMap((a) => SCRIPTURES.filter((b) => b.grade === 2).map((b) => [a, b]));
  const triples = pairs.flatMap((pair) => SCRIPTURES.filter((c) => c.grade === 3).map((c) => [...pair, c]));
  const games = 4;
  const tally = (design: BossDesign, stage: Stage, style: Style, choices: Scripture[][]) => {
    const ends: string[] = [];
    for (const scriptures of choices) for (luck = 0; luck < (choices.length > 1 ? games : 12); luck++) ends.push(fightBoss(design, stage, TECHNIQUES[0], style, undefined, undefined, scriptures));
    luck = 0;
    const wins = ends.map((e) => /^(\d+)% (\d+)s$/.exec(e)).filter((m) => m !== null);
    const mean = (i: number) => Math.round(wins.reduce((sum, m) => sum + Number(m[i]), 0) / (wins.length || 1));
    return `thắng ${Math.round((wins.length / ends.length) * 100)}%, còn ${mean(1)}% ${mean(2)}s`.padEnd(30);
  };
  console.log('\nBOSS: chưa đọc thiên nào | đủ Trúc Cơ, Kim Đan | đủ cả ba');
  for (const [id, at] of [['ape-king', 22], ['stone-king', 25], ['void-beast', 28], ['beast-emperor', 38]] as const) {
    const design = BOSSES.find((b) => b.id === id)!;
    for (const style of ['chỉ biết đỡ', 'né được hai phần ba', 'né mọi vùng đỏ'] as const) console.log(`  ${design.name.padEnd(24)}${style.padEnd(22)}${tally(design, STAGES[at], style, [[]])}${tally(design, STAGES[at], style, pairs)}${id === 'beast-emperor' ? tally(design, STAGES[at], style, triples) : ''}`);
  }
}

/** Tâm đắc của đời trước rút ngắn việc ngồi thiền ở linh địa bao nhiêu, khi đời trước đi hết cảnh giới đó. */
function measureLegacy(): void {
  console.log('TÂM ĐẮC, linh địa, qi 4: không có | có');
  for (const technique of TECHNIQUES) {
    console.log(`\n  ${technique.name}`);
    console.log(`  Luyện Khí: ${sit(technique, 4)} | ${sit(technique, 4, POOR_ROOT, STAGES[11])}`);
    console.log(`  Trúc Cơ:   ${sitRealm('truc-co-1', 'core', technique, 4, 40)} | ${sitRealm('truc-co-1', 'core', technique, 4, 40, POOR_ROOT, STAGES[21])}`);
    console.log(`  Kim Đan:   ${sitRealm('kim-dan-1', 'soul', technique, 4, 80)} | ${sitRealm('kim-dan-1', 'soul', technique, 4, 80, POOR_ROOT, STAGES[31])}`);
    console.log(`  Nguyên Anh: ${sitRealm('nguyen-anh-1', undefined, technique, 4, 130)} | ${sitRealm('nguyen-anh-1', undefined, technique, 4, 130, POOR_ROOT, STAGES.at(-1))}`);
  }
}

/** Con canh từng hạng hang, cho người ở những bậc đáng ra phải tới đó. Đo riêng: npm run balance -- co-duyen */
function measureKeepers(): void {
  console.log('\nCON CANH HANG, đòn thường: máu còn lại và số giây');
  const STAGES_BY_RANK: Record<FortuneRank, string[]> = {
    1: ['luyen-khi-2', 'luyen-khi-4', 'luyen-khi-6', 'luyen-khi-8', 'luyen-khi-10'],
    2: ['truc-co-1', 'truc-co-3', 'truc-co-5', 'truc-co-7', 'truc-co-10'],
    3: ['kim-dan-1', 'kim-dan-3', 'kim-dan-5', 'kim-dan-7', 'kim-dan-10'],
  };
  const { lairs } = new Keepers(placesOf(HOME), () => true);
  const kinds = new Map(lairs.map((l) => [`${l.place.rank}${l.species.id}`, l]));
  for (const { place, species, rank } of [...kinds.values()].sort((a, b) => a.place.rank - b.place.rank)) {
    console.log(`\n  Hạng ${place.rank}, ${species.name} đầu đàn (${STAGES[rank].name})`);
    const row = (label: string, each: (stage: Stage) => string) => console.log(`    ${label.padEnd(50)}` + STAGES_BY_RANK[place.rank].map((id) => `${id}: ${each(stageById(id))}`.padEnd(26)).join(''));
    for (const technique of TECHNIQUES) for (const guards of [false, true]) row(`${technique.name}, ${guards ? 'biết đỡ' : 'không đỡ'}`, (stage) => fight(species, stage, technique, guards, [], false, true));
    // Từ Trúc Cơ thì người chơi đã đọc một thiên, lên Kim Đan thì hai.
    const read = ([1, 2] as const).filter((grade) => grade < place.rank).map((grade) => SCRIPTURES.filter((s) => s.grade === grade));
    for (const first of read[0] ?? []) for (const second of read[1] ?? [undefined]) {
      const scriptures = [first, ...(second ? [second] : [])];
      row(`${scriptures.map((s) => s.name).join(' + ')}, biết đỡ`, (stage) => fight(species, stage, TECHNIQUES[0], true, scriptures, true, true));
    }
  }
}

/** Một trận hộ pháp: người máy đánh con gần người độ kiếp nhất, biết đỡ; idle là chỉ đứng nhìn. */
function guardPeer(rank: number, scriptures: Scripture[], seed: number, idle: boolean): { kept: number; seconds: number; left: number; ending: string } {
  luck = seed;
  const me = hero(STAGES[rank], TECHNIQUES[seed % TECHNIQUES.length]);
  study(me, scriptures);
  const { body } = me;
  const roll = dice(seed + rank * 50);
  const rover = new Rover({ ...meetRover('drifter', rank, roll), rank, level: STAGES[rank].level }, [{ x: 1030, y: 1000 }], 0, 1, { navigator: flat, costAt: () => 1, isCalm: () => false }, roll);
  const vigil = new Vigil(rover, 'major', rank, () => true, roll);
  const combat = new Combat(me, () => [...vigil.beasts, rover]);
  let time = 0;
  for (; vigil.going && !me.dead && time < LONGEST_FIGHT; time += STEP) {
    const near = (b: Target) => Math.hypot(b.x - rover.x, b.y - rover.y) + Math.hypot(b.x - body.x, b.y - body.y) * 0.5;
    const [foe] = vigil.beasts.filter((b) => !b.down).sort((a, b) => near(a) - near(b));
    const danger = !idle && vigil.beasts.some((b) => !b.quarry && b.threat > 0 && b.threat * b.species.windup < 0.3);
    if (danger !== me.guarding) me.setGuard(danger);
    if (!idle && foe && !me.guarding && body.swinging <= 0 && !combat.flurry && !body.dashing) {
      const dx = foe.x - body.x;
      if (Math.abs(dx) < REACH + foe.girth - 2 && Math.abs(foe.y - body.y) < 9) {
        body.stop();
        body.facingLeft = dx < 0;
        performed(combat, foe, scriptures, (s) => worthwhile(s, me, combat, foe));
        combat.attack();
      } else me.walkTo({ x: foe.x - Math.sign(dx || 1) * (REACH + foe.girth - 10), y: foe.y });
    }
    me.update(STEP);
    combat.update(STEP);
    vigil.update(STEP, body, true);
  }
  return { kept: vigil.kept, seconds: time, left: me.health / me.maxHealth, ending: me.dead ? 'chết' : vigil.ending! };
}

function measureVigils(): void {
  for (const rank of [3, 6, 10, 11, 15, 20, 21, 25, 30, 31, 36, 40]) {
    const read = SCRIPTURES.filter((s) => s.id && GRADE_LEVELS[s.grade] <= STAGES[rank].level && SCRIPTURES.find((o) => o.grade === s.grade) === s);
    const say = (idle: boolean) => {
      const runs = Array.from({ length: 24 }, (_, i) => guardPeer(rank, read, i, idle));
      const mean = (f: (r: (typeof runs)[number]) => number) => runs.reduce((a, r) => a + f(r), 0) / runs.length;
      const ends = ['watched', 'broken', 'chết'].map((e) => `${e} ${runs.filter((r) => r.ending === e).length}`).join(', ');
      return `giữ ${mean((r) => r.kept).toFixed(1)}/${WAVE_COUNT} đợt, ${mean((r) => r.seconds).toFixed(0)} giây, còn ${(mean((r) => r.left) * 100).toFixed(0)}% máu (${ends})`;
    };
    console.log(`${STAGES[rank].name}: ${say(false)}; đứng nhìn: ${say(true)}`);
  }
}

const sea = new Navigator(4000, 20000, () => 1);

/** Một chuyến bí cảnh: người máy hạ từng đàn theo thứ tự rồi ngồi cho cạn linh nhãn, gặp bình cảnh thì coi như phá được ngay. */
function raidRealm(rank: number, scriptures: Scripture[], seed: number, guards: boolean): { eyes: number; seconds: number; lowest: number; tiers: number; dead: boolean } {
  luck = seed;
  const technique = TECHNIQUES[seed % TECHNIQUES.length];
  const body = new Character({ x: 2000, y: 1000 }, sea, () => 1);
  const realm = new SecretRealm(() => true);
  const me = new Cultivator({ name: 'Thử', origin: '', age: 30, root: POOR_ROOT, stats: STATS }, STAGES[rank], body, new SpiritSense(STAGES[rank]), (x, y) => realm.enrich({ key: 'spirit-land', qi: 4 }, x, y));
  me.learn(technique);
  study(me, scriptures);
  spend(me);
  me.health = me.maxHealth;
  me.mana = me.maxMana;
  realm.open({ x: 2000, y: 1000 });
  realm.enter(me, 0, dice(seed + rank * 50));
  const { trip } = realm;
  const combat = new Combat(me, () => realm.beasts);
  const walked = () => STAGES.indexOf(me.stage) + me.progress / me.stage.need;
  const start = walked();
  let [time, lowest] = [0, 1];
  for (; realm.trip && !me.dead && trip!.eyes.some((e) => e.state !== 'dry'); time += STEP) {
    const eye = realm.target!;
    const foe = eye.beasts.filter((b) => !b.down).sort((a, b) => Math.hypot(a.x - body.x, a.y - body.y) - Math.hypot(b.x - body.x, b.y - body.y))[0];
    const danger = guards && realm.beasts.some((b) => !b.down && b.threat > 0 && b.threat * b.species.windup < 0.3);
    if (danger !== me.guarding) me.setGuard(danger);
    if (foe && !me.guarding && body.swinging <= 0 && !combat.flurry && !body.dashing) {
      const dx = foe.x - body.x;
      if (Math.abs(dx) < REACH + foe.girth - 2 && Math.abs(foe.y - body.y) < 9) {
        body.stop();
        body.facingLeft = dx < 0;
        performed(combat, foe, scriptures, (s) => worthwhile(s, me, combat, foe));
        combat.attack();
      } else me.walkTo({ x: foe.x - Math.sign(dx || 1) * (REACH + foe.girth - 10), y: foe.y });
    } else if (eye.state === 'open' && !me.meditating) {
      const next = nextStage(me.stage);
      if (Math.hypot(eye.x - body.x, eye.y - body.y) > EYE_REACH / 2) {
        if (!body.destination) me.walkTo(eye);
      } else if (me.gate && next) me.setStage(next);
      else if (!me.meditate()) break;
    }
    me.update(STEP);
    combat.update(STEP);
    realm.update(STEP, me);
    lowest = Math.min(lowest, me.health / me.maxHealth);
  }
  return { eyes: trip!.eyes.filter((e) => e.state === 'dry').length, seconds: time, lowest, tiers: walked() - start, dead: me.dead };
}

/** Một chuyến hộ tống trên đường thẳng dài bằng đường tới Cảng Vọng Hải: người máy đi sát thương nhân, yêu thú hay kiếp tu chặn thì đánh. */
function walkMerchant(rank: number, scriptures: Scripture[], seed: number, guards: boolean, long = false): { ending: string; seconds: number; left: number; theirs: number } {
  luck = seed;
  const technique = TECHNIQUES[seed % TECHNIQUES.length];
  const me = hero(STAGES[rank], technique, 1, POOR_ROOT, long ? wide : flat);
  study(me, scriptures);
  const { body } = me;
  Object.assign(body, { x: 500, y: 1010 });
  const people: Rover[] = [];
  const random = dice(seed + rank * 50);
  const steps = long ? 100 : 47;
  const ground = { navigator: long ? wide : flat, costAt: () => 1, isCalm: (p: Point) => p.x < 1020 || p.x > 500 + steps * 64 - 560 };
  const trail = Array.from({ length: steps }, (_, i) => ({ x: 500 + i * 64, y: 1000 }));
  const escort = new Escort(trail, rank, { canStand: () => true, isCalm: ground.isCalm, bring: (design, path) => people[people.push(new Rover(design, path, 0, 1, ground, random)) - 1] }, random);
  const combat = new Combat(me, () => [...escort.beasts, ...people]);
  let time = 0;
  for (; escort.going && !me.dead && time < 600; time += STEP) {
    const { rover, robber } = escort;
    const near = (b: Target) => Math.hypot(b.x - rover.x, b.y - rover.y) + Math.hypot(b.x - body.x, b.y - body.y) * 0.5;
    const foe: Target | undefined = robber && !robber.down ? robber : escort.beasts.filter((b) => !b.down).sort((a, b) => near(a) - near(b))[0];
    const lane = robber?.omen?.kind === 'lane' && covers(robber.omen, body);
    const danger = guards && (escort.beasts.some((b) => !b.quarry && b.threat > 0 && b.threat * b.species.windup < 0.3) || (robber !== undefined && robber.threat > 0 && robber.threat < 0.4));
    if (danger !== me.guarding) me.setGuard(danger);
    if (guards && lane && !me.guarding) me.walkTo({ x: body.x, y: body.y + 30 });
    else if (foe && !me.guarding && body.swinging <= 0 && !combat.flurry && !body.dashing) {
      const dx = foe.x - body.x;
      if (Math.abs(dx) < REACH + foe.girth - 2 && Math.abs(foe.y - body.y) < 9) {
        body.stop();
        body.facingLeft = dx < 0;
        performed(combat, foe, scriptures, (s) => worthwhile(s, me, combat, foe));
        combat.attack();
      } else me.walkTo({ x: foe.x - Math.sign(dx || 1) * (REACH + foe.girth - 10), y: foe.y });
    } else if (!foe && !me.guarding && Math.hypot(rover.x - body.x, rover.y - body.y) > 40) me.walkTo({ x: rover.x - 20, y: rover.y + 8 });
    me.update(STEP);
    combat.update(STEP);
    combat.effects = [];
    escort.update(STEP, body, true);
  }
  return { ending: me.dead ? 'chết' : (escort.ending ?? 'kẹt'), seconds: time, left: me.health / me.maxHealth, theirs: escort.rover.health / escort.rover.maxHealth };
}

/**
 * Một bước của người máy giữa đám đông: thấy đòn sắp tới thì đỡ hoặc bước ra khỏi đường kiếm, không thì áp sát kẻ gần nhất mà chém.
 * brawl: các việc đánh nhau có cả hai phe.
 */
function brawl(me: Cultivator, combat: Combat, foe: Target | undefined, foes: readonly Rover[], scriptures: Scripture[], guards: boolean, post: Point): void {
  const { body } = me;
  const aims = foes.filter((f) => !f.down && !f.quarry);
  const lane = aims.some((f) => f.omen && covers(f.omen, body));
  const danger = guards && aims.some((f) => f.threat > 0 && f.threat < 0.35 && Math.hypot(f.x - body.x, f.y - body.y) < 60);
  if (danger !== me.guarding) me.setGuard(danger);
  if (guards && lane && !me.guarding) me.walkTo({ x: body.x, y: body.y + 34 });
  else if (foe && !me.guarding && body.swinging <= 0 && !combat.flurry && !body.dashing) {
    const dx = foe.x - body.x;
    if (Math.abs(dx) < REACH + foe.girth - 2 && Math.abs(foe.y - body.y) < 9) {
      body.stop();
      body.facingLeft = dx < 0;
      performed(combat, foe, scriptures, (s) => worthwhile(s, me, combat, foe));
      combat.attack();
    } else me.walkTo({ x: foe.x - Math.sign(dx || 1) * (REACH + foe.girth - 10), y: foe.y });
  } else if (!foe && !me.guarding && Math.hypot(post.x - body.x, post.y - body.y) > 50) me.walkTo(post);
}

const nearestTo = <T extends Point>(p: Point, list: T[]): T | undefined => list.sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0];

interface WarRun {
  ending: string;
  seconds: number;
  left: number;
  ours: number;
  pillars: number;
  stages: string;
}

/** Một trận đại chiến. idle: người chơi chỉ đứng nhìn, để biết trận tự ngã ngũ ra sao. powers là thế lực tông môn và phe tà tu. */
function wage(rank: number, scriptures: Scripture[], seed: number, style: 'đỡ' | 'lao' | 'đứng nhìn', kind: WarKind, powers: [number, number] = [56, 55]): WarRun {
  luck = seed;
  const me = hero(STAGES[rank], TECHNIQUES[seed % TECHNIQUES.length]);
  study(me, scriptures);
  const { body } = me;
  const random = dice(seed * 31 + rank * 50);
  const people: Rover[] = [];
  const ground = { navigator: flat, costAt: () => 1, isCalm: () => true };
  const sects = new Sects('đo');
  sects.record.powers['han-nguyet-cung'] = powers[0];
  sects.record.powers['hac-uyen-giao'] = powers[1];
  const war = { year: 0, sect: 'han-nguyet-cung' as const, kind };
  const field = fieldOf([{ id: kind === 'defend' ? war.sect : 'hac-uyen-giao', x: 2000, y: 1400 }], war);
  Object.assign(body, field.entry);
  const battle = new Battle(war, field, gatherForces(sects, war, rank, { ours: [], theirs: [] }, random), { canStand: () => true, bring: (design, at) => people[people.push(new Rover(design, [at], 0, 1, ground, random)) - 1] }, random);
  const combat = new Combat(me, () => [...people, ...battle.pillars]);
  let time = 0;
  let pillars = 3;
  const marks: string[] = [];
  let stage = '';
  for (; battle.stage !== 'over' && !me.dead && time < 600; time += STEP) {
    if (stage !== battle.stage) marks.push(`${(stage = battle.stage)} ${time.toFixed(0)}`);
    if (battle.stage === 'pillars') pillars = battle.pillarsLeft;
    const foes = battle.standing('theirs').filter((f) => !f.troop!.hold);
    const marked = battle.chief && !battle.chief.down ? [battle.chief, ...foes.filter((f) => !f.quarry)] : foes;
    const walls = battle.defending ? [] : battle.pillars.filter((p) => !p.down);
    const close = nearestTo(body, marked);
    const foe: Target | undefined = walls.length && !(close && Math.hypot(close.x - body.x, close.y - body.y) < 120) ? nearestTo(body, walls) : close;
    if (style !== 'đứng nhìn') brawl(me, combat, foe, foes, scriptures, style === 'đỡ', field.ours);
    me.update(STEP);
    combat.update(STEP);
    combat.effects = [];
    battle.update(STEP, { x: body.x, y: body.y, dead: me.dead });
    if (battle.respite) {
      battle.respite = false;
      me.heal(me.maxHealth * RESPITE);
    }
  }
  return { ending: me.dead ? 'chết' : battle.won ? 'thắng' : battle.stage === 'over' ? 'thua' : 'kẹt', seconds: time, left: me.health / me.maxHealth, ours: battle.standing('ours').length, pillars, stages: marks.join(', ') };
}

const readUpTo = (rank: number) => SCRIPTURES.filter((s) => GRADE_LEVELS[s.grade] <= STAGES[rank].level && SCRIPTURES.find((o) => o.grade === s.grade) === s);

/** Đại chiến ở từng bậc. Đo riêng: npm run balance -- dai-chien */
function measureWars(): void {
  const few = process.argv.includes('ky');
  const only = (['defend', 'assault'] as const).filter((k) => process.argv.includes(k));
  for (const kind of only.length ? only : (['defend', 'assault'] as const)) {
    console.log(kind === 'defend' ? 'GIỮ SƠN MÔN, không uống đan' : '\nĐÁNH LÊN HẮC UYÊN GIÁO, không uống đan');
    for (const rank of few ? [6, 15, 25] : [4, 7, 10, 11, 15, 20, 21, 25, 30, 31, 36, 40]) {
      const say = (style: Parameters<typeof wage>[3]) => {
        const runs = Array.from({ length: few ? 3 : 8 }, (_, i) => wage(rank, readUpTo(rank), i, style, kind));
        const mean = (f: (r: WarRun) => number) => runs.reduce((a, r) => a + f(r), 0) / runs.length;
        return `${[...new Set(runs.map((r) => r.ending))].map((e) => `${e} ${runs.filter((r) => r.ending === e).length}`).join(', ')}; ${mean((r) => r.seconds).toFixed(0)} giây, máu ${(mean((r) => r.left) * 100).toFixed(0)}%, trụ ${mean((r) => r.pillars).toFixed(1)}, phe mình còn ${mean((r) => r.ours).toFixed(1)}${few ? ` [${runs[0].stages}]` : ''}`;
      };
      console.log(`${STAGES[rank].name}\n  biết đỡ: ${say('đỡ')}\n  lao vào: ${say('lao')}${rank % 5 ? '' : `\n  đứng nhìn: ${say('đứng nhìn')}`}`);
    }
  }
}

/** Một việc tông môn trên đất trống: cổng ở giữa, linh mạch cách 900 pixel. */
function serve(kind: DutyKind, rank: number, scriptures: Scripture[], seed: number, guards: boolean): { ending: string; seconds: number; left: number; theirs: number } {
  luck = seed;
  const me = hero(STAGES[rank], TECHNIQUES[seed % TECHNIQUES.length]);
  study(me, scriptures);
  const { body } = me;
  const random = dice(seed * 17 + rank * 50);
  const people: Rover[] = [];
  const gate = { x: 1600, y: 1500 };
  const isCalm = (p: Point) => Math.hypot(p.x - gate.x, p.y - gate.y) < 520;
  const ground = { navigator: flat, costAt: () => 1, isCalm };
  const sects = new Sects('đo');
  Object.assign(body, { x: gate.x + 20, y: gate.y + 10 });
  const duty = new Duty(kind, { gate, vein: { x: 2500, y: 1500 }, canStand: () => true, isReachable: () => true, isCalm, bring: (design, at) => people[people.push(new Rover(design, [at], 0, 1, ground, random)) - 1], foe: () => raider(rank, random), mate: () => fellow(sects, 'van-an-tong', rank, random) }, random);
  const combat = new Combat(me, () => [...people, ...(duty.pillar ? [duty.pillar] : [])]);
  let time = 0;
  for (; !duty.ending && !me.dead && time < 240; time += STEP) {
    const foe = nearestTo(body, duty.foes.filter((f) => !f.down && Math.hypot(f.x - body.x, f.y - body.y) < 420));
    brawl(me, combat, foe, duty.foes, scriptures, guards, kind === 'escort' ? { x: duty.mark!.x - 20, y: duty.mark!.y + 8 } : duty.mark ?? gate);
    me.update(STEP);
    combat.update(STEP);
    combat.effects = [];
    duty.update(STEP, { x: body.x, y: body.y, dead: me.dead });
  }
  return { ending: me.dead ? 'chết' : (duty.ending ?? 'kẹt'), seconds: time, left: me.health / me.maxHealth, theirs: duty.guarded ?? 1 };
}

type Duelist = 'lao vào chém' | 'chỉ biết đỡ' | 'đỡ và né' | 'rất khéo';
/** Mỗi đòn có báo trước thì chừng này phần là kịp phản ứng. */
const ALERT: Record<Duelist, number> = { 'lao vào chém': 0, 'chỉ biết đỡ': 0.75, 'đỡ và né': 0.75, 'rất khéo': 0.95 };

/** Một trận trên lôi đài: người máy vào từ góc trái, mang công pháp và pháp bảo hợp với bậc của mình. */
function joust(rank: number, one: Entrant, round: number, how: Duelist, seed: number): { end: MatchEnd; seconds: number; mine: number; theirs: number } {
  const technique = TECHNIQUES[seed % TECHNIQUES.length];
  const me = hero(STAGES[rank], technique);
  const scriptures = readUpTo(rank);
  study(me, scriptures);
  const treasure = TREASURES.find((t) => t.grade === realmOf(STAGES[rank]));
  if (treasure) wield(me, treasure);
  me.health = me.maxHealth;
  me.mana = me.maxMana;
  const { body } = me;
  const ring: Ring = { x: 1000, y: 1000, half: [150, 95] };
  [body.x, body.y] = [912, 1006];
  const rival = new Rover({ ...one.design! }, [{ x: 1088, y: 1006 }], 0, 1, { navigator: flat, costAt: () => 1, isCalm: () => false }, dice(seed + 7));
  const combat = new Combat(me, () => [rival]);
  const match = new Match(me, rival, { ring, style: one.star && starById(one.star).style, ...mightAt(rank, round) });
  const roll = dice(seed * 31 + round);
  let noticed = false;
  let threatened = false;
  let end: MatchEnd | undefined;
  let time = 0;
  for (; !end && time < 120; time += STEP) {
    if (match.fighting) {
      const { omen, threat } = rival;
      if (threat > 0 && !threatened) noticed = roll() < ALERT[how];
      threatened = threat > 0;
      const inside = threat > 0 && (omen ? covers(omen, body) : Math.hypot(rival.x - body.x, rival.y - body.y) < 40);
      const burning = rival.pools.some((p) => covers({ kind: 'ring', ...p }, body));
      const nimble = how === 'đỡ và né' || how === 'rất khéo';
      const jump = nimble && noticed && inside && omen !== undefined && threat < 0.24 && body.lift === 0;
      const guard = noticed && inside && threat < 0.35 && !jump && body.lift === 0;
      if (guard !== me.guarding) me.setGuard(guard);
      const dx = rival.x - body.x;
      if (jump) me.jump();
      else if (!inRing(ring, body)) me.walkTo(ring);
      else if (nimble && burning) {
        const fire = rival.pools.find((p) => covers({ kind: 'ring', ...p }, body))!;
        me.walkTo(clampToRing(ring, { x: body.x + Math.sign(body.x - fire.x || 1) * 40, y: body.y + Math.sign(ring.y - body.y || 1) * 24 }, 12));
      } else if (nimble && rival.body.guarding) body.stop();
      else if (!me.guarding && body.swinging <= 0 && !combat.flurry && !body.dashing && !me.nirvana) {
        if (performed(combat, rival, scriptures, (s) => worthwhile(s, me, combat, rival) && Math.hypot(dx, rival.y - body.y) < 60)) {
          // Đã ra kỹ năng của thiên.
        } else if (treasure && Math.hypot(dx, rival.y - body.y) < 90 && combat.useArt('strike', { x: rival.x, y: rival.y }) === undefined) body.stop();
        else if (Math.abs(dx) < REACH + rival.girth - 2 && Math.abs(rival.y - body.y) < 9) {
          body.stop();
          body.facingLeft = dx < 0;
          combat.attack();
        } else me.walkTo(clampToRing(ring, { x: rival.x - Math.sign(dx || 1) * (REACH + rival.girth - 10), y: rival.y }, 6));
      }
    }
    me.update(STEP);
    combat.update(STEP);
    combat.effects = [];
    end = match.update(STEP);
  }
  return { end: end!, seconds: time, mine: me.health / me.maxHealth, theirs: rival.vigor };
}

/** Đại hội tỷ thí: cả nhánh đấu, nhiều kỳ. Đo riêng: npm run balance -- dai-hoi, thêm `lk`, `tc`, `kd`, `na` để chỉ đo một cảnh giới. */
function measureTourney(): void {
  const realms = ['lk', 'tc', 'kd', 'na'];
  const only = realms.filter((r) => process.argv.includes(r));
  const ranks = [3, 8, 13, 18, 23, 28, 33, 38].filter((r) => !only.length || only.includes(realms[realmOf(STAGES[r])]));
  const games = 24;
  console.log(`ĐẠI HỘI TỶ THÍ, ${games} kỳ mỗi ô: số kỳ vô địch; thắng từng vòng; giây mỗi trận; máu còn lại khi thắng`);
  for (const rank of ranks) {
    console.log(STAGES[rank].name);
    const byStyle = new Map<string, [number, number]>();
    for (const how of Object.keys(ALERT) as Duelist[]) {
      const tally = ROUNDS.map(() => ({ won: 0, met: 0 }));
      let seconds = 0;
      let left = 0;
      let wins = 0;
      const ends: Record<string, number> = {};
      for (let game = 0; game < games; game++) {
        const contest = new Tourney(`do${game}`).enter(hero(STAGES[rank], TECHNIQUES[0]), 12, [])!;
        while (contest.rival) {
          const { round, rival } = contest;
          const run = joust(rank, rival, round, how, game * 3 + round);
          tally[round].met++;
          seconds += run.seconds;
          const key = rival.star ? starById(rival.star).style : 'tán tu';
          if (how === 'đỡ và né') {
            const [w, n] = byStyle.get(key) ?? [0, 0];
            byStyle.set(key, [w + Number(run.end.won), n + 1]);
          }
          if (run.end.how !== 'yield') ends[run.end.how] = (ends[run.end.how] ?? 0) + 1;
          if (run.end.won) {
            tally[round].won++;
            left += run.mine;
            wins++;
          }
          contest.settle(run.end.won);
        }
      }
      const met = tally.reduce((a, t) => a + t.met, 0);
      console.log(`  ${how.padEnd(14)} vô địch ${tally[2].won}/${games}; ${tally.map((t) => `${t.won}/${t.met}`).join(', ')}; ${(seconds / met).toFixed(0)}s; ${wins ? Math.round((left / wins) * 100) : 0}% ${JSON.stringify(ends)}`);
    }
    console.log(`  đỡ và né, theo lối đánh: ${[...byStyle].map(([k, [w, n]]) => `${k} ${w}/${n}`).join(', ')}`);
  }
}

/** Việc tông môn ở từng bậc. Đo riêng: npm run balance -- tong-mon */
function measureDuties(): void {
  // Thêm mã một việc (patrol, escort, vein) thì chỉ đo việc đó, để chạy song song cho nhanh.
  const only = DUTIES.filter((d) => process.argv.includes(d));
  for (const kind of only.length ? only : DUTIES) {
    console.log(`\n${DUTY_NAMES[kind].toUpperCase()}, không uống đan`);
    for (const rank of [1, 3, 6, 10, 11, 15, 20, 25, 30, 36]) {
      const say = (guards: boolean) => {
        const runs = Array.from({ length: 10 }, (_, i) => serve(kind, rank, readUpTo(rank), i, guards));
        const mean = (f: (r: (typeof runs)[number]) => number) => runs.reduce((a, r) => a + f(r), 0) / runs.length;
        return `${[...new Set(runs.map((r) => r.ending))].map((e) => `${e} ${runs.filter((r) => r.ending === e).length}`).join(', ')}; ${mean((r) => r.seconds).toFixed(0)} giây, máu ${(mean((r) => r.left) * 100).toFixed(0)}%, thứ phải giữ còn ${(mean((r) => r.theirs) * 100).toFixed(0)}%`;
      };
      console.log(`${STAGES[rank].name}: biết đỡ ${say(true)} | lao vào ${say(false)}`);
    }
  }
}

/** Việc treo thưởng ở từng bậc. Đo riêng: npm run balance -- treo-thuong */
function measureBounties(): void {
  console.log('ÁC THÚ bị treo thưởng: máu còn lại và số giây. Loài nào còn quá sức người mới thì không dán');
  for (const rank of [1, 3, 6, 10, 11, 15, 20, 21, 25, 30, 31, 36, 40]) {
    const read = SCRIPTURES.filter((s) => GRADE_LEVELS[s.grade] <= STAGES[rank].level && SCRIPTURES.find((o) => o.grade === s.grade) === s);
    const kinds = SPECIES.filter((s) => s.soul && STAGES.indexOf(stageById(s.stage)) <= rank + 3);
    const line = (guards: boolean) => kinds.map((s) => `${s.name} ${fight(wanted({ species: s.id, rank, epithet: '' }), STAGES[rank], TECHNIQUES[0], guards, read, false, true)}`).join(', ');
    console.log(`${STAGES[rank].name}\n  biết đỡ: ${line(true)}\n  lao vào: ${line(false)}`);
  }
  console.log('\nHỘ TỐNG, không uống đan');
  for (const rank of [1, 3, 6, 10, 11, 15, 20, 21, 25, 30, 31, 36, 40]) {
    const read = SCRIPTURES.filter((s) => GRADE_LEVELS[s.grade] <= STAGES[rank].level && SCRIPTURES.find((o) => o.grade === s.grade) === s);
    const say = (guards: boolean, long = false) => {
      const runs = Array.from({ length: 12 }, (_, i) => walkMerchant(rank, read, i, guards, long));
      const mean = (f: (r: (typeof runs)[number]) => number) => runs.reduce((a, r) => a + f(r), 0) / runs.length;
      return `${[...new Set(runs.map((r) => r.ending))].map((e) => `${e} ${runs.filter((r) => r.ending === e).length}`).join(', ')}; ${mean((r) => r.seconds).toFixed(0)} giây, còn ${(mean((r) => r.left) * 100).toFixed(0)}% máu, thương nhân còn ${(mean((r) => r.theirs) * 100).toFixed(0)}%`;
    };
    console.log(`${STAGES[rank].name}: biết đỡ ${say(true)} | lao vào ${say(false)}${rank % 5 ? '' : `\n  đường dài, ba lần chặn: biết đỡ ${say(true, true)} | lao vào ${say(false, true)}`}`);
  }
}

/** Nhiều trận với vận may khác nhau: số trận thắng, máu còn lại và số giây trung bình của những trận thắng; thua cả thì là máu boss còn lại. */
function series(play: () => string, games = 12): string {
  const ends: string[] = [];
  for (luck = 0; luck < games; luck++) ends.push(play());
  luck = 0;
  const mean = (values: number[]) => Math.round(values.reduce((a, b) => a + b, 0) / (values.length || 1));
  const wins = ends.map((e) => /^(\d+)% (\d+)s$/.exec(e)).filter((m) => m !== null);
  if (!wins.length) return `thua, còn ${mean(ends.map((e) => Number(/boss (\d+)%/.exec(e)?.[1] ?? 100)))}%`.padEnd(18);
  return `${wins.length}/${games} ${mean(wins.map((m) => Number(m[1])))}% ${mean(wins.map((m) => Number(m[2])))}s`.padEnd(18);
}

/** Boss ở bậc vừa sức, để so người có và không có thêm một thứ. */
const EVEN: [BossId, number][] = [['wolf-king', 10], ['toad-king', 15], ['ape-king', 22], ['stone-king', 25], ['void-beast', 28], ['beast-emperor', 38]];
function compare(title: string, options: [name: string, wear: (rank: number) => ((me: Cultivator) => void) | undefined][], styles: Style[] = ['chỉ biết đỡ', 'né được hai phần ba']): void {
  console.log(`\n${title}: ${EVEN.map(([id, at]) => `${id} (${STAGES[at].id})`).join(' | ')}`);
  for (const style of styles) {
    for (const [name, wear] of options) {
      console.log(`  ${style.padEnd(20)}${name.padEnd(22)}${EVEN.map(([id, at]) => {
        outfit = wear(at);
        const line = series(() => fightBoss(BOSSES.find((b) => b.id === id)!, STAGES[at], TECHNIQUES[0], style));
        outfit = undefined;
        return line;
      }).join('')}`);
    }
  }
}

/** Linh thú góp được bao nhiêu sát thương và đổi được kết quả trận boss tới đâu. Đo riêng: npm run balance -- linh-thu */
function measurePets(): void {
  const grown = (kind: PetKind, rank: number) => (me: Cultivator) => me.keepPet({ kind, level: petCap(STAGES[rank]), growth: 0, out: true });
  console.log('LINH THÚ, mỗi giây bằng mấy phần sát thương chém thường của chủ, theo bậc 1 tới 4');
  for (const { kind, name } of PETS) {
    const shares = [5, 15, 25, 35].map((rank) => {
      outfit = grown(kind, rank);
      const [alone, pair] = [false, true].map((fights) => punch(STAGES[rank], TECHNIQUES[0], 1, 60, false, fights));
      outfit = undefined;
      return `${Math.round((pair / alone - 1) * 100)}%`;
    });
    console.log(`  ${name.padEnd(14)}${shares.join('  ')}`);
  }
  compare('BOSS, chỉ chém thường', [['một mình', () => undefined], ...PETS.map(({ kind, name }): [string, (rank: number) => (me: Cultivator) => void] => [name, (rank) => grown(kind, rank)])]);
}

/** Trang bị. Đo riêng: npm run balance -- trang-bi */
function measureGear(): void {
  const wear = (ids: GearId[]) => () => (me: Cultivator) => ids.forEach((id) => {
    me.take(id);
    me.wearGear(id);
  });
  const set = (rank: number, divine: boolean) => GEAR_SLOTS.flatMap(({ id: slot }) => GEAR.filter((g) => g.slot === slot && Boolean(g.boss) === divine && STAGES[rank].level >= GRADE_LEVELS[g.grade]).at(-1)?.id ?? []);
  compare('TRANG BỊ, chỉ chém thường', [['không mặc gì', () => undefined], ['đủ bộ mua ở chợ', (rank) => wear(set(rank, false))()], ['đủ bộ thần khí', (rank) => wear(set(rank, true))()]]);
  compare('TỪNG THẦN KHÍ', GEAR.filter((g) => g.boss).map(({ id }): [string, () => (me: Cultivator) => void] => [itemById(id).name, wear([id])]), ['né được hai phần ba']);
}

/** Đứng chém một bia, hay ba bia đứng gần, trong một số giây: tổng sát thương, tính bằng nhát thường của người không có hệ số nào. */
function punch(stage: Stage, technique: Technique, count: number, seconds: number, kit: boolean, pets = true): number {
  const me = hero(stage, technique);
  if (!pets) me.keepPet(undefined);
  const bear = { ...SPECIES.find((s) => s.id === 'bear')!, health: 1e7, damage: 0, speed: 0 };
  const pack = Array.from({ length: count }, (_, i) => new Beast(bear, `b${i}`, { x: 1040 + i * 14, y: 1000 + (i % 2) * 8 }, 0, () => true));
  let total = 0;
  for (const b of pack) {
    const hurt = b.hurt.bind(b);
    b.hurt = (amount) => {
      const dealt = hurt(amount);
      total += dealt;
      return dealt;
    };
    b.shove = () => undefined;
  }
  const combat = new Combat(me, () => pack);
  fullKit = kit;
  for (let t = 0; t < seconds; t += STEP) {
    if (me.body.swinging <= 0 && !me.body.dashing && !kitted(me, combat, pack[0])) {
      const [dx, dy] = [pack[0].x - me.body.x, pack[0].y - me.body.y];
      if (Math.abs(dx) < REACH + pack[0].girth - 2 && Math.abs(dy) < 9) {
        me.body.stop();
        me.body.facingLeft = dx < 0;
        combat.attack();
      } else me.walkTo({ x: pack[0].x - Math.sign(dx || 1) * (REACH + pack[0].girth - 10), y: pack[0].y });
    }
    me.update(STEP);
    combat.update(STEP);
    combat.effects = [];
  }
  fullKit = false;
  return total / (6 + stage.level * 2);
}

/** Bốn bộ công pháp đặc biệt bên cạnh ba bộ mở đầu, có dùng kỹ năng. Đo riêng: npm run balance -- dac-biet */
function measureSpecials(): void {
  const all = [...TECHNIQUES, ...SPECIALS];
  console.log('CÔNG PHÁP, sát thương trong 60 giây tính bằng nhát thường: một bia / ba bia; tầng 9 Luyện Khí | tầng 5 Trúc Cơ | tầng 5 Kim Đan; và thời gian ngồi linh địa hết Trúc Cơ');
  for (const technique of all) {
    const cells = [9, 15, 25].map((rank) => `${punch(STAGES[rank], technique, 1, 60, true).toFixed(0)} / ${punch(STAGES[rank], technique, 3, 60, true).toFixed(0)}`.padEnd(14));
    console.log(`  ${technique.name.padEnd(22)}${cells.join('')}${sitRealm('truc-co-1', 'core', technique, 4, 40)}`);
  }
  console.log(`\nBOSS, dùng cả ba kỹ năng: ${EVEN.map(([id, at]) => `${id} (${STAGES[at].id})`).join(' | ')}`);
  fullKit = true;
  for (const style of ['chỉ biết đỡ', 'né được hai phần ba'] as const) {
    for (const technique of all) console.log(`  ${style.padEnd(20)}${technique.name.padEnd(22)}${EVEN.map(([id, at]) => series(() => fightBoss(BOSSES.find((b) => b.id === id)!, STAGES[at], technique, style), 6)).join('')}`);
  }
  fullKit = false;
}

/** Từng phụ bảo bên cạnh người cầm cùng chủ bảo mà không mang món phụ nào. Thêm mã boss thì chỉ đo con đó, `mot-con` thì chỉ đo yêu thú thường, `cap` thì đo mọi cặp ở Nguyên Anh (thêm `1`, `2` hay `3` để chỉ đo một phần ba, nên chạy ba phần song song). Đo riêng: npm run balance -- phu-bao */
function measureSides(): void {
  const asked = (word: string) => process.argv.includes(word);
  const narrowed = asked('mot-con') || asked('cap') || BOSSES.some((b) => asked(b.id));
  const run = (sides: TreasureId[], blinks: boolean, play: (technique: Technique) => string) => {
    [flank, agile, fullKit] = [sides, blinks, true];
    Object.assign(ledger, { time: 0, dealt: 0, lost: 0, mana: 0 });
    let wins = 0;
    const games = 10;
    for (const technique of [TECHNIQUES[0], TECHNIQUES[1]]) for (luck = 0; luck < games; luck++) if (/^\d+%/.test(play(technique))) wins++;
    [flank, agile, fullKit, luck] = [[], false, false, 0];
    return { wins: wins / games / 2, rate: ledger.dealt / ledger.time, lost: ledger.lost / ledger.time, mana: ledger.mana / ledger.time };
  };
  const signed = (v: number) => `${v >= 0 ? '+' : ''}${Math.round(v * 100)}%`.padStart(5);
  /** Đo một bảng: mỗi bộ món phụ so với không mang gì, cùng chủ bảo đúng cảnh giới và cùng cách đi lại. */
  const table = (title: string, grade: Grade, sets: TreasureId[][], play: (technique: Technique, main: Treasure) => string) => {
    console.log(`\n${title}: thắng | sát thương mỗi giây | khí huyết mất mỗi giây | linh lực thường còn`);
    const bare = new Map<string, ReturnType<typeof run>>();
    for (const set of sets) {
      const main = TREASURES.find((t) => t.grade === grade && !set.includes(t.id))!;
      const blinks = set.includes('river-scroll');
      const key = `${main.id} ${blinks}`;
      const base = bare.get(key) ?? run([], blinks, (t) => play(t, main));
      bare.set(key, base);
      const mine = run(set, blinks, (t) => play(t, main));
      console.log(`  ${set.map((id) => itemById(id).name).join(' + ').padEnd(38)}${Math.round(base.wins * 100)}% → ${Math.round(mine.wins * 100)}%`.padEnd(54) + `${signed(mine.rate / base.rate - 1)}  ${signed(mine.lost / base.lost - 1)}   ${Math.round(base.mana * 100)}% → ${Math.round(mine.mana * 100)}%`);
    }
  };
  const upTo = (grade: Grade) => TREASURES.filter((t) => t.grade <= grade).map((t) => [t.id]);
  for (const [id, at] of [['ape-king', 22], ['stone-king', 25], ['void-beast', 28], ['beast-emperor', 38]] as const) {
    const design = BOSSES.find((b) => b.id === id)!;
    for (const style of ['chỉ biết đỡ', 'né được hai phần ba'] as const) {
      if (!narrowed || asked(id)) table(`${design.name}, ${STAGES[at].id}, ${style}`, at > 30 ? 3 : 2, upTo(at > 30 ? 3 : 2), (technique, main) => fightBoss(design, STAGES[at], technique, style, main));
    }
  }
  const beast = (id: string, stage: string, guards: boolean) => (technique: Technique) => fight(SPECIES.find((s) => s.id === id)!, stageById(stage), technique, guards, [], !guards);
  if (!narrowed || asked('mot-con')) {
    for (const [id, stage] of [['leopard', 'kim-dan-3'], ['wyrm', 'nguyen-anh-4']] as const) {
      for (const guards of [true, false]) table(`${SPECIES.find((s) => s.id === id)!.name}, ${stage}, ${guards ? 'biết đỡ' : 'nhảy trúng một nửa'}`, stage.startsWith('nguyen') ? 3 : 2, upTo(stage.startsWith('nguyen') ? 3 : 2), beast(id, stage, guards));
    }
  }
  if (asked('cap')) {
    const part = Number(process.argv.at(-1));
    const pairs = TREASURES.flatMap((a, i) => TREASURES.slice(i + 1).map((b) => [a.id, b.id])).filter((_, i) => !(part > 0) || i % 3 === part - 1);
    const emperor = BOSSES.find((b) => b.id === 'beast-emperor')!;
    table('Mọi cặp, Vạn Thú Yêu Hoàng, nguyen-anh-8, né được hai phần ba', 3, pairs, (technique, main) => fightBoss(emperor, STAGES[38], technique, 'né được hai phần ba', main));
  }
}

/** Bí cảnh ở từng bậc. Đo riêng: npm run balance -- bi-canh */
function measureRealm(): void {
  console.log(`BÍ CẢNH, mỗi chuyến ${TRIP_SECONDS} giây, ba linh nhãn ngồi ${EYE_SECONDS} giây; không uống đan`);
  for (const rank of [4, 7, 10, 11, 15, 20, 21, 25, 30, 31, 36]) {
    const read = SCRIPTURES.filter((s) => GRADE_LEVELS[s.grade] <= STAGES[rank].level && SCRIPTURES.find((o) => o.grade === s.grade) === s);
    const say = (guards: boolean) => {
      const runs = Array.from({ length: 12 }, (_, i) => raidRealm(rank, read, i, guards));
      const mean = (f: (r: (typeof runs)[number]) => number) => runs.reduce((a, r) => a + f(r), 0) / runs.length;
      return `${mean((r) => r.eyes).toFixed(1)}/3 linh nhãn, ${mean((r) => r.seconds).toFixed(0)} giây, +${mean((r) => r.tiers).toFixed(1)} tầng, máu thấp nhất ${(mean((r) => r.lowest) * 100).toFixed(0)}%, chết ${runs.filter((r) => r.dead).length}/12`;
    };
    console.log(`${STAGES[rank].name}: biết đỡ ${say(true)} | không đỡ ${say(false)}`);
  }
}

if (process.argv.includes('linh-thu')) {
  measurePets();
  process.exit();
}
if (process.argv.includes('trang-bi')) {
  measureGear();
  process.exit();
}
if (process.argv.includes('dac-biet')) {
  measureSpecials();
  process.exit();
}
if (process.argv.includes('dai-chien')) {
  measureWars();
  process.exit();
}
if (process.argv.includes('dai-hoi')) {
  measureTourney();
  process.exit();
}
if (process.argv.includes('tong-mon')) {
  measureDuties();
  process.exit();
}
if (process.argv.includes('treo-thuong')) {
  measureBounties();
  process.exit();
}
if (process.argv.includes('bi-canh')) {
  measureRealm();
  process.exit();
}
if (process.argv.includes('ho-phap')) {
  measureVigils();
  process.exit();
}
if (process.argv.includes('co-duyen')) {
  measureKeepers();
  process.exit();
}
if (process.argv.includes('truyen-thua')) {
  measureLegacy();
  process.exit();
}
if (process.argv.includes('cong-phap')) {
  if (process.argv.includes('du')) {
    measurePairs();
    process.exit();
  }
  for (const grade of [1, 2, 3] as const) if (!['1', '2', '3'].includes(process.argv.at(-1)!) || process.argv.at(-1) === String(grade)) measureScriptures(grade);
  process.exit();
}
if (process.argv.includes('dong-dao')) {
  measurePeers();
  process.exit();
}
if (process.argv.includes('thu-hon')) {
  measureSouls();
  process.exit();
}
if (process.argv.includes('phap-bao')) {
  measureTreasures();
  process.exit();
}
if (process.argv.includes('phu-bao')) {
  measureSides();
  process.exit();
}
if (process.argv.includes('tu-si')) {
  measureRovers();
  process.exit();
}
if (process.argv.includes('boss')) {
  measureBosses();
  process.exit();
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
measureBosses();
