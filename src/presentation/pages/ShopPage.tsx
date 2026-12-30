import { useMemo } from 'react';
import { Link, useSearchParams } from 'react-router';

import { queryCatalog } from '../../domain/catalog/query.ts';
import { parseShopQuery, shopQueryToSearchParams } from '../../domain/catalog/shopQuery.ts';
import { CATEGORY_LABELS, type Category, type Preset, type ShopQuery } from '../../domain/catalog/types.ts';
import { skinTypeLabel } from '../catalogLabels.ts';
import { PillButton } from '../components/Pill.tsx';
import { ProductCard } from '../components/ProductCard.tsx';
import { VisuallyHidden } from '../components/VisuallyHidden.tsx';
import { WaveEdge } from '../components/WaveEdge.tsx';
import { PageShell } from '../layout/PageShell.tsx';
import { useServices } from '../services.tsx';
import { usePageTitle } from '../usePageTitle.ts';
import { visualSection } from '../visual/tag.ts';
import { FilterPanel } from './shop/FilterPanel.tsx';
import { Pagination } from './shop/Pagination.tsx';
import { shopHeading } from './shop/shopCopy.ts';
import { Toolbar, type ActiveFilter } from './shop/Toolbar.tsx';

/** Shop grid for `/shop`, `/best-sellers` (`preset="best"`) and `/new` (`preset="new"`). */
export function ShopPage({ preset }: { readonly preset?: Preset }) {
  const { catalog, shopPageSize } = useServices();
  const [params, setParams] = useSearchParams();
  const brandIds = useMemo(() => new Set(catalog.brands.map((brand) => brand.id)), [catalog.brands]);
  const query = useMemo(() => parseShopQuery(params, { brandIds, preset }), [params, brandIds, preset]);
  const result = useMemo(() => queryCatalog(catalog.products, query, shopPageSize), [catalog.products, query, shopPageSize]);
  const heading = shopHeading(preset);
  usePageTitle(heading.title);

  /** Applies a filter change; the page always returns to 1. */
  const update = (patch: Partial<ShopQuery>): void => {
    setParams(shopQueryToSearchParams({ ...query, ...patch, page: 1 }));
  };
  const hrefFor = (page: number): string => `?${shopQueryToSearchParams({ ...query, page }).toString()}`;

  const brandName = catalog.brands.find((brand) => brand.id === query.brandId)?.name;
  const filters: ActiveFilter[] = [
    ...query.categories.map((category) => ({
      key: `category-${category}`,
      label: CATEGORY_LABELS[category],
      remove: () => {
        update({ categories: query.categories.filter((value) => value !== category) });
      },
    })),
    ...(query.skin === undefined
      ? []
      : [{ key: 'skin', label: skinTypeLabel(query.skin), remove: () => { update({ skin: undefined }); } }]),
    ...(brandName === undefined
      ? []
      : [{ key: 'brand', label: brandName, remove: () => { update({ brandId: undefined }); } }]),
    ...(query.q === undefined
      ? []
      : [{ key: 'q', label: `Search: ${query.q}`, remove: () => { update({ q: undefined }); } }]),
  ];

  const toggleCategory = (category: Category): void => {
    update({
      categories: query.categories.includes(category)
        ? query.categories.filter((value) => value !== category)
        : [...query.categories, category],
    });
  };

  return (
    <PageShell footer="compact">
      <section {...visualSection('hero')} className="relative bg-blush">
        <div className="mx-auto box-border max-w-[1240px] px-[32px] pb-[76px] pt-[56px] text-center">
          <div className="text-[12px] font-semibold tracking-[3px]">
            <Link to="/" className="no-underline">HOME</Link> · {heading.crumb}
          </div>
          <div className="mt-[18px] font-script text-[44px] leading-none">find your glow</div>
          <h1 className="m-0 mt-[4px] font-display text-[64px] font-normal leading-none tracking-[-1.5px]">{heading.title}</h1>
          <p className="mx-auto mb-0 mt-[16px] max-w-[520px] text-[15px] leading-[1.7]">{heading.subtitle}</p>
        </div>
        <WaveEdge n={24} h={28} base={14} amp={11} fill="#FBF5F0" className="absolute bottom-[-1px] left-0 block" />
      </section>

      <div className="mx-auto box-border flex max-w-[1240px] flex-wrap items-start gap-[40px] px-[32px] pb-[96px] pt-[56px]">
        <FilterPanel
          query={query}
          onToggleCategory={toggleCategory}
          onSelectSkin={(skin) => {
            update({ skin });
          }}
        />
        <div className="min-w-0 flex-[999_1_560px]">
          <Toolbar
            filters={filters}
            sort={query.sort}
            onSort={(sort) => {
              update({ sort });
            }}
          />
          <VisuallyHidden live>{`${String(result.total)} ${result.total === 1 ? 'product' : 'products'} found`}</VisuallyHidden>
          {result.items.length > 0 ? (
            <div {...visualSection('grid')} className="mt-[32px] grid grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-x-[28px] gap-y-[36px]">
              {result.items.map((product) => (
                <ProductCard key={product.id} product={product} variant="shop" />
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center gap-[20px] py-[64px] text-center">
              <p className="m-0 font-display text-[28px]">No products found for these filters</p>
              <PillButton
                variant="outline"
                className="min-h-[52px] px-[30px] py-0 text-[13px] tracking-[2px]"
                onClick={() => {
                  setParams(new URLSearchParams());
                }}
              >
                CLEAR FILTERS
              </PillButton>
            </div>
          )}
          <Pagination page={result.page} pageCount={result.pageCount} hrefFor={hrefFor} />
        </div>
      </div>
    </PageShell>
  );
}
