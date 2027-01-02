/** Vẽ cọc gỗ tập võ và mọi dấu hiệu đánh nhau: vệt chém, số sát thương, thanh máu, báo đòn, kỹ năng công pháp. */
import { Container, Graphics, Sprite, Text, Texture } from 'pixi.js';
import { hash2 } from '../world/noise.ts';
import { elementById } from '../sim/beastSouls.ts';
import { CYCLONE_RANGE, GOURD_SECONDS, GUST_RANGE, PUPPET_BLOCKS, RECOIL_SECONDS, RIPOSTE_SECONDS, SHELL_REACH, SWALLOW_SECONDS, type Burden, type Combat, type Effect, type Omen, type Target } from '../sim/combat.ts';
import { NIRVANA_SECONDS } from '../sim/cultivator.ts';
import { drawPuppet } from './puppetArt.ts';
import { drawChill, drawFrostNova, drawSecrets } from './secretArt.ts';
import type { TrainingDummy } from '../sim/trainingDummy.ts';
import type { Camera } from './camera.ts';
import { DUMMY_SPRITE, type CharacterSprite } from './characterSprites.ts';
import { HerdView, type Runner } from './herdView.ts';
import type { ActorView } from './mapView.ts';
import type { Shape } from './outline.ts';
import { TREASURE_SPRITES } from './treasureSprites.ts';

const EFFECT_SECONDS = 0.7;
/** Chữ báo nhặt được đồ thì để lâu hơn cho kịp đọc. */
const NOTE_SECONDS = 1.8;
const SLASH_SECONDS = 0.18;
const TONGUE_SECONDS = 0.4;
const DART_SECONDS = 0.22;
/** Bóng thú xuất hiện khi còn chừng này phần thời gian báo trước, tới giữa đường đúng lúc đòn giáng, rồi chạy nốt nửa sau trong chừng này giây. */
const HERD_SHOWS = 0.32;
const HERD_SECONDS = 0.5;
const JADE = ['#e8fff6', '#4fe0c0', '#2a90b8', '#2a4a90'];
const FLAME = ['#fff3c4', '#ffc04a', '#ff7a26', '#a83ad0'];
const LOCK_COLOR = '#ffcf6b';
const LABEL_COLOR: Partial<Record<Effect['kind'], string>> = { hit: '#ffffff', hurt: '#ff8a70', blocked: '#9fc4ff', heal: '#9df0a0', dodged: '#ffe9b0', parried: '#ffe08a', note: '#ffcf6b', ward: '#8cf2e0', chime: '#b8f0d4', shatter: '#ffe08a', lotus: '#ffe08a', defied: '#ffd84a' };
/** Dấu hiệu chỉ có chữ, không có số. */
const WORDS: Partial<Record<Effect['kind'], string>> = { dodged: 'Né', parried: 'Đỡ chuẩn', ward: 'Trận che', chime: 'Chặn', shatter: 'Chuông vỡ', lotus: 'Bất hoại', defied: 'Bất diệt!' };
/** Chém vào giáp cứng: số xám, để biết là chưa đúng lúc. */
const DULLED_COLOR = '#a9b4c2';
/** Đánh trúng hệ mình khắc: số vàng, thêm dấu chấm than. */
const KEEN_COLOR = '#ffd84a';
const OMEN_COLOR = '#ff6b4a';
/** Viền sáng quanh vùng báo, để không chìm vào nền đất đỏ. */
const OMEN_EDGE = '#ffeccc';
/** Vệt chém về bên phải, lệch so với chân người, tính bằng pixel thế giới. */
const SLASH = [[11, -21], [14, -20], [16, -18], [18, -15], [19, -12], [19, -9], [17, -6], [14, -3]];

/** Màu của ảo ảnh, theo độ sáng của màu gốc. */
function ghostly(color: string): string {
  const green = parseInt(color.slice(2, 4), 16);
  return green > 150 ? '#e6eef8' : green > 70 ? '#a3b4d4' : '#5f6f98';
}

type Dot = (x: number, y: number, color: string, alpha?: number, scale?: number) => void;

/** Hình một kiếm ấn: viền tối, lưỡi sáng, chuôi vàng. */
const SWORD_MARK: [number, number, string][] = [
  ...[-4, -3, -2, -1, 0, 1, 2, 3].flatMap((y): [number, number, string][] => [[-1, y, '#3a2c1e'], [1, y, '#3a2c1e']]),
  [-1, -2, '#ffd25e'], [1, -2, '#ffd25e'], [0, -4, '#ff7a26'], [0, -3, '#ffd25e'], [0, -2, '#ffd25e'], [0, -1, '#ffffff'], [0, 0, '#ffffff'], [0, 1, '#e8eef5'], [0, 2, '#e8eef5'], [0, 3, '#8d93a3'], [0, 4, '#3a2c1e'],
];

export class CombatView implements ActorView {
  private puppetGone = 0;
  readonly body: Sprite;
  readonly marks = new Container();

  private readonly combat: Combat;
  private readonly dummy: TrainingDummy;
  private readonly player: { x: number; y: number; rooted: number; dashing: boolean };
  /** Dáng người chơi, để vẽ ảo ảnh. */
  hero: CharacterSprite;
  private readonly canSee: (p: { x: number; y: number }) => boolean;
  private readonly still = matchMedia('(prefers-reduced-motion: reduce)');
  private readonly shapes = new Graphics();
  private readonly herd = new HerdView();
  /** Tên và khí huyết của kẻ đang khoá. */
  private readonly lockLabel = new Text({ style: { fontFamily: 'system-ui, sans-serif', fontSize: 13, fontWeight: '700', fill: LOCK_COLOR, stroke: { color: '#16283f', width: 4, join: 'round' } } });
  private readonly live: { effect: Effect; age: number; label?: Text }[] = [];

  constructor(combat: Combat, dummy: TrainingDummy, player: { x: number; y: number; rooted: number; dashing: boolean }, hero: CharacterSprite, canSee: (p: { x: number; y: number }) => boolean) {
    this.combat = combat;
    this.dummy = dummy;
    this.player = player;
    this.hero = hero;
    this.canSee = canSee;
    const { rows, colors } = DUMMY_SPRITE;
    const canvas = document.createElement('canvas');
    canvas.width = rows[0].length;
    canvas.height = rows.length;
    const ctx = canvas.getContext('2d')!;
    rows.forEach((row, j) =>
      [...row].forEach((c, i) => {
        if (!colors[c]) return;
        ctx.fillStyle = `#${colors[c]}`;
        ctx.fillRect(i, j, 1, 1);
      }),
    );
    const texture = Texture.from(canvas);
    texture.source.scaleMode = 'nearest';
    this.body = new Sprite(texture);
    this.lockLabel.anchor.set(0.5, 1);
    this.marks.addChild(this.shapes, this.herd.body, this.lockLabel);
  }

  /** Hình của cọc gỗ. */
  get shape(): Shape | undefined {
    if (this.dummy.down) return undefined;
    return { at: this.dummy, rows: DUMMY_SPRITE.rows, flipped: false, left: this.body.x, top: this.body.y };
  }

  /** Còn gì đang chuyển động để phải vẽ lại không. */
  get busy(): boolean {
    const { combat } = this;
    return this.live.length > 0 || combat.bolts.length > 0 || combat.flames > 0 || combat.recoil !== undefined || combat.riposte > 0 || combat.puppet !== undefined || combat.colossus !== undefined || combat.nirvana > 0 || combat.brands.size > 0 || combat.burdens.size > 0 || combat.secret.busy || combat.burning > 0 || combat.decoy !== undefined || combat.striking || combat.targets.some((t) => t.threat > 0 || t.dazed || t.zones?.length || t.aura || t.health < t.maxHealth) || this.player.rooted > 0;
  }

  tick(seconds: number): void {
    for (const effect of this.combat.effects) {
      const entry: (typeof this.live)[number] = { effect, age: 0 };
      if ('amount' in effect || effect.kind in WORDS || effect.kind === 'note') {
        entry.label = new Text({
          text: 'amount' in effect ? `${effect.kind === 'heal' ? '+' : ''}${Math.round(effect.amount)}${effect.keen ? '!' : ''}` : effect.kind === 'note' ? effect.text : WORDS[effect.kind],
          style: { fontFamily: 'system-ui, sans-serif', fontSize: 16, fontWeight: '700', fill: 'dulled' in effect && effect.dulled ? DULLED_COLOR : 'keen' in effect && effect.keen ? KEEN_COLOR : (LABEL_COLOR[effect.kind] ?? '#ffffff'), stroke: { color: '#16283f', width: 4, join: 'round' } },
        });
        entry.label.anchor.set(0.5);
        this.marks.addChild(entry.label);
      }
      this.live.push(entry);
    }
    this.combat.effects = [];
    for (const entry of [...this.live]) {
      entry.age += seconds;
      if (entry.age < (entry.effect.kind === 'note' ? NOTE_SECONDS : EFFECT_SECONDS)) continue;
      entry.label?.destroy();
      this.live.splice(this.live.indexOf(entry), 1);
    }
  }

