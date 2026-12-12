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
import { formatFocusedSnapshot } from '../prompts.ts';
import {
  generateSingleWeek,
  streamSingleWeek,
} from '../services/roadmapService.ts';
import { sendRouteError, sendSseRouteError } from '../utils/routeHelpers.ts';
import { createSseChannel } from '../utils/sse.ts';
import {
  RequestValidationError,
  validateRoadmapWeekBody,
} from '../validation.ts';
import type { RoadmapWeek } from '../../src/types/career.ts';

export interface RoadmapRouterDeps {
  getClient: GeminiClientFactory;
  cache: AsyncCache<unknown>;
  limiter: RequestHandler;
  dailyLimiter?: DailyGeminiCallLimiter;
  retryDelaysMs?: number[];
  includeDebug?: boolean;
}

async function handleWeekStream(
  req: Request,
  res: Response,
  deps: RoadmapRouterDeps
): Promise<void> {
  const includeDebug = deps.includeDebug !== false;
  let parsedReq;
  try {
    parsedReq = validateRoadmapWeekBody(req.body);
  } catch (err) {
    const message =
      err instanceof RequestValidationError
        ? err.message
        : 'Missing student profile or chosen career path.';
    res.status(400).json({ error: message });
    return;
  }

  const { answers, canonicalPath, weekNumber, weekOneContext } = parsedReq;
  const sse = createSseChannel(res);
  const cacheKey = `week:${canonicalizePayload({
    answers,
    path: canonicalPath,
    weekNumber,
    weekOneContext,
  })}`;

  const cachedWeek = await readCachedResponse<RoadmapWeek>(
    deps.cache,
    `roadmap-week-${weekNumber}`,
    cacheKey
  );
  if (cachedWeek) {
    sse.sendEvent(
      'week',
      includeDebug
        ? { week: cachedWeek, cached: true, debugLogs: [] }
        : { week: cachedWeek, cached: true }
    );
    sse.end();
    return;
  }

  const debugLogs: GeminiAttemptLog[] = [];
  let ranDirectly = false;
  try {
    const result = await coalesceInFlight(cacheKey, async () => {
      ranDirectly = true;
      const finalWeek = await streamSingleWeek({
        ai: deps.getClient(),
        clientIp: getClientIp(req),
        studentSnapshot: formatFocusedSnapshot(answers),
        canonicalPath,
        weekNumber,
        weekOneContext,
        dailyLimiter: deps.dailyLimiter,
        retryDelaysMs: deps.retryDelaysMs,
        sse,
        debugLogs,
        includeDebug,
      });
      await deps.cache.set(cacheKey, finalWeek);
      return { week: finalWeek, debugLogs };
    });

    const resolvedDebug = ranDirectly ? debugLogs : result.debugLogs;
    sse.sendEvent(
      'week',
      includeDebug
        ? { week: result.week, debugLogs: resolvedDebug }
        : { week: result.week }
    );
    sse.end();
  } catch (err) {
    sendSseRouteError(sse, err, debugLogs, includeDebug);
  }
}

async function handleSingleWeek(
  req: Request,
  res: Response,
  deps: RoadmapRouterDeps
): Promise<void> {
  const includeDebug = deps.includeDebug !== false;
  const debugLogs: GeminiAttemptLog[] = [];
  try {
    const parsedReq = validateRoadmapWeekBody(req.body);
    const { answers, canonicalPath, weekNumber, weekOneContext } = parsedReq;
    const cacheKey = `week:${canonicalizePayload({
      answers,
      path: canonicalPath,
      weekNumber,
      weekOneContext,
    })}`;
    const cached = await readCachedResponse<RoadmapWeek>(
      deps.cache,
      `roadmap-week-${weekNumber}`,
      cacheKey
    );
    if (cached) {
      res.json(
        includeDebug
          ? { week: cached, cached: true, debugLogs }
          : { week: cached, cached: true }
      );
      return;
    }

    const result = await coalesceInFlight(cacheKey, async () => {
      const week = await generateSingleWeek({
        ai: deps.getClient(),
        clientIp: getClientIp(req),
        studentSnapshot: formatFocusedSnapshot(answers),
        canonicalPath,
        weekNumber,
        weekOneContext,
        dailyLimiter: deps.dailyLimiter,
        retryDelaysMs: deps.retryDelaysMs,
        debugLogs,
      });
      await deps.cache.set(cacheKey, week);
      return { week, debugLogs };
    });

    res.json(
      includeDebug
        ? { week: result.week, cached: false, debugLogs: result.debugLogs }
        : { week: result.week, cached: false }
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

async function handleBatchWeeks(
  req: Request,
  res: Response,
  deps: RoadmapRouterDeps
): Promise<void> {
  const includeDebug = deps.includeDebug !== false;
  const debugLogs: GeminiAttemptLog[] = [];
  try {
    const parsedReq = validateRoadmapWeekBody(req.body);
    const { answers, canonicalPath } = parsedReq;
    const batchCacheKey = `roadmap-batch:${canonicalizePayload({
      answers,
      path: canonicalPath,
    })}`;
    const cachedBatch = await readCachedResponse<RoadmapWeek[]>(
      deps.cache,
      'roadmap-batch',
      batchCacheKey
    );
    if (Array.isArray(cachedBatch) && cachedBatch.length > 0) {
      res.json(
        includeDebug
          ? { weeks: cachedBatch, cached: true, debugLogs }
          : { weeks: cachedBatch, cached: true }
      );
      return;
    }

    const result = await coalesceInFlight(batchCacheKey, async () => {
      const ai = deps.getClient();
      const clientIp = getClientIp(req);
      const studentSnapshot = formatFocusedSnapshot(answers);
      const week1 = await generateSingleWeek({
        ai,
        clientIp,
        studentSnapshot,
        canonicalPath,
        weekNumber: 1,
        weekOneContext: '',
        dailyLimiter: deps.dailyLimiter,
        retryDelaysMs: deps.retryDelaysMs,
        debugLogs,
      });

      const weekOneContext = `${week1.theme} (${week1.project.title})`;
      const rest = await Promise.all(
        [2, 3, 4].map((weekNumber) =>
          generateSingleWeek({
            ai,
            clientIp,
            studentSnapshot,
            canonicalPath,
            weekNumber,
            weekOneContext,
            dailyLimiter: deps.dailyLimiter,
            retryDelaysMs: deps.retryDelaysMs,
            debugLogs,
          })
        )
      );

      const weeks = [week1, ...rest].sort(
        (a, b) => a.weekNumber - b.weekNumber
      );
      await deps.cache.set(batchCacheKey, weeks);
      return { weeks, debugLogs };
    });

    res.json(
      includeDebug
        ? { weeks: result.weeks, cached: false, debugLogs: result.debugLogs }
        : { weeks: result.weeks, cached: false }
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

export function createRoadmapRouter(deps: RoadmapRouterDeps): Router {
  const router = Router();
  router.post('/generate-roadmap-week-stream', deps.limiter, (req, res) =>
    handleWeekStream(req, res, deps)
  );
  router.post('/generate-roadmap-week', deps.limiter, (req, res) =>
    handleSingleWeek(req, res, deps)
  );
  router.post('/generate-roadmap-batch', deps.limiter, (req, res) =>
    handleBatchWeeks(req, res, deps)
  );
  return router;
}
