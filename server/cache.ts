import crypto from 'node:crypto';
import net from 'node:net';
import tls from 'node:tls';
import type { ClientRateLimitInfo, Options, Store } from 'express-rate-limit';

/**
 * Bounded TTL + LRU cache and optional Redis-backed async cache & rate-limit
 * store for server-side Gemini responses. Falls back cleanly to in-memory
 * storage when REDIS_URL + UPSTASH_REDIS_REST_TOKEN are unset or unreachable.
 */

export const DEFAULT_CACHE_MAX_ENTRIES = 200;
export const DEFAULT_CACHE_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const REDIS_COMMAND_TIMEOUT_MS = 1200;

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

export interface AsyncCache<T = unknown> {
  get(key: string): Promise<T | undefined> | T | undefined;
  set(key: string, value: T, ttlMs?: number): Promise<void> | void;
  has(key: string): Promise<boolean> | boolean;
  clear(): Promise<void> | void;
  size(): Promise<number> | number;
  close?(): Promise<void>;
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

export function hashCacheKey(rawKey: string): string {
  return crypto.createHash('sha256').update(rawKey).digest('hex');
}

export function shortKeyDigest(rawKey: string): string {
  return hashCacheKey(rawKey).slice(0, 12);
}

const serverInflightRequests = new Map<string, Promise<unknown>>();

/**
 * Coalesces identical concurrent uncached server requests onto a single Gemini
 * call so waiting callers receive the same response without duplicate API load.
 */
export function coalesceInFlight<T>(
  key: string,
  factory: () => Promise<T>
): Promise<T> {
  const existing = serverInflightRequests.get(key) as Promise<T> | undefined;
  if (existing) {
    console.info(`[Cache COALESCE] key=${shortKeyDigest(key)}`);
    return existing;
  }

  const promise = factory().finally(() => {
    if (serverInflightRequests.get(key) === promise) {
      serverInflightRequests.delete(key);
    }
  });
  serverInflightRequests.set(key, promise);
  return promise;
}

export class TtlLruCache<T = unknown> implements AsyncCache<T> {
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

