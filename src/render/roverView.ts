/** Vẽ tu sĩ qua đường: hình người, và câu đang nói trên đầu. */
import { Container, Graphics, Text } from 'pixi.js';
import type { Rover } from '../sim/rover.ts';
import type { PooledView } from './actorPool.ts';
import type { Camera } from './camera.ts';
import { CharacterView, type CoverTest } from './characterView.ts';
import type { Shape } from './outline.ts';
import { roverSprite } from './people.ts';

const FADE_SECONDS = 2;
/** Câu nói nằm trên cả thanh máu và tên của kẻ đang khoá. */
const SPEECH_RISE = 40;
const WIDEST = 230;

export class RoverView implements PooledView {
  readonly body: Container;
  readonly marks = new Container();

  private readonly rover: Rover;
  private readonly figure: CharacterView;
  private readonly canSee: (p: { x: number; y: number }) => boolean;
  private readonly bubble = new Graphics();
  private readonly words = new Text({ resolution: window.devicePixelRatio * 1.5, style: { fontFamily: 'system-ui, sans-serif', fontSize: 13, fill: '#f4e6c8', align: 'center', wordWrap: true, wordWrapWidth: WIDEST } });
  private shown = '';

  constructor(rover: Rover, isCovered: CoverTest, canSee: (p: { x: number; y: number }) => boolean) {
    this.rover = rover;
    this.canSee = canSee;
    this.figure = new CharacterView(rover.body, isCovered, roverSprite(rover.design.look, rover.design.robe), () => undefined);
    this.body = this.figure.body;
    this.words.anchor.set(0.5, 1);
    this.marks.addChild(this.figure.marks, this.bubble, this.words);
  }

  get shape(): Shape | undefined {
    return this.rover.down || !this.figure.shape ? undefined : { ...this.figure.shape, at: this.rover };
  }

  update(camera: Camera): void {
    const { rover } = this;
    this.figure.update(camera);
    this.body.alpha = rover.down ? Math.max(0, 1 - rover.fallen / FADE_SECONDS) : 1;
    const seen = this.canSee(rover);
    // Đốm linh khí nằm trên sương, nên ngoài tầm nhìn thì phải giấu đi.
    this.marks.visible = seen;
    const text = rover.speech?.text ?? '';
    this.bubble.visible = this.words.visible = text !== '';
    if (!seen || !text) return;
    if (text !== this.shown) {
      this.shown = text;
      this.words.text = text;
      const [w, h] = [Math.ceil(this.words.width / 2) + 9, Math.ceil(this.words.height) + 10];
      this.bubble.clear().rect(-w - 2, -h - 2, w * 2 + 4, h + 4).fill('#120a06').rect(-w, -h, w * 2, h).fill('#35241b').stroke({ color: '#a87832', width: 2 }).poly([-6, 2, 6, 2, 0, 9]).fill('#a87832');
    }
    const [sx, sy] = camera.toScreen(rover.x, rover.y - rover.height);
    // Không để câu nói tràn ra ngoài mép màn hình.
    const half = this.words.width / 2 + 16;
    const x = Math.round(Math.max(half, Math.min(camera.viewWidth - half, sx)));
    const y = Math.round(sy - SPEECH_RISE);
    this.bubble.position.set(x, y);
    this.words.position.set(x, y - 5);
  }

  destroy(): void {
    this.figure.destroy();
    this.marks.destroy({ children: true });
  }
}
