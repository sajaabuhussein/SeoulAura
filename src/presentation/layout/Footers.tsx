import { Link } from 'react-router';

import { WaveEdge } from '../components/WaveEdge.tsx';
import { INSTAGRAM_HANDLE, INSTAGRAM_URL, WHATSAPP_PHONE, WHATSAPP_URL } from '../content/copy.ts';
import { visualSection } from '../visual/tag.ts';

const FOOT_LINK = 'py-[6px] text-cream no-underline';
const COLUMN = 'flex flex-col gap-[4px] text-[14px]';
const COLUMN_TITLE = 'mb-[8px] text-[11px] font-bold tracking-[3px] text-petal';

/** Footer of Home and the pages without their own design: link columns and the wave edge. */
export function FooterFull() {
  return (
    <footer {...visualSection('footer')} className="relative bg-wine-deep text-cream [--focus-ring:var(--color-petal)]">
      <WaveEdge n={24} h={26} base={13} amp={11} fill="#4A0A14" className="block bg-cream" />
      <div className="mx-auto box-border max-w-[1240px] px-[32px] pb-[28px] pt-[56px]">
        <div className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-[36px]">
          <div>
            <div className="font-display text-[34px] leading-none">seoul aura</div>
            <div className="mt-[6px] text-[8px] font-semibold tracking-[5px] text-petal">SKINCARE</div>
            <p className="m-0 mt-[18px] max-w-[260px] text-[14px] leading-[1.7]">
              Authentic Korean skincare, delivered across Lebanon with love.
            </p>
          </div>
          <div className={COLUMN}>
            <div className={COLUMN_TITLE}>SHOP</div>
            <Link to="/shop" className={FOOT_LINK}>All products</Link>
            <Link to="/best-sellers" className={FOOT_LINK}>Best sellers</Link>
            <Link to="/new" className={FOOT_LINK}>New arrivals</Link>
            <Link to="/brands" className={FOOT_LINK}>Brands</Link>
          </div>
          <div className={COLUMN}>
            <div className={COLUMN_TITLE}>HELP</div>
            <Link to="/shipping" className={FOOT_LINK}>Shipping</Link>
            <Link to="/returns" className={FOOT_LINK}>Returns &amp; exchanges</Link>
            <Link to="/faqs" className={FOOT_LINK}>FAQs</Link>
            <Link to="/contact" className={FOOT_LINK}>Contact us</Link>
          </div>
          <div className={COLUMN}>
            <div className={COLUMN_TITLE}>SAY HELLO</div>
            <a href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer" className={FOOT_LINK}>Instagram · {INSTAGRAM_HANDLE}</a>
            <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer" className={FOOT_LINK}>WhatsApp · {WHATSAPP_PHONE}</a>
            <span className="py-[6px]">Lebanon</span>
          </div>
        </div>
        <div className="mt-[48px] flex flex-wrap justify-between gap-[12px] border-t border-muted pt-[22px] text-[12px] text-petal">
          <span>© {__BUILD_YEAR__} Seoul Aura</span>
          <span className="font-script text-[22px] leading-none">handle with love</span>
        </div>
      </div>
    </footer>
  );
}

/** Compact footer of the Shop and Product pages. */
export function FooterCompact() {
  return (
    <footer {...visualSection('footer')} className="bg-wine-deep text-cream [--focus-ring:var(--color-petal)]">
      <div className="mx-auto box-border flex max-w-[1240px] flex-wrap items-center justify-between gap-[20px] px-[32px] py-[40px]">
        <div className="font-display text-[28px] leading-none">seoul aura</div>
        <div className="flex flex-wrap gap-x-[24px] gap-y-[4px] text-[13px]">
          <a href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer" className="py-[10px] text-cream no-underline">Instagram · {INSTAGRAM_HANDLE}</a>
          <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer" className="py-[10px] text-cream no-underline">WhatsApp · {WHATSAPP_PHONE}</a>
        </div>
        <span className="font-script text-[22px] leading-none text-petal">handle with love</span>
      </div>
    </footer>
  );
}
