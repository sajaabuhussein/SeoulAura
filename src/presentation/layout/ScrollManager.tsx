import { useEffect, useRef } from 'react';
import { NavigationType, useLocation, useNavigationType } from 'react-router';

/** Id of the Shop pagination nav; the results column that contains it is the scroll target. */
export const RESULTS_PAGINATION_ID = 'shop-pagination';

/** Link state that asks {@link ScrollManager} to bring the results back into view after navigating. */
export const SCROLL_TO_RESULTS = { scrollTo: 'results' } as const;

/** `decodeURIComponent` throws on a lone `%` (`/#%`); fall back to the raw fragment instead. */
function fragmentId(hash: string): string {
  const raw = hash.slice(1);
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}

function prefersReducedMotion(): boolean {
  return typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Scroll behaviour for a client-side router: new pages open at the top, `#hash` links scroll to
 * their section, and back/forward (POP) is left to the browser so the old position returns.
 * Filter changes inside Shop (search params only) do not jump; a page change made through the
 * pagination links scrolls to the top of the results, smoothly unless reduced motion is requested.
 */
export function ScrollManager() {
  // `key` changes on every navigation, so the same pagination link clicked twice still scrolls.
  const location = useLocation();
  const { pathname, hash, key } = location;
  const state: unknown = location.state;
  const navigationType = useNavigationType();
  // Read through a ref so a change of navigation type alone (the first search-param change after a
  // direct load, reload or Back turns POP into REPLACE/PUSH) does not re-run the page-change effect.
  const typeRef = useRef(navigationType);
  useEffect(() => {
    typeRef.current = navigationType;
  });
  useEffect(() => {
    if (hash !== '') {
      document.getElementById(fragmentId(hash))?.scrollIntoView();
      return;
    }
    if (typeRef.current !== NavigationType.Pop) {
      window.scrollTo(0, 0);
    }
  }, [pathname, hash]);

  useEffect(() => {
    const wanted = (state as { scrollTo?: unknown } | null)?.scrollTo === SCROLL_TO_RESULTS.scrollTo;
    if (!wanted || navigationType === NavigationType.Pop) {
      return;
    }
    document
      .getElementById(RESULTS_PAGINATION_ID)
      ?.parentElement?.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' });
  }, [key, state, navigationType]);
  return null;
}
