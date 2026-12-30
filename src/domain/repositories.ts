import type { CartLine } from './cart/cart.ts';
import type { Brand, Product, Review } from './catalog/types.ts';
import type { QuizContent, SavedQuiz } from './quiz/content.ts';
import type { Result } from './result.ts';

/** Catalog reads fail only for an unknown product or when the bundled data is invalid. */
export type CatalogError =
  | { readonly code: 'not_found'; readonly id: string }
  | { readonly code: 'invalid_data'; readonly reason: string };

/**
 * Read access to the product catalog. Async so a future backend can replace the bundled JSON.
 * Ratings are absent from products and `reviews()` is empty while the matching claim in
 * `src/data/catalog/claims.ts` is unconfirmed.
 */
export interface CatalogRepository {
  /** All products in catalog order. */
  list(): Promise<Result<readonly Product[], CatalogError>>;
  /** One product; `not_found` for any id that is not in the catalog. */
  byId(id: string): Promise<Result<Product, CatalogError>>;
  brands(): Promise<Result<readonly Brand[], CatalogError>>;
  /** Home reviews; an empty list when reviews are hidden. */
  reviews(): Promise<Result<readonly Review[], CatalogError>>;
  quizContent(): Promise<Result<QuizContent, CatalogError>>;
}

/** What a stored value looked like when it was read. */
export interface Loaded<T> {
  readonly value: T;
  /** True when the stored data was unreadable, so that key was reset (not shown as an error). */
  readonly wasCorrupt: boolean;
  /** True when legacy items were migrated or some entries were dropped as unavailable. */
  readonly migrated: boolean;
  /** Present (true) only when saved ids were dropped because those products left the catalog. */
  readonly unavailableItems?: boolean;
}

/** Storage failures. The app keeps working from an in-memory copy; the UI may show a note. */
export interface StorageError { readonly code: 'storage_unavailable' }

/**
 * The three storage repositories are synchronous on purpose: they back
 * `useSyncExternalStore` stores, which need a synchronous snapshot. `subscribe` reports changes
 * made in another tab (the browser `storage` event) and returns an unsubscribe function.
 *
 * `L` is what `load` returns, `S` what `save` accepts.
 */
export interface StoredRepository<L, S = L> {
  /** Validated read. Corrupt, oversized or old-format data is reset to empty, never thrown. */
  load(): Loaded<L>;
  /** `storage_unavailable` when the write failed (quota, private mode); the value is still kept in memory. */
  save(value: S): Result<void, StorageError>;
  subscribe(listener: () => void): () => void;
}

/** Cart lines (`{productId, qty}` only); legacy carts are migrated and re-priced from the catalog. */
export type CartRepository = StoredRepository<readonly CartLine[]>;

/** Wishlist product ids; legacy wishlists are migrated. */
export type WishlistRepository = StoredRepository<readonly string[]>;

/** The saved quiz answers (pregnancy excluded); `null` when nothing valid is stored. */
export interface QuizRepository extends StoredRepository<SavedQuiz | null, SavedQuiz> {
  clear(): Result<void, StorageError>;
}
