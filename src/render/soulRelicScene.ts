/**
 * Ba pháp bảo Nguyên Anh ra đòn: chòm sao và kiếm sao, tranh trải thành núi sông, trăng rọi theo con trỏ.
 * Chỉ để nhìn, đọc trạng thái trong Combat rồi vẽ lên hai mặt: một sát đất dưới chân mọi người, một phủ lên trên. Trời quanh đó tối lại theo `gloom`.
 */
import { hash2 } from '../world/noise.ts';
import type { Character } from '../sim/character.ts';
import { BEAM_OPENING, CASKET_FADE, INK_SECONDS, PAINTING_OPENING, PAINTING_REST, STAR_FALL, SWORD_FLIGHT, type Casket, type Combat, type Moonbeam, type Painting, type StarSword } from '../sim/combat.ts';
import type { Point } from '../sim/navigator.ts';
import { ease, lerp, LightPaint, span, TAU } from './lightPaint.ts';
import { grain } from './pixelPaint.ts';
import { blade, bladeTrail, brush, cinnabar, crane, DIPPER, dragon, greatSword, inkPeak, mirror, moonbeamSpot, moonlet, moonlight, scroll, splat, swordBox } from './soulRelicArt.ts';

/** Mặt vẽ vuông, đủ chứa cả đòn rộng nhất. */
export const STAGE = 512;
/** Trời tối đi hay sáng lại trong chừng này giây. */
const DUSK = 0.6;

const SHADOWS = { stars: [0.4, 0.46, 0.74], ink: [0.5, 0.52, 0.56], moon: [0.4, 0.44, 0.78] } as const;
const ICE = { deep: 0x1f6a90, main: 0x4fc8e8, pale: 0x6fe0ff, flash: 0xbdf2ff };
const GOLD = { deep: 0x9a6010, main: 0xffc04a, pale: 0xffc04a, flash: 0xffd080 };

/** Kiếm xoay quanh người: bán kính, và tâm cao hơn chân chừng nào. */
const ORBIT = { wide: 40, flat: 17, high: 24 };
/** Kiếm trúng rồi thì treo quanh con mồi ở độ cao này. */
const SWARM = 62;
/** Con trỏ để lại vết trăng cháy trên đất trong chừng này giây. */
const SCORCH_SECONDS = 1.4;

/** Năm ngọn núi trong tranh: lệch ngang theo bề rộng tranh, rộng, cao. */
const PEAKS = [[-0.4, 24, 50], [-0.2, 30, 70], [0.03, 24, 46], [0.22, 32, 78], [0.41, 22, 52]] as const;

export class SoulRelicScene {
  readonly ground = new LightPaint(STAGE);
  readonly front = new LightPaint(STAGE);
  /** Trời tối tới đâu, từ 0 tới 1. */
  gloom = 0;
  shadow: readonly [number, number, number] = SHADOWS.stars;

  private readonly combat: Combat;
  private readonly player: Character;
  private clock = 0;
  /** Chỗ đàn kiếm đang lượn quanh, trôi dần theo con mồi cho khỏi giật. */
  private hub: Point | undefined;
  private scorch: (Point & { at: number })[] = [];

  constructor(combat: Combat, player: Character) {
    this.combat = combat;
    this.player = player;
  }

  get busy(): boolean {
    const { casket, painting, beam } = this.combat;
    return casket !== undefined || painting !== undefined || beam !== undefined || this.gloom > 0;
  }

  tick(seconds: number): void {
    const { casket, painting, beam } = this.combat;
    this.clock += seconds;
    if (casket) this.shadow = SHADOWS.stars;
    if (painting) this.shadow = SHADOWS.ink;
    if (beam) this.shadow = SHADOWS.moon;
    const dark = (casket && casket.fading === undefined && (casket.merging ?? 0) < STAR_FALL + 0.4) || (painting && painting.age < painting.sealed + 0.5) || (beam && beam.closing === undefined);
    this.gloom = Math.max(0, Math.min(1, this.gloom + (dark ? seconds : -seconds) / DUSK));

    if (!casket?.shots.length) this.hub = undefined;
    else {
      const { mark } = casket;
      this.hub ??= { ...mark };
      const share = Math.min(1, seconds * 8);
      this.hub = { x: lerp(this.hub.x, mark.x, share), y: lerp(this.hub.y, mark.y, share) };
    }
    if (beam && beam.closing === undefined && beam.age > BEAM_OPENING) this.scorch.push({ x: beam.x, y: beam.y, at: this.clock });
    if (this.scorch.length) this.scorch = beam ? this.scorch.filter((s) => this.clock - s.at < SCORCH_SECONDS) : [];
  }

