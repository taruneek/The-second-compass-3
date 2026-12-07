import {
  Router,
  type Request,
  type RequestHandler,
  type Response,
} from 'express';
import { canonicalizePayload, type AsyncCache } from '../cache.ts';
import type { DailyGeminiCallLimiter } from '../dailyQuota.ts';
import type { GeminiAttemptLog, GeminiClientFactory } from '../gemini.ts';
import { getClientIp } from '../middleware/security.ts';
import {
  generateSuggestedPathsBatch,
  generateSuggestedPathsStream,
} from '../services/pathsService.ts';
import { sendRouteError, sendSseRouteError } from '../utils/routeHelpers.ts';
import { createSseChannel } from '../utils/sse.ts';
import {
  RequestValidationError,
  validateSuggestPathsBody,
} from '../validation.ts';

export interface PathsRouterDeps {
  getClient: GeminiClientFactory;
  cache: AsyncCache<unknown>;
  limiter: RequestHandler;
  dailyLimiter?: DailyGeminiCallLimiter;
  retryDelaysMs?: number[];
  includeDebug?: boolean;
}

async function handleSuggestPathsStream(
  req: Request,
  res: Response,
  deps: PathsRouterDeps
): Promise<void> {
  const includeDebug = deps.includeDebug !== false;
  let answers;
  try {
    ({ answers } = validateSuggestPathsBody(req.body));
  } catch (err) {
    const message =
      err instanceof RequestValidationError
        ? err.message
        : 'Missing student discovery answers.';
    res.status(400).json({ error: message });
    return;
  }

  const sse = createSseChannel(res);
  const cacheKey = `paths:${canonicalizePayload(answers)}`;
  const cachedPaths = await deps.cache.get(cacheKey);
  if (Array.isArray(cachedPaths) && cachedPaths.length > 0) {
    cachedPaths.forEach((pathItem, index) => {
      sse.sendEvent('path', { index, path: pathItem });
    });
    sse.sendEvent(
      'done',
      includeDebug
        ? { count: cachedPaths.length, cached: true, debugLogs: [] }
        : { count: cachedPaths.length, cached: true }
    );
    sse.end();
    return;
  }

  const debugLogs: GeminiAttemptLog[] = [];
  try {
    const collectedPaths = await generateSuggestedPathsStream({
      ai: deps.getClient(),
      answers,
      clientIp: getClientIp(req),
      dailyLimiter: deps.dailyLimiter,
      retryDelaysMs: deps.retryDelaysMs,
      sse,
      debugLogs,
      includeDebug,
    });
    if (collectedPaths.length > 0) {
      await deps.cache.set(cacheKey, collectedPaths);
    }
    sse.sendEvent(
      'done',
      includeDebug
        ? { count: collectedPaths.length, debugLogs }
        : { count: collectedPaths.length }
    );
    sse.end();
  } catch (err) {
    sendSseRouteError(sse, err, debugLogs, includeDebug);
  }
}

async function handleSuggestPaths(
  req: Request,
  res: Response,
  deps: PathsRouterDeps
): Promise<void> {
  const includeDebug = deps.includeDebug !== false;
  const debugLogs: GeminiAttemptLog[] = [];
  try {
    const { answers } = validateSuggestPathsBody(req.body);

    const cacheKey = `paths:${canonicalizePayload(answers)}`;
    const cached = await deps.cache.get(cacheKey);
    if (Array.isArray(cached) && cached.length > 0) {
      res.json(
        includeDebug
          ? { paths: cached, cached: true, debugLogs }
          : { paths: cached, cached: true }
      );
      return;
    }

    const paths = await generateSuggestedPathsBatch({
      ai: deps.getClient(),
      answers,
      clientIp: getClientIp(req),
      dailyLimiter: deps.dailyLimiter,
      retryDelaysMs: deps.retryDelaysMs,
      debugLogs,
    });
    await deps.cache.set(cacheKey, paths);
    res.json(
      includeDebug
        ? { paths, cached: false, debugLogs }
        : { paths, cached: false }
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

export function createPathsRouter(deps: PathsRouterDeps): Router {
  const router = Router();
  router.post('/suggest-paths-stream', deps.limiter, (req, res) =>
    handleSuggestPathsStream(req, res, deps)
  );
  router.post('/suggest-paths', deps.limiter, (req, res) =>
    handleSuggestPaths(req, res, deps)
  );
  return router;
}
