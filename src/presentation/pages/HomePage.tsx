import { Link } from 'react-router';

import { ArchImage } from '../components/ArchImage.tsx';
import { Bow } from '../components/Bow.tsx';
import { Chip } from '../components/Chip.tsx';
import { HeroSticker } from '../components/HeroSticker.tsx';
import { CashIcon, InstagramIcon, ReturnIcon, ShieldIcon, TruckIcon, WhatsAppIcon } from '../components/icons.tsx';
import { PillExternal, PillLink, pillClass } from '../components/Pill.tsx';
import { ProductCard } from '../components/ProductCard.tsx';
import { Sparkle } from '../components/Sparkle.tsx';
import { SparkleRating } from '../components/SparkleRating.tsx';
import { Ticket } from '../components/Ticket.tsx';
import { WaveEdge } from '../components/WaveEdge.tsx';
import { INSTAGRAM_HANDLE, INSTAGRAM_URL, RETURN_DAYS, WHATSAPP_URL } from '../content/copy.ts';
import { cx } from '../cx.ts';
import { PageShell } from '../layout/PageShell.tsx';
import { useServices } from '../services.tsx';
import { usePageTitle } from '../usePageTitle.ts';
import { visualSection } from '../visual/tag.ts';

const SCRIPT_EYEBROW = 'font-script text-[40px] leading-none';
const SECTION_TITLE = 'm-0 font-display text-[52px] font-normal leading-none tracking-[-1px]';

const WHY_TITLE = 'font-display text-[20px] leading-[1.1]';
const WHY_TEXT = 'mt-[4px] text-[13px]';

