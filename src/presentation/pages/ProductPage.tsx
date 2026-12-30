import { Link, useParams } from 'react-router';

import { EXPRESS_DELIVERY, FREE_DELIVERY_OVER, STANDARD_DELIVERY } from '../../domain/cart/cart.ts';
import { CATEGORY_LABELS, CATEGORY_SLUGS } from '../../domain/catalog/types.ts';
import { formatPrice } from '../../domain/format.ts';
import { skinTypeLabel } from '../catalogLabels.ts';
import { Accordion } from '../components/Accordion.tsx';
import { ArchImage } from '../components/ArchImage.tsx';
import { Badge } from '../components/Badge.tsx';
import { Chip } from '../components/Chip.tsx';
import { Sparkle } from '../components/Sparkle.tsx';
import { RETURN_DAYS } from '../content/copy.ts';
import { PageShell } from '../layout/PageShell.tsx';
import { useServices } from '../services.tsx';
import { usePageTitle } from '../usePageTitle.ts';
import { visualSection } from '../visual/tag.ts';
import { NotFoundPage } from './NotFoundPage.tsx';
import { PurchasePanel } from './product/PurchasePanel.tsx';
import { RoutineBlock } from './product/RoutineBlock.tsx';

const HOW_TO_USE = 'Apply a small amount to clean skin. Gently pat until fully absorbed. Use morning and night for best results.';

/** Product detail for `/product/:id`; an unknown id shows the not-found page. */
export function ProductPage() {
  const { id = '' } = useParams();
  const { catalog } = useServices();
  const product = catalog.products.find((candidate) => candidate.id === id);
  usePageTitle(product === undefined ? undefined : `${product.brand} ${product.displayName}`);
  if (product === undefined) {
    return <NotFoundPage />;
  }
  const skins = product.skinType.filter((type) => type !== 'All');
  const stars = product.rating === undefined ? 0 : Math.min(5, Math.max(0, Math.round(product.rating)));
  const badge = product.isBestSeller === true ? 'best' : product.isNew === true ? 'new' : undefined;
  return (
    <PageShell footer="compact">
      <div {...visualSection('breadcrumb')} className="mx-auto box-border max-w-[1240px] px-[32px] pt-[24px] text-[12px] font-semibold tracking-[2px]">
        <Link to="/" className="py-[10px] no-underline">HOME</Link>
        {' · '}
        <Link to={`/shop?category=${CATEGORY_SLUGS[product.category]}`} className="py-[10px] no-underline">
          {CATEGORY_LABELS[product.category].toUpperCase()}
        </Link>
        {' · '}
        {product.brand.toUpperCase()}
      </div>

      <section className="mx-auto box-border flex max-w-[1240px] flex-wrap items-start gap-[56px] px-[32px] pb-[88px] pt-[32px]">
        <div {...visualSection('image')} className="flex min-w-0 flex-[1_1_420px] flex-col gap-[14px]">
          <div className="relative rounded-[280px_280px_28px_28px] border-[1.5px] border-dashed border-wine p-[10px]">
            <ArchImage src={product.image} alt={`${product.brand} ${product.displayName}`} variant="product" fallbackLabel={product.brand} />
            <Sparkle size={30} fill="#6E0F1C" style={{ position: 'absolute', right: 18, top: 40 }} />
          </div>
        </div>

        <div {...visualSection('info')} className="flex min-w-0 flex-[1_1_420px] flex-col items-start">
          {badge !== undefined && <Badge kind={badge} placement="inline" />}
          <div className="mt-[22px] text-[12px] font-bold tracking-[3px]">{product.brand.toUpperCase()}</div>
          <h1 className="m-0 mt-[8px] font-display text-[52px] font-normal leading-[1.02] tracking-[-1px]">{product.displayName}</h1>
          {product.rating !== undefined && (
            <div className="mt-[14px] flex items-center gap-[10px] text-[13px] font-semibold">
              <span role="img" aria-label={`Rated ${product.rating.toFixed(1)} out of 5`} className="tracking-[2px]">
                {'★'.repeat(stars)}
                {'☆'.repeat(5 - stars)}
              </span>
              {product.rating.toFixed(1)}
            </div>
          )}
          <div className="mt-[18px] font-display text-[36px] leading-none">{formatPrice(product.price)}</div>
          <p className="m-0 mt-[18px] max-w-[500px] text-[16px] leading-[1.7]">{product.description}</p>
          <div className="mt-[18px] flex flex-wrap gap-[8px]">
            {skins.length === 0 ? (
              <Chip variant="blush">All skin types</Chip>
            ) : (
              skins.map((type) => (
                <Chip key={type} variant="blush">{skinTypeLabel(type)}</Chip>
              ))
            )}
          </div>

          <PurchasePanel key={product.id} product={product} />

          <div className="mt-[30px] w-full border-t border-petal">
            {product.ingredients.length > 0 && (
              <Accordion title="Key ingredients" defaultOpen>
                <div className="mt-[14px] flex flex-wrap gap-[8px]">
                  {product.ingredients.map((ingredient) => (
                    <Chip key={ingredient} variant="outline">{ingredient}</Chip>
                  ))}
                </div>
              </Accordion>
            )}
            <Accordion title="How to use">
              <p className="m-0 mt-[12px] text-[14px] leading-[1.7]">{HOW_TO_USE}</p>
            </Accordion>
            <Accordion title="Delivery & returns">
              <p className="m-0 mt-[12px] text-[14px] leading-[1.7]">
                {`Standard delivery ${formatPrice(STANDARD_DELIVERY)}, free on orders over ${formatPrice(FREE_DELIVERY_OVER)}. Express next-day delivery to Beirut & South Lebanon ${formatPrice(EXPRESS_DELIVERY)}. Cash on delivery. ${String(RETURN_DAYS)}-day returns.`}
                {' '}
                <Link to="/shipping" className="font-semibold">Delivery details</Link>
                {' · '}
                <Link to="/returns" className="font-semibold">Returns policy</Link>
              </p>
            </Accordion>
          </div>
        </div>
      </section>

      <RoutineBlock product={product} catalog={catalog.products} />
    </PageShell>
  );
}
