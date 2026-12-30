import type { WishlistRepository } from '../../domain/repositories.ts';
import type { SafeStorage } from './safeStorage.ts';
import { createStoredRepository, type Codec, type Decoded } from './storedRepository.ts';
import { countUnavailable, isRecord, sanitizeWishlistIds } from './validate.ts';

export const WISHLIST_KEY = 'seoul_aura_wishlist_v2';
/** Live-site key holding full product objects; read once for migration, never modified. */
export const LEGACY_WISHLIST_KEY = 'seoul_aura_wishlist';
const STORAGE_VERSION = 2;

/** Wishlist storage as `{v:2, ids:[...]}`; legacy product objects are reduced to their ids. */
export function createWishlistRepository(
  storage: SafeStorage,
  knownProductIds: ReadonlySet<string>,
): WishlistRepository {
  const seen: boolean[] = [];
  const finish = (entries: readonly unknown[]): Decoded<readonly string[]> => {
    seen.push(countUnavailable(entries, knownProductIds, (entry) => (isRecord(entry) ? entry.id : entry)) > 0);
    const { ids, changed } = sanitizeWishlistIds(entries, knownProductIds);
    return { value: ids, changed };
  };
  const codec: Codec<readonly string[], readonly string[]> = {
    key: WISHLIST_KEY,
    legacyKey: LEGACY_WISHLIST_KEY,
    empty: [],
    decode: (data) =>
      isRecord(data) && data.v === STORAGE_VERSION && Array.isArray(data.ids)
        ? finish(data.ids as unknown[])
        : undefined,
    decodeLegacy: (data) => (Array.isArray(data) ? finish(data as unknown[]) : undefined),
    encode: (ids) => ({ v: STORAGE_VERSION, ids }),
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
