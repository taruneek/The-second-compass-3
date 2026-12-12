import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import {
  geminiSemaphore,
  IpConcurrencyLimiter,
  MAX_CONCURRENT_PER_IP,
  MAX_CONCURRENT_TOTAL,
} from './concurrency.ts';
import {
  defaultDailyGeminiLimiter,
  type DailyGeminiCallLimiter,
} from './dailyQuota.ts';
import {
  extractRawErrorDetails,
  extractSafeError,
  FRIENDLY_BUSY_MESSAGE,
  isDailyQuotaExhaustedError,
  isRetryableOverloadError,
  redactPotentialSecrets,
} from './geminiErrors.ts';

export {
  extractRawErrorDetails,
  extractSafeError,
  FRIENDLY_BUSY_MESSAGE,
  geminiSemaphore,
  IpConcurrencyLimiter,
  isDailyQuotaExhaustedError,
  isRetryableOverloadError,
  MAX_CONCURRENT_PER_IP,
  MAX_CONCURRENT_TOTAL,
  redactPotentialSecrets,
};

/**
 * Primary top-tier model used across all Second Compass AI features.
 * Never fall back to a weaker or lighter model.
 */
export const PRIMARY_MODEL = 'gemini-4-hydrogen';
export const EQUAL_OR_HIGHER_FALLBACK_MODELS: string[] = [];

export const RETRY_DELAYS_MS = [1500, 3000, 6000, 10000];
export const GEMINI_ATTEMPT_TIMEOUT_MS = 40_000;
export const GEMINI_TOTAL_DEADLINE_MS = 90_000;

export const FAST_THINKING_CONFIG = {
  thinkingLevel: ThinkingLevel.LOW,
};

export interface GeminiAttemptLog {
  id: string;
  feature: string;
  model: string;
  status: number;
  durationSec: number;
  attempt: number;
  rawError: string;
  ok: boolean;
  timestamp: string;
}

export interface GeminiLikeClient {
  models: {
    generateContent: GoogleGenAI['models']['generateContent'];
    generateContentStream: GoogleGenAI['models']['generateContentStream'];
  };
}

export type GeminiClientFactory = () => GeminiLikeClient;

export interface RetryExecutionOptions {
  feature?: string;
  clientIp?: string;
  timeoutMs?: number;
  totalDeadlineMs?: number;
  bypassSemaphore?: boolean;
  fallbackModels?: string[];
  dailyLimiter?: DailyGeminiCallLimiter;
  onAttemptLog?: (log: GeminiAttemptLog) => void;
}

export function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw Object.assign(
      new Error(
        'GEMINI_API_KEY is missing from server environment variables (Settings > Secrets).'
      ),
      { status: 403 }
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function runWithTimeout<T>(
  promise: Promise<T>,
  timeoutMs: number,
  feature: string
): Promise<T> {
  if (timeoutMs <= 0) {
    return promise;
  }

  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_resolve, reject) => {
        timer = setTimeout(() => {
          reject(
            Object.assign(
              new Error(
                `Request timed out after ${Math.round(timeoutMs / 1000)}s for ${feature}`
              ),
              { status: 408 }
            )
          );
        }, timeoutMs);
      }),
    ]);
  } finally {
    if (timer) {
      clearTimeout(timer);
    }
  }
}

/**
 * Executes a Gemini call through a per-IP concurrency limiter (max 4/IP, max 20 total)
 * with a 40s per-attempt timeout and 90s total request deadline budget, retries
 * transient 429/503/408 errors up to 4 times with backoff + jitter, and logs
 * the exact model used on every attempt.
 */
