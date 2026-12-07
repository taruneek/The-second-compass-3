import type { NextFunction, Request, RequestHandler, Response } from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import { createRateLimitStore } from '../cache.ts';

export const CSRF_HEADER_NAME = 'x-requested-with';
export const CSRF_HEADER_VALUE = 'SecondCompass';

export function getClientIp(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim().length > 0) {
    return forwarded.split(',')[0].trim();
  }
  return req.ip || req.socket.remoteAddress || 'unknown';
}

export function buildHelmetMiddleware(options?: {
  isDev?: boolean;
}): RequestHandler {
  const isDev = Boolean(options?.isDev);

  return helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: isDev
          ? ["'self'", "'unsafe-inline'", "'unsafe-eval'"]
          : ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
        fontSrc: ["'self'", 'https://fonts.gstatic.com'],
        imgSrc: ["'self'", 'data:', 'blob:'],
        connectSrc: isDev ? ["'self'", 'ws:', 'wss:'] : ["'self'"],
        manifestSrc: ["'self'"],
        workerSrc: ["'self'"],
        objectSrc: ["'none'"],
        baseUri: ["'self'"],
        frameAncestors: [
          "'self'",
          'https://aistudio.google.com',
          'https://*.usercontent.goog',
        ],
      },
    },
    crossOriginEmbedderPolicy: false,
    frameguard: false,
  });
}

function isExplicitlyAllowedOrigin(parsed: URL): boolean {
  const rawAllowed = process.env.ALLOWED_ORIGINS || '';
  if (!rawAllowed.trim()) {
    return false;
  }
  const normalizedOrigin = parsed.origin.toLowerCase();
  const normalizedHost = parsed.host.toLowerCase();
  const normalizedHostname = parsed.hostname.toLowerCase();

  const entries = rawAllowed
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);

  for (const entry of entries) {
    if (entry.includes('://')) {
      try {
        if (new URL(entry).origin.toLowerCase() === normalizedOrigin) {
          return true;
        }
      } catch {
        // Ignore malformed entry
      }
    } else {
      const lower = entry.toLowerCase();
      if (lower === normalizedHost || lower === normalizedHostname) {
        return true;
      }
    }
  }
  return false;
}

function isTrustedHostPattern(hostname: string): boolean {
  const lower = hostname.toLowerCase();
  if (
    lower === 'localhost' ||
    lower === '127.0.0.1' ||
    lower === 'aistudio.google.com' ||
    lower.endsWith('.usercontent.goog') ||
    lower.endsWith('.run.app') ||
    lower.endsWith('.web.app') ||
    lower.endsWith('.firebaseapp.com')
  ) {
    return true;
  }
  const extraHosts = (process.env.ALLOWED_ORIGIN_HOSTS || '')
    .split(',')
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);
  return extraHosts.includes(lower);
}

export function isAllowedOrigin(origin: string, req: Request): boolean {
  try {
    const parsed = new URL(origin);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return false;
    }

    if (isExplicitlyAllowedOrigin(parsed)) {
      return true;
    }

    const directHost = (req.get('host') || '').trim();
    if (directHost && parsed.host === directHost) {
      return true;
    }

    const forwardedHost =
      typeof req.headers['x-forwarded-host'] === 'string'
        ? req.headers['x-forwarded-host'].split(',')[0].trim()
        : '';
    if (forwardedHost && parsed.host === forwardedHost) {
      try {
        const forwardedHostname = new URL(`https://${forwardedHost}`).hostname;
        if (
          isTrustedHostPattern(forwardedHostname) ||
          isExplicitlyAllowedOrigin(parsed)
        ) {
          return true;
        }
      } catch {
        return false;
      }
    }

    if (isTrustedHostPattern(parsed.hostname)) {
      return true;
    }

    return false;
  } catch {
    return false;
  }
}

export interface OriginCsrfGuardOptions {
  requireOrigin?: boolean;
}

function extractOriginFromReferer(referer: string): string | null {
  try {
    return new URL(referer).origin;
  } catch {
    return null;
  }
}

/**
 * Verifies the custom X-Requested-With header and Origin (or Referer fallback)
 * on POST /api/* mutations. In production, requests without Origin/Referer are rejected.
 */
