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
import { normalizeWeekObj } from '../normalizers.ts';
import { ADAPT_WEEK_SCHEMA } from '../prompts.ts';
import { buildSafeAgentChatReply, detectDistressSignal } from '../safety.ts';
import {
  buildAdaptWeekPrompt,
  buildAgentChatPrompts,
} from '../services/agentContext.ts';
import { sendRouteError } from '../utils/routeHelpers.ts';
import {
  RequestValidationError,
  validateAdaptWeekBody,
  validateAgentChatBody,
} from '../validation.ts';
import { isTechnicalCareerPath } from '../../src/utils/pathDomain.ts';
import { safeParseJson, sanitizeText } from '../../src/utils/sanitize.ts';

export interface AgentRouterDeps {
  getClient: GeminiClientFactory;
  limiter: RequestHandler;
  dailyLimiter?: DailyGeminiCallLimiter;
  retryDelaysMs?: number[];
  includeDebug?: boolean;
}

async function handleAdaptWeek(
  req: Request,
  res: Response,
  deps: AgentRouterDeps
): Promise<void> {
  const includeDebug = deps.includeDebug !== false;
  const debugLogs: GeminiAttemptLog[] = [];
  try {
    const validated = validateAdaptWeekBody(req.body);
    const { targetWeekNum, contents, systemInstruction } = buildAdaptWeekPrompt(
      {
        answers: validated.answers,
        pathTitle: validated.pathTitle,
        currentWeek: validated.currentWeek,
        nextWeek: validated.nextWeek,
        pastDoubts: validated.pastDoubts,
        honestMode: validated.honestMode,
      }
    );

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
            responseSchema: ADAPT_WEEK_SCHEMA,
          },
        }),
      deps.retryDelaysMs,
      undefined,
      {
        feature: 'agent-plan',
        clientIp: getClientIp(req),
        dailyLimiter: deps.dailyLimiter,
        onAttemptLog: (log) => debugLogs.push(log),
      }
    );

    const parsed = safeParseJson<{
      adaptationReason?: unknown;
      updatedWeek?: Record<string, unknown>;
    } | null>(response.text ?? '', null);

    if (!parsed?.updatedWeek || !parsed?.adaptationReason) {
      throw new Error('Malformed adaptation JSON.');
    }

    const isTechnical = isTechnicalCareerPath({
      title: String(validated.pathTitle ?? ''),
    });
    const normalizedWeek = {
      ...normalizeWeekObj(parsed.updatedWeek, targetWeekNum, isTechnical),
      adaptationNote: sanitizeText(parsed.adaptationReason, 450),
    };

    res.json(
      includeDebug
        ? {
            adaptationReason: normalizedWeek.adaptationNote,
            updatedWeek: normalizedWeek,
            debugLogs,
          }
        : {
            adaptationReason: normalizedWeek.adaptationNote,
            updatedWeek: normalizedWeek,
          }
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

async function handleAgentChat(
  req: Request,
  res: Response,
  deps: AgentRouterDeps
): Promise<void> {
  const includeDebug = deps.includeDebug !== false;
  const debugLogs: GeminiAttemptLog[] = [];
  try {
    const validated = validateAgentChatBody(req.body);
    if (detectDistressSignal(validated.rawMessage)) {
      const safeReply = buildSafeAgentChatReply();
      res.json(
        includeDebug
          ? { reply: safeReply, safetyTriggered: true, debugLogs }
          : { reply: safeReply, safetyTriggered: true }
      );
      return;
    }

    const { systemInstruction, fullPrompt } = buildAgentChatPrompts(validated);

    const ai = deps.getClient();
    const response = await generateWithResilientRetries(
      (modelName) =>
        ai.models.generateContent({
          model: modelName,
          contents: fullPrompt,
          config: {
            thinkingConfig: FAST_THINKING_CONFIG,
            systemInstruction,
          },
        }),
      deps.retryDelaysMs,
      undefined,
      {
        feature: 'agent-chat',
        clientIp: getClientIp(req),
        dailyLimiter: deps.dailyLimiter,
        onAttemptLog: (log) => debugLogs.push(log),
      }
    );

    const reply = (response.text ?? '').trim();
    if (!reply) {
      throw new Error('Empty reply returned.');
    }
    res.json(includeDebug ? { reply, debugLogs } : { reply });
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

export function createAgentRouter(deps: AgentRouterDeps): Router {
  const router = Router();
  router.post('/adapt-week', deps.limiter, (req, res) =>
    handleAdaptWeek(req, res, deps)
  );
  router.post('/agent-chat', deps.limiter, (req, res) =>
    handleAgentChat(req, res, deps)
  );
  return router;
}
