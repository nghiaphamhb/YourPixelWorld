/**
 * Bốn bộ công pháp đặc biệt nằm ở đâu: hai bộ ở tông môn, đổi bằng chiến tích và lễ vật; hai bộ giấu ngoài hoang dã,
 * ở phế tích và mộ cổ. Chỗ giấu tính từ mã nhân vật, nên mỗi nhân vật phải tìm một nơi khác.
 */
import { hash2 } from '../world/noise.ts';
import { bossById, type BossId } from './bosses.ts';
import type { Cultivator } from './cultivator.ts';
import type { FortuneKind, Place } from './fortunes.ts';
import { itemById, type ItemId } from './items.ts';
import { whereabouts } from './legacy.ts';
import type { Point } from './navigator.ts';
import { techniqueById, type Technique } from './techniques.ts';

export interface Bequest {
  technique: string;
  /** Người giữ sách ở tông môn. */
  keeper: string;
  /** Câu người giữ sách nói trước khi đưa ra. */
  offer: string;
  stones: number;
  slain?: BossId;
  item?: { id: ItemId; count: number };
}

export const BEQUESTS: Bequest[] = [
  {
    technique: 'thai-hu', keeper: 'Tống Minh', stones: 300, slain: 'wolf-king',
    offer: 'Trong kiếm các có một bộ kiếm kinh, tổ sư dặn chỉ cho kẻ từng trừ hại mượn chép. Huyết Nguyệt Lang Vương còn sống thì đừng hỏi ta.',
  },
  {
    technique: 'han-nguyet', keeper: 'Lãnh Thư', stones: 200, item: { id: 'ice-lotus', count: 2 },
    offer: 'Hàn nguyệt tháp có một bộ tâm kinh, người ngoài cũng được chép. Lễ vật là hai đoá Huyền Băng Liên, cung chủ dùng để dưỡng tháp.',
  },
];

export const bequestOf = (keeper: string): Bequest | undefined => BEQUESTS.find((b) => b.keeper === keeper);

/** Từng điều kiện và đã đủ chưa, để ghi lên bảng. */
export function demandsOf(me: Cultivator, { stones, slain, item }: Bequest): { text: string; met: boolean }[] {
  return [
    ...(slain ? [{ text: `Đã hạ ${bossById(slain)!.name}`, met: slain in me.trophies }] : []),
    ...(item ? [{ text: `${item.count} ${itemById(item.id).name} (đang có ${me.bag[item.id] ?? 0})`, met: (me.bag[item.id] ?? 0) >= item.count }] : []),
    { text: `${stones} linh thạch (đang có ${me.stones})`, met: me.stones >= stones },
  ];
}

/** Nộp lễ vật rồi chép sách. */
export function copyManual(me: Cultivator, bequest: Bequest): boolean {
  const technique = techniqueById(bequest.technique);
  if (me.dead || me.knows(technique) || demandsOf(me, bequest).some((d) => !d.met)) return false;
  me.stones -= bequest.stones;
  if (bequest.item) me.discard(bequest.item.id, bequest.item.count);
  return me.acquire(technique);
}

/** Hai bộ giấu ngoài hoang dã, và loại nơi giấu chúng. */
export const HIDDEN: { technique: string; kind: FortuneKind }[] = [
  { technique: 'hau-tho', kind: 'ruin' },
  { technique: 'u-minh', kind: 'grave' },
];

const seedOf = (hero: string) => [...hero].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) | 0, 7);

/** Bộ sách này đang ở nơi nào: một nơi chưa hưởng, không quá gần làng. Hưởng hết loại nơi đó rồi thì nó nằm ở nơi khác. undefined là đã có sách. */
export function hidingPlace(me: Cultivator, places: readonly Place[], { technique, kind }: (typeof HIDDEN)[number]): Place | undefined {
  if (me.knows(techniqueById(technique))) return undefined;
  const seed = seedOf(me.hero) + seedOf(technique);
  const order = (p: Place) => hash2(seed, seedOf(p.id), 91);
  const taken = HIDDEN.filter((h) => h.kind !== kind).map((h) => h.kind);
  const left = places.filter((p) => p.rank > 1 && !(p.id in me.fortunes.done));
  const fitting = left.filter((p) => p.kind === kind);
  // Loại nơi của bộ sách kia thì chừa ra, kẻo hai bộ nằm chung một chỗ.
  const spots = fitting.length ? fitting : left.filter((p) => !taken.includes(p.kind));
  return [...spots].sort((a, b) => order(a) - order(b))[0];
}

/** Bộ sách giấu ở chỗ này, nếu có. */
export function manualAt(me: Cultivator, places: readonly Place[], place: Place): Technique | undefined {
  const hidden = HIDDEN.find((h) => hidingPlace(me, places, h) === place);
  return hidden && techniqueById(hidden.technique);
}

/** Lời thầy bói về một bộ sách còn giấu; năm nào cũng xoay vòng. */
export function divine(me: Cultivator, places: readonly Place[], home: Point & { name: string }, regions: readonly (Point & { name: string })[], year: number): string[] {
  const left = HIDDEN.flatMap((h) => hidingPlace(me, places, h) ?? []);
  if (!left.length) return [];
  const place = left[Math.abs(Math.floor(year)) % left.length];
  const { wind, region } = whereabouts(home, place, regions);
  const where: Record<FortuneKind, string> = { cave: 'trong một cái hang', ruin: 'dưới một khu phế tích', stele: 'dưới chân một tấm bia', tree: 'trong gốc một cây cổ thụ', grave: 'dưới một ngôi mộ cổ' };
  return ['Khoan đi đã. Quẻ này ta gieo không lấy tiền.', `Có một bộ sách thất truyền đang chờ đúng người. Nó nằm ${where[place.kind]}, phía ${wind} ${home.name}, trong vùng ${region}. Chỗ đó ánh lên màu tím.`];
}
