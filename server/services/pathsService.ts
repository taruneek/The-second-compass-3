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
  wrapStudentInputArray,
  type SanitizedAnswersMap,
} from '../prompts.ts';
import type { SseChannel } from '../utils/sse.ts';
import {
  extractCompletedArrayObjects,
  safeParseJson,
} from '../../src/utils/sanitize.ts';

const GENERIC_UNCERTAIN_OPTIONS = new Set([
  'still undecided / first-year common',
  'not sure yet — open to exploring',
  'starting completely from scratch',
  'honestly still foggy — surprise me',
  'still figuring out',
  'not sure yet',
  'still figuring out — surprise me',
  "something else (i'll type it)",
  'other (type it)',
]);

export function isVagueOrUndecidedProfile(
  answers: SanitizedAnswersMap
): boolean {
  const allNotes = Object.values(answers)
    .map((entry) => entry?.note?.trim() ?? '')
    .filter(Boolean);
  const totalNotesLen = allNotes.reduce((sum, n) => sum + n.length, 0);
  const combinedNotesLower = allNotes.join(' ').toLowerCase();

  const noteHasConcreteDetail =
    totalNotesLen >= 15 &&
    !/\b(still figuring out|not sure|no idea|don'?t know|dont know|idk|nothing|unsure|confused|no clue)\b/i.test(
      combinedNotesLower
    );

  const imaginedSelected = answers.imaginedWork?.selected ?? [];
  const hasFoggyImagined = imaginedSelected.some((item) =>
    /foggy|surprise me|unsure|still figuring|not sure/i.test(item)
  );
  const specificImaginedCount = imaginedSelected.filter(
    (item) => !GENERIC_UNCERTAIN_OPTIONS.has(item.toLowerCase())
  ).length;

  const signalKeys = [
    'freeTime',
    'creativeInterests',
    'techSkills',
    'imaginedWork',
  ];
  const specificSignalCount = signalKeys.reduce((count, key) => {
    const selected = answers[key]?.selected ?? [];
    return (
      count +
      selected.filter(
        (item) => !GENERIC_UNCERTAIN_OPTIONS.has(item.toLowerCase())
      ).length
    );
  }, 0);

  const combinedText = Object.values(answers)
    .flatMap((entry) => [entry?.note ?? '', ...(entry?.selected ?? [])])
    .join(' ')
    .toLowerCase();

  const expressesTotalUncertainty =
    /still figuring out|no idea what i want|don't know what i like|dont know what i like|completely lost/.test(
      combinedText
    );

  // If the student typed meaningful details (even in Hinglish/short informal notes),
  // trust those notes and do NOT downgrade the profile to low-confidence exploratory mode.
  if (noteHasConcreteDetail) {
    return false;
  }

  if (
    hasFoggyImagined &&
    specificImaginedCount === 0 &&
    (answers.imaginedWork?.note?.trim().length ?? 0) < 20
  ) {
    return true;
  }

  if (specificSignalCount <= 2 && totalNotesLen < 25) {
    return true;
  }

  if (expressesTotalUncertainty && specificImaginedCount === 0) {
    return true;
  }

  return false;
}

export function buildPathsSystemInstruction(options: {
  isVague: boolean;
  excludePaths: string[];
}): string {
  const exclusionRule =
    options.excludePaths.length > 0
      ? ` PREVIOUSLY SHOWN PATHS TO EXCLUDE: Do NOT suggest any of these roles or closely related paths in the same career family: ${wrapStudentInputArray(options.excludePaths, 140)}. Suggest 3 fresh options in genuinely different fields.`
      : '';

  const vagueRule = options.isVague
    ? ' LOW-CONFIDENCE EXPLORATORY MODE: The student’s answers are sparse, uncertain, or still figuring things out. ' +
      'Set isLowConfidence to true and set confidenceNote to 1 honest sentence noting that certainty is low based on limited clues so these 3 paths are starter experiments. ' +
      'Pick 3 VERY DIFFERENT broad exploratory directions across completely distinct domains (not just software/tech), and make each howToTestThis a concrete 15-minute hands-on test they can do today to check if it fits.'
    : ' Set isLowConfidence to false, leave confidenceNote brief or empty, and still give a concrete 15-minute test step in howToTestThis for every path.';

  return (
    'You are Second Compass, a warm, candid career mentor for first-year Indian college students across engineering, commerce & business, science, arts & humanities, design, fashion & media, law, health, and interdisciplinary fields. ' +
    `${PERSONALIZATION_RULE} ${CONCISE_BUDGET_RULE} ` +
    'TYPED NOTE PRIORITY & THEME EXTRACTION RULES (do this internally in this single response): ' +
    '(1) Treat any typed student note (especially under Interests or Stream/Branch) as the STRONGEST signal. If the typed note and selected pill chips disagree, ALWAYS trust the typed note. ' +
    '(2) Notes may be informal, casual, Hinglish, or Indian languages mixed with English (for example "mujhe thrifting aur kapde restyle karna pasand hai" or "I love thrifting and restyling old clothes"). Understand them naturally, extract up to 3 core interest themes internally, and map those themes directly to fitting real-world career fields. ' +
    'DOMAIN DIVERSITY & BRIDGE CAREER RULES: ' +
    '(3) Combine the student’s stream/branch, interest pills, and typed notes into 3 paths from 3 clearly different career domains—consider pure field paths AND bridge careers when relevant (e.g., fashion + 3D/e-commerce tech, finance + data, design + engineering, law + tech/policy, health + UX/research). ' +
    '(4) Never assume tech or coding unless the student’s stream/answers/notes point there, and never default to Indie Game Developer or game design unless their answers point toward games, 3D, or interactive media. ' +
    '(5) In every path’s whyItFitsYou (max 2 sentences), directly quote or reference specific choices and words from THIS student’s quiz answers and notes—never write generic advice.' +
    `${vagueRule}${exclusionRule}`
  );
}

