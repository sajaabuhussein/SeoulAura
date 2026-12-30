import { err, ok, type Result } from '../../domain/result.ts';
import type { StorageError } from '../../domain/repositories.ts';
import { logWarn } from '../log.ts';

/** Largest stored value read back; anything bigger is treated as corrupt (tamper or bug). */
export const MAX_STORED_BYTES = 50 * 1024;

export type StorageRead =
  | { readonly kind: 'missing' }
  | { readonly kind: 'value'; readonly raw: string }
  | { readonly kind: 'oversized' };

/** The subset of the DOM `Window` used to hear changes from other tabs. */
export interface StorageEvents {
  addEventListener(type: 'storage', listener: (event: StorageEvent) => void): void;
  removeEventListener(type: 'storage', listener: (event: StorageEvent) => void): void;
}

/**
 * `localStorage` that never throws. When the browser blocks storage (Safari private mode,
 * disabled cookies) or a write fails (quota), values live in an in-memory map for the rest of
 * the session and `write` reports `storage_unavailable` so the UI can say so.
 */
export interface SafeStorage {
  read(key: string): StorageRead;
  write(key: string, value: string): Result<void, StorageError>;
  remove(key: string): void;
  /** Calls `listener` when another tab changes `key` (or clears storage). Returns unsubscribe. */
  subscribe(key: string, listener: () => void): () => void;
}

/** Reads `window.localStorage`, which itself throws when storage is disabled. */
function browserStorage(): Storage | undefined {
  try {
    return globalThis.localStorage;
  } catch {
    return undefined;
  }
}

/** Injection points for tests; `null` means "none available", omitted means the browser's. */
/** The `window`, absent outside a browser. */
function browserEvents(): StorageEvents | undefined {
  return typeof window === 'undefined' ? undefined : window;
}

export interface SafeStorageOptions {
  readonly backend?: Storage | null;
  readonly events?: StorageEvents | null;
}

export function createSafeStorage(options: SafeStorageOptions = {}): SafeStorage {
  const backend = options.backend === undefined ? browserStorage() : (options.backend ?? undefined);
  const events = options.events === undefined ? browserEvents() : (options.events ?? undefined);
  /** Latest values that could not be persisted; they win over what the backend holds. */
  const memory = new Map<string, string>();

  return {
    read(key) {
      let raw = memory.get(key) ?? null;
      if (raw === null && backend !== undefined) {
        try {
          raw = backend.getItem(key);
        } catch {
          logWarn('storage_read_failed');
        }
      }
      if (raw === null) {
        return { kind: 'missing' };
      }
      return new Blob([raw]).size > MAX_STORED_BYTES ? { kind: 'oversized' } : { kind: 'value', raw };
    },
    write(key, value) {
      if (backend === undefined) {
        memory.set(key, value);
        return err({ code: 'storage_unavailable' });
      }
      try {
        backend.setItem(key, value);
        memory.delete(key);
        return ok(undefined);
      } catch {
        logWarn('storage_write_failed');
        memory.set(key, value);
        return err({ code: 'storage_unavailable' });
      }
    },
    remove(key) {
      memory.delete(key);
      try {
        backend?.removeItem(key);
      } catch {
        logWarn('storage_remove_failed');
      }
    },
    subscribe(key, listener) {
      const handler = (event: StorageEvent): void => {
        if (event.key === key || event.key === null) {
          listener();
        }
      };
      events?.addEventListener('storage', handler);
      return () => {
        events?.removeEventListener('storage', handler);
      };
    },
  };
}