  /** Vẽ lại hai mặt; still là người chơi bật giảm chuyển động: thứ gì chỉ để trang trí thì đứng yên. */
  draw(still: boolean): void {
    const { casket, painting, beam } = this.combat;
    const { x, y } = this.player;
    // Tranh và chùm sáng có thể nằm lệch hẳn một bên, nên khung đặt theo thứ đang vẽ.
    const [cx, cy, above] = painting ? [painting.x, painting.y, 300] : beam ? [beam.stand.x, beam.stand.y, 290] : this.hub ? [(x + this.hub.x) / 2, (y + this.hub.y) / 2, 350] : [x, y, 300];
    this.ground.begin(cx, cy, above);
    this.front.begin(cx, cy, above);
    const now = still ? 0 : this.clock;
    if (painting) this.drawPainting(painting, now);
    if (casket) this.drawCasket(casket, now, still);
    if (beam) this.drawBeam(beam, now, still);
  }

  private drawCasket(casket: Casket, now: number, still: boolean): void {
    const { ground, front, player } = this;
    const { age, count, nine, shots, merging = 0, fading } = casket;
    const [px, py] = [player.x, player.y - player.altitude];
    const tone = nine ? GOLD : ICE;
    /** Phần còn lại khi mọi thứ tan đi: hết giờ, hoặc đòn kết đã giáng. */
    const left = fading === undefined ? 1 - span(merging, STAR_FALL + 0.3, STAR_FALL + 0.7) : 1 - fading / CASKET_FADE;

    const open = ease(span(age, 0.08, 0.3));
    swordBox(ground, casket.x, casket.y, open, age < 0.3 ? 7 : 0, left * span(age, 0, 0.12));
    const shaft = open * (1 - span(age, 0.7, 1.1));
    if (shaft > 0) {
      for (let y = 0; y < 190; y++) {
        for (let x = -14; x <= 14; x++) {
          const e = Math.abs(x) / (9 + 3 * Math.sin(y * 0.1 + now * 18));
          const [bx, by] = [Math.round(casket.x + x), Math.round(casket.y - 30 - y)];
          if (e < 1.4 && grain(bx, by) < 1.5 - e) front.add(bx, by, e < 0.35 ? 0xffffff : 0x4fb8e8, shaft * (1 - y / 190) * (e < 0.35 ? 0.9 : 0.5));
        }
      }
    }

    // Bắc Đẩu hiện trên trời.
    const sky = DIPPER.map(([a, b]): [number, number] => [px - 58 + a * 9.5, py - 150 + b * 4.2]);
    const seen = span(age, 0.4, 0.75);
    const dim = (1 - span(merging, 0, 0.45)) * (fading === undefined ? 1 : left);
    if (seen > 0 && dim > 0) {
      sky.forEach((s, k) => {
        if (seen * 7 <= k) return;
        if (k) front.line(...sky[k - 1], ...s, 0x7fe0ff, dim * 0.6);
        // Sao nào đã có kiếm phóng đi thì mờ lại.
        const lit = dim * (k < shots.length ? 0.35 : 1);
        front.glow(...s, 10, 0x3f9ad8, lit);
        front.star(...s, 5 + Math.round(Math.sin(now * 5 + k)), 0xcff2ff, lit);
      });
    }

    const live = ease(span(age, 0.85, 1.25)) * dim;
    if (live > 0) {
      ground.sigil(player.x, player.y, 46 * live, 7, 3, now * 0.45, ICE.main, 0xffe7a0, live);
      ground.glow(player.x, player.y, 60, ICE.deep, live * 0.6, 0.55);
    }

    /** Chỗ của thanh kiếm thứ k trên vòng hộ thân lúc hộp mở được at giây, quanh người đứng ở from. */
    const orbit = (k: number, at: number, from: Point): [number, number, number] => {
      const angle = (k / count) * TAU + at * 1.7;
      return [from.x + Math.cos(angle) * ORBIT.wide, from.y - ORBIT.high + Math.sin(angle) * ORBIT.flat + (still ? 0 : Math.sin(at * 4 + k) * 2), angle];
    };
    for (let k = 0; k < count; k++) {
      const gold = k > 6;
      const shot = shots[k];
      if (shot) {
        this.drawShot(casket, shot, k, orbit(k, shot.since, shot.from), now);
        continue;
      }
      const out = span(age, 0.2 + k * 0.03, 0.45 + k * 0.03);
      const down = ease(span(age, 0.75 + k * 0.025, 1.1 + k * 0.025));
      if (!out || left <= 0) continue;
      const home = sky[k % 7];
      const [ox, oy, angle] = orbit(k, age, { x: px, y: py });
      const x = down ? lerp(home[0], ox, down) : lerp(casket.x, home[0], out * out);
      const y = down ? lerp(home[1], oy, down) : lerp(casket.y - 30, home[1], out * out);
      if (!down) {
        if (out < 1) {
          bladeTrail(front, x, y, 0, -1, 40, gold, 1);
          blade(front, x, y, -Math.PI / 2, gold);
        }
        continue;
      }
      // Nửa vòng phía sau thì khuất sau lưng người.
      const layer = down === 1 && Math.sin(angle) < 0 ? ground : front;
      layer.glow(x, y, 15, gold ? 0xb87010 : 0x1f7ab0, 0.7 * left);
      blade(layer, x, y - (1 - left) * 20, down < 1 ? Math.PI / 2 : -Math.PI / 2, gold, left);
      if (down === 1) for (let i = 1; i < 16; i++) layer.add(px + Math.cos(angle - i * 0.05) * ORBIT.wide, py - 18 + Math.sin(angle - i * 0.05) * ORBIT.flat, gold ? 0xffc04a : 0x6fe0ff, 0.8 * (1 - i / 16) * left);
    }

    if (casket.merging === undefined || !this.hub) return;
    const { x: hx, y: hy } = this.hub;
    const snare = ease(span(merging, 0, 0.4)) * (1 - span(merging, STAR_FALL + 0.3, STAR_FALL + 0.8));
    if (snare > 0) {
      ground.sigil(hx, hy - 2, casket.radius, 7, 2, -now * 0.7, tone.main, 0xffffff, snare);
      ground.glow(hx, hy, casket.radius * 1.3, tone.deep, snare * 0.7, 0.55);
    }
    const made = span(merging, 0.2, 0.5);
    const drop = span(merging, STAR_FALL - 0.2, STAR_FALL);
    const solid = made * (1 - span(merging, STAR_FALL + 0.3, STAR_FALL + 0.6));
    if (solid > 0) {
      const y = lerp(hy - 84, hy - 6, drop * drop);
      if (!drop && !still) front.rays(hx, hy - 150, 20, 8, 80 * made, now * 0.8, tone.pale, 0.6 * made);
      if (nine) for (const side of [-1, 1]) greatSword(front, hx + side * 34, y - 4, 92, 5, true, solid * 0.95);
      greatSword(front, hx, y, nine ? 150 : 130, nine ? 11 : 9, nine, solid);
    }
    const e = (merging - STAR_FALL) / 0.9;
    if (e < 0 || e >= 1) return;
    front.glow(hx, hy - 20, 110 * (1 - e * 0.5), nine ? 0xffa030 : 0x4fc0f0, 1 - e, 0.8);
    for (const behind of [0, 14, 30]) front.ring(hx, hy, Math.max(1, e * casket.radius * 2.4 - behind), behind ? tone.pale : 0xffffff, 1 - e, 3, { squash: 0.55 });
    const pillar = Math.floor(10 * (1 - e));
    for (let y = 0; y < 260; y++) for (let x = -pillar; x <= pillar; x++) front.add(hx + x, hy - y, tone.flash, (1 - e) * 0.8 * (1 - y / 260));
    front.debris(hx, hy, merging - STAR_FALL, casket.radius * 1.5, [0xb09a72, 0xffffff, nine ? 0xffd25e : 0x8cf2e0]);
  }

