import { Link, useLocation } from 'react-router';

import { cx } from '../cx.ts';
import { BagIcon, HeartIcon, MenuIcon, SearchIcon } from '../components/icons.tsx';
import { useOverlay } from '../overlays.tsx';
import { useCart } from '../stores/useCart.ts';
import { visualSection } from '../visual/tag.ts';
import { NAV, isCurrentPage } from './nav.ts';

const ICON_BUTTON = 'h-[44px] w-[44px] max-[22.5rem]:w-[40px] cursor-pointer items-center justify-center border-0 bg-transparent text-wine';

/** Badge text: hidden at zero, capped at 99+. */
export function cartBadge(count: number): string | null {
  if (count <= 0) {
    return null;
  }
  return count > 99 ? '99+' : String(count);
}

/** Announcement-free site header: logo, main navigation and the search / wishlist / cart buttons. */
export function Header() {
  const { pathname } = useLocation();
  const { count } = useCart();
  const overlay = useOverlay();
  const badge = cartBadge(count);
  return (
    <header {...visualSection('header')} className="border-b border-petal bg-cream">
      <nav aria-label="Main" className="mx-auto box-border flex max-w-[1240px] flex-wrap items-center justify-between gap-x-[32px] gap-y-[16px] px-[32px] py-[18px] max-md:gap-x-[8px] max-md:px-[16px] max-md:py-[12px]">
        <Link to="/" className="flex flex-col items-center leading-none text-wine no-underline">
          <span className="font-display text-[32px] max-md:text-[26px] max-[22.5rem]:text-[24px]">seoul aura</span>
          <span className="mt-[5px] pl-[5px] text-[8px] font-semibold tracking-[5px]">SKINCARE</span>
        </Link>
        <div className="flex flex-wrap max-md:hidden gap-x-[30px] gap-y-[8px] text-[13px] font-semibold tracking-[1.5px]">
          {NAV.map((item) => {
            const isCurrent = isCurrentPage(item, pathname);
            return (
              <Link
                key={item.label}
                to={item.to}
                aria-current={isCurrent ? 'page' : undefined}
                className={cx('py-[12px]', isCurrent ? 'underline decoration-2 underline-offset-[6px]' : 'no-underline')}
              >
                {item.label}
              </Link>
            );
          })}
        </div>
        <div className="flex gap-[4px] max-md:gap-0">
          <button
            type="button"
            aria-label="Search"
            className={cx('flex', ICON_BUTTON)}
            onClick={() => {
              overlay.open('search');
            }}
          >
            <SearchIcon />
          </button>
          <button
            type="button"
            aria-label="Wishlist"
            className={cx('flex', ICON_BUTTON)}
            onClick={() => {
              overlay.open('wishlist');
            }}
          >
            <HeartIcon />
          </button>
          <button
            type="button"
            aria-label={`Cart, ${String(count)} ${count === 1 ? 'item' : 'items'}`}
            className={cx('relative flex', ICON_BUTTON)}
            onClick={() => {
              overlay.open('cart');
            }}
          >
            <BagIcon />
            {badge !== null && (
              <span className="absolute right-[2px] top-[4px] flex h-[18px] min-w-[18px] items-center justify-center rounded-[9px] bg-wine text-[10px] font-bold text-cream">
                {badge}
              </span>
            )}
          </button>
          <button
            type="button"
            aria-label="Menu"
            aria-haspopup="dialog"
            className={cx('hidden max-md:flex', ICON_BUTTON)}
            onClick={() => {
              overlay.open('menu');
            }}
          >
            <MenuIcon />
          </button>
        </div>
      </nav>
    </header>
  );
}
