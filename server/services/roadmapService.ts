import type { Request } from 'express';
import type { DailyGeminiCallLimiter } from '../dailyQuota.ts';
import {
  FAST_THINKING_CONFIG,
  generateWithResilientRetries,
  type GeminiAttemptLog,
  type GeminiLikeClient,
} from '../gemini.ts';
import { normalizeWeekObj } from '../normalizers.ts';
import {
  buildWeekPrompt,
  type sanitizeAnswersPayload,
  SINGLE_WEEK_SCHEMA,
} from '../prompts.ts';
import { type CanonicalPathKey } from '../utils/routeHelpers.ts';
import type { SseChannel } from '../utils/sse.ts';
import { isTechnicalCareerPath } from '../../src/utils/pathDomain.ts';
import { safeParseJson, sanitizeText } from '../../src/utils/sanitize.ts';
import { validateRoadmapWeekBody } from '../validation.ts';

export interface ParsedWeekRequest {
  answers: NonNullable<ReturnType<typeof sanitizeAnswersPayload>>;
  canonicalPath: CanonicalPathKey;
  weekNumber: number;
  weekOneContext: string;
}

export function parseWeekRequestBody(req: Request): ParsedWeekRequest | null {
  try {
    return validateRoadmapWeekBody(req.body);
  } catch {
    return null;
  }
}

export async function generateSingleWeek(params: {
  ai: GeminiLikeClient;
  clientIp: string;
  studentSnapshot: string;
  canonicalPath: CanonicalPathKey;
  weekNumber: number;
  weekOneContext: string;
  dailyLimiter?: DailyGeminiCallLimiter;
  retryDelaysMs?: number[];
  debugLogs: GeminiAttemptLog[];
}) {
  const { contents, systemInstruction } = buildWeekPrompt({
    studentSnapshot: params.studentSnapshot,
    pathTitle: params.canonicalPath.title,
    pathDomain: params.canonicalPath.domainLabel,
    pathFit: params.canonicalPath.whyItFitsYou,
    skillsList: params.canonicalPath.skillsNeeded.join(', '),
    weekNumber: params.weekNumber,
    weekOneContext: params.weekOneContext,
  });

  const response = await generateWithResilientRetries(
    (modelName) =>
      params.ai.models.generateContent({
        model: modelName,
        contents,
        config: {
          thinkingConfig: FAST_THINKING_CONFIG,
          systemInstruction,
          responseMimeType: 'application/json',
          responseSchema: SINGLE_WEEK_SCHEMA,
        },
      }),
    params.retryDelaysMs,
    undefined,
    {
      feature: `roadmap-week-${params.weekNumber}`,
      clientIp: params.clientIp,
      dailyLimiter: params.dailyLimiter,
      onAttemptLog: (log) => params.debugLogs.push(log),
    }
  );

  const parsed = safeParseJson<Record<string, unknown> | null>(
    response.text ?? '',
    null
  );
  if (!parsed || !parsed.theme) {
    throw new Error(`Malformed Week ${params.weekNumber} JSON.`);
  }
  const isTechnical = isTechnicalCareerPath(params.canonicalPath);
  return normalizeWeekObj(parsed, params.weekNumber, isTechnical);
}

export async function streamSingleWeek(params: {
  ai: GeminiLikeClient;
  clientIp: string;
  studentSnapshot: string;
  canonicalPath: CanonicalPathKey;
  weekNumber: number;
  weekOneContext: string;
  dailyLimiter?: DailyGeminiCallLimiter;
  retryDelaysMs?: number[];
  sse: SseChannel;
  debugLogs: GeminiAttemptLog[];
  includeDebug?: boolean;
}) {
  const includeDebug = params.includeDebug !== false;
  const { contents, systemInstruction } = buildWeekPrompt({
    studentSnapshot: params.studentSnapshot,
    pathTitle: params.canonicalPath.title,
    pathDomain: params.canonicalPath.domainLabel,
    pathFit: params.canonicalPath.whyItFitsYou,
    skillsList: params.canonicalPath.skillsNeeded.join(', '),
    weekNumber: params.weekNumber,
    weekOneContext: params.weekOneContext,
  });

  let finalWeek: ReturnType<typeof normalizeWeekObj> | null = null;
  await generateWithResilientRetries(
    async (modelName) => {
      let buffer = '';
      let sentTheme = false;

      const stream = await params.ai.models.generateContentStream({
        model: modelName,
        contents,
        config: {
          thinkingConfig: FAST_THINKING_CONFIG,
          systemInstruction,
          responseMimeType: 'application/json',
          responseSchema: SINGLE_WEEK_SCHEMA,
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

        if (!sentTheme) {
          const themeMatch = buffer.match(/"theme"\s*:\s*"([^"]{3,90})"/);
          if (themeMatch?.[1]) {
            sentTheme = true;
            params.sse.sendEvent('partial', {
              theme: sanitizeText(themeMatch[1], 100),
            });
          }
        }
      }

      const parsed = safeParseJson<Record<string, unknown> | null>(
        buffer,
        null
      );
      if (!parsed || !parsed.theme) {
        throw new Error(`Malformed Week ${params.weekNumber} stream JSON.`);
      }
      const isTechnical = isTechnicalCareerPath(params.canonicalPath);
      finalWeek = normalizeWeekObj(parsed, params.weekNumber, isTechnical);
    },
    params.retryDelaysMs,
    undefined,
    {
      feature: `roadmap-week-${params.weekNumber}`,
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

  if (!finalWeek) {
    throw new Error(`Empty Week ${params.weekNumber} response.`);
  }
  return finalWeek;
}
