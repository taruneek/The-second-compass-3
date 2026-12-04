/**
 * Bounded in-memory TTL + LRU cache for server-side Gemini responses.
 */

export const DEFAULT_CACHE_MAX_ENTRIES = 200;
export const DEFAULT_CACHE_TTL_MS = 15 * 60 * 1000;

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

function normalizeCacheString(value: string): string {
  return value.replace(/\s+/g, ' ').trim().toLowerCase();
}

export function canonicalizePayload(value: unknown): string {
  if (typeof value === 'string') {
    return JSON.stringify(normalizeCacheString(value));
  }
  if (value === null || typeof value !== 'object') {
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return `[${value.map((item) => canonicalizePayload(item)).join(',')}]`;
  }
  const obj = value as Record<string, unknown>;
  const keys = Object.keys(obj).sort();
  const parts = keys.map(
    (key) => `${JSON.stringify(key)}:${canonicalizePayload(obj[key])}`
  );
  return `{${parts.join(',')}}`;
}

export class TtlLruCache<T = unknown> {
  private readonly store = new Map<string, CacheEntry<T>>();
  private readonly maxEntries: number;
  private readonly ttlMs: number;
  private readonly nowFn: () => number;

  constructor(options?: {
    maxEntries?: number;
    ttlMs?: number;
    nowFn?: () => number;
  }) {
    this.maxEntries = Math.max(
      1,
      options?.maxEntries ?? DEFAULT_CACHE_MAX_ENTRIES
    );
    this.ttlMs = Math.max(1, options?.ttlMs ?? DEFAULT_CACHE_TTL_MS);
    this.nowFn = options?.nowFn ?? (() => Date.now());
  }

  get(key: string): T | undefined {
    const entry = this.store.get(key);
    if (!entry) {
      return undefined;
    }

    if (this.nowFn() > entry.expiresAt) {
      this.store.delete(key);
      return undefined;
    }

    // Refresh LRU recency
    this.store.delete(key);
    this.store.set(key, entry);
    return entry.value;
  }

  set(key: string, value: T): void {
    const now = this.nowFn();
    if (this.store.has(key)) {
      this.store.delete(key);
    } else if (this.store.size >= this.maxEntries) {
      // Evict oldest entry (first key in insertion order)
      const oldestKey = this.store.keys().next().value;
      if (oldestKey !== undefined) {
        this.store.delete(oldestKey);
      }
    }

    this.store.set(key, {
      value,
      expiresAt: now + this.ttlMs,
    });
  }

  has(key: string): boolean {
    return this.get(key) !== undefined;
  }

  clear(): void {
    this.store.clear();
  }

  size(): number {
    return this.store.size;
  }
}

export const serverResponseCache = new TtlLruCache<unknown>({
  maxEntries: DEFAULT_CACHE_MAX_ENTRIES,
  ttlMs: DEFAULT_CACHE_TTL_MS,
});
