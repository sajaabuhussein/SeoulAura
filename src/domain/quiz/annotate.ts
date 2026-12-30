import type { Category, Product } from '../catalog/types.ts';

/** Product fields the quiz reads. Ratings are deliberately not among them (hidden, unverified). */
export type QuizProduct = Pick<Product, 'id' | 'name' | 'category' | 'skinType' | 'ingredients' | 'description'>;

/** Ingredient families found in product ingredient lists or names/descriptions. */
export type ProductTag =
  | 'retinoid'
  | 'bakuchiol'
  | 'bha'
  | 'aha'
  | 'pha'
  | 'vitaminC'
  | 'niacinamide'
  | 'txa'
  | 'azelaic'
  | 'kojic'
  | 'glutathione'
  | 'soothing'
  | 'barrier'
  | 'humectant'
  | 'peptide'
  | 'pdrn'
  | 'collagen'
  | 'antiAcne'
  | 'rice'
  | 'clay'
  | 'spicule'
  | 'irritantSoft';

/** Kind of product, read from its name and ingredients; decides which routine steps it can fill. */
export type ProductFormat =
  | 'spotPatch'
  | 'trialKit'
  | 'eye'
  | 'lip'
  | 'balmStick'
  | 'sunStick'
  | 'oilCleanser'
  | 'peelShot'
  | 'mist'
  | 'pad'
  | 'mask'
  | 'standard';

export type ActiveStrength = 'gentle' | 'moderate' | 'strong';

/** A product plus everything the rules need to know about it. */
export interface AnnotatedProduct<P extends QuizProduct = QuizProduct> {
  readonly product: P;
  readonly tags: ReadonlySet<ProductTag>;
  readonly format: ProductFormat;
  /** Set only for retinoid products. */
  readonly retinoidStrength: ActiveStrength | null;
  /** Set only for vitamin C products. */
  readonly vitaminCStrength: ActiveStrength | null;
  /** An AHA/BHA/PHA product that stays on the skin (not a cleanser, not a clay mask). */
  readonly leaveOnExfoliant: boolean;
  /** Highest niacinamide percentage written in the ingredient list, if any. */
  readonly niacinamidePercent: number | null;
}

/**
 * Matches a term only as a whole word. Terms are regular-expression fragments (for example
 * `ceramides?`), written by us, never taken from user input.
 */
function wholeWord(terms: readonly string[]): RegExp {
  return new RegExp(`(?<![a-z0-9])(?:${terms.join('|')})(?![a-z0-9])`, 'i');
}

/** Terms searched in the ingredient list. */
const INGREDIENT_TERMS: Readonly<Record<Exclude<ProductTag, 'irritantSoft'>, readonly string[]>> = {
  retinoid: ['retinoids?', 'retinol', 'retinal', 'retinaldehyde', 'hpr', 'retinyl', 'retinoate', 'retinoic', 'tretinoin', 'adapalene'],
  bakuchiol: ['bakuchiol'],
  bha: ['bha', 'salicylic acid', 'lha', 'betaine salicylate', 'willow bark'],
  aha: ['aha', 'glycolic acid'],
  pha: ['pha', 'gluconolactone'],
  vitaminC: ['vitamin c', 'ethyl ascorbic acid'],
  niacinamide: ['niacinamide'],
  txa: ['tranexamic', 'txa'],
  azelaic: ['azelaic acid'],
  kojic: ['kojic acid'],
  glutathione: ['glutathione'],
  soothing: [
    'centella',
    'cica',
    'madeca complex',
    'teca',
    'centellac-rx',
    'heartleaf',
    'panthenol',
    'allantoin',
    'ectoin',
    'mugwort',
    'aloe',
    'green tea',
    'hypochlorous acid',
    'portulaca oleracea',
  ],
  barrier: ['ceramides?', 'squalane', 'shea butter', 'panthenol', 'trehalose'],
  humectant: [
    'hyaluronic acid',
    'sodium hyaluronate',
    'hyalu',
    'glycerin',
    'betaine(?! salicylate)',
    'snail secretion filtrate',
    'snail mucin',
    'snow mushroom',
  ],
  peptide: ['peptides?', 'peptide complex', 'acetyl hexapeptide-8', 'matrixyl 3000', 'adenosine'],
  pdrn: ['pdrn', 'nad\\+', 'nmn', 'exosome'],
  collagen: ['collagen', 'elastin'],
  antiAcne: ['tea tree', 'zinc pca', 'propolis'],
  rice: ['rice extract', 'rice bran water'],
  clay: ['kaolin', 'bentonite', 'clays?'],
  spicule: ['reedle', 'spicule'],
};

/**
 * Terms searched in the product name and description (the ingredient list may omit them).
 * Safety tags (retinoid, bakuchiol, bha, kojic, txa, spicule) also read name + description so a
 * missing ingredient fails closed. Of the other tags only aha and vitaminC do; the rest stay
 * ingredient-only.
 */
const NAME_TERMS: Readonly<Partial<Record<ProductTag, readonly string[]>>> = {
  retinoid: ['retinoids?', 'retinol', 'retinal', 'retinaldehyde', 'retinyl', 'hpr', 'adapalene'],
  bakuchiol: ['bakuchiol'],
  bha: ['bha', 'salicylic acid', 'lha', 'betaine salicylate'],
  aha: ['aha', '4 acids'],
  txa: ['tranexamic', 'txa'],
  kojic: ['kojic'],
  vitaminC: ['vitamin c'],
  spicule: ['spicule', 'reedle'],
};

