import crypto from 'node:crypto';
import compression from 'compression';
import express, { type Express, type Request, type Response } from 'express';
import {
  DEFAULT_CACHE_TTL_MS,
  serverResponseCache,
  type AsyncCache,
} from './cache.ts';
import {
  DailyGeminiCallLimiter,
  defaultDailyGeminiLimiter,
  parseDailyCallCap,
} from './dailyQuota.ts';
import {
  GEMINI_ATTEMPT_TIMEOUT_MS,
  GEMINI_TOTAL_DEADLINE_MS,
  geminiSemaphore,
  getGeminiClient,
  MAX_CONCURRENT_PER_IP,
  MAX_CONCURRENT_TOTAL,
  PRIMARY_MODEL,
  type GeminiClientFactory,
} from './gemini.ts';
import {
  buildHelmetMiddleware,
  createOriginAndCsrfGuard,
  createRouteRateLimiters,
  type RateLimitOverrides,
} from './middleware/security.ts';
import { createAgentRouter } from './routes/agent.ts';
import { createDoubtRouter } from './routes/doubt.ts';
import { createExploreRouter } from './routes/explore.ts';
import { createFeedbackRouter, type FeedbackStore } from './routes/feedback.ts';
import { createOpportunitiesRouter } from './routes/opportunities.ts';
import { createPathsRouter } from './routes/paths.ts';
import { createRoadmapRouter } from './routes/roadmap.ts';
import { createTryItRouter } from './routes/tryIt.ts';

export interface CreateAppOptions {
  isDev?: boolean;
  requireOrigin?: boolean;
  diagnosticsToken?: string;
  getClient?: GeminiClientFactory;
  cache?: AsyncCache<unknown>;
  rateLimitOverrides?: RateLimitOverrides;
  retryDelaysMs?: number[];
  dailyCallCap?: number;
  dailyLimiter?: DailyGeminiCallLimiter;
  feedbackStore?: FeedbackStore;
}

function tokensMatch(provided: string | undefined, expected: string): boolean {
  if (!provided || !expected) {
    return false;
  }
  const a = Buffer.from(provided, 'utf8');
  const b = Buffer.from(expected, 'utf8');
  if (a.length !== b.length) {
    return false;
  }
  return crypto.timingSafeEqual(a, b);
}