  set(key: string, value: T, ttlMs?: number): void {
    const now = this.nowFn();
    const effectiveTtl =
      typeof ttlMs === 'number' && Number.isFinite(ttlMs) && ttlMs > 0
        ? ttlMs
        : this.ttlMs;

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
      expiresAt: now + effectiveTtl,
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

export interface RedisCommandExecutor {
  command(args: Array<string | number>): Promise<unknown>;
  close(): Promise<void>;
}

function encodeRespCommand(args: Array<string | number>): string {
  let out = `*${args.length}\r\n`;
  for (const arg of args) {
    const str = String(arg);
    const bytes = Buffer.byteLength(str, 'utf8');
    out += `$${bytes}\r\n${str}\r\n`;
  }
  return out;
}

interface ParsedRespValue {
  value: unknown;
  nextOffset: number;
}

function parseRespFromBuffer(buf: Buffer, offset = 0): ParsedRespValue | null {
  if (offset >= buf.length) {
    return null;
  }
  const crlf = buf.indexOf('\r\n', offset);
  if (crlf === -1) {
    return null;
  }

  const prefix = String.fromCharCode(buf[offset]);
  const line = buf.toString('utf8', offset + 1, crlf);

  if (prefix === '+' || prefix === ':') {
    return {
      value: prefix === ':' ? Number(line) : line,
      nextOffset: crlf + 2,
    };
  }

  if (prefix === '-') {
    throw new Error(line || 'Redis command failed');
  }

  if (prefix === '$') {
    const len = Number(line);
    if (len === -1) {
      return { value: null, nextOffset: crlf + 2 };
    }
    const end = crlf + 2 + len;
    if (buf.length < end + 2) {
      return null;
    }
    return {
      value: buf.toString('utf8', crlf + 2, end),
      nextOffset: end + 2,
    };
  }

  if (prefix === '*') {
    const count = Number(line);
    if (count === -1) {
      return { value: null, nextOffset: crlf + 2 };
    }
    const items: unknown[] = [];
    let cursor = crlf + 2;
    for (let i = 0; i < count; i++) {
      const next = parseRespFromBuffer(buf, cursor);
      if (!next) {
        return null;
      }
      items.push(next.value);
      cursor = next.nextOffset;
    }
    return { value: items, nextOffset: cursor };
  }

  throw new Error(`Unsupported RESP prefix: ${prefix}`);
}

class RespTcpRedisClient implements RedisCommandExecutor {
  private readonly parsedUrl: URL;
  private socket: net.Socket | tls.TLSSocket | null = null;
  private connectPromise: Promise<net.Socket | tls.TLSSocket> | null = null;
  private queue: Promise<unknown> = Promise.resolve();
  private closed = false;

  constructor(redisUrl: URL) {
    this.parsedUrl = redisUrl;
  }

  private async ensureConnected(): Promise<net.Socket | tls.TLSSocket> {
    if (this.closed) {
      throw new Error('Redis client closed');
    }
    if (this.socket && !this.socket.destroyed) {
      return this.socket;
    }
    if (this.connectPromise) {
      return this.connectPromise;
    }

    this.connectPromise = new Promise<net.Socket | tls.TLSSocket>(
      (resolve, reject) => {
        const useTls = this.parsedUrl.protocol === 'rediss:';
        const port = Number(this.parsedUrl.port) || 6379;
        const host = this.parsedUrl.hostname;

        const sock = useTls
          ? tls.connect({ host, port, servername: host })
          : net.createConnection({ host, port });

        sock.setTimeout(REDIS_COMMAND_TIMEOUT_MS);

        const cleanupStartup = () => {
          sock.removeListener('error', onError);
          sock.removeListener('timeout', onTimeout);
        };
        const onError = (err: Error) => {
          cleanupStartup();
          sock.destroy();
          this.socket = null;
          this.connectPromise = null;
          reject(err);
        };
        const onTimeout = () => {
          onError(new Error('Redis connection timed out'));
        };

        sock.once('error', onError);
        sock.once('timeout', onTimeout);

        const readyEvent = useTls ? 'secureConnect' : 'connect';
        sock.once(readyEvent, async () => {
          cleanupStartup();
          this.socket = sock;
          sock.once('close', () => {
            this.socket = null;
          });
          sock.on('error', () => {
            this.socket = null;
          });

          try {
            const password = decodeURIComponent(this.parsedUrl.password || '');
            const username = decodeURIComponent(this.parsedUrl.username || '');
            if (password) {
              await this.sendRaw(
                sock,
                username && username !== 'default'
                  ? ['AUTH', username, password]
                  : ['AUTH', password]
              );
            }
            const dbStr = this.parsedUrl.pathname.replace('/', '').trim();
            if (dbStr && /^\d+$/.test(dbStr) && dbStr !== '0') {
              await this.sendRaw(sock, ['SELECT', Number(dbStr)]);
            }
            this.connectPromise = null;
            resolve(sock);
          } catch (err) {
            sock.destroy();
            this.socket = null;
            this.connectPromise = null;
            reject(err);
          }
        });
      }
    );

    return this.connectPromise;
  }

  private sendRaw(
    sock: net.Socket | tls.TLSSocket,
    args: Array<string | number>
  ): Promise<unknown> {
    return new Promise((resolve, reject) => {
      let buffer = Buffer.alloc(0);
      let settled = false;

      const cleanup = () => {
        sock.removeListener('data', onData);
        sock.removeListener('error', onErr);
        sock.removeListener('timeout', onTimeout);
        sock.removeListener('close', onClose);
      };

      const finish = (err: Error | null, result?: unknown) => {
        if (settled) {
          return;
        }
        settled = true;
        cleanup();
        if (err) {
          reject(err);
        } else {
          resolve(result);
        }
      };

      const onData = (chunk: Buffer) => {
        buffer = Buffer.concat([buffer, chunk]);
        try {
          const parsed = parseRespFromBuffer(buffer, 0);
          if (parsed) {
            finish(null, parsed.value);
          }
        } catch (err) {
          finish(err instanceof Error ? err : new Error(String(err)));
        }
      };

      const onErr = (err: Error) => finish(err);
      const onTimeout = () => finish(new Error('Redis command timeout'));
      const onClose = () => finish(new Error('Redis connection closed'));

      sock.on('data', onData);
      sock.once('error', onErr);
      sock.once('timeout', onTimeout);
      sock.once('close', onClose);

      sock.write(encodeRespCommand(args), 'utf8');
    });
  }

  command(args: Array<string | number>): Promise<unknown> {
    const run = this.queue.then(async () => {
      const sock = await this.ensureConnected();
      return this.sendRaw(sock, args);
    });
    this.queue = run.catch(() => {});
    return run;
  }

  async close(): Promise<void> {
    this.closed = true;
    const sock = this.socket;
    this.socket = null;
    if (sock && !sock.destroyed) {
      sock.end();
      sock.destroy();
    }
  }
}

class UpstashRestRedisClient implements RedisCommandExecutor {
  private readonly endpoint: string;
  private readonly token: string;

  constructor(parsedUrl: URL) {
    const tokenFromUrl = decodeURIComponent(
      parsedUrl.password || parsedUrl.username || ''
    );
    this.token = tokenFromUrl || process.env.UPSTASH_REDIS_REST_TOKEN || '';
    const cleanUrl = new URL(parsedUrl.toString());
    cleanUrl.username = '';
    cleanUrl.password = '';
    this.endpoint = cleanUrl.toString().replace(/\/+$/, '');
  }

  async command(args: Array<string | number>): Promise<unknown> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    if (this.token) {
      headers.Authorization = `Bearer ${this.token}`;
    }

    const res = await fetch(this.endpoint, {
      method: 'POST',
      headers,
      body: JSON.stringify(args),
      signal: AbortSignal.timeout(REDIS_COMMAND_TIMEOUT_MS),
    });

    if (!res.ok) {
      throw new Error(`Upstash Redis HTTP ${res.status}`);
    }

    const data = (await res.json()) as { result?: unknown; error?: string };
    if (data.error) {
      throw new Error(data.error);
    }
    return data.result ?? null;
  }

  async close(): Promise<void> {
    // Stateless HTTP transport
  }
}

export function createRedisExecutor(
  redisUrl: string
): RedisCommandExecutor | null {
  const trimmed = redisUrl.trim();
  if (!trimmed) {
    return null;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      const hasTokenInUrl = Boolean(parsed.password || parsed.username);
      const hasEnvToken = Boolean(
        (process.env.UPSTASH_REDIS_REST_TOKEN || '').trim()
      );
      const isLocalTestHost =
        parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1';
      if (!hasTokenInUrl && !hasEnvToken && !isLocalTestHost) {
        return null;
      }
      return new UpstashRestRedisClient(parsed);
    }
    if (parsed.protocol === 'redis:' || parsed.protocol === 'rediss:') {
      return new RespTcpRedisClient(parsed);
    }
    return null;
  } catch {
    return null;
  }
}

export class RedisAsyncCache<T = unknown> implements AsyncCache<T> {
  private readonly fallback: TtlLruCache<T>;
  private readonly redis: RedisCommandExecutor;
  private readonly keyPrefix: string;
  private readonly ttlMs: number;