/** Ingredients that make a product mildly irritating on their own. */
const IRRITANT_TERMS = ['tea tree oil', 'witch hazel', 'kojic acid', 'azelaic acid'];
/** Niacinamide at or above this percentage counts as mildly irritating. */
const IRRITANT_NIACINAMIDE_PERCENT = 15;
const NIACINAMIDE_PERCENT = /niacinamide\s*(\d+(?:\.\d+)?)\s*%/i;

const INGREDIENT_PATTERNS = (Object.keys(INGREDIENT_TERMS) as (keyof typeof INGREDIENT_TERMS)[]).map((tag) => ({
  tag,
  pattern: wholeWord(INGREDIENT_TERMS[tag]),
}));
const NAME_PATTERNS = (Object.keys(NAME_TERMS) as ProductTag[]).map((tag) => ({
  tag,
  pattern: wholeWord(NAME_TERMS[tag] ?? []),
}));
const IRRITANT_PATTERN = wholeWord(IRRITANT_TERMS);

/** Retinoid products tolerated by a gentler ceiling; any other retinoid counts as `strong`. */
const RETINOID_STRENGTH_BY_ID: ReadonlyMap<string, ActiveStrength> = new Map([
  ['cosrx-retinol-01', 'gentle'],
  ['celimax-retinal', 'moderate'],
  ['cosrx-retinol-05-oil', 'strong'],
  ['epii-hpr-pro-shot', 'strong'],
  ['skin1004-retinol-boosting-shot', 'strong'],
  ['somebymi-retinol-serum', 'strong'],
  ['somebymi-retinol-trial-kit', 'strong'],
  ['numbuzin-eye-cream', 'strong'],
  ['somebymi-retinol-eye-cream', 'strong'],
]);

/** Vitamin C products with a gentle or moderate strength; any other vitamin C counts as `strong`. */
const VITAMIN_C_STRENGTH_BY_ID: ReadonlyMap<string, ActiveStrength> = new Map([
  ['cosrx-vitamin-c-23-serum', 'strong'],
  ['medicube-age-r-vita-c-pro', 'strong'],
  ['cosrx-vit-c-13', 'moderate'],
  ['arencia-vitamin-c-booster', 'gentle'],
  ['dr-althea-vit-c', 'gentle'],
  ['dr-althea-gentle-vitamin-c', 'gentle'],
  ['eqqualberry-vitamin-cream', 'gentle'],
  ['eqqualberry-vitamin-serum', 'gentle'],
  ['medicube-glutathione', 'gentle'],
  ['medicube-c-capsule-cream', 'gentle'],
  ['skin1004-tone-brightening-gel-foam', 'gentle'],
  ['laneige-lip-mask', 'gentle'],
]);

function formatOf(product: QuizProduct): ProductFormat {
  const { name, category, ingredients } = product;
  const isCategory = (candidate: Category): boolean => category === candidate;
  if (ingredients.some((ingredient) => /hydrocolloid/i.test(ingredient))) return 'spotPatch';
  if (/trial kit/i.test(name)) return 'trialKit';
  if (/\beye\b/i.test(name)) return 'eye';
  if (/\blip\b/i.test(name)) return 'lip';
  if (isCategory('Moisturizers') && /multi balm/i.test(name)) return 'balmStick';
  if (isCategory('Sun Care') && /stick/i.test(name)) return 'sunStick';
  if (isCategory('Cleansers') && /cleansing oil|cleansing balm/i.test(name)) return 'oilCleanser';
  if (/peel shot/i.test(name)) return 'peelShot';
  if (/\b(?:mist|spray)\b/i.test(name)) return 'mist';
  if (/\bpad\b/i.test(name)) return 'pad';
  if (isCategory('Masks & Treatments')) return 'mask';
  return 'standard';
}

/** Reads the ingredient tags, format and strengths of one product. */
export function annotateProduct<P extends QuizProduct>(product: P): AnnotatedProduct<P> {
  const nameAndDescription = `${product.name} ${product.description}`;
  const tags = new Set<ProductTag>();
  for (const { tag, pattern } of INGREDIENT_PATTERNS) {
    if (product.ingredients.some((ingredient) => pattern.test(ingredient))) {
      tags.add(tag);
    }
  }
  for (const { tag, pattern } of NAME_PATTERNS) {
    if (pattern.test(nameAndDescription)) {
      tags.add(tag);
    }
  }
  let niacinamidePercent: number | null = null;
  for (const ingredient of product.ingredients) {
    const match = NIACINAMIDE_PERCENT.exec(ingredient);
    if (match?.[1] !== undefined) {
      niacinamidePercent = Number(match[1]);
    }
  }
  if (
    product.ingredients.some((ingredient) => IRRITANT_PATTERN.test(ingredient)) ||
    (niacinamidePercent !== null && niacinamidePercent >= IRRITANT_NIACINAMIDE_PERCENT)
  ) {
    tags.add('irritantSoft');
  }
  const exfoliates = tags.has('aha') || tags.has('bha') || tags.has('pha');
  return {
    product,
    tags,
    format: formatOf(product),
    retinoidStrength: tags.has('retinoid') ? (RETINOID_STRENGTH_BY_ID.get(product.id) ?? 'strong') : null,
    vitaminCStrength: tags.has('vitaminC') ? (VITAMIN_C_STRENGTH_BY_ID.get(product.id) ?? 'strong') : null,
    leaveOnExfoliant: exfoliates && product.category !== 'Cleansers' && !tags.has('clay'),
    niacinamidePercent,
  };
}
