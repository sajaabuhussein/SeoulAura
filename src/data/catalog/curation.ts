/**
 * Hand-curated catalog presentation data (names, taglines, ordering) layered over the
 * extracted JSON. Edit here, not in the generated `*.json` files.
 */

/**
 * Names shown in the approved design, which differ from what the generic normaliser would
 * produce (keyed by product id). Nine products appear across Home, Shop and Product.
 */
export const DISPLAY_NAME_OVERRIDES: Readonly<Record<string, string>> = {
  'dr-althea-relief': '345 Relief Cream 50ml',
  'eqqualberry-nad-serum': 'NAD+ Peptide Boosting Smoothie Serum',
  'celimax-retinal': 'Retinal Shot Tightening Booster 15ml',
  'acne-patch': 'Acne Pimple Master Patch',
  'anua-toner': 'Heartleaf 77% Soothing Toner',
  'boj-relief-sun': 'Relief Sun: Rice + Probiotics SPF50+',
  'snail-essence': 'Advanced Snail 96 Mucin Essence',
  'laneige-lip-mask': 'Lip Sleeping Mask, Berry 20g',
  'anua-oil': 'Heartleaf Pore Cleansing Oil',
};

/** Best sellers in design order; the position is the product's `bestSellerRank` (1-based). */
export const BEST_SELLER_ORDER: readonly string[] = [
  'dr-althea-relief',
  'eqqualberry-nad-serum',
  'celimax-retinal',
  'acne-patch',
];

/** One-line descriptions shown on the best-seller cards (texts from the design). */
export const TAGLINES: Readonly<Record<string, string>> = {
  'dr-althea-relief': 'Calms irritation and reduces redness',
  'eqqualberry-nad-serum': 'Lifts, firms and revitalizes',
  'celimax-retinal': 'Tightens pores, smooths texture',
  'acne-patch': 'Overnight blemish rescue',
};

/** Brand ids of the "Trending brands" pills on Home, in design order. */
export const FEATURED_BRAND_IDS: readonly string[] = [
  'anua',
  'cosrx',
  'beauty-of-joseon',
  'dr-althea',
  'laneige',
  'biodance',
  'eqqualberry',
  'axis-y',
  'centellian-24',
];