  update(camera: Camera): void {
    const { dummy, shapes } = this;
    const size = Math.max(1, camera.zoom);
    const dot = (x: number, y: number, color: string, alpha = 1, scale = 1) => {
      const [sx, sy] = camera.toScreen(x, y);
      shapes.rect(sx, sy, size * scale, size * scale).fill({ color, alpha });
    };
    shapes.clear();

    // Trúng đòn thì cọc rung một pixel.
    const shaken = this.live.some((l) => l.effect.kind === 'hit' && l.effect.x === dummy.x && l.age < 0.12) ? 1 : 0;
    this.body.position.set(dummy.x - Math.floor(this.body.width / 2) + shaken, dummy.y - this.body.height + 1);
    this.body.zIndex = dummy.y;
    this.body.alpha = dummy.down ? 0.45 : 1;

    const locked = this.combat.lock.target;
    const runners: Runner[] = [];
    this.lockLabel.visible = locked !== undefined && !locked.down && !locked.mighty && this.canSee(locked);
    for (const t of this.combat.targets) {
      // Vùng trúng đòn thì hiện cả khi chính con đó đang khuất tầm nhìn.
      for (const zone of t.down ? [] : (t.zones ?? [])) {
        this.drawOmen(camera, zone.omen, zone.left);
        if (zone.falls === 'moon') this.drawShard(dot, zone.omen, zone.left);
        else if (zone.falls === 'rock') this.drawRock(dot, zone.omen, zone.left);
        else if (zone.falls === 'ember') this.drawEmber(dot, zone.omen, zone.left);
        else if (zone.falls === 'herd') {
          if (zone.left < HERD_SHOWS && zone.omen.kind === 'lane') runners.push({ ...zone.omen, share: 0.5 - (zone.left / HERD_SHOWS) * 0.5 });
          else this.herd.warm();
        } else if (zone.falls) this.drawGlob(dot, zone.omen, zone.left);
        else if (zone.omen.kind === 'wave') this.drawFlames(dot, zone.omen, zone.left, t.flame === 'jade' ? JADE : FLAME);
      }
      if (t.down || !this.canSee(t) || (t.mighty && t.hidden)) continue;
      const [sx, sy] = camera.toScreen(t.x, t.y - t.height - 4);
      if (t === locked) this.drawLock(camera, t, sx, sy);
      // Boss có thanh máu lớn ở đầu màn hình rồi.
      if (!t.mighty && ((t === locked && !t.peaceful) || t.health < t.maxHealth)) {
        shapes.rect(sx - 17, sy - 3, 34, 6).fill('#0c1828');
        shapes.rect(sx - 16, sy - 2, (32 * t.health) / t.maxHealth, 4).fill('#d9604a');
      }
      if (t.alarm > 0) {
        // Nhường chỗ cho tên của kẻ đang khoá.
        const top = sy - (t === locked ? 52 : 34);
        shapes.rect(sx - 5, top, 10, 24).fill('#16283f');
        shapes.rect(sx - 3, top + 2, 6, 13).rect(sx - 3, top + 17, 6, 5).fill('#ff6b4a');
      }
      if (t.omen) this.drawOmen(camera, t.omen, t.threat);
      else if (t.threat > 0 && !t.mighty) {
        // Vòng đỏ khép dần: khép hết là đòn tới.
        const [cx, cy] = camera.toScreen(t.x, t.y - t.height / 2);
        shapes.circle(cx, cy, (11 + 14 * t.threat) * camera.zoom).stroke({ color: '#ff6b4a', width: 3, alpha: 1 - t.threat * 0.6 });
      }
      if (t.aura) this.drawEmbers(dot, t, t.aura);
      if (t.ward) this.drawWard(dot, t, t.ward);
      if (t.bound > 0) this.drawVines(dot, t, 1);
      if (t.dazed) this.drawStars(dot, t, t.dazed);
      const burden = this.combat.burdens.get(t);
      if (burden?.cold) drawChill(dot, t, burden.left);
      else if (burden) this.drawBurden(dot, t, burden);
    }
    if (this.player.rooted > 0) this.drawWeb(dot, this.player, Math.min(1, this.player.rooted * 3));

    const { decoy, flames } = this.combat;
    if (decoy && this.canSee(decoy)) {
      // Ảo ảnh: hình của chính người chơi, chỉ còn sắc lam nhạt.
      const { idle, footX, colors } = this.hero;
      idle.forEach((row, j) =>
        [...row].forEach((c, i) => {
          if (c !== '.') dot(decoy.x + (decoy.facingLeft ? footX - i : i - footX), decoy.y - idle.length + 1 + j, ghostly(colors[c]), Math.min(0.7, decoy.left));
        }),
      );
    }
    if (flames > 0) {
      for (let i = 0; i < 14; i++) {
        const life = (flames * 1.7 + i / 7) % 1;
        const angle = (i / 14) * Math.PI * 2;
        dot(this.player.x + Math.cos(angle) * 12, this.player.y - (1 - life) * 22 + Math.sin(angle) * 3, i % 3 ? '#ff7a26' : '#ffd25e', Math.min(1, flames) * (0.35 + life * 0.65), 1 + (i % 2));
      }
    }

    this.drawBurning(dot);
    this.drawNirvana(dot);
    this.drawPuppet(dot);
    this.drawBrands(dot);
    this.drawRecoil(dot);
    this.drawRiposte(dot);
    const { blade, shades } = this.combat;
    if (blade) this.drawBlade(dot, blade, '#8cf2e0');
    for (const shade of shades) this.drawBlade(dot, shade, '#ffd25e');
    this.drawGourd(dot);
    this.drawCyclone(dot);
    drawSecrets(dot, this.combat.secret, this.player, this.combat.misty, this.still.matches ? 0 : performance.now() / 1000);

    for (const b of this.combat.bolts) {
      for (const row of [-1, 0, 1]) {
        const half = row ? 1 : 2;
        for (let dx = -half; dx <= half; dx++) dot(b.x + dx, b.y + row, dx || row ? '#ff7a26' : '#ffe9b0');
      }
      for (const dx of [-1, 0, 1]) dot(b.x + dx, b.y - 2, '#ffb14a');
      for (const dx of [-1, 0, 1]) dot(b.x + dx, b.y + 2, '#c93a1e');
    }

    for (const { effect, age, label } of this.live) {
      const { x, y } = effect;
      if (effect.kind === 'slash' && age < SLASH_SECONDS) {
        const shown = Math.ceil((age / SLASH_SECONDS) * SLASH.length);
        SLASH.slice(0, shown).forEach(([dx, dy], i) => dot(x + (effect.left ? -dx - 1 : dx), y + dy, '#f3ecd6', (i + 1) / shown, 2));
      }
      if (effect.kind === 'herd' && age < HERD_SECONDS) runners.push({ ...effect, share: 0.5 + (age / HERD_SECONDS) * 0.5 });
      if (effect.kind === 'whip') this.drawWhip(dot, effect, age);
      if (effect.kind === 'maul') this.drawMaul(dot, effect, age);
      if (effect.kind === 'gleam') this.drawGleam(dot, effect, age);
      if (effect.kind === 'ascend') {
        // Linh quang bốc lên quanh người.
        const t = age / EFFECT_SECONDS;
        for (let i = 0; i < 40; i++) {
          const angle = (i / 40) * Math.PI * 2;
          const reach = 10 + (i % 3) * 7;
          dot(x + Math.cos(angle) * reach, y - t * (30 + (i % 5) * 9) + Math.sin(angle) * reach * 0.4, ['#ffd25e', '#fff3c4', '#8cf2e0'][i % 3], 1 - t, 2 + (i % 2));
        }
      }
      if (effect.kind === 'breath') {
        // Luồng ma hoả phụt từ miệng tới chỗ người đứng, loe dần ra.
        const t = age / EFFECT_SECONDS;
        const length = Math.hypot(effect.dx, effect.dy) || 1;
        for (let i = 0; i < 60; i++) {
          const along = ((i * 7) % 60) / 60;
          if (along > t * 4) continue;
          const spread = ((i % 7) - 3) * (0.4 + along * 1.4);
          dot(x + effect.dx * along - (effect.dy / length) * spread, y + effect.dy * along + (effect.dx / length) * spread - t * 6, ['#a04be0', '#e6b8ff', '#ff7a26'].map((c, n) => (effect.frost ? ['#8cf2e0', '#ffffff', '#6f93ea'][n] : c))[i % 3], 1 - t, 2 + (i % 2));
        }
      }
      if (effect.kind === 'web') {
        // Sợi tơ văng tới người, rồi chùng xuống.
        const t = age / EFFECT_SECONDS;
        const reach = Math.min(1, t * 5);
        for (let i = 0; i < 46; i++) {
          const along = (i / 46) * reach;
          const sag = Math.sin(along * Math.PI) * t * 10;
          for (const strand of [-2, 0, 2]) dot(x + effect.dx * along, y + effect.dy * along + strand * along + sag, i % 5 ? '#e6e6ee' : '#ffffff', (1 - t) * 0.9);
        }
      }
      if (effect.kind === 'blink') {
        // Bóng người tan thành những vệt sáng dựng đứng.
        const t = age / EFFECT_SECONDS;
        for (let i = 0; i < 36; i++) {
          const side = ((i * 5) % 11) - 5;
          dot(x + side * (1 + t * 1.6), y - ((i * 7) % 16) - t * 12, ['#8cf2e0', '#ffffff', '#5f7fd6'][i % 3], 1 - t, 1 + (i % 2));
        }
      }
      if (effect.kind === 'gust') {
        // Những vệt gió cong toả ra theo hướng quạt.
        const t = age / EFFECT_SECONDS;
        const heading = Math.atan2(effect.dy, effect.dx);
        for (let arc = 0; arc < 4; arc++) {
          const reach = Math.min(1, t * 1.8) * GUST_RANGE - arc * 13;
          if (reach < 8) continue;
          for (let i = -12; i <= 12; i++) {
            if ((i + arc * 3 + 24) % 6 === 0) continue;
            const angle = heading + (i / 12) * (Math.PI / 4);
            dot(x + Math.cos(angle) * reach, y - 6 + Math.sin(angle) * reach, ['#f3ecd6', '#74d3b0', '#c3cedb', '#74d3b0'][arc], (1 - t) * (1 - Math.abs(i) / 16), 2);
          }
        }
      }
      if (effect.kind === 'blast') {
        const t = age / EFFECT_SECONDS;
        for (let i = 0; i < 48; i++) {
          const angle = (i / 48) * Math.PI * 2;
          const reach = Math.min(1, t * 2.5) * (i % 2 ? 64 : 50);
          dot(x + Math.cos(angle) * reach, y - 4 + Math.sin(angle) * reach, ['#ff7a26', '#ffd25e', '#c93a1e'][i % 3], 1 - t, 2 + (i % 3));
        }
      }
      if (effect.kind === 'howl') {
        // Tiếng tru lan ra thành vòng.
        const t = age / EFFECT_SECONDS;
        for (let ring = 0; ring < 3; ring++) {
          const reach = (t * 1.3 - ring * 0.18) * 130;
          if (reach < 14) continue;
          for (let i = 0; i < 56; i++) {
            if (i % 7 > 4) continue;
            const angle = (i / 56) * Math.PI * 2;
            dot(x + Math.cos(angle) * reach, y - 36 + Math.sin(angle) * reach * 0.7, ring ? '#ff9a8a' : '#fff0e0', (1 - t) * 0.8, 2);
          }
        }
      }
      if (effect.kind === 'nova' || effect.kind === 'shard') {
        // Huyết quang nổ tung sát mặt đất.
        const t = age / EFFECT_SECONDS;
        const [count, far] = effect.kind === 'nova' ? [80, 84] : [26, 26];
        for (let i = 0; i < count; i++) {
          const angle = (i / count) * Math.PI * 2;
          const reach = Math.min(1, t * 2.4) * far * (0.65 + (i % 4) * 0.12);
          dot(x + Math.cos(angle) * reach, y - Math.sin(Math.min(1, t * 1.6) * Math.PI) * (4 + (i % 5) * 3) + Math.sin(angle) * reach * 0.8, ['#ff6a6a', '#fff0e0', '#a82048'][i % 3], 1 - t, 2 + (i % 2));
        }
      }
      if (effect.kind === 'splash') {
        // Giọt độc bắn tung quanh chỗ rơi.
        const t = age / EFFECT_SECONDS;
        for (let i = 0; i < 22; i++) {
          const angle = (i / 22) * Math.PI * 2;
          const reach = Math.min(1, t * 2) * (12 + (i % 4) * 6);
          dot(x + Math.cos(angle) * reach, y - Math.sin(Math.min(1, t * 1.7) * Math.PI) * (7 + (i % 5) * 4) + Math.sin(angle) * reach * 0.8, ['#a6e83a', '#f2ffc4', '#5fae2c'][i % 3], 1 - t, 2 + (i % 2));
        }
      }
      if (effect.kind === 'quake') {
        // Đất đá, bùn độc hay dung nham dội ra sát mặt đất.
        const t = age / EFFECT_SECONDS;
        const colors = { venom: ['#a6e83a', '#6b5a3c', '#f2ffc4'], fire: ['#ff7a26', '#5a3a3c', '#ffd25e'], jade: ['#4fe0c0', '#2a4a90', '#e8fff6'], earth: ['#b09a72', '#6b5a3c', '#e4d6b0'] }[effect.matter ?? 'earth'];
        const count = Math.round(effect.reach * 0.9);
        for (let i = 0; i < count; i++) {
          const angle = (i / count) * Math.PI * 2;
          const reach = Math.min(1, t * 2.6) * effect.reach * (0.7 + (i % 4) * 0.1);
          dot(x + Math.cos(angle) * reach, y - Math.sin(Math.min(1, t * 1.8) * Math.PI) * (3 + (i % 5) * 3) + Math.sin(angle) * reach * 0.8, colors[i % 3], 1 - t, 2 + (i % 2));
        }
      }
      if (effect.kind === 'lightning') this.drawLightning(dot, effect, age);
      if (effect.kind === 'chime') {
        // Tiếng chuông dội ra hai bên.
        const t = age / EFFECT_SECONDS;
        for (const side of [-1, 1]) for (let arc = 0; arc < 3; arc++) for (let i = -7; i <= 7; i++) {
          const reach = 19 + t * 26 - arc * 5;
          dot(x + side * Math.cos(i / 8) * reach, y - 16 + Math.sin(i / 8) * reach, arc ? '#8cf2e0' : '#ffffff', (1 - t) * (1 - arc * 0.25), 2);
        }
      }
      if (effect.kind === 'parried') {
        // Tia lửa bật ra từ lưỡi kiếm.
        const t = age / EFFECT_SECONDS;
        for (let i = 0; i < 28; i++) {
          const angle = (i / 28) * Math.PI * 2;
          const reach = Math.min(1, t * 3) * (8 + (i % 4) * 7);
          dot(x + Math.cos(angle) * reach, y - 11 + Math.sin(angle) * reach * 0.8, ['#ffffff', '#ffe08a', '#c9b58a'][i % 3], 1 - t, 1 + (i % 3));
        }
      }
      if (effect.kind === 'brand-burst') this.drawBrandBurst(dot, x, y, effect.count, age / EFFECT_SECONDS);
      if (effect.kind === 'leech') {
        // Giọt máu bay từ kẻ trúng đòn về người.
        const t = Math.min(1, age / 0.45);
        for (let i = 0; i < 6 && t < 1; i++) {
          const at = Math.max(0, t - i * 0.06);
          const bend = Math.sin(at * Math.PI) * (i % 2 ? 7 : -7);
          dot(x + (this.player.x - x) * at, y + (this.player.y - 10 - y) * at + bend, i ? '#e0384a' : '#ffc9c9', 1, i < 3 ? 2 : 1);
        }
      }
      if (effect.kind === 'giant-slash') this.drawGiantSlash(dot, effect, age);
      if (effect.kind === 'mind-cut') this.drawMindCut(dot, effect, age);
      if (effect.kind === 'lotus' || effect.kind === 'defied') {
        // Cánh sen lửa bung ra; giữ được mạng thì cả một cột sáng dựng lên.
        const t = age / EFFECT_SECONDS;
        const great = effect.kind === 'defied';
        for (let i = 0; i < (great ? 40 : 18); i++) {
          const angle = (i / (great ? 40 : 18)) * Math.PI * 2;
          const reach = 9 + Math.min(1, t * 2.4) * (great ? 34 : 14) * (0.7 + (i % 3) * 0.15);
          dot(x + Math.cos(angle) * reach, y - 9 + Math.sin(angle) * reach * 0.6, ['#fff3c4', '#ffd25e', '#ff7a26'][i % 3], 1 - t, 2 + (i % 2));
        }
        if (great) for (let i = 0; i < 90; i++) dot(x - 8 + ((i * 7) % 17), y - ((i * 13) % 74) * Math.min(1, t * 4), i % 3 ? '#ffe9a8' : '#ffffff', (1 - t) * 0.85, 2);
      }
      if (effect.kind === 'toll') {
        // Sóng vàng lan sát đất ra hết tầm.
        const t = age / EFFECT_SECONDS;
        for (const back of [0, 5, 10]) {
          const reach = 14 + (effect.reach - 14) * Math.min(1, t * 1.5) - back;
          for (let i = 0; i < 72; i++) dot(x + Math.cos((i / 36) * Math.PI) * reach, y + Math.sin((i / 36) * Math.PI) * reach * 0.8, back ? '#ffd25e' : '#fff3c4', (1 - t) * (1 - back / 14), back ? 2 : 3);
        }
      }
      if (effect.kind === 'shatter') this.drawShatter(dot, effect, age);
      if (effect.kind === 'fissure') this.drawFissure(dot, effect, age);
      if (effect.kind === 'beam' || effect.kind === 'gaze') this.drawBeam(dot, effect, age, effect.kind === 'gaze' ? ['#d890ff', '#7a30c8'] : ['#8cf2e0', '#2ab0b0']);
      if (effect.kind === 'rend') this.drawRend(dot, effect, age);
      if (effect.kind === 'collapse') this.drawCollapse(dot, effect, age);
      if (effect.kind === 'frost-nova') drawFrostNova(dot, effect, age / EFFECT_SECONDS);
      if (effect.kind === 'spire') this.drawSpire(dot, effect, age);
      if (effect.kind === 'tongue') this.drawTongue(dot, effect, age);
      if (effect.kind === 'dart' && age < DART_SECONDS) {
        // Kiếm của tu sĩ khác vụt hết đường báo.
        const length = Math.hypot(effect.dx, effect.dy) || 1;
        const along = age / DART_SECONDS;
        this.drawBlade(dot, { x: x + effect.dx * along, y: y - 6 + effect.dy * along, dx: effect.dx / length, dy: effect.dy / length }, '#ff9a8a');
      }
      if (effect.kind === 'burst' || effect.kind === 'heal' || effect.kind === 'dust') {
        const colors = { burst: ['#ff7a26', '#ffe9b0'], heal: ['#74d3b0', '#d8ffe0'], dust: ['#c3cedb', '#8d93a3'] }[effect.kind];
        const t = age / EFFECT_SECONDS;
        for (let i = 0; i < 10; i++) {
          const angle = (i / 10) * Math.PI * 2;
          const reach = effect.kind === 'heal' ? 7 : 4 + t * 14;
          const rise = effect.kind === 'heal' ? 2 + t * 16 + (i % 3) * 2 : 6;
          dot(x + Math.cos(angle) * reach, y - rise + Math.sin(angle) * reach * 0.5, colors[i % 2], 1 - t, 1 + (i % 2));
        }
      }
      if (label) {
        const [sx, sy] = camera.toScreen(x, y - (effect.kind === 'dodged' || effect.kind === 'note' ? 32 : effect.kind === 'defied' ? 40 : 20));
        // Cao hơn thanh máu và mũi tên trên đầu.
        const lasts = effect.kind === 'note' ? NOTE_SECONDS : EFFECT_SECONDS;
        label.position.set(sx, sy - 18 - (age / lasts) * 24);
        label.alpha = Math.min(1, (lasts - age) * 4);
      }
    }
    this.herd.update(camera, runners);
  }

