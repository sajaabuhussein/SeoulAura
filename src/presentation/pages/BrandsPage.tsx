import { Link } from 'react-router';

import { PageHero } from '../components/PageHero.tsx';
import { PageShell } from '../layout/PageShell.tsx';
import { useServices } from '../services.tsx';
import { usePageTitle } from '../usePageTitle.ts';

/** `/brands`: one card per brand linking to the Shop filtered by that brand. */
export function BrandsPage() {
  const { catalog, pages } = useServices();
  usePageTitle('Brands');
  return (
    <PageShell footer="full">
      <PageHero crumb="BRANDS" eyebrow="curated for you" title="Our Brands" subtitle={pages.brands.intro} />
      <div className="mx-auto box-border max-w-[1240px] px-[32px] pb-[96px] pt-[48px]">
        {catalog.brands.length === 0 ? (
          <p className="m-0 text-center font-display text-[28px]">No brands to show right now</p>
        ) : (
          <ul className="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(240px,1fr))] gap-x-[28px] gap-y-[44px] p-0">
            {catalog.brands.map((brand) => (
              <li key={brand.id}>
                <Link to={`/shop?brand=${encodeURIComponent(brand.id)}`} className="flex flex-col text-wine no-underline">
                  {/* Text-only tile (D9): every brand looks the same; the name here is the link's name, so it is not repeated below. */}
                  <span className="box-border flex aspect-[4/5] w-full items-center justify-center rounded-[160px_160px_18px_18px] border-[1.5px] border-solid border-petal bg-blush p-[10%] text-center">
                    <span className="min-w-0 text-balance break-words font-display text-[clamp(26px,9vw,34px)] leading-[1.15] text-wine [overflow-wrap:anywhere]">{brand.name}</span>
                  </span>
                  <span className="mt-[8px] text-[14px] leading-[1.6] text-muted">{brand.description}</span>
                  <span className="mt-[14px] text-[12px] font-bold tracking-[2px] underline">SHOP THIS BRAND →</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </PageShell>
  );
}
