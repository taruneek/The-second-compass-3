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
  formatFocusedSnapshot,
  PROMPT_INJECTION_GUARD,
  TRY_IT_FEEDBACK_SCHEMA,
  TRY_IT_TASK_SCHEMA,
  wrapStudentInput,
} from '../prompts.ts';
import { sendRouteError } from '../utils/routeHelpers.ts';
import {
  RequestValidationError,
  validateTryItFeedbackBody,
  validateTryItTaskBody,
} from '../validation.ts';
import type { TryItTaskPayload } from '../../src/types/career.ts';
import {
  safeParseJson,
  sanitizeStringArray,
  sanitizeText,
} from '../../src/utils/sanitize.ts';

export interface TryItRouterDeps {
  getClient: GeminiClientFactory;
  cache: AsyncCache<unknown>;
  limiter: RequestHandler;
  dailyLimiter?: DailyGeminiCallLimiter;
  retryDelaysMs?: number[];
  includeDebug?: boolean;
}

function normalizeTryItTask(
  raw: Record<string, unknown>,
  careerId: string,
  careerTitle: string
): TryItTaskPayload {
  const steps = sanitizeStringArray(raw.steps, 4, 160);
  return {
    careerId,
    careerTitle,
    taskTitle:
      sanitizeText(raw.taskTitle, 90) || `15-min ${careerTitle} starter task`,
    prompt:
      sanitizeText(raw.prompt, 280) ||
      `Try a tiny beginner exercise to feel what ${careerTitle} work is like.`,
    steps:
      steps.length > 0
        ? steps
        : [
            'Read the quick goal above carefully.',
            'Jot down your simple first draft below.',
            'Submit to get kind feedback.',
          ],
    examplePlaceholder:
      sanitizeText(raw.examplePlaceholder, 180) ||
      'Write a short, rough attempt in plain words—no need to be fancy...',
  };
}

export function createTryItRouter(deps: TryItRouterDeps): Router {
  const router = Router();
  const includeDebug = deps.includeDebug !== false;

  router.post(
    '/try-it-task',
    deps.limiter,
    async (req: Request, res: Response): Promise<void> => {
      const debugLogs: GeminiAttemptLog[] = [];
      try {
        const { careerId, careerTitle, answers } = validateTryItTaskBody(
          req.body
        );

        const cacheKey = `try-it:${canonicalizePayload({ careerId, careerTitle })}`;
        const cached = await readCachedResponse<TryItTaskPayload>(
          deps.cache,
          'try-it-task',
          cacheKey
        );
        if (cached) {
          res.json(
            includeDebug
              ? { task: cached, cached: true, debugLogs }
              : { task: cached, cached: true }
          );
          return;
        }

        const result = await coalesceInFlight(cacheKey, async () => {
          const snapshot = formatFocusedSnapshot(answers);
          const contents =
            `Career: ${wrapStudentInput(careerTitle, 100)}\n` +
            `Student context: ${snapshot}\n` +
            'Create ONE 15-minute beginner Try-it task that the student can complete right inside a text box (no coding environment setup required). ' +
            'Make it concrete and fun (e.g. write a short product pitch, spot bugs in a tiny flow, outline a mini screen layout, clean a messy list).';

          const systemInstruction =
            'You are Second Compass creating a friendly 15-minute Try-it mini-task for a complete beginner first-year student. ' +
            'Use plain English, zero jargon, 3-4 short steps, and make sure the student can finish it by typing into one answer box. ' +
            PROMPT_INJECTION_GUARD;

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
                  responseSchema: TRY_IT_TASK_SCHEMA,
                },
              }),
            deps.retryDelaysMs,
            undefined,
            {
              feature: 'try-it-task',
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
            throw new Error('Malformed Try-it task JSON returned.');
          }

          const task = normalizeTryItTask(parsed, careerId, careerTitle);
          await deps.cache.set(cacheKey, task);
          return { task, debugLogs };
        });

        res.json(
          includeDebug
            ? { task: result.task, cached: false, debugLogs: result.debugLogs }
            : { task: result.task, cached: false }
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

  router.post(
    '/try-it-feedback',
    deps.limiter,
    async (req: Request, res: Response): Promise<void> => {
      const debugLogs: GeminiAttemptLog[] = [];
      try {
        const { careerTitle, taskTitle, prompt, userAnswer } =
          validateTryItFeedbackBody(req.body);

        const contents =
          `Career: ${wrapStudentInput(careerTitle, 100)}\n` +
          `Task (${wrapStudentInput(taskTitle, 100)}): ${wrapStudentInput(prompt, 300)}\n` +
          `Student answer: ${wrapStudentInput(userAnswer, 1000)}\n` +
          'Give warm, honest, beginner-friendly feedback in 2-3 short sentences plus 1 specific thing that worked.';

        const systemInstruction =
          'You are a kind senior student giving quick, encouraging feedback on a 15-minute Try-it exercise. ' +
          'Never grade harshly or use jargon. Point out one genuine strength and one gentle tip. ' +
          PROMPT_INJECTION_GUARD;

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
                responseSchema: TRY_IT_FEEDBACK_SCHEMA,
              },
            }),
          deps.retryDelaysMs,
          undefined,
          {
            feature: 'try-it-feedback',
            clientIp: getClientIp(req),
            dailyLimiter: deps.dailyLimiter,
            onAttemptLog: (log) => debugLogs.push(log),
          }
        );

        const parsed = safeParseJson<{
          feedback?: unknown;
          whatWorked?: unknown;
        } | null>(response.text ?? '', null);

        const feedback = sanitizeText(parsed?.feedback, 450);
        const whatWorked = sanitizeText(parsed?.whatWorked, 220);

        if (!feedback) {
          throw new Error('Malformed Try-it feedback returned.');
        }

        const payload = {
          feedback,
          whatWorked:
            whatWorked ||
            'You jumped straight into trying it in plain words instead of overthinking.',
        };

        res.json(includeDebug ? { ...payload, debugLogs } : payload);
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
