/** Lúc nào thì kêu tiếng gì. Chỉ quyết định, không phát ra tiếng, nên chạy được không cần trình duyệt. */
import { Beast } from '../sim/beast.ts';
import { Boss } from '../sim/boss.ts';
import type { Effect, Target } from '../sim/combat.ts';
import type { CultivatorEvent } from '../sim/cultivator.ts';
import type { SpeciesId } from '../sim/species.ts';
import type { PlaceId, VoiceId } from './voices.ts';

/** Một tiếng cần phát: rate là cao thấp (1 là gốc, 2 là cao hơn một quãng tám và ngắn đi một nửa), gain là độ to. */
export interface Cue {
  voice: VoiceId;
  rate?: number;
  gain?: number;
  /** Phát ra từ đâu trên bản đồ; không có thì là ngay chỗ người chơi. */
  x?: number;
  y?: number;
}

const BOOM: Cue = { voice: 'hurt', rate: 0.55, gain: 1.1 };
const GLASS: Cue = { voice: 'parry', rate: 1.6, gain: 0.35 };
const GUST: Cue = { voice: 'dodge', rate: 0.7 };
const SHOT: Cue = { voice: 'swing', rate: 1.35 };
const LASH: Cue = { voice: 'swing', rate: 0.7, gain: 1.2 };
const GONG: Cue = { voice: 'bell', gain: 0.6 };
const WARP: Cue = { voice: 'scan', rate: 1.8, gain: 0.5 };
/** Uống đan, hồi khí huyết. */
export const SIP: Cue = { voice: 'pickup', rate: 0.75, gain: 0.7 };

/** Tiếng của từng hiệu ứng; undefined là im lặng. Hiệu ứng mới thì phải ghi vào đây. */
const EFFECTS: Record<Exclude<Effect['kind'], 'note'>, Cue | undefined> = {
  slash: { voice: 'swing' },
  maul: LASH,
  hit: { voice: 'hit' },
  hurt: { voice: 'hurt' },
  blocked: { voice: 'block' },
  parried: { voice: 'parry' },
  // Người đã kêu lúc bật nhảy rồi.
  dodged: undefined,
  defied: GONG,
  heal: SIP,
  leech: undefined,
  // Cứ vài giây lại hồi một lần, kêu thì rối tai.
  sip: undefined,
  lotus: GLASS,
  chime: { voice: 'bell', rate: 1.5, gain: 0.5 },
  toll: GONG,
  shatter: { voice: 'parry', rate: 0.7 },
  ascend: { voice: 'rise' },
  blink: WARP,
  howl: { voice: 'roar', rate: 1.1 },
  burst: { ...BOOM, rate: 0.9 },
  blast: BOOM,
  nova: BOOM,
  quake: BOOM,
  collapse: BOOM,
  fissure: BOOM,
  spire: BOOM,
  splash: { ...BOOM, rate: 0.8, gain: 0.8 },
  rend: { ...WARP, rate: 0.8 },
  'brand-burst': { ...BOOM, rate: 0.8 },
  lightning: { voice: 'thunder', rate: 1.3, gain: 0.5 },
  'mind-cut': SHOT,
  dart: SHOT,
  gleam: SHOT,
  beam: { ...SHOT, rate: 0.9 },
  gaze: { ...SHOT, rate: 0.9 },
  tongue: LASH,
  whip: LASH,
  herd: LASH,
  'giant-slash': { voice: 'swing', rate: 0.5, gain: 1.6 },
  gust: GUST,
  whirl: GUST,
  breath: GUST,
  web: GUST,
  vines: GUST,
  dust: { ...GUST, gain: 0.6 },
  shard: GLASS,
  ward: GLASS,
  'frost-nova': GLASS,
};

export function cueOf(effect: Effect): Cue | undefined {
  // Dòng chữ bay lên kiểu "+1 Linh thảo" là vừa được thứ gì đó.
  const cue = effect.kind === 'note' ? (effect.text.startsWith('+') ? { voice: 'pickup' as const } : undefined) : EFFECTS[effect.kind];
  if (!cue) return undefined;
  const { x, y } = effect;
  return { ...cue, x, y, ...('keen' in effect && effect.keen ? { rate: 1.15, gain: 1.15 } : {}) };
}