  /** Đuôi đỏ chóp vàng quất xuống dọc theo đường báo, nằm lại một nhịp rồi rút về. */
  private drawWhip(dot: Dot, { x, y, dx, dy }: { x: number; y: number; dx: number; dy: number }, age: number): void {
    const t = age / EFFECT_SECONDS;
    const length = Math.hypot(dx, dy) || 1;
    const [ux, uy] = [dx / length, dy / length];
    const out = length * (t < 0.6 ? 1 : 1 - (t - 0.6) / 0.4);
    const high = Math.max(0, 1 - t * 9) * 46;
    for (let s = 16; s < out; s += 3) {
      const along = s / length;
      // Phình ở giữa, chóp vàng thon lại.
      const half = (5.5 + 4 * Math.sin(along * Math.PI)) * Math.min(1, (1.03 - along) * 7);
      const sway = Math.sin(along * 7 + t * 5) * 3 * along;
      const rise = Math.sin(along * Math.PI) * high + 4;
      for (let w = -half; w <= half; w += 3) dot(x + ux * s - uy * (w + sway), y + uy * s + ux * (w + sway) - rise, half > 3 && Math.abs(w) > half - 1.5 ? '#4a1030' : along > 0.76 ? (w < 0 ? '#ffe9a8' : '#d99a3a') : w < 0 ? '#e0506a' : '#b8283e', 1, 3);
    }
    for (let i = 0; i < 26; i++) {
      const along = (i + 1) / 27;
      const side = (i % 2 ? 1 : -1) * (8 + Math.min(1, t * 3) * (6 + (i % 4) * 3));
      dot(x + dx * along - uy * side, y + dy * along + ux * side - Math.sin(Math.min(1, t * 2) * Math.PI) * (4 + (i % 5) * 2), i % 3 ? '#e4d6b0' : '#8a7a5c', 1 - t, 2);
    }
  }

