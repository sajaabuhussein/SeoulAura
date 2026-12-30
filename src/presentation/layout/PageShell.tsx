import type { ReactNode } from 'react';

import { FooterCompact, FooterFull } from './Footers.tsx';

/** Page content in `<main>` followed by the footer the design gives that page. */
export function PageShell({ footer, children }: { readonly footer: 'full' | 'compact'; readonly children: ReactNode }) {
  return (
    <>
      <main id="main">{children}</main>
      {footer === 'full' ? <FooterFull /> : <FooterCompact />}
    </>
  );
}