export async function generateWithResilientRetries<T>(
  runForModel: (modelName: string) => Promise<T>,
  delaysMs: number[] = RETRY_DELAYS_MS,
  sleepFn: (ms: number) => Promise<void> = (ms) =>
    new Promise((resolve) => setTimeout(resolve, ms)),
  options: RetryExecutionOptions = {}
): Promise<T> {
  const feature = options.feature ?? 'gemini-call';
  const clientIp = options.clientIp ?? 'default';
  const timeoutMs = options.timeoutMs ?? GEMINI_ATTEMPT_TIMEOUT_MS;
  const totalDeadlineMs = options.totalDeadlineMs ?? GEMINI_TOTAL_DEADLINE_MS;
  const requestStartedAt = Date.now();
  const candidateModels = [
    PRIMARY_MODEL,
    ...(options.fallbackModels ?? EQUAL_OR_HIGHER_FALLBACK_MODELS),
  ];
  let lastError: unknown;

  for (const modelName of candidateModels) {
    let timeoutRetries = 0;

    for (let attempt = 0; attempt <= delaysMs.length; attempt++) {
      const remainingBeforeAttempt =
        totalDeadlineMs > 0
          ? totalDeadlineMs - (Date.now() - requestStartedAt)
          : timeoutMs;
      if (totalDeadlineMs > 0 && remainingBeforeAttempt <= 0) {
        lastError ??= Object.assign(
          new Error(
            `Request deadline exceeded after ${Math.round(totalDeadlineMs / 1000)}s for ${feature}`
          ),
          { status: 408 }
        );
        break;
      }

      const attemptTimeoutMs =
        totalDeadlineMs > 0
          ? Math.min(timeoutMs, remainingBeforeAttempt)
          : timeoutMs;
      const attemptNum = attempt + 1;
      const startedAt = Date.now();

      try {
        const dailyLimiter = options.dailyLimiter ?? defaultDailyGeminiLimiter;
        dailyLimiter.consumeOrThrow();

        const executeAttempt = () =>
          runWithTimeout(runForModel(modelName), attemptTimeoutMs, feature);

        const result = options.bypassSemaphore
          ? await executeAttempt()
          : await geminiSemaphore.run(clientIp, executeAttempt);

        const durationSec = Number(
          ((Date.now() - startedAt) / 1000).toFixed(2)
        );
        console.info(
          `[Gemini OK] feature=${feature} model=${modelName} status=200 duration=${durationSec}s attempt=${attemptNum}`
        );
        options.onAttemptLog?.({
          id: `${feature}-${Date.now()}-${attemptNum}`,
          feature,
          model: modelName,
          status: 200,
          durationSec,
          attempt: attemptNum,
          rawError: 'OK',
          ok: true,
          timestamp: new Date().toISOString(),
        });
        return result;
      } catch (err: unknown) {
        lastError = err;
        const durationSec = Number(
          ((Date.now() - startedAt) / 1000).toFixed(2)
        );
        const { status, rawMessage } = extractRawErrorDetails(err);

        console.error(
          `[Gemini ERR] feature=${feature} model=${modelName} status=${status} duration=${durationSec}s attempt=${attemptNum} raw="${rawMessage}"`
        );
        options.onAttemptLog?.({
          id: `${feature}-${Date.now()}-${attemptNum}`,
          feature,
          model: modelName,
          status,
          durationSec,
          attempt: attemptNum,
          rawError: rawMessage || 'Unknown error',
          ok: false,
          timestamp: new Date().toISOString(),
        });

        if (status === 408) {
          timeoutRetries++;
          if (timeoutRetries > 2) {
            break;
          }
        }

        if (!(isRetryableOverloadError(err) && attempt < delaysMs.length)) {
          break;
        }

        const baseDelay = delaysMs[attempt];
        const jitter = baseDelay >= 500 ? Math.floor(Math.random() * 750) : 0;
        const delayMs = baseDelay + jitter;
        if (totalDeadlineMs > 0) {
          const remainingAfterAttempt =
            totalDeadlineMs - (Date.now() - requestStartedAt);
          if (remainingAfterAttempt <= delayMs) {
            break;
          }
        }
        await sleepFn(delayMs);
      }
    }
  }

  throw lastError;
}
