/**
 * Ai ra trận: đội hình hai bên của một trận đại chiến, tính theo thế lực hai phe và bậc của người chơi.
 * Luật trong trận ở `battle.ts`, khi nào có trận ở `sects.ts`, chiến địa ở `src/world/sectGrounds.ts`.
 */
import { GROUNDS, veinOf } from '../world/sectGrounds.ts';
import type { Field, Forces } from './battle.ts';
import { STAGES } from './cultivation.ts';
import type { Point } from './navigator.ts';
import { OWN_ROBES, type Disciple } from './ownSect.ts';
import { CHIEFS, meetRover, OWN_ROBE, SECT_ROBE, type RoverDesign, type RoverKind } from './rovers.ts';
import { FOE, SECTS, siteOf, type SectId, type Sects, type War } from './sects.ts';

/** Người hai bên kém người chơi nhiều nhất chừng này bậc, và ít nhất chừng này. */
const OURS = [3, 0] as const;
const THEIRS = [3, 1] as const;
/** Người cầm đầu hơn người chơi chừng này bậc. */
const CHIEF_EDGE = 1;
/** Tông môn của người chơi mà ít người đánh được thì có tán tu trong vùng tới giúp cho đủ chừng này. Đệ tử kém hơn chưởng môn quá ABLE bậc thì không tính. */
const LEAST_BAND = 5;
const ABLE = 6;
/** Nhiều nhất chừng này đệ tử ra trận, người giỏi trước. */
const MOST_PUPILS = 6;
const ARENA_MIGHT = 0.15;

const clampRank = (rank: number) => Math.max(1, Math.min(STAGES.length - 1, rank));

/** Một người hạng này, đúng bậc này. */
export function ranked(kind: RoverKind, rank: number, random: () => number, extra: Partial<RoverDesign> = {}): RoverDesign {
  const at = clampRank(rank);
  return { ...meetRover(kind, at, random), rank: at, level: STAGES[at].level, ...extra };
}

/** Màu áo đệ tử của một tông môn. */
export const robeOf = (sects: Sects, id: SectId): number =>
  id === 'own' ? OWN_ROBE + Math.max(0, OWN_ROBES.indexOf((sects.own?.robe ?? 'blue') as (typeof OWN_ROBES)[number])) : SECT_ROBE + SECTS.findIndex((s) => s.id === id);

/** Một đồng môn đi làm việc cùng người chơi. */
export const fellow = (sects: Sects, id: SectId, mine: number, random: () => number): RoverDesign => ranked('disciple', mine - 1 - Math.floor(random() * 3), random, { robe: robeOf(sects, id) });

/** Đệ tử của người chơi, lúc gặp ở sơn môn hay ra trận. */
export const pupilDesign = (sects: Sects, one: Disciple, lines: readonly string[]): RoverDesign => ({
  kind: 'disciple', name: one.name, look: one.look, robe: robeOf(sects, 'own'), rank: one.rank, level: STAGES[one.rank].level, pupil: { id: one.id, lines },
});

/** Giáo đồ đi lẻ trong việc tông môn: kém người chơi vài bậc, vì hay tới hai ba kẻ một lúc. */
export const raider = (mine: number, random: () => number): RoverDesign => ranked('cultist', mine - THEIRS[0] + Math.floor(random() * 3), random);

export function gatherForces(sects: Sects, war: War, mine: number, friends: { ours: RoverDesign[]; theirs: RoverDesign[] }, random: () => number): Forces {
  const between = ([most, least]: readonly [number, number]) => mine - least - Math.floor(random() * (most - least + 1));
  const { own } = sects;
  // Người chơi cũng tính là một trong số đó.
  const count = sects.muster(war.sect) - 1;
  const ours: RoverDesign[] = [...friends.ours];
  if (war.sect === 'own' && own) {
    const fit = own.disciples.filter((d) => d.hurt < sects.record.year).sort((a, b) => b.rank - a.rank);
    for (const one of fit.slice(0, MOST_PUPILS)) ours.push(pupilDesign(sects, one, []));
    for (let able = ours.filter((d) => d.rank >= mine - ABLE).length; able < LEAST_BAND; able++) ours.push(ranked('drifter', between(OURS), random));
  } else while (ours.length < count) ours.push(ranked('disciple', between(OURS), random, { robe: robeOf(sects, war.sect) }));
  const foes = sects.muster(FOE);
  const theirs: RoverDesign[] = [...friends.theirs];
  if (war.sect === 'own') {
    for (const { name, look, rank } of own?.traitors ?? []) theirs.push(ranked('cultist', Math.min(rank, mine), random, { name: `${name} (phản đồ)`, look, robe: OWN_ROBE + 5 }));
  }
  while (theirs.length < foes) theirs.push(ranked('cultist', between(THEIRS), random));
  const might = (id: SectId | typeof FOE) => 1 + (sects.power(id) - 50) / 200;
  const trained = war.sect === 'own' && own?.halls.arena !== undefined ? ARENA_MIGHT : 0;
  return {
    ours: shuffle(ours, random), theirs: theirs.slice(0, foes),
    chief: ranked('cultist', mine + CHIEF_EDGE, random, CHIEFS[Math.floor(random() * CHIEFS.length)]),
    reserve: () => ranked('cultist', between(THEIRS), random),
    might: { ours: might(war.sect) + trained, theirs: might(FOE) },
    sturdy: war.sect === 'own' && own?.halls.array !== undefined ? 2 : 1,
  };
}

function shuffle<T>(list: T[], random: () => number): T[] {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

type Sites = readonly (Point & { id: string })[];
const shift = (at: Point, [dx, dy]: readonly [number, number]): Point => ({ x: at.x + dx, y: at.y + dy });
const placeOf = (sites: Sites, id: string) => sites.find((s) => s.id === id)!;

/** Chiến địa của một trận: giữ sơn môn thì trước cổng nhà, đánh lên thì trong sân Hắc Uyên Giáo. */
export function fieldOf(sites: Sites, war: War): Field {
  const id = war.kind === 'assault' ? FOE : siteOf(war.sect);
  const at = placeOf(sites, id);
  const { centre, entry, ours, theirs, pillars } = GROUNDS[id];
  return { centre: shift(at, centre), entry: shift(at, entry), ours: shift(at, ours), theirs: shift(at, theirs), pillars: pillars.map((p) => shift(at, p)) };
}

/** Cổng sơn môn và linh mạch của một tông môn. */
export function postsOf(sites: Sites, id: SectId): { gate: Point; vein: Point } {
  const site = siteOf(id);
  return { gate: shift(placeOf(sites, site), GROUNDS[site].gate), vein: veinOf(site) };
}
