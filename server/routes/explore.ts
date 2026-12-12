import {
  Router,
  type Request,
  type RequestHandler,
  type Response,
} from 'express';
import {
  canonicalizePayload,
  coalesceInFlight,
  readCachedResponse,
  type AsyncCache,
} from '../cache.ts';
import type { DailyGeminiCallLimiter } from '../dailyQuota.ts';
import {
  FAST_THINKING_CONFIG,
  generateWithResilientRetries,
  type GeminiAttemptLog,
  type GeminiClientFactory,
} from '../gemini.ts';
import { getClientIp } from '../middleware/security.ts';
import {
  EXPLORE_CAREER_SCHEMA,
  formatFocusedSnapshot,
  PROMPT_INJECTION_GUARD,
  wrapStudentInput,
} from '../prompts.ts';
import { sendRouteError } from '../utils/routeHelpers.ts';
import {
  RequestValidationError,
  validateExploreCareerBody,
} from '../validation.ts';
import type {
  CareerDifficulty,
  ExploredCareerDetails,
} from '../../src/types/career.ts';
import {
  safeParseJson,
  sanitizeStringArray,
  sanitizeText,
} from '../../src/utils/sanitize.ts';

export interface ExploreRouterDeps {
  getClient: GeminiClientFactory;
  cache: AsyncCache<unknown>;
  limiter: RequestHandler;
  dailyLimiter?: DailyGeminiCallLimiter;
  retryDelaysMs?: number[];
  includeDebug?: boolean;
}

function normalizeDifficulty(raw: unknown): CareerDifficulty {
  const val = sanitizeText(raw, 20).toLowerCase();
  if (val.includes('easy')) {
    return 'Easy';
  }
  if (val.includes('hard')) {
    return 'Hard';
  }
  return 'Medium';
}

function normalizeExploredCareer(
  raw: Record<string, unknown>,
  careerId: string,
  careerTitle: string
): ExploredCareerDetails {
  const rawDay = sanitizeStringArray(raw.dayInTheLife, 3, 180);
  const dayInTheLife =
    rawDay.length > 0
      ? rawDay.slice(0, 3)
      : [
          `Start by checking small tasks or problems users run into with ${careerTitle}.`,
          'Build, test, or tweak one piece of work with simple tools and feedback.',
          'Review what broke or felt clunky and write down what to improve next.',
        ];

  const rc =
    raw.realityCheck && typeof raw.realityCheck === 'object'
      ? (raw.realityCheck as Record<string, unknown>)
      : {};

  const skillsNeeded = sanitizeStringArray(raw.skillsNeeded, 5, 60);

  return {
    id: careerId,
    title: careerTitle,
    domainLabel:
      sanitizeText(raw.domainLabel, 50) || 'Tech · Beginner friendly',
    dayInTheLife,
    realityCheck: {
      indiaEntrySalary:
        sanitizeText(rc.indiaEntrySalary, 45) || '₹4–7 LPA (typical fresher)',
      workHours: sanitizeText(rc.workHours, 40) || '40–45 hrs/week',
      difficulty: normalizeDifficulty(rc.difficulty),
      disclaimer: 'Estimates, check before deciding.',
    },
    skillsNeeded:
      skillsNeeded.length > 0
        ? skillsNeeded
        : [
            'Basics of the core tools',
            'Reading simple documentation',
            'Shipping one tiny project',
            'Asking clear questions',
          ],
    honestChallenge:
      sanitizeText(raw.honestChallenge, 240) ||
      'Getting comfortable being a beginner takes patience in the first month.',
  };
}

export function createExploreRouter(deps: ExploreRouterDeps): Router {
  const router = Router();
  const includeDebug = deps.includeDebug !== false;

  router.post(
    '/explore-career',
    deps.limiter,
    async (req: Request, res: Response): Promise<void> => {
      const debugLogs: GeminiAttemptLog[] = [];
      try {
        const { careerId, careerTitle, domainLabel, answers } =
          validateExploreCareerBody(req.body);

        const cacheKey = `explore:${canonicalizePayload({ careerId, careerTitle })}`;
        const cached = await readCachedResponse<ExploredCareerDetails>(
          deps.cache,
          'explore-career',
          cacheKey
        );
        if (cached) {
          res.json(
            includeDebug
              ? { career: cached, cached: true, debugLogs }
              : { career: cached, cached: true }
          );
          return;
        }

        const result = await coalesceInFlight(cacheKey, async () => {
          const snapshot = formatFocusedSnapshot(answers);
          const contents =
            `Career to explain: ${wrapStudentInput(careerTitle, 100)}` +
            (domainLabel ? ` (${wrapStudentInput(domainLabel, 60)})` : '') +
            `\nStudent context: ${snapshot}\n` +
            'Give a plain-English career overview for a first-year Indian college student exploring their direction. No jargon.';

          const systemInstruction =
            'You are Second Compass explaining a career to a first-year college student who knows nothing about the field. ' +
            'Use short sentences and plain words. Be honest about Indian fresher pay, work hours, and entry difficulty (Easy, Medium, or Hard). ' +
            'Never invent fake facts, guaranteed salaries, fake courses, or fake links. ' +
            `Provide exactly 3 short lines for dayInTheLife and 4-5 clear beginner skills. ${PROMPT_INJECTION_GUARD}`;

          const ai = deps.getClient();
          const response = await generateWithResilientRetries(
            (modelName) =>
              ai.models.generateContent({
                model: modelName,
                contents,
                config: {
                  thinkingConfig: FAST_THINKING_CONFIG,
                  systemInstruction,
                  responseMimeType: 'application/json',
                  responseSchema: EXPLORE_CAREER_SCHEMA,
                },
              }),
            deps.retryDelaysMs,
            undefined,
            {
              feature: 'explore-career',
              clientIp: getClientIp(req),
              dailyLimiter: deps.dailyLimiter,
              onAttemptLog: (log) => debugLogs.push(log),
            }
          );

          const parsed = safeParseJson<Record<string, unknown> | null>(
            response.text ?? '',
            null
          );
          if (!parsed) {
            throw new Error('Malformed career detail JSON returned.');
          }

          const career = normalizeExploredCareer(parsed, careerId, careerTitle);
          await deps.cache.set(cacheKey, career);
          return { career, debugLogs };
        });

        res.json(
          includeDebug
            ? {
                career: result.career,
                cached: false,
                debugLogs: result.debugLogs,
              }
            : { career: result.career, cached: false }
        );
      } catch (err) {
        if (err instanceof RequestValidationError) {
          res
            .status(400)
            .json(
              includeDebug
                ? { error: err.message, debugLogs }
                : { error: err.message }
            );
          return;
        }
        sendRouteError(res, err, debugLogs, includeDebug);
      }
    }
  );

  return router;
}
