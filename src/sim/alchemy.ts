/** Luyện đan: các đan phương, và một mẻ đan đang luyện. */
import { Gauge } from './gauge.ts';
import type { ItemId, PillId } from './items.ts';

export interface Recipe {
  pill: PillId;
  needs: { item: ItemId; count: number }[];
  mana: number;
}

export const RECIPES: Recipe[] = [
  { pill: 'mend-pill', needs: [{ item: 'blood-herb', count: 2 }], mana: 15 },
  { pill: 'mana-pill', needs: [{ item: 'blood-herb', count: 1 }, { item: 'qi-flower', count: 1 }], mana: 15 },
  { pill: 'rage-pill', needs: [{ item: 'blood-herb', count: 2 }, { item: 'core-low', count: 1 }], mana: 25 },
  { pill: 'iron-pill', needs: [{ item: 'blood-herb', count: 1 }, { item: 'pelt', count: 3 }], mana: 25 },
  { pill: 'qi-pill', needs: [{ item: 'qi-flower', count: 2 }, { item: 'core-low', count: 1 }], mana: 25 },
  { pill: 'sense-pill', needs: [{ item: 'night-flower', count: 2 }], mana: 20 },
  { pill: 'gate-pill', needs: [{ item: 'qi-flower', count: 1 }, { item: 'night-flower', count: 1 }, { item: 'core-low', count: 1 }], mana: 25 },
  { pill: 'life-pill', needs: [{ item: 'ice-lotus', count: 2 }, { item: 'core-high', count: 1 }], mana: 40 },
  {
    pill: 'foundation-pill',
    needs: [{ item: 'ice-lotus', count: 1 }, { item: 'qi-flower', count: 2 }, { item: 'night-flower', count: 1 }, { item: 'core-high', count: 2 }],
    mana: 60,
  },
  {
    pill: 'core-pill',
    needs: [{ item: 'ice-lotus', count: 2 }, { item: 'qi-flower', count: 2 }, { item: 'night-flower', count: 2 }, { item: 'core-top', count: 1 }],
    mana: 90,
  },
  {
    pill: 'soul-pill',
    needs: [{ item: 'ice-lotus', count: 3 }, { item: 'qi-flower', count: 3 }, { item: 'night-flower', count: 3 }, { item: 'core-prime', count: 1 }],
    mana: 150,
  },
];

/** Trúng lửa bao nhiêu lần thì được bấy nhiêu viên. */
export class Brew extends Gauge {
  readonly recipe: Recipe;

  /** wide nhân vào bề rộng vùng vàng, cho người được tông môn dạy luyện đan. */
  constructor(recipe: Recipe, wit: number, random: () => number, wide = 1) {
    super(wit, random, wide);
    this.recipe = recipe;
  }
}
