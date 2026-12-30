import type { StorageError, StoredRepository } from '../../domain/repositories.ts';
import type { Result } from '../../domain/result.ts';

/** What the UI reads: the value plus whether the last write reached real storage. */
export interface StoreSnapshot<T> {
  readonly value: T;
  /** False after a failed write (private mode, quota): the value lives in memory only. */
  readonly persisted: boolean;
  /** True when saved items were dropped because those products are no longer sold (until reload). */
  readonly unavailableItems: boolean;
}

/** Shape expected by `useSyncExternalStore`, plus `set`. */
export interface PersistentStore<T> {
  readonly getSnapshot: () => StoreSnapshot<T>;
  readonly subscribe: (listener: () => void) => () => void;
  readonly set: (next: T) => Result<void, StorageError>;
}

/**
 * Wraps a synchronous storage repository as an observable store. The snapshot object only
 * changes on `set` or when another tab writes, so React sees a stable value between changes.
 * The cross-tab subscription is held only while someone is listening.
 */
export function createPersistentStore<T>(repository: StoredRepository<T, T>): PersistentStore<T> {
  const first = repository.load();
  let snapshot: StoreSnapshot<T> = {
    value: first.value,
    persisted: true,
    unavailableItems: first.unavailableItems === true,
  };
  const listeners = new Set<() => void>();
  let stopCrossTab: (() => void) | undefined;

  const notify = (): void => {
    for (const listener of listeners) {
      listener();
    }
  };

  return {
    getSnapshot: () => snapshot,
    subscribe(listener) {
      listeners.add(listener);
      stopCrossTab ??= repository.subscribe(() => {
        const reloaded = repository.load();
        snapshot = {
          value: reloaded.value,
          persisted: true,
          unavailableItems: reloaded.unavailableItems === true || snapshot.unavailableItems,
        };
        notify();
      });
      return () => {
        listeners.delete(listener);
        if (listeners.size === 0) {
          stopCrossTab?.();
          stopCrossTab = undefined;
        }
      };
    },
    set(next) {
      const result = repository.save(next);
      snapshot = { value: next, persisted: result.ok, unavailableItems: snapshot.unavailableItems };
      notify();
      return result;
    },
  };
}