/** Lên một tầng, đan ra lò, luyện xong pháp bảo. */
export const EARNED: Cue = { voice: 'pickup', rate: 0.7, gain: 1.2 };
/** Hỏng mẻ đan, hỏng lò luyện pháp bảo. */
export const SPOILED: Cue = { voice: 'fail', rate: 1.2, gain: 0.7 };
/** Tiếng của những việc không có hiệu ứng nào trên bản đồ. */
export const EVENTS: Partial<Record<CultivatorEvent, Cue>> = {
  advanced: EARNED,
  bottleneck: { voice: 'bell', rate: 1.3, gain: 0.5 },
  peaked: { voice: 'rise' },
  founded: { voice: 'rise' },
  'core-formed': { voice: 'rise' },
  'soul-formed': { voice: 'rise' },
  'break-failed': { voice: 'fail' },
  'seal-failed': { voice: 'fail' },
  'brew-spoiled': SPOILED,
  'forge-spoiled': SPOILED,
  'death-defied': GONG,
  aging: { voice: 'bell', rate: 0.7, gain: 0.5 },
  died: { voice: 'fail', rate: 0.65, gain: 1.2 },
};

/** Tiếng búa gỗ ở sàn đấu giá. */
export const KNOCK: Cue = { voice: 'click', rate: 0.45, gain: 3.5 };
export const TAP: Cue = { voice: 'click' };
/** Vận một kỹ năng; kỹ năng nào có nổ, có chém thì tiếng đó chồng lên sau. */
export const CAST: Cue = { voice: 'scan', rate: 1.5, gain: 0.45 };

const HISS = (rate: number): Cue => ({ voice: 'swing', rate, gain: 1.5 });
/** Tiếng kêu lúc phát hiện ra người. Loài không có giọng thì rít. */
const CRIES: Record<SpeciesId, Cue> = {
  wolf: { voice: 'roar', rate: 1.25 },
  bear: { voice: 'roar', rate: 0.85 },
  boar: { voice: 'roar', rate: 1.1 },
  fiend: { voice: 'roar', rate: 0.75 },
  wyrm: { voice: 'roar', rate: 0.65 },
  leopard: { voice: 'roar', rate: 1.05 },
  fox: { voice: 'roar', rate: 1.7, gain: 0.7 },
  eagle: { voice: 'roar', rate: 1.9, gain: 0.7 },
  bat: { voice: 'roar', rate: 2.3, gain: 0.5 },
  snake: HISS(0.5),
  spider: HISS(0.65),
  scorpion: HISS(0.55),
  crab: HISS(0.8),
};

function cryOf(target: Target): Cue | undefined {
  const { x, y } = target;
  if (target instanceof Boss) return { voice: 'roar', rate: 0.6, gain: 1.5, x, y };
  if (!(target instanceof Beast) || target.master) return undefined;
  const cry = CRIES[target.species.id];
  return { ...cry, rate: (cry.rate ?? 1) * (target.chief ? 0.85 : 1), x, y };
}

/** Những gì tai cần biết ở mỗi bước của luật chơi. */
export interface Scene {
  effects: readonly Effect[];
  targets: readonly Target[];
  /** Chân đang rời mặt đất vì nhảy hay lướt. */
  leaping: boolean;
  flying: boolean;
  /** Sóng thần thức đang lan ra. */
  waving: boolean;
  /** Thanh canh lúc đang hiện, với những lần đã bấm: trúng hay trượt. */
  gauge?: { readonly strokes: readonly boolean[] };
  /** Sét kiếp đã giáng mấy lần. */
  bolts: number;
}

/** Nhớ bước trước để nhận ra việc gì vừa bắt đầu. */
export class Ear {
  private leaping = false;
  private flying = false;
  private waving = false;
  private gauge: Scene['gauge'];
  private strokes = 0;
  private bolts = 0;
  private readonly alarmed = new WeakSet<Target>();
  private readonly enraged = new WeakSet<Target>();

