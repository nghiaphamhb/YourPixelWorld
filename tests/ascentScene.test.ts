import { expect, test } from 'vitest';
import { AscentScene, type GreatGate, LASTING } from '../src/render/ascentScene.ts';
import { Trial, type GateKind } from '../src/sim/breakthrough.ts';

const KINDS: GreatGate[] = ['major', 'core', 'soul'];
const trialOf = (kind: GateKind) => new Trial(kind, 50, 10, () => 0.5);
const run = (scene: AscentScene, seconds: number, trial?: Trial) => {
  for (let t = 0; t < seconds * 30; t++) scene.tick(1 / 30, trial);
};
const isPainted = (scene: AscentScene) => {
  scene.draw(false);
  return scene.back.used || scene.front.used;
};

test('thành công thì chiếu đủ lâu rồi mới báo xong, đúng một lần, và dọn sạch', () => {
  for (const kind of KINDS) {
    const scene = new AscentScene();
    let done = 0;
    run(scene, 3, trialOf(kind));
    scene.celebrate(kind, () => done++);
    run(scene, LASTING[kind] - 0.2);
    expect([done, scene.triumphant, isPainted(scene)]).toEqual([0, true, true]);
    run(scene, 3);
    expect([done, scene.busy, scene.gloom, isPainted(scene)]).toEqual([1, false, 0, false]);
  }
});

test('Trúc Cơ toả hào quang đúng 5 giây', () => expect(LASTING.major).toBe(5));

test('trời tối lại khi kết đan và kết anh, không tối khi lên Trúc Cơ', () => {
  for (const kind of KINDS) {
    const scene = new AscentScene();
    run(scene, 2, trialOf(kind));
    expect(scene.gloom).toBe(kind === 'major' ? 0 : 1);
  }
});

test('thất bại hay bỏ dở thì không có cảnh chúc mừng, trời sáng lại', () => {
  for (const kind of KINDS) {
    const scene = new AscentScene();
    run(scene, 2, trialOf(kind));
    scene.tick(1 / 30, undefined);
    expect([scene.triumphant, scene.busy]).toEqual([false, true]);
    run(scene, 2);
    expect(scene.busy).toBe(false);
  }
});

test('chết giữa chừng thì không báo xong nữa', () => {
  const scene = new AscentScene();
  scene.celebrate('soul', () => expect.unreachable());
  scene.cancel();
  run(scene, 10);
  expect(scene.busy).toBe(false);
});

test('phá bình cảnh nhỏ không có hiệu ứng lớn', () => {
  const scene = new AscentScene();
  run(scene, 2, trialOf('minor'));
  expect(scene.busy).toBe(false);
});

test('giảm chuyển động thì chỉ còn quầng sáng đứng yên', () => {
  const scene = new AscentScene();
  run(scene, 2, trialOf('core'));
  scene.draw(true);
  expect([scene.back.used, scene.front.used]).toEqual([false, false]);
  scene.celebrate('core', () => {});
  run(scene, 1);
  scene.draw(true);
  const before = scene.back.bytes.slice();
  run(scene, 1);
  scene.draw(true);
  expect(scene.back.bytes).toEqual(before);
});
