import { useEffect } from 'react';
import { useLocation } from 'react-router';

import { useOverlay } from '../overlays.tsx';
import { CartDrawer } from './CartDrawer.tsx';
import { MenuDrawer } from './MenuDrawer.tsx';
import { SearchOverlay } from './SearchOverlay.tsx';
import { WishlistDrawer } from './WishlistDrawer.tsx';

/** Renders whichever overlay is open and closes it when the route changes (links, back/forward). */
export function OverlayHost() {
  const { active, close } = useOverlay();
  const { pathname, search } = useLocation();

  useEffect(() => {
    close();
  }, [pathname, search, close]);

  switch (active) {
    case 'cart':
      return <CartDrawer />;
    case 'wishlist':
      return <WishlistDrawer />;
    case 'search':
      return <SearchOverlay />;
    case 'menu':
      return <MenuDrawer />;
    case null:
      return null;
  }
}
