/** Vẽ cọc gỗ tập võ và hiệu ứng đánh nhau: vệt chém, số sát thương, cầu lửa, thanh máu. */
import { Container, Graphics, Sprite, Text, Texture } from 'pixi.js';
import type { Combat, Effect } from '../sim/combat.ts';
import { WINDUP_SECONDS, type TrainingDummy } from '../sim/trainingDummy.ts';
import type { Camera } from './camera.ts';
import { DUMMY_SPRITE } from './characterSprites.ts';
import type { ActorView } from './mapView.ts';

const EFFECT_SECONDS = 0.7;
const SLASH_SECONDS = 0.18;
const LABEL_COLOR: Partial<Record<Effect['kind'], string>> = { hit: '#ffffff', hurt: '#ff8a70', blocked: '#9fc4ff', heal: '#9df0a0', dodged: '#ffe9b0' };
/** Vệt chém về bên phải, lệch so với chân người, tính bằng pixel thế giới. */
const SLASH = [[5, -14], [7, -13], [9, -11], [10, -9], [11, -7], [10, -5], [9, -3], [7, -2]];

export class CombatView implements ActorView {
  readonly body: Sprite;
  readonly marks = new Container();

  private readonly combat: Combat;
  private readonly dummy: TrainingDummy;
  private readonly canSee: (p: { x: number; y: number }) => boolean;
  private readonly shapes = new Graphics();
  private readonly live: { effect: Effect; age: number; label?: Text }[] = [];

  constructor(combat: Combat, dummy: TrainingDummy, canSee: (p: { x: number; y: number }) => boolean) {
    this.combat = combat;
    this.dummy = dummy;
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
    this.marks.addChild(this.shapes);
  }

  /** Còn gì đang chuyển động để phải vẽ lại không. */
  get busy(): boolean {
    return this.live.length > 0 || this.combat.bolts.length > 0 || this.dummy.windup > 0 || this.dummy.health < this.dummy.maxHealth;
  }

  tick(seconds: number): void {
    for (const effect of this.combat.effects) {
      const entry: (typeof this.live)[number] = { effect, age: 0 };
      if ('amount' in effect || effect.kind === 'dodged') {
        entry.label = new Text({
          text: 'amount' in effect ? `${effect.kind === 'heal' ? '+' : ''}${Math.round(effect.amount)}` : 'Né',
          style: { fontFamily: 'system-ui, sans-serif', fontSize: 16, fontWeight: '700', fill: LABEL_COLOR[effect.kind] ?? '#ffffff', stroke: { color: '#16283f', width: 4, join: 'round' } },
        });
        entry.label.anchor.set(0.5);
        this.marks.addChild(entry.label);
      }
      this.live.push(entry);
    }
    this.combat.effects = [];
    for (const entry of [...this.live]) {
      entry.age += seconds;
      if (entry.age < EFFECT_SECONDS) continue;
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
    const shaken = this.live.some((l) => l.effect.kind === 'hit' && l.age < 0.12) ? 1 : 0;
    this.body.position.set(dummy.x - Math.floor(this.body.width / 2) + shaken, dummy.y - this.body.height + 1);
    this.body.zIndex = dummy.y;
    this.body.alpha = dummy.down ? 0.45 : 1;

    if (this.canSee(dummy)) {
      const [sx, sy] = camera.toScreen(dummy.x, dummy.y - this.body.height - 4);
      if (dummy.health < dummy.maxHealth && !dummy.down) {
        shapes.rect(sx - 17, sy - 3, 34, 6).fill('#0c1828');
        shapes.rect(sx - 16, sy - 2, (32 * dummy.health) / dummy.maxHealth, 4).fill('#d9604a');
      }
      if (dummy.windup > 0) {
        // Vòng đỏ khép dần: khép hết là quật.
        const [cx, cy] = camera.toScreen(dummy.x, dummy.y - 9);
        const wait = dummy.windup / WINDUP_SECONDS;
        shapes.circle(cx, cy, (11 + 14 * wait) * camera.zoom).stroke({ color: '#ff6b4a', width: 3, alpha: 1 - wait * 0.6 });
      }
    }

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
        const [sx, sy] = camera.toScreen(x, y - (effect.kind === 'dodged' ? 32 : 20));
        // Cao hơn thanh máu và mũi tên trên đầu.
        label.position.set(sx, sy - 18 - age * 34);
        label.alpha = Math.min(1, (EFFECT_SECONDS - age) * 4);
      }
    }
  }
}
