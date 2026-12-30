import type { Category, Product, SkinType } from './types.ts';

/** One routine step shown in "Complete your routine". */
export interface RoutineStep {
  readonly step: 1 | 2 | 3 | 4;
  readonly label: 'Cleanse' | 'Tone' | 'Treat' | 'Protect';
  readonly categories: readonly Category[];
}

export const ROUTINE_STEPS: readonly RoutineStep[] = [
  { step: 1, label: 'Cleanse', categories: ['Cleansers'] },
  { step: 2, label: 'Tone', categories: ['Toners & Essences'] },
  { step: 3, label: 'Treat', categories: ['Serums & Ampoules', 'Moisturizers'] },
  { step: 4, label: 'Protect', categories: ['Sun Care'] },
];

export interface RoutinePick {
  readonly step: RoutineStep['step'];
  readonly label: RoutineStep['label'];
  readonly product: Product;
}

/** Maximum picks shown. */
const MAX_PICKS = 3;

/** How many of `skinTypes` the candidate suits; `All` on either side suits everything. */
function overlap(skinTypes: readonly SkinType[], candidate: Product): number {
  return skinTypes.filter(
    (type) => type === 'All' || candidate.skinType.includes(type) || candidate.skinType.includes('All'),
  ).length;
}

/**
 * Picks up to three other products to complete a routine around `product`: one per step
 * (Cleanse, Tone, Treat, Protect) except the step the product itself belongs to. For each
 * step the best skin-type overlap wins, then rating, then id, so the result is deterministic.
 */
export function pairRoutine(product: Product, catalog: readonly Product[]): RoutinePick[] {
  const picks: RoutinePick[] = [];
  for (const { step, label, categories } of ROUTINE_STEPS) {
    if (categories.includes(product.category)) {
      continue;
    }
    const best = catalog
      .filter((candidate) => candidate.id !== product.id && categories.includes(candidate.category))
      .map((candidate) => ({ candidate, score: overlap(product.skinType, candidate) }))
      .sort(
        (a, b) =>
          b.score - a.score ||
          (b.candidate.rating ?? 0) - (a.candidate.rating ?? 0) ||
          a.candidate.id.localeCompare(b.candidate.id, 'en'),
      )[0];
    if (best !== undefined) {
      picks.push({ step, label, product: best.candidate });
    }
  }
  return picks.slice(0, MAX_PICKS);
}
