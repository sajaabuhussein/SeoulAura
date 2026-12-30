import { Link, useLocation } from 'react-router';

import { Drawer } from '../components/Drawer.tsx';
import { cx } from '../cx.ts';
import { NAV, isCurrentPage } from '../layout/nav.ts';
import { useOverlay } from '../overlays.tsx';
import { DrawerHeader } from './DrawerHeader.tsx';

/** Phone menu: the header links as a list. The button that opens it is hidden from 768px up. */
export function MenuDrawer() {
  const { close } = useOverlay();
  const { pathname } = useLocation();
  return (
    <Drawer open onClose={close} label="Menu">
      <DrawerHeader title="Menu" closeLabel="Close menu" onClose={close} />
      <nav aria-label="Menu" className="flex flex-col px-[24px] py-[12px]">
        {NAV.map((item) => {
          const isCurrent = isCurrentPage(item, pathname);
          return (
            // Closes on click too: a link to the current page or to a section changes no route.
            <Link
              key={item.label}
              to={item.to}
              onClick={close}
              aria-current={isCurrent ? 'page' : undefined}
              className={cx(
                'border-b border-petal py-[18px] text-[15px] font-semibold tracking-[1.5px]',
                isCurrent ? 'underline decoration-2 underline-offset-[6px]' : 'no-underline',
              )}
            >
              {item.label}
            </Link>
          );
        })}
      </nav>
    </Drawer>
  );
}
