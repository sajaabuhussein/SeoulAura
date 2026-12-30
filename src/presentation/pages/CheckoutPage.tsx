import { Link } from 'react-router';

import { deliveryHint, priceCart } from '../../domain/cart/cart.ts';
import { formatPrice } from '../../domain/format.ts';
import { ArchImage } from '../components/ArchImage.tsx';
import { BowPaths } from '../components/Bow.tsx';
import { InstagramIcon, WhatsAppIcon } from '../components/icons.tsx';
import { PageHero } from '../components/PageHero.tsx';
import { PillExternal, PillLink } from '../components/Pill.tsx';
import { DELIVERY_OPTION_LINES, INSTAGRAM_URL, WHATSAPP_URL } from '../content/copy.ts';
import { PageShell } from '../layout/PageShell.tsx';
import { useServices } from '../services.tsx';
import { useCart } from '../stores/useCart.ts';
import { usePageTitle } from '../usePageTitle.ts';

/**
 * `/checkout`: order hand-off. There is no payment or personal-data form; the visitor reviews
 * the order and sends it on Instagram or WhatsApp (cash on delivery).
 */
export function CheckoutPage() {
  const { catalog } = useServices();
  const cart = useCart();
  usePageTitle('Checkout');
  const priced = priceCart(cart.lines, catalog.products);
  const delivery = deliveryHint(priced.subtotalCents);
  const total = priced.subtotal + delivery.fee;

  return (
    <PageShell footer="full">
      <PageHero crumb="CHECKOUT" eyebrow="almost there" title="Checkout" />
      {priced.lines.length === 0 ? (
        <section className="mx-auto box-border max-w-[760px] px-[32px] pb-[96px] pt-[56px] text-center">
          <h2 className="m-0 font-display text-[32px] font-normal">Your cart is empty</h2>
          <p className="mx-auto mb-0 mt-[12px] max-w-[460px] text-[15px] leading-[1.7]">Add something you love, then come back here to send your order.</p>
          <PillLink to="/shop" variant="primary" className="mt-[28px] min-h-[52px] px-[34px] text-[13px] tracking-[2px]">SHOP NOW</PillLink>
        </section>
      ) : (
        <div className="mx-auto box-border flex max-w-[1240px] flex-wrap items-start gap-[40px] px-[32px] pb-[96px] pt-[48px]">
          <section aria-labelledby="order-summary-title" className="min-w-0 flex-[1_1_420px]">
            <h2 id="order-summary-title" className="m-0 font-display text-[30px] font-normal">Order summary</h2>
            <ul className="m-0 mt-[18px] list-none p-0">
              {priced.lines.map((line) => (
                <li key={line.product.id} className="flex gap-[16px] border-b border-petal py-[16px]">
                  <Link to={`/product/${line.product.id}`} aria-hidden="true" tabIndex={-1} className="flex-none">
                    <ArchImage src={line.product.image} alt={`${line.product.brand} ${line.product.displayName}`} variant="thumb" fallbackLabel={line.product.brand} />
                  </Link>
                  <div className="flex min-w-0 flex-1 flex-col">
                    <span className="text-[11px] font-bold tracking-[2.5px]">{line.product.brand.toUpperCase()}</span>
                    <Link to={`/product/${line.product.id}`} className="mt-[4px] font-display text-[18px] leading-[1.25] no-underline">{line.product.displayName}</Link>
                    <span className="mt-[6px] text-[13px] text-muted">{line.qty} × {formatPrice(line.product.price)}</span>
                  </div>
                  <span className="text-[16px] font-bold">{formatPrice(line.lineCents / 100)}</span>
                </li>
              ))}
            </ul>
            <dl className="m-0 mt-[20px] grid grid-cols-[1fr_auto] gap-x-[16px] gap-y-[10px] text-[15px]">
              <dt>Subtotal</dt>
              <dd className="m-0 text-end font-semibold">{formatPrice(priced.subtotal)}</dd>
              <dt>Standard delivery</dt>
              <dd className="m-0 text-end font-semibold">{delivery.isFree ? 'Free' : formatPrice(delivery.fee)}</dd>
              <dt className="border-t border-petal pt-[12px] text-[12px] font-bold tracking-[2.5px]">TOTAL (CASH ON DELIVERY)</dt>
              <dd className="m-0 border-t border-petal pt-[8px] text-end font-display text-[26px]">{formatPrice(total)}</dd>
            </dl>
            <ul className="m-0 mt-[20px] grid list-disc gap-[6px] ps-[20px] text-[13px] leading-[1.6] text-muted">
              {DELIVERY_OPTION_LINES.map((option) => (
                <li key={option}>{option}</li>
              ))}
            </ul>
            <p className="m-0 mt-[16px] text-[13px]">
              <Link to="/shop">Back to shopping</Link>
            </p>
          </section>

          <section aria-labelledby="handoff-title" className="relative box-border min-w-0 flex-[1_1_380px] overflow-hidden rounded-[28px] bg-wine p-[36px] text-cream [--focus-ring:var(--color-petal)]">
            <svg aria-hidden="true" width="120" height="90" viewBox="0 0 120 90" className="absolute end-[20px] top-[16px] opacity-60">
              <g fill="none" stroke="#F4C9CF" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><BowPaths /></g>
            </svg>
            <div className="font-script text-[36px] leading-none text-petal">last step</div>
            <h2 id="handoff-title" className="m-0 mt-[6px] font-display text-[34px] font-normal leading-[1.1]">Order via Instagram</h2>
            <p className="m-0 mt-[16px] text-[15px] leading-[1.75]">
              We are currently only accepting <strong>Cash on Delivery (COD)</strong>. To complete your purchase, please send a screenshot of your cart or your order details to our Instagram DM.
            </p>
            <div className="mt-[28px] flex flex-col gap-[12px]">
              <PillExternal href={INSTAGRAM_URL} variant="petal" className="min-h-[52px] justify-center gap-[10px] px-[28px] text-[13px] tracking-[2px]">
                <InstagramIcon color="#6E0F1C" />
                ORDER ON INSTAGRAM
              </PillExternal>
              <PillExternal href={WHATSAPP_URL} variant="outlineLight" className="min-h-[52px] justify-center gap-[10px] px-[28px] text-[13px] tracking-[2px]">
                <WhatsAppIcon />
                WHATSAPP US
              </PillExternal>
            </div>
          </section>
        </div>
      )}
    </PageShell>
  );
}