  /** Một thanh kiếm đã phóng: bay tới, xuyên qua, rồi treo quanh con mồi chờ hợp nhất. */
  private drawShot(casket: Casket, shot: StarSword, k: number, [sx, sy]: [number, number, number], now: number): void {
    const { front, hub } = this;
    const { prey, age } = shot;
    const gold = k > 6;
    const spread = Math.min(22, prey.height * 0.35);
    const [tx, ty] = [prey.x, prey.y - prey.height * 0.5 + (hash2(k, 5, 0) - 0.5) * spread];
    const angle = Math.atan2(ty - sy, tx - sx);
    if (age < SWORD_FLIGHT) {
      const f = (age / SWORD_FLIGHT) ** 2;
      const [x, y] = [lerp(sx, tx, f), lerp(sy, ty, f)];
      bladeTrail(front, x, y, Math.cos(angle), Math.sin(angle), 58, gold, 1);
      blade(front, x, y, angle, gold, 1, 28);
      front.star(x + Math.cos(angle) * 13, y + Math.sin(angle) * 13, 6, 0xffffff);
      return;
    }
    const since = age - SWORD_FLIGHT;
    const merging = casket.merging ?? 0;
    const left = casket.fading === undefined ? 1 - span(merging, 0.3, 0.55) : 1 - casket.fading / CASKET_FADE;
    if (hub && left > 0) {
      const settled = ease(span(since, 0, 0.6));
      const turn = (k / casket.count) * TAU + now * 2.6;
      const join = ease(span(merging, 0, 0.35));
      const wide = 50 * (1 - join);
      const x = lerp(tx + Math.cos(angle) * 30, hub.x + Math.cos(turn) * wide, settled);
      const y = lerp(ty, hub.y - SWARM + Math.sin(turn) * wide * 0.42 - join * 78, settled);
      front.glow(x, y, 14, gold ? 0xb87010 : 0x1f7ab0, 0.8 * left);
      blade(front, x, y, settled < 1 ? lerp(angle, Math.PI / 2, settled) : Math.PI / 2, gold, left);
    }
    if (since >= 0.4) return;
    const flare = 1 - since / 0.4;
    front.glow(tx, ty, 30 * flare, gold ? 0xffa030 : 0x5fd0ff, 1);
    front.star(tx, ty, Math.round(20 * flare), gold ? 0xffd080 : 0xbdf2ff);
    front.debris(tx, ty, since, 20, gold ? [0xffd25e, 0xffffff] : [0x8cf2e0, 0xffffff]);
  }

