import { Suspense } from 'react';
import { Outlet } from 'react-router';

import { OverlayHost } from '../overlays/OverlayHost.tsx';
import { AnnouncementBar } from './AnnouncementBar.tsx';
import { Header } from './Header.tsx';
import { ScrollManager } from './ScrollManager.tsx';

/** Loading state while a lazy page chunk downloads. */
function PageLoading() {
  return (
    <main id="main" className="flex min-h-[60vh] items-center justify-center" aria-busy="true">
      <p role="status" className="m-0 font-script text-[32px]">loading…</p>
    </main>
  );
}

/** Frame shared by every page: skip link, announcement bar, header and the routed page. */
export function Layout() {
  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-cream font-body text-wine">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-[8px] focus:top-[8px] focus:z-50 focus:bg-cream focus:p-[12px]">
        Skip to content
      </a>
      <ScrollManager />
      <AnnouncementBar />
      <Header />
      <OverlayHost />
      <Suspense fallback={<PageLoading />}>
        <Outlet />
      </Suspense>
    </div>
  );
}
