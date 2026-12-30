import { useCallback, useMemo, useSyncExternalStore } from 'react';

import { addToCart, cartCount, removeFromCart, setQty, type CartError, type CartLine } from '../../domain/cart/cart.ts';
import { ok, type Result } from '../../domain/result.ts';
import { useServices } from '../services.tsx';

export interface CartApi {
  readonly lines: readonly CartLine[];
  /** Total items, for the header badge. */
  readonly count: number;
  /** False when the cart could not be saved on this device. */
  readonly persisted: boolean;
  /** True when saved items were dropped because those products are no longer sold. */
  readonly unavailableItems: boolean;
  add(productId: string, qty: number): Result<void, CartError>;
  /** Sets a line's quantity (clamped to 1..10). */
  setQty(productId: string, qty: number): void;
  remove(productId: string): void;
}

/** Cart state shared by every component; reads and writes go through the storage repository. */
export function useCart(): CartApi {
  const { cart } = useServices();
  const snapshot = useSyncExternalStore(cart.subscribe, cart.getSnapshot);
  const add = useCallback(
    (productId: string, qty: number): Result<void, CartError> => {
      const next = addToCart(cart.getSnapshot().value, productId, qty);
      if (!next.ok) {
        return next;
      }
      cart.set(next.value);
      return ok(undefined);
    },
    [cart],
  );
  const changeQty = useCallback(
    (productId: string, qty: number): void => {
      cart.set(setQty(cart.getSnapshot().value, productId, qty));
    },
    [cart],
  );
  const remove = useCallback(
    (productId: string): void => {
      cart.set(removeFromCart(cart.getSnapshot().value, productId));
    },
    [cart],
  );
  return useMemo(
    () => ({
      lines: snapshot.value,
      count: cartCount(snapshot.value),
      persisted: snapshot.persisted,
      unavailableItems: snapshot.unavailableItems,
      add,
      setQty: changeQty,
      remove,
    }),
    [snapshot, add, changeQty, remove],
  );
}