  constructor(options: {
    redis: RedisCommandExecutor;
    maxEntries?: number;
    ttlMs?: number;
    keyPrefix?: string;
    nowFn?: () => number;
  }) {
    this.redis = options.redis;
    this.ttlMs = Math.max(1, options.ttlMs ?? DEFAULT_CACHE_TTL_MS);
    this.keyPrefix = options.keyPrefix ?? 'sc:cache:';
    this.fallback = new TtlLruCache<T>({
      maxEntries: options.maxEntries,
      ttlMs: this.ttlMs,
      nowFn: options.nowFn,
    });
  }

  private fullKey(key: string): string {
    return `${this.keyPrefix}${hashCacheKey(key)}`;
  }

  async get(key: string): Promise<T | undefined> {
    try {
      const raw = await this.redis.command(['GET', this.fullKey(key)]);
      if (typeof raw === 'string' && raw.length > 0) {
        const parsed = JSON.parse(raw) as T;
        this.fallback.set(key, parsed);
        return parsed;
      }
      if (raw === null) {
        return undefined;
      }
    } catch {
      // Safe fallback to local LRU if Redis is unreachable
    }
    return this.fallback.get(key);
  }

  async set(key: string, value: T, ttlMs?: number): Promise<void> {
    const effectiveTtl =
      typeof ttlMs === 'number' && Number.isFinite(ttlMs) && ttlMs > 0
        ? Math.round(ttlMs)
        : this.ttlMs;
    this.fallback.set(key, value, effectiveTtl);

    try {
      await this.redis.command([
        'SET',
        this.fullKey(key),
        JSON.stringify(value),
        'PX',
        effectiveTtl,
      ]);
    } catch {
      // L1 fallback already holds value
    }
  }

  async has(key: string): Promise<boolean> {
    return (await this.get(key)) !== undefined;
  }

  async clear(): Promise<void> {
    this.fallback.clear();
  }

  size(): number {
    return this.fallback.size();
  }

