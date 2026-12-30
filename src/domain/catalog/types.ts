/** Product categories exactly as they appear in the catalog data. */
export const CATEGORIES = [
  'Cleansers',
  'Toners & Essences',
  'Serums & Ampoules',
  'Moisturizers',
  'Sun Care',
  'Masks & Treatments',
] as const;
export type Category = (typeof CATEGORIES)[number];

/** URL slug for each category (`/shop?category=<slug>`). */
export const CATEGORY_SLUGS: Readonly<Record<Category, string>> = {
  Cleansers: 'cleansers',
  'Toners & Essences': 'toners-essences',
  'Serums & Ampoules': 'serums-ampoules',
  Moisturizers: 'moisturizers',
  'Sun Care': 'sun-care',
  'Masks & Treatments': 'masks-treatments',
};

/** Sentence-case label used by the Shop filter checkboxes. */
export const CATEGORY_LABELS: Readonly<Record<Category, string>> = {
  Cleansers: 'Cleansers',
  'Toners & Essences': 'Toners & essences',
  'Serums & Ampoules': 'Serums & ampoules',
  Moisturizers: 'Moisturizers',
  'Sun Care': 'Sun care',
  'Masks & Treatments': 'Masks & treatments',
};

/** Every skin type value found in the catalog data. */
export const SKIN_TYPES = [
  'All',
  'Sensitive',
  'Mature',
  'Dull',
  'Dry',
  'Oily',
  'Acne-Prone',
  'Combination',
  'Large Pores',
  'Dehydrated',
  'Normal',
  'Redness',
] as const;
export type SkinType = (typeof SKIN_TYPES)[number];

/** The six skin types offered as pills in the Shop filter (the design's set). */
export const SHOP_SKIN_FILTERS = [
  'Oily',
  'Dry',
  'Sensitive',
  'Combination',
  'Acne-Prone',
  'Mature',
] as const;
export type ShopSkinFilter = (typeof SHOP_SKIN_FILTERS)[number];

/** Shop sort orders; `best` is the default. */
export const SORTS = ['best', 'new', 'price-asc', 'price-desc'] as const;
export type Sort = (typeof SORTS)[number];

/** Route-driven presets: `/best-sellers` and `/new`. */
export type Preset = 'best' | 'new';

/** Products per Shop page. */
export const PAGE_SIZE = 12;
/** Maximum length of a search/filter text. */
export const MAX_QUERY_LENGTH = 100;

const PRODUCT_ID_PATTERN = /^[a-z0-9-]{1,80}$/;

/** True when `value` has the shape of a product id (not that it exists in the catalog). */
export function isProductId(value: unknown): value is string {
  return typeof value === 'string' && PRODUCT_ID_PATTERN.test(value);
}

/** A sellable product, after name curation and claims filtering. Prices are USD. */
export interface Product {
  readonly id: string;
  /** Original catalog name; kept for search. */
  readonly name: string;
  /** Name shown under the brand eyebrow (brand prefix removed, tidy casing). */
  readonly displayName: string;
  readonly brand: string;
  readonly brandId: string;
  readonly price: number;
  /** https URL, hot-linked. */
  readonly image: string;
  readonly category: Category;
  readonly skinType: readonly SkinType[];
  /** Present only while the `productRatings` claim is confirmed. */
  readonly rating?: number | undefined;
  readonly description: string;
  readonly ingredients: readonly string[];
  readonly isBestSeller?: boolean | undefined;
  readonly bestSellerRank?: number | undefined;
  readonly isNew?: boolean | undefined;
  readonly tagline?: string | undefined;
}

export interface Brand {
  readonly id: string;
  readonly name: string;
  readonly description: string;
}

/** A customer review as shown on Home (no photo, per the approved design). */
export interface Review {
  readonly id: string;
  /** Display form such as "Min-ji K.". */
  readonly author: string;
  readonly rating: 1 | 2 | 3 | 4 | 5;
  readonly comment: string;
}

/** Normalised Shop state; every field has already been checked against an allow-list. */
export interface ShopQuery {
  readonly categories: readonly Category[];
  readonly skin?: ShopSkinFilter | undefined;
  readonly brandId?: string | undefined;
  readonly preset?: Preset | undefined;
  /** Trimmed, at most {@link MAX_QUERY_LENGTH} characters. */
  readonly q?: string | undefined;
  readonly sort: Sort;
  /** 1-based and not yet clamped to the last page. */
  readonly page: number;
}

/** One page of Shop results. `page` is already clamped to `1..pageCount`. */
export interface CatalogPage {
  readonly items: readonly Product[];
  readonly total: number;
  readonly page: number;
  readonly pageCount: number;
}
