import type { CartLine } from '../../domain/cart/cart.ts';
import type { CartRepository } from '../../domain/repositories.ts';
import type { SafeStorage } from './safeStorage.ts';
import { createStoredRepository, type Codec, type Decoded } from './storedRepository.ts';
import { countUnavailable, isRecord, sanitizeCartLines } from './validate.ts';

export const CART_KEY = 'seoul_aura_cart_v2';
/** Live-site key holding full product objects; read once for migration, never modified. */
export const LEGACY_CART_KEY = 'seoul_aura_cart';
const STORAGE_VERSION = 2;

/**
 * Cart storage as `{v:2, items:[{id, qty}]}`. Only ids and quantities are stored; unknown ids
 * (products no longer in the catalog) are dropped on read.
 */
export function createCartRepository(
  storage: SafeStorage,
  knownProductIds: ReadonlySet<string>,
): CartRepository {
  const seen: boolean[] = [];
  const finish = (entries: readonly unknown[], qtyKey: 'qty' | 'quantity'): Decoded<readonly CartLine[]> => {
    seen.push(countUnavailable(entries, knownProductIds, (entry) => (isRecord(entry) ? entry.id : undefined)) > 0);
    const { lines, changed } = sanitizeCartLines(entries, qtyKey, knownProductIds);
    return { value: lines, changed };
  };
  const codec: Codec<readonly CartLine[], readonly CartLine[]> = {
    key: CART_KEY,
    legacyKey: LEGACY_CART_KEY,
    empty: [],
    decode: (data) =>
      isRecord(data) && data.v === STORAGE_VERSION && Array.isArray(data.items)
        ? finish(data.items as unknown[], 'qty')
        : undefined,
    decodeLegacy: (data) => (Array.isArray(data) ? finish(data as unknown[], 'quantity') : undefined),
    encode: (lines) => ({
      v: STORAGE_VERSION,
      items: lines.map((line) => ({ id: line.productId, qty: line.qty })),
    }),
  };
  const base = createStoredRepository(storage, codec);
  return {
    ...base,
    load() {
      seen.length = 0;
      const loaded = base.load();
      return seen.some(Boolean) ? { ...loaded, unavailableItems: true } : loaded;
    },
  };
}
