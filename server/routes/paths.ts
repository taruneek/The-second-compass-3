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
import type { CareerPathSuggestion } from '../../src/types/career.ts';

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
  let excludePaths: string[];
  let forceRefresh: boolean;
  try {
    ({ answers, excludePaths, forceRefresh } = validateSuggestPathsBody(
      req.body
    ));
  } catch (err) {
    const message =
      err instanceof RequestValidationError
        ? err.message
        : 'Missing student discovery answers.';
    res.status(400).json({ error: message });
    return;
  }

  const sse = createSseChannel(res);
  const cacheKey = `paths:${canonicalizePayload({ answers, excludePaths })}`;
  if (!forceRefresh) {
    const cachedPaths = await readCachedResponse<CareerPathSuggestion[]>(
      deps.cache,
      'paths',
      cacheKey
    );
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
  }

  const debugLogs: GeminiAttemptLog[] = [];
  const inflightKey = forceRefresh ? `${cacheKey}:refresh` : cacheKey;
  let streamedDirectly = false;
  try {
    const result = await coalesceInFlight(inflightKey, async () => {
      streamedDirectly = true;
      const collectedPaths = await generateSuggestedPathsStream({
        ai: deps.getClient(),
        answers,
        excludePaths,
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
      return { paths: collectedPaths, debugLogs };
    });

    if (!streamedDirectly) {
      result.paths.forEach((pathItem, index) => {
        sse.sendEvent('path', { index, path: pathItem });
      });
    }

    const doneLogs = streamedDirectly ? debugLogs : result.debugLogs;
    sse.sendEvent(
      'done',
      includeDebug
        ? { count: result.paths.length, debugLogs: doneLogs }
        : { count: result.paths.length }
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
    const { answers, excludePaths, forceRefresh } = validateSuggestPathsBody(
      req.body
    );

    const cacheKey = `paths:${canonicalizePayload({ answers, excludePaths })}`;
    if (!forceRefresh) {
      const cached = await readCachedResponse<CareerPathSuggestion[]>(
        deps.cache,
        'paths',
        cacheKey
      );
      if (Array.isArray(cached) && cached.length > 0) {
        res.json(
          includeDebug
            ? { paths: cached, cached: true, debugLogs }
            : { paths: cached, cached: true }
        );
        return;
      }
    }

    const inflightKey = forceRefresh ? `${cacheKey}:refresh` : cacheKey;
    const result = await coalesceInFlight(inflightKey, async () => {
      const paths = await generateSuggestedPathsBatch({
        ai: deps.getClient(),
        answers,
        excludePaths,
        clientIp: getClientIp(req),
        dailyLimiter: deps.dailyLimiter,
        retryDelaysMs: deps.retryDelaysMs,
        debugLogs,
      });
      await deps.cache.set(cacheKey, paths);
      return { paths, debugLogs };
    });

    res.json(
      includeDebug
        ? { paths: result.paths, cached: false, debugLogs: result.debugLogs }
        : { paths: result.paths, cached: false }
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
