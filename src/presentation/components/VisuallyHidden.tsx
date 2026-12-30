import type { ReactNode } from 'react';

/** Text for assistive technology only; takes no space in the layout. */
export function VisuallyHidden({ children, live }: { readonly children: ReactNode; readonly live?: boolean }) {
  return (
    <span className="sr-only" aria-live={live === true ? 'polite' : undefined}>
      {children}
    </span>
  );
}
