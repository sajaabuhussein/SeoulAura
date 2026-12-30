import { normalizeQuery } from './search.ts';
import {
  CATEGORIES,
  CATEGORY_SLUGS,
  SHOP_SKIN_FILTERS,
  SORTS,
  type Category,
  type Preset,
  type ShopQuery,
  type Sort,
} from './types.ts';

/** Largest page number accepted from the URL (anything bigger is clamped later anyway). */
const MAX_PAGE = 10_000;

/** Parameters the parser may need to validate a URL against. */
export interface ShopQueryContext {
  /** Ids of known brands; unknown `brand` values are dropped. */
  readonly brandIds: ReadonlySet<string>;
  /** Set by the route (`/best-sellers`, `/new`), never read from the URL. */
  readonly preset?: Preset | undefined;
}

/**
 * Parses `/shop` URL parameters into a {@link ShopQuery}. Every value is checked against an
 * allow-list; unknown, malformed or oversized values are ignored and never echoed.
 * `category` may repeat or be comma-separated.
 */
export function parseShopQuery(params: URLSearchParams, context: ShopQueryContext): ShopQuery {
  const slugs = new Set(params.getAll('category').flatMap((value) => value.split(',')));
  const categories: Category[] = CATEGORIES.filter((category) => slugs.has(CATEGORY_SLUGS[category]));

  const skin = SHOP_SKIN_FILTERS.find((value) => value === params.get('skin'));
  const sort: Sort = SORTS.find((value) => value === params.get('sort')) ?? 'best';

  const brand = params.get('brand');
  const brandId = brand !== null && context.brandIds.has(brand) ? brand : undefined;

  const text = normalizeQuery(params.get('q') ?? '');
  const rawPage = params.get('page') ?? '';
  const page = /^\d{1,5}$/.test(rawPage) ? Math.min(MAX_PAGE, Math.max(1, Number(rawPage))) : 1;

  return {
    categories,
    skin,
    brandId,
    preset: context.preset,
    q: text === '' ? undefined : text,
    sort,
    page,
  };
}

/**
 * Builds the query string for a {@link ShopQuery}, omitting defaults, so links and filter
 * chips stay in sync with {@link parseShopQuery}. `preset` is carried by the route instead.
 */
export function shopQueryToSearchParams(query: ShopQuery): URLSearchParams {
  const params = new URLSearchParams();
  if (query.categories.length > 0) {
    params.set('category', query.categories.map((category) => CATEGORY_SLUGS[category]).join(','));
  }
  if (query.skin !== undefined) {
    params.set('skin', query.skin);
  }
  if (query.brandId !== undefined) {
    params.set('brand', query.brandId);
  }
  if (query.q !== undefined) {
    params.set('q', query.q);
  }
  if (query.sort !== 'best') {
    params.set('sort', query.sort);
  }
  if (query.page > 1) {
    params.set('page', String(query.page));
  }
  return params;
}
