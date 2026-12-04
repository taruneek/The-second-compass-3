import type { Response } from 'express';
import type { GeminiAttemptLog } from '../gemini.ts';
import { extractSafeError, FRIENDLY_BUSY_MESSAGE } from '../geminiErrors.ts';
import type { SseChannel } from './sse.ts';
import { sanitizeStringArray, sanitizeText } from '../../src/utils/sanitize.ts';

export interface ChosenPathInput {
  id?: unknown;
  title?: unknown;
  domainLabel?: unknown;
  whyItFitsYou?: unknown;
  skillsNeeded?: unknown;
  honestChallenge?: unknown;
}

export interface CanonicalPathKey {
  id: string;
  title: string;
  domainLabel: string;
  whyItFitsYou: string;
  skillsNeeded: string[];
}

export function sanitizeChosenPathInput(
  chosenPath?: ChosenPathInput | null
): CanonicalPathKey | null {
  if (!chosenPath) {
    return null;
  }
  const title = sanitizeText(chosenPath.title, 100);
  if (!title) {
    return null;
  }

  return {
    id: sanitizeText(chosenPath.id, 60),
    title,
    domainLabel: sanitizeText(chosenPath.domainLabel, 60),
    whyItFitsYou: sanitizeText(chosenPath.whyItFitsYou, 220),
    skillsNeeded: sanitizeStringArray(chosenPath.skillsNeeded, 4, 45),
  };
}

export function sendRouteError(
  res: Response,
  err: unknown,
  debugLogs: GeminiAttemptLog[],
  includeDebug = true
): void {
  const { status, message, rawError } = extractSafeError(err);
  if (includeDebug) {
    res.status(status).json({ error: message, rawError, debugLogs });
    return;
  }
  res.status(status).json({ error: message });
}

export function sendSseRouteError(
  sse: SseChannel,
  err: unknown,
  debugLogs: GeminiAttemptLog[],
  includeDebug = true
): void {
  const { message, rawError } = extractSafeError(err);
  sse.sendEvent(
    'error',
    includeDebug
      ? {
          error: message || FRIENDLY_BUSY_MESSAGE,
          rawError,
          debugLogs,
        }
      : {
          error: message || FRIENDLY_BUSY_MESSAGE,
        }
  );
  sse.end();
}
