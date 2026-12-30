import { MAX_QUERY_LENGTH, type Product } from './types.ts';

/** A query shorter than this is ignored by the search overlay (live-site parity). */
export const MIN_SEARCH_LENGTH = 2;
/** Maximum results listed in the search overlay. */
export const SEARCH_RESULT_LIMIT = 24;

/** Trims, collapses whitespace and caps the length. The result is never used as a pattern. */
export function normalizeQuery(raw: string): string {
  return raw.trim().replace(/\s+/g, ' ').slice(0, MAX_QUERY_LENGTH).trim();
}

/**
 * True when every word of the (normalised) query appears, case-insensitively, in the
 * product's name, brand, category or ingredients. Plain `includes`; no regular expression
 * is ever built from user input.
 */
export function matchesQuery(product: Product, query: string): boolean {
  const haystack = [
    product.name,
    product.displayName,
    product.brand,
    product.category,
    ...product.ingredients,
  ]
    .join(' ')
    .toLowerCase();
  return query
    .toLowerCase()
    .split(' ')
    .every((word) => haystack.includes(word));
}

export interface SearchResult {
  readonly items: readonly Product[];
  /** Matches before the display limit is applied. */
  readonly total: number;
}

/** Search overlay matcher: needs at least {@link MIN_SEARCH_LENGTH} characters. */
export function searchProducts(
  products: readonly Product[],
  rawQuery: string,
  limit: number = SEARCH_RESULT_LIMIT,
): SearchResult {
  const query = normalizeQuery(rawQuery);
  if (query.length < MIN_SEARCH_LENGTH) {
    return { items: [], total: 0 };
  }
  const matches = products.filter((product) => matchesQuery(product, query));
  return { items: matches.slice(0, limit), total: matches.length };
}
