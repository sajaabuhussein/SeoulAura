import { logWarn } from '../log.ts';
import type { Loaded, StoredRepository } from '../../domain/repositories.ts';
import type { SafeStorage } from './safeStorage.ts';

/** A decoded value plus whether anything was dropped or rewritten on the way. */
export interface Decoded<T> {
  readonly value: T;
  readonly changed: boolean;
}

export interface Codec<L, S> {
  /** Current (v2) storage key. */
  readonly key: string;
  /** Live-site key that is migrated from on first read and never written or removed. */
  readonly legacyKey?: string;
  readonly empty: L;
  /** Decodes parsed JSON of the current key; `undefined` when the shape is invalid. */
  decode(data: unknown): Decoded<L> | undefined;
  /** Decodes parsed JSON of the legacy key; `undefined` when unusable. */
  decodeLegacy?(data: unknown): Decoded<L> | undefined;
  encode(value: S): unknown;
}

function parse(raw: string): unknown {
  try {
    return JSON.parse(raw) as unknown;
  } catch {
    return undefined;
  }
}

/**
 * Shared load/save/subscribe flow for the storage repositories. Reading validates every value;
 * an invalid current-key value is replaced by an empty one, or removed when there is no legacy key
 * to protect (that key only), and reported as `wasCorrupt`.
 * The legacy key is only ever read.
 */
export function createStoredRepository<L, S = L>(
  storage: SafeStorage,
  codec: Codec<L, S>,
): StoredRepository<L, S> {
  const reset = (reason: string): Loaded<L> => {
    logWarn('storage_corrupt', { key: codec.key, reason });
    if (codec.legacyKey === undefined) {
      storage.remove(codec.key);
    } else {
      // Keep the key present with an empty value: a missing key would migrate the old legacy value
      // again. Codecs with a legacy key store the same shape they load (S = L).
      storage.write(codec.key, JSON.stringify(codec.encode(codec.empty as unknown as S)));
    }
    return { value: codec.empty, wasCorrupt: true, migrated: false };
  };

  const loadLegacy = (): Loaded<L> => {
    const empty: Loaded<L> = { value: codec.empty, wasCorrupt: false, migrated: false };
    if (codec.legacyKey === undefined || codec.decodeLegacy === undefined) {
      return empty;
    }
    const legacy = storage.read(codec.legacyKey);
    if (legacy.kind === 'missing') {
      return empty;
    }
    const decoded = legacy.kind === 'value' ? codec.decodeLegacy(parse(legacy.raw)) : undefined;
    if (decoded === undefined) {
      logWarn('storage_legacy_unusable', { key: codec.legacyKey });
      return { ...empty, wasCorrupt: true };
    }
    return { value: decoded.value, wasCorrupt: false, migrated: true };
  };

  return {
    load() {
      const read = storage.read(codec.key);
      if (read.kind === 'missing') {
        return loadLegacy();
      }
      if (read.kind === 'oversized') {
        return reset('oversized');
      }
      const decoded = codec.decode(parse(read.raw));
      if (decoded === undefined) {
        return reset('invalid');
      }
      return { value: decoded.value, wasCorrupt: false, migrated: decoded.changed };
    },
    save(value) {
      return storage.write(codec.key, JSON.stringify(codec.encode(value)));
    },
    subscribe(listener) {
      return storage.subscribe(codec.key, listener);
    },
  };
}