  /** Bốn vệt vuốt cào chéo xuống. */
  private drawMaul(dot: Dot, { x, y, left }: { x: number; y: number; left: boolean }, age: number): void {
    const t = age / EFFECT_SECONDS;
    const side = left ? -1 : 1;
    for (let claw = 0; claw < 4; claw++) {
      const shown = Math.min(1, t * 6 - claw * 0.25);
      for (let i = 0; i < 22 * shown; i++) {
        const v = i / 21 - 0.5;
        const half = Math.round(Math.sin((i / 21) * Math.PI) * 2.4);
        const [cx, cy] = [x + side * (v * 34 + (claw - 1.5) * 13 - v * v * 16), y - 8 + v * 46];
        for (let w = -half; w <= half; w++) dot(cx + w * 1.5, cy, Math.abs(w) === half ? '#d99a3a' : '#fff6c8', (1 - t) * 0.95, 2);
      }
    }
    for (let i = 0; i < 24; i++) {
      const angle = (i / 24) * Math.PI * 2;
      const reach = Math.min(1, t * 2.6) * (24 + (i % 4) * 5);
      dot(x + Math.cos(angle) * reach, y - Math.sin(Math.min(1, t * 1.8) * Math.PI) * (3 + (i % 4) * 3) + Math.sin(angle) * reach * 0.8, i % 3 ? '#b09a72' : '#ffe9a8', 1 - t, 2);
    }
  }

  /** Yêu đan bay ra khỏi miệng hoặc bay về: một vệt ngọc cong. */
  private drawGleam(dot: Dot, { x, y, dx, dy }: { x: number; y: number; dx: number; dy: number }, age: number): void {
    const t = Math.min(1, (age / EFFECT_SECONDS) * 1.6);
    for (let i = 0; i < 22; i++) {
      const along = t - i * 0.022;
      if (along < 0) break;
      dot(x + dx * along, y + dy * along - Math.sin(along * Math.PI) * 26, i < 3 ? '#ffffff' : i % 2 ? '#4fe0c0' : '#b8ffe8', (1 - i / 22) * Math.min(1, (EFFECT_SECONDS - age) * 6), i < 4 ? 5 : 3);
    }
  }

  /** Cầu ngọc hoả rơi xuống giữa vùng báo. */
  private drawEmber(dot: Dot, omen: Omen, left: number): void {
    const drop = left * 140;
    for (let i = -5; i <= 5; i++) {
      for (let j = -5; j <= 5; j++) {
        const d = Math.hypot(i, j);
        if (d <= 5.4) dot(omen.x + j, omen.y - 6 - drop + i, d < 2 ? '#ffffff' : d < 3.6 ? '#b8ffe8' : d < 4.7 ? '#4fe0c0' : '#2a4a90');
      }
    }
    for (let i = 0; i < 12; i++) dot(omen.x + ((i * 5) % 9) - 4, omen.y - 12 - drop - i * 2.4, i % 3 ? '#4fe0c0' : '#e8fff6', 0.9 - i * 0.07, 1 + (i % 2));
  }

  /** Bốn cung vàng dưới chân kẻ đang khoá, và tên trên đầu nó. */
  private drawLock(camera: Camera, t: Target, sx: number, sy: number): void {
    const [cx, cy] = camera.toScreen(t.x, t.y);
    const reach = (t.girth + 9) * camera.zoom;
    for (const [color, width] of [['#16283f', 6], [LOCK_COLOR, 3]] as const) {
      for (let quarter = 0; quarter < 4; quarter++) {
        for (let i = 0; i <= 8; i++) {
          const angle = ((quarter + 0.14 + (i / 8) * 0.72) * Math.PI) / 2;
          const x = cx + Math.cos(angle) * reach;
          const y = cy + Math.sin(angle) * reach * 0.45;
          if (i) this.shapes.lineTo(x, y);
          else this.shapes.moveTo(x, y);
        }
      }
      this.shapes.stroke({ color, width });
    }
    const text = t.peaceful && t.title ? t.title : `${t.name}${t.element ? ` (${elementById(t.element).name})` : ''} ${Math.ceil(t.health)}/${t.maxHealth}`;
    if (this.lockLabel.text !== text) this.lockLabel.text = text;
    this.lockLabel.position.set(sx, sy - 4);
  }

  /** Phi kiếm: thân thẳng theo hướng bay, chuôi ở sau, vệt sáng kéo theo. */
  private drawBlade(dot: Dot, { x, y, dx, dy }: { x: number; y: number; dx: number; dy: number }, trail: string): void {
    for (let i = 10; i < 34; i += 2) dot(x - dx * i, y - dy * i, trail, 0.7 * (1 - i / 34), 1 + (i % 4) / 2);
    for (let i = -9; i <= 9; i++) {
      const color = i < -6 ? '#4b3122' : i < 8 ? '#e8eef5' : '#ffffff';
      dot(x + dx * i, y + dy * i, color);
      if (i > -5 && i < 7) dot(x + dx * i - dy, y + dy * i + dx, '#8d93a3');
    }
    for (const i of [-2, -1, 0, 1, 2]) dot(x - dx * 6 - dy * i, y - dy * 6 + dx * i, '#e0b04c');
  }

