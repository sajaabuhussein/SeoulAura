import { useCallback, useMemo, useSyncExternalStore } from 'react';

import { useServices } from '../services.tsx';

export interface WishlistApi {
  readonly ids: readonly string[];
  /** False when the wishlist could not be saved on this device. */
  readonly persisted: boolean;
  /** True when saved items were dropped because those products are no longer sold. */
  readonly unavailableItems: boolean;
  has(productId: string): boolean;
  /** Adds or removes; returns false when the wishlist is full and the id was not added. */
  toggle(productId: string): boolean;
}

/** Wishlist state shared by every component. */
export function useWishlist(): WishlistApi {
  const { wishlist, wishlistLimit } = useServices();
  const snapshot = useSyncExternalStore(wishlist.subscribe, wishlist.getSnapshot);
  const toggle = useCallback(
    (productId: string): boolean => {
      const current = wishlist.getSnapshot().value;
      if (current.includes(productId)) {
        wishlist.set(current.filter((id) => id !== productId));
        return true;
      }
      if (current.length >= wishlistLimit) {
        return false;
      }
      wishlist.set([...current, productId]);
      return true;
    },
    [wishlist, wishlistLimit],
  );
  return useMemo(
    () => ({ ids: snapshot.value, persisted: snapshot.persisted, unavailableItems: snapshot.unavailableItems, has: (productId) => snapshot.value.includes(productId), toggle }),
    [snapshot, toggle],
  );
}