export function createApp(options: CreateAppOptions = {}): Express {
  const isDev = options.isDev ?? process.env.NODE_ENV !== 'production';
  const diagnosticsToken =
    options.diagnosticsToken ?? process.env.DIAGNOSTICS_TOKEN ?? '';
  const getClient = options.getClient ?? getGeminiClient;
  const cache = options.cache ?? serverResponseCache;
  const limiters = createRouteRateLimiters(options.rateLimitOverrides);
  const dailyLimiter =
    options.dailyLimiter ??
    (options.dailyCallCap !== undefined
      ? new DailyGeminiCallLimiter(options.dailyCallCap)
      : process.env.GEMINI_DAILY_CALL_CAP !== undefined
        ? new DailyGeminiCallLimiter(
            parseDailyCallCap(process.env.GEMINI_DAILY_CALL_CAP)
          )
        : defaultDailyGeminiLimiter);

  const app = express();
  app.set('trust proxy', 1);

  app.use(
    compression({
      filter: (req: Request, res: Response) => {
        if (req.path.endsWith('-stream')) {
          return false;
        }
        return compression.filter(req, res);
      },
    })
  );

  app.use(buildHelmetMiddleware({ isDev }));
  app.use(express.json({ limit: '1mb' }));

  const handleHealthz = (_req: Request, res: Response) => {
    res.set('Cache-Control', 'no-store');
    res.json({
      ok: true,
      uptimeSec: Math.round(process.uptime()),
    });
  };
  app.get('/health', handleHealthz);
  app.get('/api/health', handleHealthz);
  app.get('/healthz', handleHealthz);
  app.get('/api/healthz', handleHealthz);

  // Non-sensitive runtime & model diagnostics (gated in production)
  app.get('/api/gemini-diagnostics', async (req: Request, res: Response) => {
    if (
      !isDev &&
      (!diagnosticsToken ||
        !tokensMatch(req.get('x-diagnostics-token'), diagnosticsToken))
    ) {
      res.status(404).json({ error: 'Not found' });
      return;
    }

    const cacheEntries = await cache.size();
    res.json({
      primaryModel: PRIMARY_MODEL,
      featureModels: {
        paths: PRIMARY_MODEL,
        roadmapWeeks: PRIMARY_MODEL,
        agentPlan: PRIMARY_MODEL,
        agentChat: PRIMARY_MODEL,
        doubtDecoder: PRIMARY_MODEL,
        exploreCareer: PRIMARY_MODEL,
        tryItTask: PRIMARY_MODEL,
        tryItFeedback: PRIMARY_MODEL,
        opportunities: PRIMARY_MODEL,
      },
      thinkingLevel: 'LOW',
      maxConcurrentCalls: MAX_CONCURRENT_PER_IP,
      maxConcurrentTotal: MAX_CONCURRENT_TOTAL,
      timeoutSeconds: Math.round(GEMINI_ATTEMPT_TIMEOUT_MS / 1000),
      totalDeadlineSeconds: Math.round(GEMINI_TOTAL_DEADLINE_MS / 1000),
      cacheTtlDays: Math.round(DEFAULT_CACHE_TTL_MS / (24 * 60 * 60 * 1000)),
      activeGeminiCalls: geminiSemaphore.getActiveCount(),
      queuedGeminiCalls: geminiSemaphore.getQueuedCount(),
      cacheEntries,
      hasApiKeyConfigured: Boolean(process.env.GEMINI_API_KEY),
      nodeEnv: process.env.NODE_ENV || 'development',
    });
  });

  // Enforce Origin + X-Requested-With guard on all POST /api/* routes
  app.use(
    '/api',
    createOriginAndCsrfGuard({ requireOrigin: options.requireOrigin })
  );

  app.use(
    '/api',
    createPathsRouter({
      getClient,
      cache,
      limiter: limiters.pathsLimiter,
      dailyLimiter,
      retryDelaysMs: options.retryDelaysMs,
      includeDebug: isDev,
    })
  );

  app.use(
    '/api',
    createRoadmapRouter({
      getClient,
      cache,
      limiter: limiters.roadmapLimiter,
      dailyLimiter,
      retryDelaysMs: options.retryDelaysMs,
      includeDebug: isDev,
    })
  );

  app.use(
    '/api',
    createAgentRouter({
      getClient,
      limiter: limiters.agentLimiter,
      dailyLimiter,
      retryDelaysMs: options.retryDelaysMs,
      includeDebug: isDev,
    })
  );

  app.use(
    '/api',
    createDoubtRouter({
      getClient,
      limiter: limiters.doubtLimiter,
      dailyLimiter,
      retryDelaysMs: options.retryDelaysMs,
      includeDebug: isDev,
    })
  );

  app.use(
    '/api',
    createExploreRouter({
      getClient,
      cache,
      limiter: limiters.exploreLimiter,
      dailyLimiter,
      retryDelaysMs: options.retryDelaysMs,
      includeDebug: isDev,
    })
  );

  app.use(
    '/api',
    createTryItRouter({
      getClient,
      cache,
      limiter: limiters.tryItLimiter,
      dailyLimiter,
      retryDelaysMs: options.retryDelaysMs,
      includeDebug: isDev,
    })
  );
  app.use(
    '/api',
    createOpportunitiesRouter({
      getClient,
      cache,
      limiter: limiters.opportunitiesLimiter,
      dailyLimiter,
      retryDelaysMs: options.retryDelaysMs,
      includeDebug: isDev,
    })
  );

  app.use(
    '/api',
    createFeedbackRouter({
      limiter: limiters.feedbackLimiter,
      store: options.feedbackStore,
    })
  );

  return app;
}