  /** Hồ lô nằm trên đất, linh khí xoáy vào miệng. */
  private drawGourd(dot: Dot): void {
    const { gourd } = this.combat;
    if (!gourd) return;
    const { rows, colors } = TREASURE_SPRITES['cloud-gourd'];
    const turn = (gourd.swallow ? SWALLOW_SECONDS : GOURD_SECONDS) - gourd.left;
    for (let i = 0; i < 54; i++) {
      const life = (turn * 1.1 + i / 18) % 1;
      const angle = (i / 54) * Math.PI * 2 + life * 2.4;
      const reach = (1 - life) * gourd.range;
      dot(gourd.x + Math.cos(angle) * reach, gourd.y - 4 + Math.sin(angle) * reach * 0.8, i % 3 ? (gourd.swallow ? '#ffd25e' : '#8cf2e0') : '#ffe9b0', 0.2 + life * 0.7, gourd.swallow ? 3 : 2);
    }
    const width = rows[0].length;
    rows.forEach((row, j) =>
      [...row].forEach((c, i) => {
        if (colors[c]) dot(gourd.x + (gourd.facingLeft ? width / 2 - i : i - width / 2), gourd.y - rows.length + j + 1, `#${colors[c]}`);
      }),
    );
  }

  /** Phản Chấn: đá vụn xoay quanh người, tích được càng nhiều thì càng sáng và càng dày. */
  private drawRecoil(dot: Dot): void {
    const { recoil } = this.combat;
    if (!recoil) return;
    const { x, y } = this.player;
    const turn = this.still.matches ? 0 : recoil.left;
    const charged = Math.min(1, recoil.stored / (this.combat.blow * 4));
    // Vòng trên đất thu dần: khép hết là dội ra.
    const reach = 14 + (recoil.left / RECOIL_SECONDS) * 16;
    for (const [inset, color] of [[0, '#3a2c1e'], [1, '#ffd25e']] as const) {
      for (let i = 0; i < 64; i++) dot(x + Math.cos((i / 32) * Math.PI) * (reach - inset), y + Math.sin((i / 32) * Math.PI) * (reach - inset) * 0.5, color, 0.9, 1);
    }
    const count = 8;
    const stones = Array.from({ length: count }, (_, i) => (i / count) * Math.PI * 2 - turn * 3).map((angle, i) => ({ i, rx: x + Math.cos(angle) * 17, ry: y - 9 - (i % 2) * 7 + Math.sin(angle) * 6 }));
    for (const { i, rx, ry } of stones) {
      const lit = i < Math.round(charged * count);
      const [edge, body, shine] = lit ? ['#7a4a10', '#ffd25e', '#fff3c4'] : ['#33261a', '#a8916a', '#e0d0a8'];
      dot(rx - 2, ry - 2, edge, 1, 5);
      dot(rx - 1, ry - 1, body, 1, 3);
      dot(rx - 1, ry - 1, shine, 1, 1);
    }
  }

  /** Niết Bàn: ngồi giữa đài sen lửa, tàn lửa bay lên; cánh sen khép dần khi sắp hết. */
  private drawNirvana(dot: Dot): void {
    const { nirvana } = this.combat;
    if (nirvana <= 0) return;
    const { x, y } = this.player;
    const open = Math.min(1, (NIRVANA_SECONDS - nirvana) * 4, nirvana * 4);
    // Cánh ở hai bên vẽ trước, cánh giữa đè lên sau.
    for (const [side, lean, tall] of [[-17, -8, 13], [17, 8, 13], [-9, -5, 9], [9, 5, 9], [0, 0, 7]]) {
      for (let j = 0; j < tall * open; j++) {
        const share = j / tall;
        const half = Math.round(Math.sin((0.25 + share * 0.75) * Math.PI) * 6);
        const middle = side * 0.8 + lean * share;
        for (let i = -half; i <= half; i++) dot(x + Math.round(middle) + i, y + 5 - j, Math.abs(i) === half || j + 1 >= tall * open ? '#a8331c' : share > 0.7 ? '#fff3c4' : share > 0.35 ? '#ffd25e' : '#ff7a26');
      }
    }
    for (let i = 0; i < 22; i++) {
      const life = this.still.matches ? (i % 6) / 6 : (nirvana * 0.9 + i * 0.37) % 1;
      const angle = (i / 22) * Math.PI * 2;
      dot(x + Math.cos(angle) * (10 + (i % 3) * 5), y + Math.sin(angle) * 5 - (1 - life) * 34, ['#ffd25e', '#fff3c4', '#ff7a26'][i % 3], life, 1 + (i % 2));
    }
  }

  /** Nhát chém của Pháp Tướng: vành trăng vàng quét ngang mặt đất trước mặt. */
  private drawGiantSlash(dot: Dot, { x, y, left, reach }: { x: number; y: number; left: boolean; reach: number }, age: number): void {
    const t = age / EFFECT_SECONDS;
    const side = left ? -1 : 1;
    const shown = Math.min(1, t * 5);
    for (let i = 0; i < 70 * shown; i++) {
      const along = i / 69;
      const angle = (along - 0.5) * Math.PI * 1.15;
      const thick = Math.sin(along * Math.PI) * 15 * (1 - t);
      for (let w = 0; w <= thick; w += 2) {
        const far = reach - w;
        dot(x + side * (Math.cos(angle) * far - 8), y - 4 + Math.sin(angle) * far * 0.8, w < 2 ? '#ffffff' : w < 7 ? '#ffe9a8' : '#ffc04a', Math.min(1, (1 - t) * 1.6), 2);
      }
    }
    for (let i = 0; i < 20; i++) {
      const angle = (i / 19 - 0.5) * Math.PI;
      const far = reach * (0.8 + Math.min(1, t * 2) * 0.35);
      dot(x + side * (Math.cos(angle) * far - 8), y + Math.sin(angle) * far * 0.8 - Math.sin(Math.min(1, t * 1.8) * Math.PI) * (4 + (i % 4) * 3), i % 2 ? '#ffd25e' : '#b09a72', 1 - t, 2);
    }
  }

  /** Thần Niệm Trảm: lưỡi kiếm ý màu ngọc hiện trên đầu rồi cắm xuống, để lại một vết nứt sáng. */
  private drawMindCut(dot: Dot, { x, y, height }: { x: number; y: number; height: number }, age: number): void {
    const t = age / EFFECT_SECONDS;
    const fall = Math.min(1, t * 5);
    const tip = y - (1 - fall) * (height + 26);
    const alpha = Math.min(1, (1 - t) * 2);
    for (let i = 0; i < 40; i++) {
      const half = i < 5 ? i / 2 : i < 31 ? 2.5 : i < 33 ? 6 : 1;
      for (let w = -Math.floor(half); w <= half; w++) dot(x + w, tip - i, Math.abs(w) + 1 > half && i < 33 ? '#1f6f78' : i > 30 && i < 33 ? '#ffd25e' : w < 0 ? '#ffffff' : '#8cf2e0', alpha);
    }
    if (fall < 1) return;
    for (let i = 0; i < 26; i++) {
      const angle = (i / 26) * Math.PI * 2;
      const reach = Math.min(1, (t - 0.2) * 3) * (12 + (i % 4) * 5);
      dot(x + Math.cos(angle) * reach, y + Math.sin(angle) * reach * 0.5, ['#8cf2e0', '#ffffff', '#2ab0b0'][i % 3], 1 - t, 2);
    }
  }

  /** Nhiên Huyết: lửa máu bốc từ chân lên, sắp tắt thì thưa dần. */
  private drawBurning(dot: Dot): void {
    const { burning } = this.combat;
    if (burning <= 0) return;
    const { x, y } = this.player;
    const count = burning < 2 ? 12 : 24;
    for (let i = 0; i < count; i++) {
      const life = this.still.matches ? (i % 5) / 5 : (burning * 1.4 + i * 0.37) % 1;
      const angle = (i / count) * Math.PI * 2;
      dot(x + Math.cos(angle) * (11 - (1 - life) * 4), y + Math.sin(angle) * 4 - (1 - life) * 24, ['#e0384a', '#8f1a2e', '#ff8a7a'][i % 3], 0.4 + life * 0.6, life > 0.5 ? 2 : 1);
    }
  }

  private drawPuppet(dot: Dot): void {
    const { puppet } = this.combat;
    if (!puppet || !this.canSee(puppet)) return;
    const { x, y, left, blocks } = puppet;
    // Sắp hết giờ thì chớp.
    if (left < 2 && !this.still.matches && Math.floor(left * 8) % 2) return;
    for (let i = -6; i <= 6; i++) for (const j of [0, 1]) if (Math.abs(i) + j * 3 < 7) dot(x + i, y + j, '#16202c', 0.35);
    drawPuppet({ ...puppet, moving: puppet.travelled !== this.puppetGone }, (dx, dy, color) => dot(x + dx, y + dy, color));
    this.puppetGone = puppet.travelled;
    // Mỗi vạch là một đòn còn chịu được.
    for (let i = 0; i < PUPPET_BLOCKS; i++) for (let j = 0; j < 2; j++) dot(x - 9 + i * 3 + j, y - 23, i < blocks ? '#8cf2e0' : '#33261a');
  }

