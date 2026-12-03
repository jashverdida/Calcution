/**
 * Local key-value storage behind a tiny interface, so the offline system does not care whether it
 * is AsyncStorage, SQLite or memory. Data is scoped per user so accounts never see each other's cache.
 * @module lib/offline/storage
 */
/** Minimal async key-value store. Values are strings. */
export interface KeyValueStore {
  get(key: string): Promise<string | null>;
  set(key: string, value: string): Promise<void>;
  remove(key: string): Promise<void>;
  /** All keys starting with `prefix`. */
  keys(prefix: string): Promise<string[]>;
}

/** An in-memory store, used by tests. */
export function createMemoryStore(): KeyValueStore {
  const map = new Map<string, string>();
  return {
    get: async (key) => map.get(key) ?? null,
    set: async (key, value) => void map.set(key, value),
    remove: async (key) => void map.delete(key),
    keys: async (prefix) => [...map.keys()].filter((k) => k.startsWith(prefix)),
  };
}

/** A store limited to one user, with JSON helpers. */
export interface UserStore {
  readonly userId: string;
  /** Reads and parses a value, or `null` if missing or unreadable. */
  getJson<T>(key: string): Promise<T | null>;
  /** Saves a value as JSON. */
  setJson(key: string, value: unknown): Promise<void>;
  remove(key: string): Promise<void>;
  /** Deletes everything stored for this user (cache and outbox). */
  clear(): Promise<void>;
}

const ROOT = 'fl';

/**
 * Scopes a store to one user: keys become `fl:<userId>:<key>`.
 *
 * @param store - Underlying store.
 * @param userId - Auth user id.
 */
export function createUserStore(store: KeyValueStore, userId: string): UserStore {
  const prefix = `${ROOT}:${userId}:`;
  return {
    userId,
    async getJson<T>(key: string): Promise<T | null> {
      const raw = await store.get(prefix + key);
      if (raw === null) return null;
      try {
        return JSON.parse(raw) as T;
      } catch {
        return null; // corrupted entry: behave as if nothing was cached
      }
    },
    setJson: (key, value) => store.set(prefix + key, JSON.stringify(value)),
    remove: (key) => store.remove(prefix + key),
    async clear() {
      for (const key of await store.keys(prefix)) await store.remove(key);
    },
  };
}