function buildPathsUserPrompt(params: {
  profileText: string;
  isVague: boolean;
  excludePaths: string[];
}): string {
  const excludeClause =
    params.excludePaths.length > 0
      ? `\nPreviously shown paths (must choose completely different fields): ${wrapStudentInputArray(params.excludePaths, 140)}`
      : '';
  const taskClause = params.isVague
    ? 'Suggest 3 very different exploratory career directions across distinct domains suited for testing what fits, with an honest low-confidence note and one 15-minute test step per path.'
    : 'Suggest exactly 3 realistic career paths from 3 clearly different career domains (including bridge paths where stream + interests intersect) tailored specifically to this student’s answers and typed notes, each with one 15-minute test step in howToTestThis.';
  return `Student profile:\n${params.profileText}${excludeClause}\n\n${taskClause}`;
}

function buildPathsConfig(params: {
  modelName: string;
  isVague: boolean;
  excludePaths: string[];
}) {
  // Gemini 4 models (e.g. gemini-4-hydrogen) disallow deprecated temperature/topP/topK params.
  const supportsTemperature = !params.modelName.startsWith('gemini-4-');
  return {
    thinkingConfig: FAST_THINKING_CONFIG,
    systemInstruction: buildPathsSystemInstruction({
      isVague: params.isVague,
      excludePaths: params.excludePaths,
    }),
    responseMimeType: 'application/json',
    responseSchema: CAREER_PATHS_SCHEMA,
    ...(supportsTemperature ? { temperature: 0.85 } : {}),
  };
}

export async function generateSuggestedPathsStream(params: {
  ai: GeminiLikeClient;
  answers: SanitizedAnswersMap;
  excludePaths?: string[];
  clientIp: string;
  dailyLimiter?: DailyGeminiCallLimiter;
  retryDelaysMs?: number[];
  sse: SseChannel;
  debugLogs: GeminiAttemptLog[];
  includeDebug?: boolean;
}) {
  const profileText = formatAnswersSummary(params.answers);
  const excludePaths = params.excludePaths ?? [];
  const isVague = isVagueOrUndecidedProfile(params.answers);
  const userPrompt = buildPathsUserPrompt({
    profileText,
    isVague,
    excludePaths,
  });
  const collected: NonNullable<ReturnType<typeof normalizePathObj>>[] = [];
  const includeDebug = params.includeDebug !== false;

  await generateWithResilientRetries(
    async (modelName) => {
      collected.length = 0;
      let buffer = '';
      let cursor = 0;

      const stream = await params.ai.models.generateContentStream({
        model: modelName,
        contents: userPrompt,
        config: buildPathsConfig({ modelName, isVague, excludePaths }),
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
  answers: SanitizedAnswersMap;
  excludePaths?: string[];
  clientIp: string;
  dailyLimiter?: DailyGeminiCallLimiter;
  retryDelaysMs?: number[];
  debugLogs: GeminiAttemptLog[];
}) {
  const profileText = formatAnswersSummary(params.answers);
  const excludePaths = params.excludePaths ?? [];
  const isVague = isVagueOrUndecidedProfile(params.answers);
  const userPrompt = buildPathsUserPrompt({
    profileText,
    isVague,
    excludePaths,
  });

  const response = await generateWithResilientRetries(
    (modelName) =>
      params.ai.models.generateContent({
        model: modelName,
        contents: userPrompt,
        config: buildPathsConfig({ modelName, isVague, excludePaths }),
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