  private drawPainting(painting: Painting, now: number): void {
    const { ground, front, combat } = this;
    const { x, y, age, sealed, vast, halfWidth, halfHeight, from } = painting;
    const [width, height] = [halfWidth * 2, halfHeight * 2];
    const top = y - halfHeight;
    const rolled = sealed + PAINTING_REST;
    const open = ease(span(age, 0.25, PAINTING_OPENING)) * (1 - ease(span(age, rolled - 0.45, rolled)));
    if (open > 0) {
      ground.glow(x, y, width * 0.6 * open + 10, 0xb08a3a, 0.5, height / width + 0.1);
      scroll(ground, x, y, width, height, open, now);
      // Viền kim quang chạy quanh khung tranh.
      const half = Math.round(halfWidth * open);
      for (let i = -half; i <= half; i++) {
        const shine = 0.45 + 0.55 * Math.max(0, Math.sin(i * 0.05 - now * 5));
        ground.add(x + i, top - 1, 0xffc04a, shine);
        ground.add(x + i, top - 2, 0xffc04a, shine * 0.5);
        ground.add(x + i, y + halfHeight, 0xffc04a, shine);
      }
      for (const side of [-1, 1]) ground.glow(x + side * (half + 3), y, 26, 0xffb040, age < 1 ? 1 : 0.35, height / 60);
    }
    const rise = ease(span(age, 0.6, 1.2)) * (1 - ease(span(age, sealed + 0.35, sealed + 0.7)));
    if (rise > 0) {
      PEAKS.forEach(([across, wide, tall], k) => {
        const [mx, my] = [x + across * width, top + 20 + (k % 2 ? 0 : 5)];
        inkPeak(ground, mx, my, wide, tall * rise, k + 1);
        for (let i = -wide; i < wide; i++) if (Math.sin(i * 0.22 + now + k) > -0.2) ground.rect(mx + i, my - 9 - 3 * Math.sin(i * 0.12 + k + now * 0.5), 1, 3, 0xf6f0dc, 0.75 * rise);
      });
      for (let k = 0; k < 3; k++) {
        const f = (now * 0.13 + k * 0.33) % 1;
        crane(front, x - halfWidth + f * width, top - 34 - k * 11 + Math.sin(now * 1.5 + k) * 5, now + k, rise * Math.min(1, f * 8, (1 - f) * 8));
      }
    }

    // Kẻ bị vẽ vào tranh thì mực rỉ ra khỏi người.
    combat.targets.filter((t) => !t.down && !t.hidden && combat.isInked(t)).forEach((t, k) => {
      for (let i = 0; i < 16; i++) {
        const l = (now * 0.45 + i / 16) % 1;
        front.rect(t.x + (hash2(i, k, 0) - 0.5) * t.girth * 2.4 + Math.sin(l * 6 + i) * 2, t.y - (t.height + 6) * l, 1 + (i % 2), 2, 0x10161e, 0.85 * (1 - l));
      }
    });
    for (const { from: a, to: b, age: since } of painting.flits) {
      const t = since / INK_SECONDS;
      splat(front, a.x, a.y - 4, since, Math.round(a.x), 0.8);
      splat(front, b.x, b.y - 2, since, Math.round(b.x), 0.9);
      for (let k = 0; k < 40; k++) {
        const f = k / 40;
        if (f >= t * 1.6 - 0.6) front.rect(lerp(a.x, b.x, f), lerp(a.y, b.y, f) - 12 - Math.sin(f * Math.PI) * 16 + (hash2(k, 1, 0) - 0.5) * 5, 3, 2, 0x10161e, 0.9 * (1 - t));
      }
      brush(front, b.x, b.y, since - 0.08, this.player.facingLeft);
    }
    painting.bites.forEach((b) => splat(front, b.x, b.y, b.age, Math.round(b.x * 3), 0.7));

    // Rồng bay hình số tám trên tranh.
    const wake = span(age, 0.9, 1.4) * (1 - span(age, sealed - 0.15, sealed + 0.2));
    if (wake > 0) {
      for (const k of vast ? [0, 1] : [0]) {
        const path = (s: number): [number, number] => {
          const q = s * 1.9 + k * Math.PI;
          return [x + Math.cos(q) * width * 0.36, y - 14 + Math.sin(q * 2) * height * 0.27 - 8 * Math.sin(s * 3)];
        };
        dragon(front, path, now + 20, k === 1, wake);
      }
    }

    // Cuộn tranh bay từ tay ra, rồi bung.
    if (age < 0.3) {
      const f = ease(span(age, 0, 0.27));
      const [sx, sy] = [lerp(from.x, x, f), lerp(from.y, y, f) - Math.sin(f * Math.PI) * 60];
      front.glow(sx, sy, 34, 0xffb040);
      front.rays(sx, sy, 12, 6, 40, now * 4, 0xffd25e, 0.7);
      for (let i = -14; i <= 14; i++) for (let j = -3; j <= 3; j++) front.put(sx + i, sy + j, Math.abs(i) > 11 ? 0xffd25e : j < 0 ? 0xefe4c6 : 0xb86a3e);
    }
    const burst = (age - 0.25) / 0.6;
    if (burst > 0 && burst < 1) {
      front.glow(x, y, 120 * (1 - burst), 0xffd080, 1 - burst, 0.7);
      front.ring(x, y, 20 + burst * 150, 0xffe7a0, 1 - burst, 2, { squash: 0.6 });
    }

    // Triện son giáng xuống, đóng dấu lên tranh.
    const near = span(age, sealed - 0.3, sealed);
    const kept = 1 - span(age, sealed + 0.5, sealed + 0.85);
    const size = vast ? 46 : 38;
    if (!near || !kept) return;
    if (near < 1) {
      const sy = y - 170 * (1 - near * near);
      front.glow(x, sy - 10, 70, 0xd0381e, 0.8);
      cinnabar(front, x, sy, Math.round(size * lerp(1.6, 1, near)), 0.95);
      return;
    }
    cinnabar(ground, x, y, size, kept);
    const e = (age - sealed) / 0.55;
    if (e < 1) {
      front.glow(x, y, 120 * (1 - e), 0xff5a30, 1 - e, 0.7);
      for (const behind of [0, 16]) front.ring(x, y, Math.max(1, e * 160 - behind), behind ? 0xd0281e : 0xffe7a0, 1 - e, 3, { squash: 0.6 });
    }
    front.debris(x, y, age - sealed, 80, [0xd0281e, 0x10161e, 0xffd25e]);
  }

