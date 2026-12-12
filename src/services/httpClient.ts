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
interface InflightEntry<T> {
  promise: Promise<T>;
  controller: AbortController;
  waiters: Set<symbol>;
}

const inflightDedup = new Map<string, InflightEntry<unknown>>();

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

function createAbortError(): Error {
  if (typeof DOMException !== 'undefined') {
    return new DOMException('The operation was aborted.', 'AbortError');
  }
  const err = new Error('The operation was aborted.');
  err.name = 'AbortError';
  return err;
}

export function dedupeInFlight<T>(
  key: string,
  factory: (sharedSignal: AbortSignal) => Promise<T>,
  callerSignal?: AbortSignal
): Promise<T> {
  if (callerSignal?.aborted) {
    return Promise.reject(createAbortError());
  }

  let entry = inflightDedup.get(key) as InflightEntry<T> | undefined;
  if (!entry) {
    const controller = new AbortController();
    const waiters = new Set<symbol>();
    const promise = factory(controller.signal).finally(() => {
      if (inflightDedup.get(key)?.promise === promise) {
        inflightDedup.delete(key);
      }
    });
    entry = { promise, controller, waiters };
    inflightDedup.set(key, entry as InflightEntry<unknown>);
  }

  const token = Symbol('inflight-waiter');
  entry.waiters.add(token);

  if (!callerSignal) {
    return entry.promise.finally(() => {
      entry.waiters.delete(token);
    });
  }

  return new Promise<T>((resolve, reject) => {
    const onAbort = () => {
      entry.waiters.delete(token);
      if (entry.waiters.size === 0) {
        entry.controller.abort();
        if (inflightDedup.get(key) === entry) {
          inflightDedup.delete(key);
        }
      }
      reject(createAbortError());
    };

    callerSignal.addEventListener('abort', onAbort, { once: true });
    entry.promise.then(
      (value) => {
        callerSignal.removeEventListener('abort', onAbort);
        entry.waiters.delete(token);
        resolve(value);
      },
      (err) => {
        callerSignal.removeEventListener('abort', onAbort);
        entry.waiters.delete(token);
        reject(err);
      }
    );
  });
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
  const execute = (effectiveSignal?: AbortSignal) =>
    runWithClientConcurrencyLimit(async () => {
      const startedAt = Date.now();
      let res: Response;

      try {
        res = await fetch(url, {
          method: 'POST',
          headers: CSRF_REQUEST_HEADERS,
          body: JSON.stringify(body),
          signal: effectiveSignal,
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

  return options?.dedupeKey
    ? dedupeInFlight(
        options.dedupeKey,
        (sharedSignal) => execute(sharedSignal),
        options.signal
      )
    : execute(options?.signal);
}
