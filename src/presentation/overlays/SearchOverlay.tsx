import { useMemo, useRef, useState, type SyntheticEvent } from 'react';
import { Link, useNavigate } from 'react-router';

import { formatPrice } from '../../domain/format.ts';
import { MIN_SEARCH_LENGTH, normalizeQuery, searchProducts } from '../../domain/catalog/search.ts';
import { MAX_QUERY_LENGTH } from '../../domain/catalog/types.ts';
import { ArchImage } from '../components/ArchImage.tsx';
import { Drawer } from '../components/Drawer.tsx';
import { CloseIcon, SearchIcon } from '../components/icons.tsx';
import { PillLink } from '../components/Pill.tsx';
import { VisuallyHidden } from '../components/VisuallyHidden.tsx';
import { useOverlay } from '../overlays.tsx';
import { useServices } from '../services.tsx';

/** Suggested searches shown before and after a search with no results (live site). */
export const POPULAR_SEARCHES: readonly string[] = [
  'Snail Mucin',
  'Cleanser',
  'Sunscreen',
  'Retinol',
  'COSRX',
  'Anua',
  'Glass Skin',
];

const CHIP = 'cursor-pointer rounded-full border-[1.5px] border-solid border-wine bg-transparent px-[16px] py-[9px] font-body text-[13px] font-semibold text-wine';

/** Shop URL listing every match of a search. */
function shopSearchPath(query: string): string {
  return `/shop?${new URLSearchParams({ q: query }).toString()}`;
}

/**
 * Full-screen search. Matching is instant over the bundled catalog, so there is no loading
 * state; the other states are: nothing typed (popular searches), too short, results, no results.
 */
export function SearchOverlay() {
  const { close } = useOverlay();
  const { catalog } = useServices();
  const navigate = useNavigate();
  const input = useRef<HTMLInputElement>(null);
  const [text, setText] = useState('');
  const query = normalizeQuery(text);
  const result = useMemo(() => searchProducts(catalog.products, text), [catalog.products, text]);
  const tooShort = query.length > 0 && query.length < MIN_SEARCH_LENGTH;

  const submit = (event: SyntheticEvent): void => {
    event.preventDefault();
    if (query.length >= MIN_SEARCH_LENGTH) {
      void navigate(shopSearchPath(query));
      // Entering the query the Shop already shows is a same-URL navigation that does not unmount
      // the overlay, so close it explicitly.
      close();
    }
  };

  const popular = (
    <div className="mt-[28px]">
      <h3 className="m-0 mb-[14px] text-[11px] font-bold tracking-[3px]">POPULAR SEARCHES</h3>
      <ul className="m-0 flex list-none flex-wrap gap-[10px] p-0">
        {POPULAR_SEARCHES.map((term) => (
          <li key={term}>
            <button
              type="button"
              className={CHIP}
              onClick={() => {
                setText(term);
                input.current?.focus();
              }}
            >
              {term}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );

  return (
    <Drawer open onClose={close} label="Search Seoul Aura" placement="full" initialFocus={input}>
      <div className="mx-auto box-border w-full max-w-[920px] px-[32px] pb-[64px] pt-[24px]">
        <div className="flex items-center justify-between">
          <h2 className="m-0 font-script text-[36px] font-normal leading-none">Search Seoul Aura</h2>
          <button
            type="button"
            aria-label="Close search"
            onClick={close}
            className="flex h-[44px] w-[44px] cursor-pointer items-center justify-center border-0 bg-transparent text-wine"
          >
            <CloseIcon />
          </button>
        </div>
        <form role="search" onSubmit={submit} className="mt-[20px] flex items-center gap-[12px] border-b-[1.5px] border-solid border-wine pb-[10px]">
          <SearchIcon />
          <input
            ref={input}
            type="search"
            value={text}
            maxLength={MAX_QUERY_LENGTH}
            autoComplete="off"
            aria-label="Search by product, brand, or ingredient"
            placeholder="Search by product, brand, or ingredient..."
            onChange={(event) => {
              setText(event.target.value);
            }}
            className="min-w-0 flex-1 border-0 bg-transparent font-display text-[28px] text-wine outline-none placeholder:text-muted [&::-webkit-search-cancel-button]:appearance-none"
          />
        </form>

        <VisuallyHidden live>
          {query.length >= MIN_SEARCH_LENGTH ? `${String(result.total)} ${result.total === 1 ? 'result' : 'results'}` : ''}
        </VisuallyHidden>

        {query === '' && popular}
        {tooShort && <p className="mt-[24px] text-[15px]">Type at least {MIN_SEARCH_LENGTH} letters to search.</p>}
        {query.length >= MIN_SEARCH_LENGTH && result.total === 0 && (
          <div className="mt-[28px]">
            <p className="m-0 font-display text-[24px]">No results for “{query}”</p>
            <p className="m-0 mt-[8px] text-[15px] leading-[1.7]">Try searching for &quot;Cleanser&quot;, &quot;Snail&quot;, or &quot;COSRX&quot;.</p>
            {popular}
          </div>
        )}
        {result.total > 0 && (
          <>
            <ul className="m-0 mt-[28px] grid list-none grid-cols-[repeat(auto-fill,minmax(280px,1fr))] gap-x-[28px] gap-y-[20px] p-0">
              {result.items.map((product) => (
                <li key={product.id}>
                  <Link to={`/product/${product.id}`} onClick={close} className="flex items-center gap-[16px] text-wine no-underline">
                    <ArchImage src={product.image} alt="" variant="thumb" fallbackLabel={product.brand} />
                    <span className="min-w-0">
                      <span className="block text-[11px] font-bold tracking-[2.5px]">{product.brand.toUpperCase()}</span>
                      <span className="mt-[4px] block font-display text-[18px] leading-[1.25]">{product.displayName}</span>
                      <span className="mt-[6px] block text-[15px] font-bold">{formatPrice(product.price)}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
            <div className="mt-[32px]">
              <PillLink to={shopSearchPath(query)} variant="primary" onClick={close} className="min-h-[52px] px-[34px] text-[13px] tracking-[2px]">
                VIEW ALL IN SHOP
              </PillLink>
            </div>
          </>
        )}
      </div>
    </Drawer>
  );
}
