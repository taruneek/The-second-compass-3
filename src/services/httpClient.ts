import type { GeminiCallAttemptLog } from '../types/career';
import { FRIENDLY_BUSY_ERROR, isAbortError } from '../utils/errors';
import { safeParseJson } from '../utils/sanitize';
import { recordGeminiAttemptLogs } from './debugLog';

export const CSRF_REQUEST_HEADERS: Record<string, string> = {
  'Content-Type': 'application/json',
  'X-Requested-With': 'SecondCompass',
};

const MAX_CONCURRENT_API_CALLS = 4;
let activeClientCalls = 0;
const clientWaitQueue: Array<() => void> = [];
const inflightDedup = new Map<string, Promise<unknown>>();

export async function runWithClientConcurrencyLimit<T>(
  fn: () => Promise<T>
): Promise<T> {
  if (activeClientCalls >= MAX_CONCURRENT_API_CALLS) {
    await new Promise<void>((resolve) => {
      clientWaitQueue.push(resolve);
    });
  }

  activeClientCalls++;
  try {
    return await fn();
  } finally {
    activeClientCalls--;
    const next = clientWaitQueue.shift();
    if (next) {
      next();
    }
  }
}

export function dedupeInFlight<T>(
  key: string,
  factory: () => Promise<T>
): Promise<T> {
  const existing = inflightDedup.get(key) as Promise<T> | undefined;
  if (existing) {
    return existing;
  }

  const promise = factory().finally(() => {
    inflightDedup.delete(key);
  });
  inflightDedup.set(key, promise);
  return promise;
}

export function logClientNetworkFailure(
  feature: string,
  status: number,
  rawError: string,
  startedAt: number
): void {
  recordGeminiAttemptLogs([
    {
      id: `client-${feature}-${Date.now()}`,
      feature,
      model: 'server',
      status,
      durationSec: Number(((Date.now() - startedAt) / 1000).toFixed(2)),
      attempt: 1,
      rawError,
      ok: false,
      timestamp: new Date().toISOString(),
    },
  ]);
}

export async function fetchStreamResponse(
  url: string,
  body: unknown,
  feature: string,
  signal?: AbortSignal
): Promise<{ res: Response; startedAt: number }> {
  const startedAt = Date.now();
  let res: Response;

  try {
    res = await fetch(url, {
      method: 'POST',
      headers: CSRF_REQUEST_HEADERS,
      body: JSON.stringify(body),
      signal,
    });
  } catch (err) {
    if (!isAbortError(err)) {
      logClientNetworkFailure(
        feature,
        0,
        err instanceof Error ? err.message : String(err),
        startedAt
      );
    }
    throw err;
  }

  if (!res.ok || !res.body) {
    logClientNetworkFailure(
      feature,
      res.status,
      `HTTP ${res.status}`,
      startedAt
    );
    throw new Error(FRIENDLY_BUSY_ERROR);
  }

  return { res, startedAt };
}

export async function postJson<T>(
  url: string,
  body: unknown,
  feature: string,
  options?: {
    dedupeKey?: string;
    signal?: AbortSignal;
  }
): Promise<T> {
  const execute = () =>
    runWithClientConcurrencyLimit(async () => {
      const startedAt = Date.now();
      let res: Response;

      try {
        res = await fetch(url, {
          method: 'POST',
          headers: CSRF_REQUEST_HEADERS,
          body: JSON.stringify(body),
          signal: options?.signal,
        });
      } catch (networkErr) {
        if (isAbortError(networkErr)) {
          throw networkErr;
        }
        const raw =
          networkErr instanceof Error ? networkErr.message : String(networkErr);
        logClientNetworkFailure(feature, 0, raw, startedAt);
        throw new Error(FRIENDLY_BUSY_ERROR, { cause: networkErr });
      }

      const rawText = await res.text();
      const data = safeParseJson<Record<string, unknown>>(rawText, {});
      const serverLogs = data.debugLogs as GeminiCallAttemptLog[] | undefined;

      if (Array.isArray(serverLogs) && serverLogs.length > 0) {
        recordGeminiAttemptLogs(serverLogs);
      } else if (!res.ok) {
        logClientNetworkFailure(
          feature,
          res.status,
          typeof data.rawError === 'string'
            ? data.rawError
            : typeof data.error === 'string'
              ? data.error
              : rawText || `HTTP ${res.status}`,
          startedAt
        );
      }

      if (!res.ok) {
        const rawMsg = typeof data.error === 'string' ? data.error.trim() : '';
        const looksLikeRawJson =
          rawMsg.startsWith('{') || rawMsg.startsWith('[');
        throw new Error(
          rawMsg && !looksLikeRawJson ? rawMsg : FRIENDLY_BUSY_ERROR
        );
      }

      return data as T;
    });

  return options?.dedupeKey && !options?.signal
    ? dedupeInFlight(options.dedupeKey, execute)
    : execute();
}
