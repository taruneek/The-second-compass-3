import type { GeminiCallAttemptLog } from '../types/career';

const MAX_STORED_LOGS = 20;
const entries: GeminiCallAttemptLog[] = [];
const seenIds = new Set<string>();
const listeners = new Set<() => void>();

function notifyListeners() {
  for (const listener of listeners) {
    listener();
  }
}

/**
 * Records Gemini API attempt logs from the server and prints each attempt
 * (status code, raw error, model, duration in seconds, attempt #) to the browser console.
 */
export function recordGeminiAttemptLogs(
  logs: GeminiCallAttemptLog[] | undefined | null
): void {
  if (import.meta.env && !import.meta.env.DEV) {
    return;
  }
  if (!Array.isArray(logs) || logs.length === 0) {
    return;
  }

  let added = false;
  for (const entry of logs) {
    if (!entry || !entry.id || seenIds.has(entry.id)) {
      continue;
    }
    seenIds.add(entry.id);
    entries.unshift(entry);
    added = true;

    const line = `[Second Compass · Gemini] feature=${entry.feature} | model=${entry.model} | status=${entry.status} | duration=${entry.durationSec}s | attempt=${entry.attempt} | error=${entry.rawError}`;
    if (entry.ok) {
      console.info(line);
    } else {
      console.error(line);
    }
  }

  if (entries.length > MAX_STORED_LOGS) {
    entries.length = MAX_STORED_LOGS;
  }

  if (added) {
    notifyListeners();
  }
}

export function getLastGeminiLogs(limit = 10): GeminiCallAttemptLog[] {
  return entries.slice(0, limit);
}

export function clearGeminiLogs(): void {
  entries.length = 0;
  seenIds.clear();
  notifyListeners();
}

export function subscribeDebugLogs(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
