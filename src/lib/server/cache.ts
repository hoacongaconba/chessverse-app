interface CacheEntry<T> {
  value: T;
  freshUntil: number;
  staleUntil: number;
}

export class SwrSingleflightCache {
  private store = new Map<string, CacheEntry<unknown>>();
  private inflight = new Map<string, Promise<unknown>>();
  private maxEntries: number;

  constructor(maxEntries = 500) {
    this.maxEntries = Math.max(1, maxEntries);
  }

  size(): number {
    return this.store.size;
  }

  private setEntry<T>(key: string, value: T, ttlMs: number, staleMs: number): void {
    const now = Date.now();
    if (this.store.has(key)) {
      this.store.delete(key);
    }
    this.store.set(key, {
      value,
      freshUntil: now + ttlMs,
      staleUntil: now + ttlMs + staleMs,
    });
    while (this.store.size > this.maxEntries) {
      const oldestKey = this.store.keys().next().value;
      if (oldestKey === undefined) break;
      this.store.delete(oldestKey);
    }
  }

  async getOrFetch<T>(
    key: string,
    ttlMs: number,
    staleMs: number,
    fetcher: () => Promise<T>,
  ): Promise<T> {
    const now = Date.now();
    const existing = this.store.get(key) as CacheEntry<T> | undefined;

    if (existing && now < existing.freshUntil) {
      return existing.value;
    }

    if (existing && now < existing.staleUntil) {
      if (!this.inflight.has(key)) {
        const bg = fetcher()
          .then((fresh) => {
            this.setEntry(key, fresh, ttlMs, staleMs);
            return fresh;
          })
          .catch(() => existing.value)
          .finally(() => {
            this.inflight.delete(key);
          });
        this.inflight.set(key, bg);
      }
      return existing.value;
    }

    const pending = this.inflight.get(key) as Promise<T> | undefined;
    if (pending) return pending;

    const promise = fetcher()
      .then((fresh) => {
        this.setEntry(key, fresh, ttlMs, staleMs);
        return fresh;
      })
      .finally(() => {
        this.inflight.delete(key);
      });

    this.inflight.set(key, promise);
    return promise;
  }
}

const globalForCache = globalThis as unknown as {
  __chessverseSwrCache?: SwrSingleflightCache;
};

export const serverCache =
  globalForCache.__chessverseSwrCache ?? new SwrSingleflightCache(500);

if (process.env.NODE_ENV !== 'production') {
  globalForCache.__chessverseSwrCache = serverCache;
}
