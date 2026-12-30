import type { Preset } from '../../../domain/catalog/types.ts';

export interface ShopHeading {
  readonly title: string;
  readonly subtitle: string;
  /** Last breadcrumb item after HOME. */
  readonly crumb: string;
}

/** Hero text per route: `/shop`, `/best-sellers` and `/new`. */
export function shopHeading(preset: Preset | undefined): ShopHeading {
  if (preset === 'best') {
    return { title: 'Best sellers', subtitle: 'Our most loved products, chosen by you', crumb: 'BEST SELLERS' };
  }
  if (preset === 'new') {
    return { title: 'New arrivals', subtitle: 'The latest innovations from Seoul', crumb: 'NEW ARRIVALS' };
  }
  return { title: 'Shop all skincare', subtitle: "Authentic K-beauty, curated for your skin's unique needs.", crumb: 'SHOP' };
}

/** Sort options in menu order, with their labels. */
export const SORT_OPTIONS = [
  { value: 'best', label: 'Best sellers' },
  { value: 'new', label: 'Newest' },
  { value: 'price-asc', label: 'Price: low to high' },
  { value: 'price-desc', label: 'Price: high to low' },
] as const;

/** Page numbers to show: all when 5 or fewer, otherwise a window of 5 around `page`. */
export function pageWindow(page: number, pageCount: number): readonly number[] {
  const size = Math.min(5, pageCount);
  const start = Math.min(Math.max(1, page - 2), pageCount - size + 1);
  return Array.from({ length: size }, (_, index) => start + index);
}
