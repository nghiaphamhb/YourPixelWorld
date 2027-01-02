import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { Folio, type Page, type PageId } from '../src/ui/folio.ts';

/** Vừa đủ một phần tử HTML để cột thẻ chạy không cần trình duyệt. */
class Stub {
  hidden = false;
  type = '';
  title = '';
  ariaLabel = '';
  children: unknown[] = [];
  attributes = new Map<string, string>();
  classes = new Set<string>();
  classList = { toggle: (name: string, on: boolean) => void (on ? this.classes.add(name) : this.classes.delete(name)) };
  press: (e: { detail: number }) => void = () => {};
  get firstChild() {
    return this.children[0] ?? null;
  }
  append(...more: unknown[]) {
    this.children.push(...more);
  }
  replaceChildren(...more: unknown[]) {
    this.children = more;
  }
  setAttribute(name: string, value: string) {
    this.attributes.set(name, value);
  }
  removeAttribute(name: string) {
    this.attributes.delete(name);
  }
  addEventListener(_: string, run: (e: { detail: number }) => void) {
    this.press = run;
  }
  blur() {}
}

let strip: Stub;
beforeEach(() => {
  strip = new Stub();
  vi.stubGlobal('document', { querySelector: () => strip, createElement: () => new Stub() });
});
afterEach(() => vi.unstubAllGlobals());

/** Cột thẻ như trong game; pet là con đang nuôi, chưa có thì vẽ hình nó là hỏng. */
function desk(world: { pet?: { kind: string }; learned?: boolean; busy?: boolean }) {
  const panel = () => ({ open: false, toggle(this: { open: boolean }, open = !this.open) { this.open = open; } });
  const page = (id: PageId, more: Partial<Page> = {}): Page => ({ id, name: id, icon: () => new Stub() as unknown as HTMLElement, panel: panel(), ...more });
  const folio = new Folio([
    page('bag'),
    page('kit', { wide: true, prepare: () => !world.busy }),
    page('sheet'),
    page('arts', { wide: true, ready: () => world.learned === true }),
    page('pet', { wide: true, ready: () => world.pet !== undefined, icon: () => Object.assign(new Stub(), { title: world.pet!.kind }) as unknown as HTMLElement }),
  ]);
  const shown = () => (strip.children as Stub[]).filter((tab) => !tab.hidden).map((tab) => tab.ariaLabel);
  return { folio, shown, tab: (id: PageId) => (strip.children as Stub[]).find((t) => t.ariaLabel === id)! };
}

test('chưa có linh thú, chưa học công pháp thì vẫn mở được túi đồ, trang bị, bảng nhân vật', () => {
  const { folio, shown, tab } = desk({});
  for (const id of ['bag', 'kit', 'sheet'] as const) {
    folio.toggle(id);
    expect(folio.current).toBe(id);
    expect(shown()).toEqual(['bag', 'kit', 'sheet']);
    for (const name of shown()) expect(tab(name as PageId).children).toHaveLength(1);
  }
  for (const id of ['arts', 'pet'] as const) {
    folio.open(id);
    expect(folio.current).toBe('sheet');
  }
});

test('mua linh thú lúc bảng đang mở thì thẻ hiện ra kèm hình; thả đi thì thẻ mất', () => {
  const world: Parameters<typeof desk>[0] = {};
  const { folio, shown, tab } = desk(world);
  folio.open('bag');
  world.pet = { kind: 'wolf' };
  folio.update();
  expect(shown()).toContain('pet');
  expect(tab('pet').children).toHaveLength(1);
  world.pet = undefined;
  folio.update();
  expect(shown()).not.toContain('pet');
  // Nuôi con khác rồi mở lại thì hình phải là con mới.
  world.pet = { kind: 'hawk' };
  folio.close();
  folio.open('sheet');
  expect((tab('pet').children[0] as Stub).title).toBe('hawk');
});

test('mỗi lúc một bảng; đang dở tay thì không mở; đi nơi khác chỉ đóng bảng rộng', () => {
  const world = { busy: false };
  const { folio } = desk(world);
  folio.open('kit');
  folio.open('bag');
  expect(folio.current).toBe('bag');
  folio.fold();
  expect(folio.current).toBe('bag');
  world.busy = true;
  folio.open('kit');
  expect(folio.current).toBe('bag');
  world.busy = false;
  folio.open('kit');
  folio.fold();
  expect(folio.current).toBeUndefined();
  expect(strip.hidden).toBe(true);
});
