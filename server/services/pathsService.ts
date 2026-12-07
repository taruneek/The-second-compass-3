import type { DailyGeminiCallLimiter } from '../dailyQuota.ts';
import {
  FAST_THINKING_CONFIG,
  generateWithResilientRetries,
  type GeminiAttemptLog,
  type GeminiLikeClient,
} from '../gemini.ts';
import { normalizePathObj, type RawPathObj } from '../normalizers.ts';
import {
  CAREER_PATHS_SCHEMA,
  CONCISE_BUDGET_RULE,
  formatAnswersSummary,
  PERSONALIZATION_RULE,
  type sanitizeAnswersPayload,
} from '../prompts.ts';
import type { SseChannel } from '../utils/sse.ts';
import {
  extractCompletedArrayObjects,
  safeParseJson,
} from '../../src/utils/sanitize.ts';

type ValidatedAnswers = NonNullable<ReturnType<typeof sanitizeAnswersPayload>>;

function buildPathsSystemInstruction(includeCreativeNote: boolean): string {
  const creativeNote = includeCreativeNote
    ? ' Include creative-tech options (UI/UX Engineering, Indie Game Dev, Creative Coding, Generative Art, AI Product Engineering, Interactive Web Dev) when their creative hobbies or dislikes fit. ' +
      'In whyItFitsYou (max 2 sentences), directly cite at least 2 specific details from their answers.'
    : '';
  return (
    'You are Second Compass, a warm, candid career mentor for first-year engineering students. ' +
    `${PERSONALIZATION_RULE} ${CONCISE_BUDGET_RULE}${creativeNote}`
  );
}

export async function generateSuggestedPathsStream(params: {
  ai: GeminiLikeClient;
  answers: ValidatedAnswers;
  clientIp: string;
  dailyLimiter?: DailyGeminiCallLimiter;
  retryDelaysMs?: number[];
  sse: SseChannel;
  debugLogs: GeminiAttemptLog[];
  includeDebug?: boolean;
}) {
  const profileText = formatAnswersSummary(params.answers);
  const collected: NonNullable<ReturnType<typeof normalizePathObj>>[] = [];
  const includeDebug = params.includeDebug !== false;

  await generateWithResilientRetries(
    async (modelName) => {
      collected.length = 0;
      let buffer = '';
      let cursor = 0;

      const stream = await params.ai.models.generateContentStream({
        model: modelName,
        contents: `Student profile:\n${profileText}\n\nSuggest exactly 3 distinct, realistic career paths tailored to this student.`,
        config: {
          thinkingConfig: FAST_THINKING_CONFIG,
          systemInstruction: buildPathsSystemInstruction(true),
          responseMimeType: 'application/json',
          responseSchema: CAREER_PATHS_SCHEMA,
        },
      });

      for await (const chunk of stream) {
        if (params.sse.isClosed()) {
          break;
        }
        const textChunk = chunk.text ?? '';
        if (!textChunk) {
          continue;
        }
        buffer += textChunk;

        const { objects, nextCursor } = extractCompletedArrayObjects(
          buffer,
          cursor
        );
        cursor = nextCursor;

        for (const rawObjStr of objects) {
          if (collected.length >= 3) {
            break;
          }
          const parsed = safeParseJson<RawPathObj | null>(rawObjStr, null);
          const normalized = parsed
            ? normalizePathObj(parsed, collected.length)
            : null;
          if (normalized) {
            params.sse.sendEvent('path', {
              index: collected.length,
              path: normalized,
            });
            collected.push(normalized);
          }
        }
      }

      if (collected.length === 0 && !params.sse.isClosed()) {
        const fallbackArr = safeParseJson<RawPathObj[]>(buffer, []);
        for (const rawObj of fallbackArr.slice(0, 3)) {
          const normalized = normalizePathObj(rawObj, collected.length);
          if (normalized) {
            params.sse.sendEvent('path', {
              index: collected.length,
              path: normalized,
            });
            collected.push(normalized);
          }
        }
      }

      if (collected.length === 0 && !params.sse.isClosed()) {
        throw new Error('Empty career path stream.');
      }
    },
    params.retryDelaysMs,
    undefined,
    {
      feature: 'paths',
      clientIp: params.clientIp,
      dailyLimiter: params.dailyLimiter,
      onAttemptLog: (log) => {
        params.debugLogs.push(log);
        if (includeDebug) {
          params.sse.sendEvent('debug', { log });
        }
      },
    }
  );

  return collected;
}

export async function generateSuggestedPathsBatch(params: {
  ai: GeminiLikeClient;
  answers: ValidatedAnswers;
  clientIp: string;
  dailyLimiter?: DailyGeminiCallLimiter;
  retryDelaysMs?: number[];
  debugLogs: GeminiAttemptLog[];
}) {
  const profileText = formatAnswersSummary(params.answers);
  const response = await generateWithResilientRetries(
    (modelName) =>
      params.ai.models.generateContent({
        model: modelName,
        contents: `Student profile:\n${profileText}\n\nSuggest exactly 3 distinct, realistic career paths tailored to this student.`,
        config: {
          thinkingConfig: FAST_THINKING_CONFIG,
          systemInstruction: buildPathsSystemInstruction(false),
          responseMimeType: 'application/json',
          responseSchema: CAREER_PATHS_SCHEMA,
        },
      }),
    params.retryDelaysMs,
    undefined,
    {
      feature: 'paths',
      clientIp: params.clientIp,
      dailyLimiter: params.dailyLimiter,
      onAttemptLog: (log) => params.debugLogs.push(log),
    }
  );

  const parsed = safeParseJson<RawPathObj[]>(response.text ?? '[]', []);
  const paths = parsed
    .slice(0, 3)
    .map((p, idx) => normalizePathObj(p, idx))
    .filter((p): p is NonNullable<typeof p> => p !== null);

  if (paths.length === 0) {
    throw new Error('Malformed career paths JSON.');
  }
  return paths;
}
