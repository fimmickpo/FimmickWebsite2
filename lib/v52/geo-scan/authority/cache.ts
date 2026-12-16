interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

const store = new Map<string, CacheEntry<unknown>>();
const MAX_ENTRIES = 10_000;

export const CACHE_TTL = {
  AUTHORITY: 7 * 24 * 60 * 60 * 1000,
  SIGNALS: 30 * 24 * 60 * 60 * 1000,
  DYNAMIC: 24 * 60 * 60 * 1000,
  CLUSTER_MAP: 30 * 24 * 60 * 60 * 1000,
};

export function cacheGet<T>(key: string): T | null {
  const entry = store.get(key) as CacheEntry<T> | undefined;
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    store.delete(key);
    return null;
  }
  return entry.value;
}

export function cacheSet<T>(key: string, value: T, ttlMs: number): void {
  if (store.size >= MAX_ENTRIES) {
    const first = store.keys().next().value;
    if (first) store.delete(first);
  }
  store.set(key, { value, expiresAt: Date.now() + ttlMs });
}

export function clearAuthorityCache(): void {
  store.clear();
}