export function createOriginAndCsrfGuard(
  options?: OriginCsrfGuardOptions
): RequestHandler {
  const requireOrigin =
    options?.requireOrigin ?? process.env.NODE_ENV === 'production';

  return (req: Request, res: Response, next: NextFunction): void => {
    if (req.method !== 'POST') {
      next();
      return;
    }

    const csrfHeader = req.get(CSRF_HEADER_NAME);
    if (csrfHeader !== CSRF_HEADER_VALUE) {
      res.status(403).json({
        error: 'Forbidden: missing required application request header.',
      });
      return;
    }

    const origin = req.get('origin');
    if (origin) {
      if (!isAllowedOrigin(origin, req)) {
        res.status(403).json({
          error: 'Forbidden: cross-origin request is not allowed.',
        });
        return;
      }
      next();
      return;
    }

    const referer = req.get('referer');
    if (referer) {
      const refererOrigin = extractOriginFromReferer(referer);
      if (!refererOrigin || !isAllowedOrigin(refererOrigin, req)) {
        res.status(403).json({
          error: 'Forbidden: cross-origin request is not allowed.',
        });
        return;
      }
      next();
      return;
    }

    if (requireOrigin) {
      res.status(403).json({
        error: 'Forbidden: missing required request origin.',
      });
      return;
    }

    next();
  };
}

export interface RateLimitOverrides {
  windowMs?: number;
  pathsMax?: number;
  roadmapMax?: number;
  agentMax?: number;
  doubtMax?: number;
  exploreMax?: number;
  tryItMax?: number;
  opportunitiesMax?: number;
  feedbackMax?: number;
  redisUrl?: string;
}

export interface RouteRateLimiters {
  pathsLimiter: RequestHandler;
  roadmapLimiter: RequestHandler;
  agentLimiter: RequestHandler;
  doubtLimiter: RequestHandler;
  exploreLimiter: RequestHandler;
  tryItLimiter: RequestHandler;
  opportunitiesLimiter: RequestHandler;
  feedbackLimiter: RequestHandler;
}

export function createRouteRateLimiters(
  overrides?: RateLimitOverrides
): RouteRateLimiters {
  const windowMs = overrides?.windowMs ?? 60_000;

  const makeLimiter = (prefix: string, max: number, message: string) => {
    const store = createRateLimitStore(prefix, overrides?.redisUrl);
    return rateLimit({
      windowMs,
      limit: max,
      standardHeaders: 'draft-8',
      legacyHeaders: false,
      keyGenerator: (req) => getClientIp(req),
      message: { error: message },
      ...(store ? { store } : {}),
    });
  };

  return {
    pathsLimiter: makeLimiter(
      'paths',
      overrides?.pathsMax ?? 12,
      'Too many career path requests in a short window. Please wait a moment and try again.'
    ),
    roadmapLimiter: makeLimiter(
      'roadmap',
      overrides?.roadmapMax ?? 24,
      'Too many roadmap requests in a short window. Please wait a moment and try again.'
    ),
    agentLimiter: makeLimiter(
      'agent',
      overrides?.agentMax ?? 24,
      'Too many career agent messages right now. Please pause briefly and try again.'
    ),
    doubtLimiter: makeLimiter(
      'doubt',
      overrides?.doubtMax ?? 18,
      'Too many Doubt Decoder requests right now. Please pause briefly and try again.'
    ),
    exploreLimiter: makeLimiter(
      'explore',
      overrides?.exploreMax ?? 24,
      'Too many career card requests right now. Please pause briefly and try again.'
    ),
    tryItLimiter: makeLimiter(
      'tryit',
      overrides?.tryItMax ?? 24,
      'Too many Try-it task requests right now. Please pause briefly and try again.'
    ),
    opportunitiesLimiter: makeLimiter(
      'opportunities',
      overrides?.opportunitiesMax ?? 18,
      'Too many opportunity search requests right now. Please pause briefly and try again.'
    ),
    feedbackLimiter: makeLimiter(
      'feedback',
      overrides?.feedbackMax ?? 30,
      'Too many feedback submissions right now. Thank you—please wait a moment.'
    ),
  };
}
