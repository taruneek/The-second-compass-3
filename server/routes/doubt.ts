import {
  Router,
  type Request,
  type RequestHandler,
  type Response,
} from 'express';
import type { DailyGeminiCallLimiter } from '../dailyQuota.ts';
import {
  FAST_THINKING_CONFIG,
  generateWithResilientRetries,
  type GeminiAttemptLog,
  type GeminiClientFactory,
} from '../gemini.ts';
import { getClientIp } from '../middleware/security.ts';
import {
  DOUBT_DECODER_SCHEMA,
  formatDoubtsSummary,
  formatFocusedSnapshot,
  PERSONALIZATION_RULE,
  wrapStudentInput,
} from '../prompts.ts';
import {
  buildSafeDoubtResponse,
  detectDistressSignal,
  SAFETY_SYSTEM_RULE,
} from '../safety.ts';
import { sendRouteError } from '../utils/routeHelpers.ts';
import {
  RequestValidationError,
  validateDecodeDoubtBody,
} from '../validation.ts';
import {
  safeParseJson,
  sanitizeStringArray,
  sanitizeText,
} from '../../src/utils/sanitize.ts';

export interface DoubtRouterDeps {
  getClient: GeminiClientFactory;
  limiter: RequestHandler;
  dailyLimiter?: DailyGeminiCallLimiter;
  retryDelaysMs?: number[];
  includeDebug?: boolean;
}

export function createDoubtRouter(deps: DoubtRouterDeps): Router {
  const router = Router();
  const includeDebug = deps.includeDebug !== false;

  router.post(
    '/decode-doubt',
    deps.limiter,
    async (req: Request, res: Response) => {
      const debugLogs: GeminiAttemptLog[] = [];
      try {
        const {
          selectedCards,
          messyText,
          followUpQuestion,
          answers,
          chosenPathTitle,
          roadmap,
          pastDoubts,
        } = validateDecodeDoubtBody(req.body);

        if (
          detectDistressSignal(
            [messyText, followUpQuestion, ...selectedCards].join(' ')
          )
        ) {
          const safeDecoded = buildSafeDoubtResponse();
          res.json(
            includeDebug
              ? { decoded: safeDecoded, safetyTriggered: true, debugLogs }
              : { decoded: safeDecoded, safetyTriggered: true }
          );
          return;
        }

        const wrappedCards = selectedCards
          .map((card) => wrapStudentInput(card, 120))
          .filter(Boolean);
        const wrappedMessy = wrapStudentInput(messyText, 500);
        const wrappedFollowUp = wrapStudentInput(followUpQuestion, 240);
        const wrappedPathTitle = wrapStudentInput(chosenPathTitle, 100);

        const ai = deps.getClient();
        const progressText =
          roadmap.length > 0
            ? roadmap
                .slice(0, 4)
                .map((w) => {
                  const tasks = Array.isArray(w.tasks) ? w.tasks : [];
                  const done = tasks.filter((t) => Boolean(t.done)).length;
                  return `W${Number(w.weekNumber) || 1}:${done}/${tasks.length}`;
                })
                .join(', ')
            : 'Not started';

        const studentInput = [
          wrappedCards.length > 0 ? `Cards: ${wrappedCards.join('; ')}` : '',
          wrappedMessy ? `Own words: ${wrappedMessy}` : '',
          wrappedFollowUp ? `Follow-up: ${wrappedFollowUp}` : '',
        ]
          .filter(Boolean)
          .join('\n');

        const response = await generateWithResilientRetries(
          (modelName) =>
            ai.models.generateContent({
              model: modelName,
              contents:
                `Student: ${formatFocusedSnapshot(answers)}\n` +
                `Path: ${wrappedPathTitle || 'Not chosen yet'} | Progress: ${progressText}\n` +
                `Past doubts:\n${formatDoubtsSummary(pastDoubts)}\n\n` +
                `CURRENT DOUBT:\n${studentInput}`,
              config: {
                thinkingConfig: FAST_THINKING_CONFIG,
                systemInstruction:
                  'You are Doubt Decoder in Second Compass. Speak like a warm, honest senior engineering student—casual, kind, real, zero corporate jargon. ' +
                  `${PERSONALIZATION_RULE} ${SAFETY_SYSTEM_RULE}`,
                responseMimeType: 'application/json',
                responseSchema: DOUBT_DECODER_SCHEMA,
              },
            }),
          deps.retryDelaysMs,
          undefined,
          {
            feature: 'doubt-decoder',
            clientIp: getClientIp(req),
            dailyLimiter: deps.dailyLimiter,
            onAttemptLog: (log) => debugLogs.push(log),
          }
        );

        const decoded = safeParseJson<{
          whatYoureReallyAsking?: unknown;
          honestAnswer?: unknown;
          tinyStepToday?: unknown;
          followUps?: unknown;
        } | null>(response.text ?? '', null);

        if (
          !decoded?.whatYoureReallyAsking ||
          !decoded?.honestAnswer ||
          !decoded?.tinyStepToday
        ) {
          throw new Error('Malformed doubt response JSON.');
        }

        const payload = {
          decoded: {
            whatYoureReallyAsking: sanitizeText(
              decoded.whatYoureReallyAsking,
              340
            ),
            honestAnswer: sanitizeText(decoded.honestAnswer, 480),
            tinyStepToday: sanitizeText(decoded.tinyStepToday, 260),
            followUps: sanitizeStringArray(decoded.followUps, 3, 140),
          },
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