  listen({ effects, targets, leaping, flying, waving, gauge, bolts }: Scene): Cue[] {
    const cues: Cue[] = effects.map(cueOf).filter((c) => c !== undefined);
    if (leaping && !this.leaping) cues.push({ voice: 'dodge' });
    // Cất lên hay đáp xuống đều nghe gió.
    if (flying !== this.flying) cues.push(GUST);
    if (waving && !this.waving) cues.push({ voice: 'scan' });
    // Hỏi thanh của bước trước: bấm lần cuối xong là nó đã bị dọn đi.
    const pressed = this.gauge?.strokes ?? [];
    if (pressed.length > this.strokes) cues.push(pressed.at(-1) ? { voice: 'bell', rate: 2, gain: 0.5 } : { voice: 'block', rate: 0.6, gain: 0.6 });
    if (bolts > this.bolts) cues.push({ voice: 'thunder' });
    Object.assign(this, { leaping, flying, waving, gauge, strokes: gauge?.strokes.length ?? 0, bolts });
    for (const t of targets) {
      const roused = t.alarm > 0, mad = t instanceof Boss && t.enraged;
      const cry = (roused && !this.alarmed.has(t)) || (mad && !this.enraged.has(t)) ? cryOf(t) : undefined;
      if (cry) cues.push(cry);
      if (roused) this.alarmed.add(t);
      else this.alarmed.delete(t);
      if (mad) this.enraged.add(t);
      else this.enraged.delete(t);
    }
    return cues;
  }
}

const WINDY = new Set(['tundra', 'ice', 'sea-ice', 'snow-peak', 'high-mountain', 'mountain', 'desert']);
const CURSED = new Set(['demon-land', 'blood-forest', 'volcanic-rock', 'lava']);
const WET = new Set(['river', 'shallows', 'ocean', 'deep-sea']);
/** Nghe được tiếng nước từ cách chừng này pixel. */
const WATER_REACH = 190;

/** Tiếng nền ở một chỗ. */
export function placeOf(x: number, y: number, biomeAt: (x: number, y: number) => { key: string } | undefined, night: boolean): PlaceId {
  const here = biomeAt(x, y)?.key ?? 'ocean';
  if (CURSED.has(here)) return 'cursed';
  if (WINDY.has(here)) return 'wind';
  if (WET.has(here)) return 'stream';
  for (let i = 0; i < 8; i++) {
    const near = biomeAt(x + Math.cos((i * Math.PI) / 4) * WATER_REACH, y + Math.sin((i * Math.PI) / 4) * WATER_REACH);
    if (near && WET.has(near.key)) return 'stream';
  }
  return night ? 'night' : 'forest';
}

/** Tiếng nền mới phải còn nguyên chừng này giây thì mới đổi, kẻo đi dọc bờ sông là đổi qua đổi lại. */
const SETTLE_SECONDS = 2;
/** Ngồi yên chừng này giây thì nổi nhạc. */
const TUNE_WAIT = 2;
/** Từ lúc nổi một khúc tới lúc nổi khúc sau; khúc nhạc dài 24 giây, còn lại là nghỉ cho khỏi nhàm. */
const TUNE_EVERY = 100;

/** Chọn tiếng nền và lúc nào nổi nhạc. */
export class Mood {
  place: PlaceId | undefined;
  /** Đã nổi bao nhiêu khúc; tăng lên là vừa tới lúc bắt đầu một khúc. */
  tunes = 0;
  private wanted: PlaceId | undefined;
  private held = 0;
  private sat = 0;
  private since = TUNE_EVERY;

  update(seconds: number, place: PlaceId, sitting: boolean): void {
    this.held = place === this.wanted ? this.held + seconds : 0;
    this.wanted = place;
    if (!this.place || this.held >= SETTLE_SECONDS) this.place = place;
    this.sat = sitting ? this.sat + seconds : 0;
    this.since += seconds;
    if (this.sat < TUNE_WAIT || this.since < TUNE_EVERY) return;
    this.since = 0;
    this.tunes++;
  }
}