/** Landing page: hero, why strip, best sellers, quiz promo, brands, reviews, order hand-off. */
export function HomePage() {
  const { catalog, heroImageUrl } = useServices();
  usePageTitle(undefined);
  const bestSellers = catalog.products
    .filter((product) => product.isBestSeller === true)
    .sort((a, b) => (a.bestSellerRank ?? Infinity) - (b.bestSellerRank ?? Infinity));
  return (
    <PageShell footer="full">
      <section {...visualSection('hero')} className="relative bg-wine text-cream [--focus-ring:var(--color-petal)]">
        <div className="mx-auto box-border flex max-w-[1240px] flex-wrap items-center gap-[56px] px-[32px] pb-[112px] pt-[72px] max-md:gap-[40px] max-md:pb-[80px] max-md:pt-[32px]">
          <div className="flex min-w-0 flex-[1_1_440px] flex-col items-start">
            <Bow />
            <div className="mt-[26px] text-[12px] font-semibold tracking-[5px] text-petal max-md:mt-[16px] max-md:text-[11px] max-md:tracking-[3px]">AUTHENTIC KOREAN SKINCARE · LEBANON</div>
            <h1 className="m-0 mt-[18px] font-display text-[84px] font-normal leading-[0.95] tracking-[-2px] max-md:mt-[14px] max-md:text-[48px] max-md:tracking-[-1px]">
              Discover the essence of Korean beauty
            </h1>
            <div className="mt-[10px] font-script text-[52px] leading-none text-petal max-md:text-[34px]">bring home your Seoul glow</div>
            <p className="m-0 mt-[26px] max-w-[460px] max-md:mt-[18px] text-[16px] leading-[1.7] text-cream">
              Bringing the authentic glow of Seoul to your doorstep. Modern K-beauty for the aesthetic soul.
            </p>
            <div className="mt-[34px] flex flex-wrap gap-[14px] max-md:mt-[24px]">
              <PillLink to="/shop" variant="petal" className="min-h-[52px] px-[34px] text-[13px] tracking-[2px]">SHOP NOW</PillLink>
              <PillLink to="/quiz" variant="outlineLight" className="min-h-[52px] px-[30px] text-[13px] tracking-[2px]">TAKE THE SKIN QUIZ</PillLink>
            </div>
          </div>
          <div className="flex min-w-0 flex-[1_1_380px] justify-center">
            <div className="relative w-full max-w-[440px]">
              <div className="rounded-[999px_999px_28px_28px] border-[1.5px] border-dashed border-petal p-[10px]">
                <ArchImage src={heroImageUrl} alt="Model with glowing, dewy skin" variant="hero" fallbackLabel="seoul aura" eager />
              </div>
              <HeroSticker />
              <Sparkle size={34} fill="#F4C9CF" style={{ position: 'absolute', right: -6, top: 40 }} />
            </div>
          </div>
        </div>
        <WaveEdge n={24} h={34} base={18} amp={14} fill="#F4DCDC" className="absolute bottom-[-1px] left-0 block" />
      </section>

      <section {...visualSection('why')} aria-label="Why Seoul Aura" className="bg-blush">
        <div className="mx-auto box-border grid max-w-[1240px] grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-x-[32px] gap-y-[20px] px-[32px] pb-[40px] pt-[30px]">
          <div className="flex items-center gap-[14px]">
            <ShieldIcon />
            <div>
              <div className={WHY_TITLE}>100% authentic</div>
              <div className={WHY_TEXT}>Sourced from trusted suppliers</div>
            </div>
          </div>
          <div className="flex items-center gap-[14px]">
            <TruckIcon />
            <div>
              <div className={WHY_TITLE}>Next-day delivery</div>
              <div className={WHY_TEXT}>Beirut &amp; South Lebanon</div>
            </div>
          </div>
          <div className="flex items-center gap-[14px]">
            <CashIcon />
            <div>
              <div className={WHY_TITLE}>Cash on delivery</div>
              <div className={WHY_TEXT}>Pay when your glow arrives</div>
            </div>
          </div>
          <div className="flex items-center gap-[14px]">
            <ReturnIcon />
            <div>
              <div className={WHY_TITLE}>{RETURN_DAYS}-day returns</div>
              <div className={WHY_TEXT}>Unopened items, no stress</div>
            </div>
          </div>
        </div>
      </section>

      <section {...visualSection('bestsellers')} className="mx-auto box-border max-w-[1240px] px-[32px] py-[96px]">
        <div className="flex flex-wrap items-end justify-between gap-[16px]">
          <div>
            <div className={SCRIPT_EYEBROW}>most loved</div>
            <h2 className={cx(SECTION_TITLE, 'mt-[4px]')}>Best sellers</h2>
          </div>
          <Link to="/shop" className="py-[12px] text-[13px] font-bold tracking-[2px]">VIEW ALL PRODUCTS →</Link>
        </div>
        <div className="mt-[44px] grid grid-cols-[repeat(auto-fit,minmax(240px,1fr))] gap-[28px]">
          {bestSellers.map((product) => (
            <ProductCard key={product.id} product={product} variant="home" />
          ))}
        </div>
      </section>

      <section {...visualSection('quiz')} id="quiz" className="px-[32px] pb-[96px]">
        <div className="relative mx-auto box-border flex max-w-[1176px] flex-wrap items-center gap-[48px] rounded-[32px] bg-blush px-[56px] py-[64px]">
          <div className="min-w-0 flex-[1_1_420px]">
            <div className="text-[12px] font-bold tracking-[4px]">NOT SURE WHAT TO PICK?</div>
            <h2 className="m-0 mt-[14px] font-display text-[56px] font-normal leading-none tracking-[-1px]">Find your routine in 2 minutes</h2>
            <p className="m-0 mt-[20px] max-w-[500px] text-[16px] leading-[1.7]">
              Take our skin analysis quiz and get a personalized morning and evening routine tailored to your skin type, goals and sun exposure.
            </p>
            <div className="mt-[24px] flex flex-wrap gap-[10px]">
              <Chip variant="step">1 · Cleanse</Chip>
              <Chip variant="step">2 · Tone</Chip>
              <Chip variant="step">3 · Treat</Chip>
              <Chip variant="step">4 · Protect</Chip>
            </div>
            <Link to="/quiz" className={pillClass('primary', 'mt-[32px] min-h-[52px] px-[34px] text-[13px] tracking-[2px] text-cream')}>
              START SKIN ANALYSIS
            </Link>
          </div>
          <div className="flex min-w-0 flex-[0_1_360px] justify-center">
            <Ticket />
          </div>
        </div>
      </section>

      <section {...visualSection('brands')} aria-label="Our brands" className="bg-wine px-[32px] py-[88px] text-cream [--focus-ring:var(--color-petal)]">
        <div className="mx-auto max-w-[1176px] text-center">
          <div className={cx(SCRIPT_EYEBROW, 'text-petal')}>curated from Seoul</div>
          <h2 className={cx(SECTION_TITLE, 'mt-[6px]')}>Trending brands</h2>
          <div className="mt-[44px] flex flex-wrap justify-center gap-[14px]">
            {catalog.featuredBrands.map((brand) => (
              <Link
                key={brand.id}
                to={`/shop?brand=${encodeURIComponent(brand.id)}`}
                className="rounded-full border-[1.5px] border-solid border-petal px-[28px] py-[16px] font-display text-[22px] text-cream no-underline"
              >
                {brand.name}
              </Link>
            ))}
            <Link to="/brands" className={pillClass('petal', 'px-[28px] py-[16px] text-[13px] tracking-[2px]')}>ALL BRANDS →</Link>
          </div>
        </div>
      </section>

      {catalog.reviews.length > 0 && (
        <section {...visualSection('reviews')} className="mx-auto box-border max-w-[1240px] px-[32px] py-[96px]">
          <div className="text-center">
            <div className={SCRIPT_EYEBROW}>from our aura community</div>
            <h2 className={cx(SECTION_TITLE, 'mt-[6px]')}>Glowing reviews</h2>
          </div>
          <div className="mt-[48px] grid grid-cols-[repeat(auto-fit,minmax(280px,1fr))] gap-[28px]">
            {catalog.reviews.map((review, index) => {
              const dark = index === 1;
              return (
                <figure
                  key={review.id}
                  className={cx(
                    'm-0 flex flex-col gap-[18px] rounded-[28px] px-[30px] py-[34px]',
                    dark ? 'bg-wine text-cream' : 'border-[1.5px] border-solid border-petal bg-white',
                  )}
                >
                  <SparkleRating rating={review.rating} tone={dark ? 'dark' : 'light'} />
                  <blockquote className="m-0 font-display text-[24px] leading-[1.3]">“{review.comment}”</blockquote>
                  <figcaption className={cx('text-[12px] font-bold tracking-[2px]', dark && 'text-petal')}>
                    {review.author.toUpperCase()}
                  </figcaption>
                </figure>
              );
            })}
          </div>
        </section>
      )}

      <section {...visualSection('order')} aria-label="Order on Instagram" className="px-[32px] pb-[96px]">
        <div className="mx-auto box-border flex max-w-[1176px] flex-wrap items-center justify-between gap-[28px] rounded-[32px] border-[1.5px] border-dashed border-wine px-[40px] py-[48px]">
          <div className="min-w-0 flex-[1_1_420px]">
            <div className="font-script text-[38px] leading-none">say hi, gorgeous</div>
            <h2 className="m-0 mt-[6px] font-display text-[40px] font-normal leading-[1.05]">Order in one message on Instagram or WhatsApp</h2>
            <p className="m-0 mt-[14px] max-w-[520px] text-[15px] leading-[1.7]">
              Send us a screenshot of your cart and we confirm your order, delivery day and total in minutes.
            </p>
          </div>
          <div className="flex flex-wrap gap-[12px]">
            <PillExternal href={INSTAGRAM_URL} variant="primary" className="min-h-[52px] gap-[10px] px-[26px] text-[13px] tracking-[1px] text-cream">
              <InstagramIcon color="#F4C9CF" />
              {INSTAGRAM_HANDLE}
            </PillExternal>
            <PillExternal href={WHATSAPP_URL} variant="outline" className="min-h-[52px] gap-[10px] px-[26px] text-[13px] tracking-[1px]">
              <WhatsAppIcon />
              WhatsApp us
            </PillExternal>
          </div>
        </div>
      </section>
    </PageShell>
  );
}
