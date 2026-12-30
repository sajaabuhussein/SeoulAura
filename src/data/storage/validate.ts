import { isProductId } from '../../domain/catalog/types.ts';
import { clampQty, MAX_LINES, type CartLine } from '../../domain/cart/cart.ts';

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Most wishlist entries kept. */
export const MAX_WISHLIST = 50;

/**
 * Number of entries that name a well-formed product id the catalog no longer has (removed
 * products). Malformed entries are not counted: they are junk, not "unavailable items".
 */
export function countUnavailable(
  entries: readonly unknown[],
  knownIds: ReadonlySet<string>,
  idOf: (entry: unknown) => unknown,
): number {
  return entries.filter((entry) => {
    const id = idOf(entry);
    return isProductId(id) && !knownIds.has(id);
  }).length;
}

/** Id of a stored entry that is a known product, or `undefined`. */
function knownId(value: unknown, knownIds: ReadonlySet<string>): string | undefined {
  return isProductId(value) && knownIds.has(value) ? value : undefined;
}

/**
 * Cleans untrusted cart entries. Only `id` and a numeric quantity are read, so a tampered
 * price, name or image in storage can never reach the screen. Unknown ids and non-numeric
 * quantities are dropped, quantities are clamped to 1..10, duplicates merged, and at most 50
 * lines are kept.
 */
export function sanitizeCartLines(
  entries: readonly unknown[],
  qtyKey: 'qty' | 'quantity',
  knownIds: ReadonlySet<string>,
): { lines: CartLine[]; changed: boolean } {
  const byId = new Map<string, number>();
  let changed = false;
  for (const entry of entries) {
    const id = isRecord(entry) ? knownId(entry.id, knownIds) : undefined;
    const qty = isRecord(entry) ? entry[qtyKey] : undefined;
    const current = id === undefined ? undefined : byId.get(id);
    if (id === undefined || typeof qty !== 'number' || !Number.isFinite(qty)) {
      changed = true;
    } else if (current !== undefined) {
      changed = true;
      byId.set(id, clampQty(current + clampQty(qty)));
    } else if (byId.size >= MAX_LINES) {
      changed = true;
    } else {
      byId.set(id, clampQty(qty));
    }
  }
  return { lines: [...byId].map(([productId, qty]) => ({ productId, qty })), changed };
}

/** Cleans untrusted wishlist entries (strings or objects with an `id`): known, unique, capped. */
export function sanitizeWishlistIds(
  entries: readonly unknown[],
  knownIds: ReadonlySet<string>,
): { ids: string[]; changed: boolean } {
  const ids = new Set<string>();
  let changed = false;
  for (const entry of entries) {
    const id = knownId(isRecord(entry) ? entry.id : entry, knownIds);
    if (id === undefined || ids.has(id) || ids.size >= MAX_WISHLIST) {
      changed = true;
    } else {
      ids.add(id);
    }
  }
  return { ids: [...ids], changed };
}