  async close(): Promise<void> {
    await this.redis.close();
  }
}

export function getConfiguredRedisUrl(explicitUrl?: string): string {
  return (
    explicitUrl ??
    process.env.REDIS_URL ??
    process.env.UPSTASH_REDIS_REST_URL ??
    ''
  ).trim();
}

export async function readCachedResponse<T>(
  cache: AsyncCache<unknown>,
  feature: string,
  cacheKey: string
): Promise<T | undefined> {
  const value = (await cache.get(cacheKey)) as T | undefined;
  const backend = cache instanceof RedisAsyncCache ? 'redis' : 'memory';
  const digest = shortKeyDigest(cacheKey);
  if (value !== undefined) {
    console.info(
      `[Cache HIT] feature=${feature} key=${digest} backend=${backend}`
    );
  } else {
    console.info(
      `[Cache MISS] feature=${feature} key=${digest} backend=${backend}`
    );
  }
  return value;
}

export function createResponseCache(options?: {
  redisUrl?: string;
  maxEntries?: number;
  ttlMs?: number;
  keyPrefix?: string;
}): AsyncCache<unknown> {
  const redisUrl = getConfiguredRedisUrl(options?.redisUrl);
  const executor = redisUrl ? createRedisExecutor(redisUrl) : null;
  if (executor) {
    return new RedisAsyncCache<unknown>({
      redis: executor,
      maxEntries: options?.maxEntries,
      ttlMs: options?.ttlMs,
      keyPrefix: options?.keyPrefix,
    });
  }
  return new TtlLruCache<unknown>({
    maxEntries: options?.maxEntries,
    ttlMs: options?.ttlMs,
  });
}

export class RedisRateLimitStore implements Store {
  readonly localKeys = false;
  readonly prefix: string;
  private windowMs = 60_000;
  private readonly redis: RedisCommandExecutor;
  private readonly fallback = new Map<
    string,
    { totalHits: number; resetTimeMs: number }
  >();

  constructor(redis: RedisCommandExecutor, prefix = 'sc:rl:') {
    this.redis = redis;
    this.prefix = prefix;
  }

  init(options: Options): void {
    this.windowMs = Math.max(1000, options.windowMs || 60_000);
  }

  private fullKey(key: string): string {
    return `${this.prefix}${key}`;
  }

  private fallbackIncrement(key: string): ClientRateLimitInfo {
    const now = Date.now();
    const existing = this.fallback.get(key);
    if (!existing || now >= existing.resetTimeMs) {
      const next = { totalHits: 1, resetTimeMs: now + this.windowMs };
      this.fallback.set(key, next);
      return { totalHits: 1, resetTime: new Date(next.resetTimeMs) };
    }
    existing.totalHits += 1;
    return {
      totalHits: existing.totalHits,
      resetTime: new Date(existing.resetTimeMs),
    };
  }

  async get(key: string): Promise<ClientRateLimitInfo | undefined> {
    try {
      const full = this.fullKey(key);
      const countRaw = await this.redis.command(['GET', full]);
      if (countRaw === null || countRaw === undefined) {
        return undefined;
      }
      const pttlRaw = await this.redis.command(['PTTL', full]);
      const pttl = Number(pttlRaw);
      const resetMs =
        Number.isFinite(pttl) && pttl > 0
          ? Date.now() + pttl
          : Date.now() + this.windowMs;
      return {
        totalHits: Math.max(0, Number(countRaw) || 0),
        resetTime: new Date(resetMs),
      };
    } catch {
      const entry = this.fallback.get(key);
      if (!entry || Date.now() >= entry.resetTimeMs) {
        return undefined;
      }
      return {
        totalHits: entry.totalHits,
        resetTime: new Date(entry.resetTimeMs),
      };
    }
  }

  async increment(key: string): Promise<ClientRateLimitInfo> {
    try {
      const full = this.fullKey(key);
      const totalHits = Number(await this.redis.command(['INCR', full])) || 1;
      let pttl = Number(await this.redis.command(['PTTL', full]));
      if (!Number.isFinite(pttl) || pttl < 0) {
        await this.redis.command(['PEXPIRE', full, this.windowMs]);
        pttl = this.windowMs;
      }
      return {
        totalHits,
        resetTime: new Date(Date.now() + pttl),
      };
    } catch {
      return this.fallbackIncrement(key);
    }
  }

  async decrement(key: string): Promise<void> {
    try {
      const full = this.fullKey(key);
      const remaining = Number(await this.redis.command(['DECR', full]));
      if (Number.isFinite(remaining) && remaining <= 0) {
        await this.redis.command(['DEL', full]);
      }
    } catch {
      const entry = this.fallback.get(key);
      if (entry && entry.totalHits > 0) {
        entry.totalHits -= 1;
      }
    }
  }

  async resetKey(key: string): Promise<void> {
    this.fallback.delete(key);
    try {
      await this.redis.command(['DEL', this.fullKey(key)]);
    } catch {
      // Fallback already cleared
    }
  }

  async resetAll(): Promise<void> {
    this.fallback.clear();
  }

  async shutdown(): Promise<void> {
    await this.redis.close();
  }
}

export function createRateLimitStore(
  prefix: string,
  redisUrl?: string
): Store | undefined {
  const effectiveUrl = getConfiguredRedisUrl(redisUrl);
  const executor = effectiveUrl ? createRedisExecutor(effectiveUrl) : null;
  if (!executor) {
    return undefined;
  }
  return new RedisRateLimitStore(executor, `sc:rl:${prefix}:`);
}

export const serverResponseCache: AsyncCache<unknown> = createResponseCache();
