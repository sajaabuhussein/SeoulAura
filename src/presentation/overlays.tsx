import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';

/** Overlays opened from the header buttons; their panels live in `overlays/`. */
export type OverlayKind = 'search' | 'wishlist' | 'cart' | 'menu';

export interface OverlayApi {
  readonly active: OverlayKind | null;
  readonly open: (kind: OverlayKind) => void;
  readonly close: () => void;
}

const OverlayContext = createContext<OverlayApi | undefined>(undefined);

/**
 * Holds which overlay is open. The header buttons call `open`; the search overlay and the cart
 * and wishlist drawers read `active` and call `close`. `open` and `close` keep their identity so
 * effects can depend on them.
 */
export function OverlayProvider({ children }: { readonly children: ReactNode }) {
  const [active, setActive] = useState<OverlayKind | null>(null);
  const open = useCallback((kind: OverlayKind): void => {
    setActive(kind);
  }, []);
  const close = useCallback((): void => {
    setActive(null);
  }, []);
  const api = useMemo<OverlayApi>(() => ({ active, open, close }), [active, open, close]);
  return <OverlayContext.Provider value={api}>{children}</OverlayContext.Provider>;
}

export function useOverlay(): OverlayApi {
  const api = useContext(OverlayContext);
  if (api === undefined) {
    throw new Error('useOverlay must be used inside <OverlayProvider>');
  }
  return api;
}