  /** Kiếm ấn: những thanh kiếm nhỏ treo quanh kẻ địch, mũi chúc vào người nó. */
  private drawBrands(dot: Dot): void {
    for (const [t, { count, left }] of this.combat.brands) {
      if (t.down || t.hidden || !this.canSee(t)) continue;
      const turn = this.still.matches ? 0 : left * 0.9;
      for (let i = 0; i < count; i++) {
        const angle = (i / count) * Math.PI * 2 + turn;
        const [sx, sy] = [t.x + Math.cos(angle) * (t.girth + 9), t.y - t.height * 0.55 + Math.sin(angle) * 5];
        for (const [dx, dy, color] of SWORD_MARK) dot(Math.round(sx) + dx, Math.round(sy) + dy, color, Math.min(1, left));
      }
    }
  }

  /** Ấn nổ: chớp sáng ở giữa, kiếm vụn bắn ra các phía. */
  private drawBrandBurst(dot: Dot, x: number, y: number, count: number, t: number): void {
    const spread = 1 - (1 - t) ** 3;
    const rays = 8 + count * 2;
    for (let i = 0; i < rays; i++) {
      const angle = (i / rays) * Math.PI * 2;
      const far = 6 + spread * (16 + count * 4);
      for (let j = 0; j < 6; j++) dot(x + Math.cos(angle) * (far - j * 1.5), y + Math.sin(angle) * (far - j * 1.5) * 0.85, j < 2 ? '#ffffff' : j < 4 ? '#ffd25e' : '#ff7a26', (1 - t) * (1 - j / 8), i % 2 ? 2 : 1);
    }
    if (t < 0.25) for (let i = 0; i < 24; i++) dot(x + Math.cos((i / 12) * Math.PI) * 5, y + Math.sin((i / 12) * Math.PI) * 5, '#ffffff', 1 - t * 4, 4);
  }

  /** Vừa né được đòn: gió xanh quấn quanh người cho tới khi chém hoặc hết giờ. */
  private drawRiposte(dot: Dot): void {
    const left = this.combat.riposte;
    if (left <= 0) return;
    const { x, y } = this.player;
    const turn = this.still.matches ? 0 : left;
    const count = Math.ceil((left / RIPOSTE_SECONDS) * 18);
    for (let i = 0; i < count; i++) {
      const angle = (i / 18) * Math.PI * 2 - turn * 6;
      dot(x + Math.cos(angle) * 12, y - 3 - i + Math.sin(angle) * 4, i % 3 ? '#8cf2e0' : '#ffffff', 0.9, 2);
    }
  }

  /** Cơn lốc: những vòng gió xoay, càng lên cao càng rộng. */
  private drawCyclone(dot: Dot): void {
    const { cyclone } = this.combat;
    if (!cyclone) return;
    const { x, y, left } = cyclone;
    const fade = Math.min(1, left * 2);
    for (let ring = 0; ring < 9; ring++) {
      const reach = 4 + ring * 2.6;
      const sway = Math.sin(left * 5 + ring * 0.6) * 2;
      for (let i = 0; i < 16; i++) {
        if (i % 4 === 3) continue;
        const angle = -left * (13 - ring * 0.7) + ring + (i / 16) * Math.PI * 2;
        dot(x + sway + Math.cos(angle) * reach, y - ring * 5 + Math.sin(angle) * reach * 0.35, ['#f3ecd6', '#74d3b0', '#c3cedb'][(i + ring) % 3], fade * (Math.sin(angle) > 0 ? 0.95 : 0.45), 2);
      }
    }
    // Bụi bị cuốn vào từ rìa tầm hút.
    for (let i = 0; i < 24; i++) {
      const life = (left * -0.9 + i / 8 + 10) % 1;
      const angle = (i / 24) * Math.PI * 2 + life * 2.6;
      dot(x + Math.cos(angle) * CYCLONE_RANGE * (1 - life), y + Math.sin(angle) * CYCLONE_RANGE * (1 - life) * 0.8, '#c3cedb', fade * life * 0.8, 2);
    }
  }

  /** Chỗ đòn sắp giáng xuống, đỏ đậm dần tới lúc đòn tới. */
  private drawOmen(camera: Camera, omen: Omen, threat: number): void {
    const { shapes } = this;
    const { zoom } = camera;
    const [x, y] = camera.toScreen(omen.x, omen.y);
    const near = 1 - threat;
    if (omen.kind === 'wave') {
      const middle = (omen.radius - omen.width / 2) * zoom;
      shapes.ellipse(x, y, middle, middle * 0.8).stroke({ color: OMEN_COLOR, width: omen.width * zoom, alpha: 0.42 * Math.min(1, threat * 5) });
      return;
    }
    if (omen.kind === 'ring') {
      const reach = omen.radius * zoom;
      shapes.ellipse(x, y, reach, reach * 0.8).fill({ color: OMEN_COLOR, alpha: 0.12 + near * 0.16 }).stroke({ color: OMEN_COLOR, width: 3, alpha: 0.5 + near * 0.5 });
      shapes.ellipse(x, y, reach + 2, (reach + 2) * 0.8).stroke({ color: OMEN_EDGE, width: 1.5, alpha: 0.55 + near * 0.4 });
      shapes.ellipse(x, y, reach * near, reach * 0.8 * near).fill({ color: OMEN_COLOR, alpha: 0.28 });
      return;
    }
    if (omen.kind === 'band') {
      const [outer, inner] = [omen.radius * zoom, (omen.radius - omen.width) * zoom];
      const hoop = (hole: number, alpha: number) => shapes.ellipse(x, y, outer, outer * 0.8).fill({ color: OMEN_COLOR, alpha }).ellipse(x, y, hole, hole * 0.8).cut();
      hoop(inner, 0.14 + near * 0.16);
      for (const reach of [outer, inner]) shapes.ellipse(x, y, reach, reach * 0.8).stroke({ color: OMEN_COLOR, width: 3, alpha: 0.5 + near * 0.5 }).ellipse(x, y, reach, reach * 0.8).stroke({ color: OMEN_EDGE, width: 1.5, alpha: 0.55 + near * 0.4 });
      // Khép dần từ mép ngoài vào tới lòng.
      if (near > 0.02) hoop(outer - (outer - inner) * near, 0.24);
      return;
    }
    const length = Math.hypot(omen.dx, omen.dy) || 1;
    const [ux, uy] = [omen.dx / length, omen.dy / length];
    const half = omen.width * zoom;
    const strip = (share: number) => {
      const [ex, ey] = [x + omen.dx * zoom * share, y + omen.dy * zoom * share];
      return [x - uy * half, y + ux * half, ex - uy * half, ey + ux * half, ex + uy * half, ey - ux * half, x + uy * half, y - ux * half];
    };
    shapes.poly(strip(1)).fill({ color: OMEN_COLOR, alpha: 0.12 + near * 0.14 }).stroke({ color: OMEN_COLOR, width: 3, alpha: 0.4 + near * 0.5 }).stroke({ color: OMEN_EDGE, width: 1.5, alpha: 0.55 + near * 0.4 });
    if (near > 0.02) shapes.poly(strip(near)).fill({ color: OMEN_COLOR, alpha: 0.22 });
  }

  /** Mảnh trăng đỏ rơi xuống giữa vùng báo. */
  private drawShard(dot: Dot, omen: Omen, left: number): void {
    const drop = left * 130;
    for (let i = -7; i <= 7; i++) {
      const half = Math.round((7 - Math.abs(i)) / 1.5);
      for (let j = -half; j <= half; j++) dot(omen.x + j + i * 0.3, omen.y - 8 - drop + i, j < 0 ? '#ffd8c8' : j ? '#a82048' : '#ff6a6a');
    }
    for (let i = 0; i < 9; i++) dot(omen.x + 2 + (i % 3) - 1 + i * 0.5, omen.y - 16 - drop - i * 3, '#ff9a8a', 0.7 - i * 0.07);
  }

  /** Tảng đá cháy rơi xuống giữa vùng báo. */
  private drawRock(dot: Dot, omen: Omen, left: number): void {
    const drop = left * 140;
    for (let i = -7; i <= 7; i++) {
      for (let j = -7; j <= 7; j++) {
        const d = Math.hypot(i, j) + ((i * 5 + j * 3) & 1) * 0.6;
        if (d <= 7) dot(omen.x + j, omen.y - 7 - drop + i, d > 6 ? '#2a1c2a' : (i * 2 + j * 3 + 40) % 7 === 0 ? '#ffb14a' : i + j < -4 ? '#9a7a7c' : i + j > 4 ? '#3a2c3e' : '#5e4a5c');
      }
    }
    for (let i = 0; i < 12; i++) dot(omen.x + ((i * 5) % 11) - 5, omen.y - 16 - drop - i * 2, i % 3 ? '#ff7a26' : '#ffd25e', 0.9 - i * 0.07, 1 + (i % 2));
  }