  private drawBeam(beam: Moonbeam, now: number, still: boolean): void {
    const { ground, front, combat, player } = this;
    const { age, closing, full, stand } = beam;
    const up = ease(span(age, 0, 0.6)) * (closing === undefined ? 1 : 1 - ease(span(closing, 0.1, 0.65)));
    const on = span(age, BEAM_OPENING - 0.12, BEAM_OPENING + 0.05) * (closing === undefined ? 1 : 1 - span(closing, 0, 0.2));
    const { x: mx, y: my } = combat.mirror;

    // Dưới chân là trận nguyệt tướng, người đứng yên giữa trận.
    if (up > 0.05) {
      ground.sigil(stand.x, stand.y, 27 * up, 8, 3, now * 0.5, 0x7f9fff, 0xfff2b0, up);
      ground.glow(stand.x, stand.y - 4, 40, 0x4a6cd8, up * 0.8, 0.6);
    }
    this.scorch.forEach((s, i) => {
      const l = (this.clock - s.at) / SCORCH_SECONDS;
      if (i % 3 === 0) ground.glow(s.x, s.y, 9 * (1 - l * 0.5), 0x5f86ff, (1 - l) * 0.35, 0.6);
      const seed = Math.floor(s.at * 60);
      ground.put(s.x + (hash2(seed, 1, 0) - 0.5) * 16, s.y + (hash2(seed, 2, 0) - 0.5) * 8 - l * 12 * hash2(seed, 4, 0), seed % 3 ? 0xcfe0ff : 0xfff2b0, 1 - l);
    });

    if (up > 0) {
      for (let i = 0; i < 46; i++) {
        const f = (now * (0.1 + hash2(i, 1, 0) * 0.16) + hash2(i, 2, 0)) % 1;
        front.add(stand.x + (hash2(i, 3, 0) - 0.5) * 340 + Math.sin(now + i) * 4, stand.y + 70 - f * 230, i % 4 ? 0x9fbcff : 0xfff2b0, up * Math.sin(f * Math.PI) * 0.9);
      }
      // Cột trăng rọi xuống người.
      for (let y = Math.round(my) + 14; y < player.y - player.altitude; y++) for (let x = -13; x <= 13; x++) if (grain(Math.round(player.x) + x, y) < 0.75 - Math.abs(x) / 18) front.add(player.x + x, y, 0x6f90ff, 0.24 * up);
      front.glow(mx, my, 52, 0x4f74e8, up * (0.75 + 0.12 * Math.sin(now * 9)));
      front.rays(mx, my, 16, 20, 46 + 5 * Math.sin(now * 6), now * 0.35, 0xbcd2ff, up * 0.6);
    }
    if (on > 0) {
      if (full) {
        const across = Math.atan2(beam.y - my, beam.x - mx) + Math.PI / 2;
        for (const side of [-1, 1]) {
          const off = Math.sin(now * 5) * 15 * side;
          moonlight(front, mx + side * 20, my - 6, beam.x + Math.cos(across) * off, beam.y + Math.sin(across) * off * 0.6, 1.4, 3.2, now + side, on, true);
        }
      }
      moonlight(front, mx, my, beam.x, beam.y, 5, full ? 11 : 8.5, now, on);
      moonbeamSpot(front, beam.x, beam.y, full, now, on);
      const flash = 1 - span(age, BEAM_OPENING, BEAM_OPENING + 0.35);
      if (flash > 0 && !still) front.ring(mx, my, 60 * (1 - flash), 0xffffff, flash, 3, { squash: 1 });
    }
    if (up > 0.02) {
      for (let k = 0; k < 8; k++) {
        const angle = now * 0.6 + (k / 8) * TAU;
        moonlet(front, mx + Math.cos(angle) * 31 * up, my + Math.sin(angle) * 31 * up, 4, k / 8, up);
      }
      front.ring(mx, my, 31 * up, 0x9fbcff, up * 0.5, 1, { dashes: 40, turn: now, squash: 1 });
      mirror(front, mx, lerp(player.y - player.altitude - 18, my, up), Math.max(0.4, up * (full ? 1.9 : 1.65)), now, on * 0.55, Math.min(1, up * 3));
    }
    const e = closing === undefined ? 0 : closing / 0.7;
    if (e > 0 && e < 1) {
      front.glow(mx, my, 90 * (1 - e) + 20, 0xbcd2ff, 1 - e);
      front.ring(mx, my, 20 + e * 130, 0xdce9ff, 1 - e, 2);
    }
  }
}
