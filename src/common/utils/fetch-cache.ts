import { CacheMap } from "./cache-map.js";

interface FetchCacheOptions {
  /** Max entries; least recently used evicted first. */
  maxSize?: number;
  /** Entry lifetime in ms. */
  ttl?: number;
}

interface MultiparamFetchCacheOptions<Args extends readonly unknown[]> extends FetchCacheOptions {
  /** Cache key of a call; defaults to `JSON.stringify(args)` */
  key?: (...args: Args) => string;
}

/**
 * Read-through cache core: concurrent misses for one key share a single in-flight promise;
 * rejections are not cached.
 */
abstract class BaseFetchCache<K, V> {
  readonly #cache: CacheMap<K, V>;
  readonly #inflight = new Map<K, Promise<V>>();

  constructor(options: FetchCacheOptions) {
    this.#cache = new CacheMap<K, V>(options);
  }

  /** Cached value of `key`, or the result of `fetch`, which is then cached. */
  protected async load(key: K, fetch: () => Promise<V>): Promise<V> {
    const cached = this.#cache.get(key);
    if (cached !== undefined) {
      return Promise.resolve(cached);
    }

    const pending = this.#inflight.get(key);
    if (pending) {
      return pending;
    }

    const promise = fetch()
      .then((value) => {
        this.#cache.set(key, value);
        return value;
      })
      .finally(() => this.#inflight.delete(key));

    this.#inflight.set(key, promise);
    return promise;
  }

  protected cached(key: K) {
    return this.#cache.get(key);
  }

  protected store(key: K, value: V, ttl?: number) {
    this.#cache.set(key, value, ttl);
  }

  protected drop(key: K) {
    return this.#cache.delete(key);
  }

  clear() {
    this.#cache.clear();
  }
}

/** Read-through cache: `get` returns the cached value or runs `fetcher`. */
export class FetchCache<K, V> extends BaseFetchCache<K, V> {
  constructor(
    private readonly fetcher: (key: K) => Promise<V>,
    options: FetchCacheOptions = {},
  ) {
    super(options);
  }

  async get(key: K): Promise<V> {
    return this.load(key, async () => this.fetcher(key));
  }

  peek(key: K) {
    return this.cached(key);
  }

  set(key: K, value: V, ttl?: number) {
    this.store(key, value, ttl);
    return this;
  }

  /** Drop cached value; next `get` refetches. In-flight fetch unaffected. */
  invalidate(key: K) {
    return this.drop(key);
  }
}

/**
 * Read-through cache for a fetcher with several parameters; calls with equal
 * arguments (by `key`) share one cached value.
 */
export class MultiparamFetchCache<Args extends readonly unknown[], V> extends BaseFetchCache<
  string,
  V
> {
  readonly #key: (...args: Args) => string;

  constructor(
    private readonly fetcher: (...args: Args) => Promise<V>,
    { key = (...args) => JSON.stringify(args), ...options }: MultiparamFetchCacheOptions<Args> = {},
  ) {
    super(options);
    this.#key = key;
  }

  async get(...args: Args): Promise<V> {
    return this.load(this.#key(...args), async () => this.fetcher(...args));
  }

  peek(...args: Args) {
    return this.cached(this.#key(...args));
  }

  set(args: Args, value: V, ttl?: number) {
    this.store(this.#key(...args), value, ttl);
    return this;
  }

  /** Drop cached value; next `get` refetches. In-flight fetch unaffected. */
  invalidate(...args: Args) {
    return this.drop(this.#key(...args));
  }
}