  /** Vòng lửa: những ngọn lửa mọc dọc theo viền đang lan, sắp hết tầm thì lụi. */
  private drawFlames(dot: Dot, { x, y, radius, width }: Extract<Omen, { kind: 'wave' }>, left: number, tones: readonly string[]): void {
    const now = this.still.matches ? 0 : performance.now() / 90;
    const count = Math.round(radius * 1.2);
    const strong = Math.min(1, left * 5);
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2;
      const reach = radius - 2 - ((i * 7) % 5) * (width / 6);
      const [fx, fy] = [x + Math.cos(angle) * reach, y + Math.sin(angle) * reach * 0.8];
      const tall = (3 + Math.abs(Math.sin(now * 0.7 + i * 1.9)) * 3) * strong;
      for (let j = 0; j < tall; j++) dot(fx + Math.sin(now + i + j) * 0.8, fy - j * 2, tones[j < 1 ? 0 : j < tall * 0.45 ? 1 : j < tall * 0.8 ? 2 : 3], strong, 2);
    }
  }

  /** Đất nứt dọc theo đường báo, lửa phụt lên từ gần tới xa. */
  private drawFissure(dot: Dot, { x, y, dx, dy }: { x: number; y: number; dx: number; dy: number }, age: number): void {
    const t = age / EFFECT_SECONDS;
    const length = Math.hypot(dx, dy) || 1;
    const [ux, uy] = [dx / length, dy / length];
    const count = Math.round(length / 4);
    for (let i = 4; i < count; i++) {
      const along = i / count;
      const life = (t - along * 0.3) / 0.7;
      if (life < 0 || life > 1) continue;
      const side = Math.sin(i * 1.7) * 4;
      const [px, py] = [x + dx * along - uy * side, y + dy * along + ux * side];
      dot(px, py, '#2a1c2a', 1 - life * 0.5, 3);
      const tall = Math.sin(life * Math.PI) * (6 + ((i * 5) % 7));
      for (let j = 0; j < tall; j++) dot(px + Math.sin(j + i) * 1.2, py - j * 2, j < tall * 0.3 ? '#fff3c4' : j < tall * 0.6 ? '#ffb14a' : j < tall * 0.85 ? '#ff7a26' : '#a83ad0', 1 - life * 0.6, 2);
    }
  }

  /** Tia phụt sát mặt đất từ trụ trận hay từ mắt Hư Không Thú ra hết đường báo, rồi mảnh dần. */
  private drawBeam(dot: Dot, { x, y, dx, dy }: { x: number; y: number; dx: number; dy: number }, age: number, [light, rim]: readonly [string, string]): void {
    const t = age / EFFECT_SECONDS;
    const length = Math.hypot(dx, dy) || 1;
    const [ux, uy] = [dx / length, dy / length];
    const half = Math.round(6 * (1 - t));
    const out = length * Math.min(1, t * 6);
    for (let s = 0; s < out; s += 2) {
      for (let w = -half; w <= half; w += 2) dot(x + ux * s - uy * w, y - 4 + uy * s + ux * w, Math.abs(w) < half * 0.4 ? '#ffffff' : Math.abs(w) < half * 0.8 ? light : rim, 1 - t * 0.7, 3);
    }
    for (let i = 0; i < 24; i++) {
      const along = ((i * 11) % 24) / 24;
      if (along * length > out) continue;
      const side = (((i * 7) % 9) - 4) * (1 + t * 2);
      dot(x + dx * along - uy * side, y + dy * along + ux * side - t * 16, i % 2 ? light : '#ffffff', 1 - t, 2);
    }
  }

  /** Tia sét gãy khúc đánh từ trời xuống, đổi hình vài lần trong lúc loé, rồi còn tàn điện quanh chân. */
  private drawLightning(dot: Dot, { x, y }: { x: number; y: number }, age: number): void {
    const t = age / EFFECT_SECONDS;
    const flash = 1 - age / 0.32;
    if (flash > 0) {
      const seed = Math.round(x) * 7 + (this.still.matches ? 0 : Math.floor(age / 0.09));
      const [tall, bends] = [130, 9];
      let [px, py] = [x + (hash2(seed, 1, 3) - 0.5) * 40, y - tall];
      for (let k = 1; k <= bends; k++) {
        const nx = k === bends ? x : px + (x - px) / (bends - k + 1) + (hash2(seed, k + 5, 3) - 0.5) * 22;
        const ny = y - tall + (tall * k) / bends;
        for (const [color, wide, alpha] of [['#7a6cff', 5, 0.5], ['#e8e4ff', 2, 1]] as const) for (let i = 0; i < 9; i++) dot(px + ((nx - px) * i) / 9 - wide / 2, py + ((ny - py) * i) / 9, color, alpha * flash, wide);
        // Nhánh con toẽ ra.
        const fork = (hash2(seed, k + 50, 3) - 0.5) * 24;
        if (k % 3 === 0) for (let i = 0; i < 8; i++) dot(nx + (fork * i) / 8, ny + i, '#b0a8ff', 0.8 * flash);
        [px, py] = [nx, ny];
      }
    }
    for (let i = 0; i < 20; i++) {
      const angle = (i / 20) * Math.PI * 2;
      const reach = Math.min(1, t * 2.4) * (12 + (i % 4) * 4);
      dot(x + Math.cos(angle) * reach, y - Math.sin(Math.min(1, t * 1.8) * Math.PI) * (4 + (i % 4) * 3) + Math.sin(angle) * reach * 0.8, ['#b0a8ff', '#ffffff', '#7a6cff'][i % 3], 1 - t, 1 + (i % 2));
    }
  }

  /** Chuông vỡ: mảnh đồng văng cong ra rồi rơi, và vòng sáng quét tới hết tầm đẩy lùi. */
  private drawShatter(dot: Dot, { x, y }: { x: number; y: number }, age: number): void {
    const t = age / EFFECT_SECONDS;
    const out = Math.min(1, t * 1.7);
    for (const [back, color] of [[0, '#e8fff6'], [8, '#6fc4a4']] as const) for (let i = 0; i < 64; i++) {
      const reach = 12 + (SHELL_REACH - 12) * out - back;
      dot(x + Math.cos((i / 32) * Math.PI) * reach, y + Math.sin((i / 32) * Math.PI) * reach * 0.8, color, 1 - t, 3);
    }
    for (let i = 0; i < 44; i++) {
      const angle = hash2(i, 3, 8) * Math.PI * 2;
      const speed = 24 + hash2(i, 4, 8) * 52;
      dot(x + Math.cos(angle) * speed * age, Math.min(y + 12, y - 18 + Math.sin(angle) * speed * 0.5 * age - 34 * age + 110 * age * age), ['#6fc4a4', '#256458', '#ffd25e', '#b8f0d4'][i % 4], 1 - t * t, 2 + (i % 3));
    }
  }

  /** Hư không rách ra rồi khép lại: một vệt sáng dựng đứng, mảnh vụn văng quanh chân. */
  private drawRend(dot: Dot, { x, y }: { x: number; y: number }, age: number): void {
    const t = age / EFFECT_SECONDS;
    const open = Math.sin(Math.min(1, t * 2.2) * Math.PI) * 7;
    // Bắt đầu cao hơn đầu người để không che mất người đứng ngay đó.
    for (let j = 27; j < 60 && open > 0.5; j += 3) {
      const half = Math.sin(((j - 24) / 36) * Math.PI) * open;
      for (let i = -half; i <= half; i += 3) dot(x + i, y - j, Math.abs(i) > half - 3 ? '#e6b8ff' : '#2a1450', 0.95, 3);
    }
    for (let i = 0; i < 34; i++) {
      const angle = (i / 34) * Math.PI * 2;
      const reach = Math.min(1, t * 2.6) * (26 + (i % 4) * 6);
      dot(x + Math.cos(angle) * reach, y - Math.sin(Math.min(1, t * 1.7) * Math.PI) * (4 + (i % 5) * 3) + Math.sin(angle) * reach * 0.8, ['#a04be0', '#e6b8ff', '#4a2a90'][i % 3], 1 - t, 2 + (i % 2));
    }
  }

  /** Hư không sụp, hoặc uy áp của Yêu Hoàng dồn xuống: mảnh sáng bị hút từ mép ngoài về, dừng ở mép vùng yên. */
  private drawCollapse(dot: Dot, { x, y, reach, hollow, matter }: { x: number; y: number; reach: number; hollow: number; matter?: 'jade' }, age: number): void {
    const t = age / EFFECT_SECONDS;
    const colors = matter ? ['#4fe0c0', '#ffe9a8', '#2a90b8'] : ['#a04be0', '#e6b8ff', '#4a2a90'];
    const count = Math.round(reach * 1.1);
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + t * 0.7;
      const share = (((i * 7) % 11) + 1) / 11;
      const far = hollow + (reach - hollow) * share * (1 - Math.min(1, t * 1.6) * 0.75);
      for (const tail of [0, 5]) dot(x + Math.cos(angle) * (far + tail), y + Math.sin(angle) * (far + tail) * 0.8 - Math.sin(t * Math.PI) * (i % 4) * 4, colors[i % 3], (1 - t) * (tail ? 0.5 : 1), 3);
    }
  }

  /** Cột đá nhọn trồi lên khỏi mặt đất rồi vỡ vụn. */
  private drawSpire(dot: Dot, { x, y }: { x: number; y: number }, age: number): void {
    const t = age / EFFECT_SECONDS;
    const tall = Math.round(30 * Math.min(1, t * 7));
    const fade = Math.min(1, (1 - t) * 3);
    for (const [ox, oy, share] of [[-8, -3, 0.6], [8, -2, 0.7], [0, 3, 1]]) {
      const top = tall * share;
      // Nhiều cột trồi lên cùng lúc nên vẽ bằng chấm to cho nhẹ máy.
      for (let j = 0; j < top; j += 2) {
        const half = Math.ceil((1 - j / top) * 2.5 * share);
        for (let i = -half; i <= half; i++) dot(x + ox + i * 2, y + oy - j, Math.abs(i) === half ? '#4a3f52' : i < 0 ? '#e4d0a4' : i > half * 0.4 ? '#7d6f66' : '#b39a72', fade, 2);
      }
    }
    for (let i = 0; i < 16; i++) {
      const angle = (i / 16) * Math.PI * 2;
      const reach = Math.min(1, t * 2.4) * (14 + (i % 3) * 4);
      dot(x + Math.cos(angle) * reach, y - Math.sin(Math.min(1, t * 1.8) * Math.PI) * (4 + (i % 4) * 3) + Math.sin(angle) * reach * 0.8, i % 2 ? '#e4d6b0' : '#b09a72', 1 - t, 2);
    }
  }

  /** Trận che: màn sáng quanh boss, và những sợi linh quang nối nó với từng trụ còn đứng. */
  private drawWard(dot: Dot, t: Target, pillars: readonly { x: number; y: number }[]): void {
    const now = this.still.matches ? 0 : performance.now() / 1000;
    const [cx, cy] = [t.x, t.y - t.height / 2];
    for (let i = 0; i < 60; i++) {
      if (i % 6 === 5) continue;
      const angle = (i / 60) * Math.PI * 2 + now * 0.5;
      dot(cx + Math.cos(angle) * (t.girth + 16), cy + Math.sin(angle) * (t.height / 2 + 9), i % 3 ? '#5ef0dc' : '#c8fff4', 0.75, 2);
    }
    for (const p of pillars) {
      const top = p.y - 38;
      const length = Math.hypot(cx - p.x, cy - top) || 1;
      // Dừng ở mép màn sáng, không vẽ đè lên người nó.
      const end = Math.max(0, 1 - (t.girth + 16) / length);
      for (let s = 0; s < length * end; s += 6) {
        const along = (s + ((now * 40) % 6)) / length;
        dot(p.x + (cx - p.x) * along, top + (cy - top) * along - Math.sin(along * Math.PI) * 10, Math.floor(s / 6) % 3 ? '#2ab0b0' : '#c8fff4', 0.8, 2);
      }
    }
  }

  /** Bãi độc bay vòng lên rồi rớt xuống giữa vùng báo. */
  private drawGlob(dot: Dot, omen: Omen, left: number): void {
    const drop = Math.sin(left * Math.PI * 0.6) * 120;
    for (let i = -5; i <= 5; i++) {
      for (let j = -5; j <= 5; j++) {
        const d = Math.hypot(i, j);
        if (d <= 5.2) dot(omen.x + j, omen.y - 6 - drop + i, d > 4.2 ? '#2c5a2a' : i + j < -4 ? '#f2ffc4' : i + j > 3 ? '#5fae2c' : '#a6e83a');
      }
    }
    for (let i = 0; i < 6; i++) dot(omen.x + (i % 3) * 2 - 2, omen.y - 14 - drop - i * 3, '#a6e83a', 0.8 - i * 0.12, 1 + (i % 2));
  }

  /** Tàn lửa bốc quanh boss đã nổi giận. */
  private drawEmbers(dot: Dot, t: Target, [dark, bright]: readonly [string, string]): void {
    const now = this.still.matches ? 0 : performance.now() / 1000;
    for (let i = 0; i < 26; i++) {
      const life = (now * 0.7 + i * 0.37) % 1;
      const x = t.x + (((i * 17) % 23) / 11 - 1) * (t.girth + 12) + Math.sin(now * 2 + i) * 2;
      dot(x, t.y - 4 - life * (t.height + 6), i % 3 ? dark : bright, (1 - life) * 0.9, 1 + (i % 2));
    }
  }

  /** Lưỡi vọt ra tới hết tầm rồi thu về. */
  private drawTongue(dot: Dot, { x, y, dx, dy }: { x: number; y: number; dx: number; dy: number }, age: number): void {
    const t = age / TONGUE_SECONDS;
    if (t >= 1) return;
    const length = Math.hypot(dx, dy) || 1;
    const [ux, uy] = [dx / length, dy / length];
    const out = length * (t < 0.3 ? t / 0.3 : 1 - (t - 0.3) / 0.7);
    // Gốc lưỡi ở miệng, đầu lưỡi sát đất.
    for (let s = 14; s < out; s++) {
      const [px, py] = [x + ux * s, y + uy * s - 24 * (1 - s / length) - 4];
      for (let w = -2; w <= 2; w++) dot(px - uy * w, py + ux * w, w === -2 ? '#f7a8b4' : w === 2 ? '#8a2a4a' : '#e0607a');
    }
    if (out < 14) return;
    const [ex, ey] = [x + ux * out, y + uy * out - 24 * (1 - out / length) - 4];
    for (let i = -5; i <= 5; i++) for (let j = -4; j <= 4; j++) if (Math.hypot(i, j * 1.2) <= 5) dot(ex + i, ey + j, i + j < -4 ? '#f7a8b4' : i + j > 4 ? '#8a2a4a' : '#e0607a');
  }

  /** Sao quay trên đầu kẻ đang choáng. */
  private drawStars(dot: Dot, t: Target, seconds: number): void {
    for (let i = 0; i < 5; i++) {
      const angle = (i / 5) * Math.PI * 2 + seconds * 5;
      const [x, y] = [t.x + Math.cos(angle) * 9, t.y - t.height + 1 + Math.sin(angle) * 3];
      dot(x, y, '#ffe9b0', 1, 2);
      for (const [dx, dy] of [[-1, 0.5], [2, 0.5], [0.5, -1], [0.5, 2]]) dot(x + dx, y + dy, '#ffcf6b');
    }
  }

  /** Uy áp: những vệt sáng dội từ trên xuống, đất quanh chân lún thành vòng. Đã quỵ thì dày và chói hơn. */
  private drawBurden(dot: Dot, t: Target, { kneel, left }: Burden): void {
    const fade = Math.min(1, left * 2);
    const half = t.girth + 7;
    const tall = t.height + 26;
    const streaks = kneel ? 11 : 6;
    for (let i = 0; i < streaks; i++) {
      const x = t.x - half + ((i + 0.5) / streaks) * half * 2;
      const fall = (1 - ((left * (kneel ? 1.5 : 0.9) + ((i * 7) % streaks) / streaks) % 1)) * tall;
      for (let k = 0; k < 9; k++) if (fall - k > 0) dot(x, t.y - tall + fall - k, k < 2 ? '#fff3c4' : i % 2 ? '#a04be0' : '#ffd25e', fade * (1 - k / 10), k < 2 ? 2 : 1);
    }
    const beat = 1 - ((left * 1.4) % 1);
    for (const [reach, color] of [[half + 3, '#ffd25e'], [half + 3 - beat * 8, '#a04be0']] as const) {
      if (reach < 3) continue;
      const count = Math.round(reach * 3);
      for (let i = 0; i < count; i++) dot(t.x + Math.cos((i / count) * Math.PI * 2) * reach, t.y + Math.sin((i / count) * Math.PI * 2) * reach * 0.4, color, fade * (kneel ? 0.9 : 0.55), i % 4 ? 1 : 2);
    }
  }

  /** Tơ quấn quanh chân. */
  private drawWeb(dot: Dot, at: { x: number; y: number }, alpha: number): void {
    for (let ring = 0; ring < 3; ring++) {
      const reach = 8 - ring * 1.5;
      for (let i = 0; i < 14; i++) {
        const angle = (i / 14) * Math.PI * 2 + ring;
        dot(at.x + Math.cos(angle) * reach, at.y - 1 - ring * 3 + Math.sin(angle) * 2.5, (i + ring) % 3 ? '#e6e6ee' : '#ffffff', alpha);
      }
    }
    for (const side of [-1, 1]) for (let i = 0; i < 5; i++) dot(at.x + side * (8 + i), at.y + i * 0.5, '#c3cedb', alpha);
  }

  private drawVines(dot: Dot, at: { x: number; y: number }, alpha: number): void {
    for (let i = 0; i < 16; i++) {
      const angle = (i / 16) * Math.PI * 2;
      dot(at.x + Math.cos(angle) * 9, at.y - 2 - (i % 4) + Math.sin(angle) * 3, i % 2 ? '#2f8f6a' : '#74d3b0', alpha, 1 + (i % 2));
    }
  }
}
