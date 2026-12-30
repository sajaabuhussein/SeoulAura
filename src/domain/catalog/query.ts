import { matchesQuery } from './search.ts';
import { PAGE_SIZE, type CatalogPage, type Product, type ShopQuery } from './types.ts';

const byName = (a: Product, b: Product): number => a.displayName.localeCompare(b.displayName, 'en');
/** Rank given to products that are not best sellers (sorts after every ranked one). */
const UNRANKED = 1_000_000;

/** Best sellers first (by rank), then rating (when present), then name. */
function compareBest(a: Product, b: Product): number {
  return (
    (a.bestSellerRank ?? UNRANKED) - (b.bestSellerRank ?? UNRANKED) ||
    (b.rating ?? 0) - (a.rating ?? 0) ||
    byName(a, b)
  );
}

function matchesFilters(product: Product, query: ShopQuery): boolean {
  return (
    (query.preset !== 'best' || product.isBestSeller === true) &&
    (query.preset !== 'new' || product.isNew === true) &&
    (query.categories.length === 0 || query.categories.includes(product.category)) &&
    (query.skin === undefined ||
      product.skinType.includes(query.skin) ||
      product.skinType.includes('All')) &&
    (query.brandId === undefined || product.brandId === query.brandId) &&
    (query.q === undefined || matchesQuery(product, query.q))
  );
}

/**
 * Filters, sorts and paginates the catalog for the Shop page.
 *
 * - Skin type matches products that list it or `All`; categories are OR-ed.
 * - `new` puts `isNew` products first then keeps catalog order (the data has no dates).
 * - Price sorts break ties by name; `best` is described by {@link compareBest}.
 * - `page` is clamped to `1..pageCount`, so an out-of-range page shows the last one.
 */
export function queryCatalog(
  products: readonly Product[],
  query: ShopQuery,
  pageSize: number = PAGE_SIZE,
): CatalogPage {
  const matched = products.filter((product) => matchesFilters(product, query));
  const sorted = [...matched];
  switch (query.sort) {
    case 'best':
      sorted.sort(compareBest);
      break;
    case 'new':
      sorted.sort((a, b) => Number(b.isNew === true) - Number(a.isNew === true));
      break;
    case 'price-asc':
      sorted.sort((a, b) => a.price - b.price || byName(a, b));
      break;
    case 'price-desc':
      sorted.sort((a, b) => b.price - a.price || byName(a, b));
      break;
  }
  const pageCount = Math.max(1, Math.ceil(sorted.length / pageSize));
  const page = Math.min(Math.max(1, query.page), pageCount);
  return {
    items: sorted.slice((page - 1) * pageSize, page * pageSize),
    total: sorted.length,
    page,
    pageCount,
  };
}
