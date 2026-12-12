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
  wrapStudentInput,
  wrapStudentInputArray,
} from '../prompts.ts';
import { sendRouteError } from '../utils/routeHelpers.ts';
import {
  RequestValidationError,
  validateOpportunitiesBody,
} from '../validation.ts';
import type {
  OpportunityCategory,
  OpportunityItem,
  OpportunityRadarResult,
  OpportunityReadiness,
  OpportunitySourceLink,
} from '../../src/types/career.ts';
import {
  extractCompletedArrayObjects,
  safeParseJson,
  sanitizeText,
} from '../../src/utils/sanitize.ts';

export interface OpportunitiesRouterDeps {
  getClient: GeminiClientFactory;
  cache: AsyncCache<unknown>;
  limiter: RequestHandler;
  dailyLimiter?: DailyGeminiCallLimiter;
  retryDelaysMs?: number[];
  includeDebug?: boolean;
}

interface GroundingChunkLike {
  web?: {
    uri?: unknown;
    title?: unknown;
  };
}

interface GroundedResponseLike {
  text?: string;
  candidates?: Array<{
    groundingMetadata?: {
      groundingChunks?: GroundingChunkLike[];
    };
  }>;
}

const PORTAL_FALLBACK_BY_CATEGORY: Record<
  Exclude<OpportunityCategory, 'all'>,
  string
> = {
  hackathon: 'https://devfolio.co/hackathons',
  internship: 'https://unstop.com/internships',
  opensource: 'https://summerofcode.withgoogle.com/',
  competition: 'https://www.sih.gov.in/',
};

const CURATED_OPPORTUNITY_DOMAINS: readonly string[] = [
  'devfolio.co',
  'mlh.io',
  'majorleaguehacking.com',
  'unstop.com',
  'internshala.com',
  'summerofcode.withgoogle.com',
  'gssoc.girlscript.tech',
  'girlscript.tech',
  'sih.gov.in',
  'kaggle.com',
  'github.com',
  'hackerearth.com',
  'hackerrank.com',
  'leetcode.com',
  'codechef.com',
  'codeforces.com',
  'devpost.com',
  'dorahacks.io',
  'ethglobal.com',
  'outreachy.org',
  'linuxfoundation.org',
  'cncf.io',
  'buildspace.so',
  'wellfound.com',
  'aicte-india.org',
  'mygov.in',
  'hackclub.com',
  'encode.club',
];

function isHostnameInAllowlist(
  hostname: string,
  allowlist: Iterable<string>
): boolean {
  const lower = hostname.toLowerCase();
  for (const domain of allowlist) {
    if (lower === domain || lower.endsWith(`.${domain}`)) {
      return true;
    }
  }
  return false;
}

function sanitizeHttpsUrl(raw: unknown, fallback = ''): string {
  const cleaned = sanitizeText(raw, 360);
  if (!cleaned) {
    return fallback;
  }
  try {
    const parsed = new URL(cleaned);
    if (parsed.protocol !== 'https:' || parsed.username || parsed.password) {
      return fallback;
    }
    return parsed.toString();
  } catch {
    return fallback;
  }
}

function sanitizeOpportunityHttpsUrl(
  raw: unknown,
  fallback: string,
  groundedHosts: Set<string>
): string {
  const validHttps = sanitizeHttpsUrl(raw, '');
  if (!validHttps) {
    return fallback;
  }
  try {
    const parsed = new URL(validHttps);
    const hostname = parsed.hostname.toLowerCase();
    if (
      isHostnameInAllowlist(hostname, groundedHosts) ||
      isHostnameInAllowlist(hostname, CURATED_OPPORTUNITY_DOMAINS)
    ) {
      return validHttps;
    }
    return fallback;
  } catch {
    return fallback;
  }
}

function extractVerifiedSources(
  response: GroundedResponseLike
): OpportunitySourceLink[] {
  const chunks =
    response.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
  if (!Array.isArray(chunks)) {
    return [];
  }
  const seen = new Set<string>();
  const out: OpportunitySourceLink[] = [];
  for (const chunk of chunks) {
    const url = sanitizeHttpsUrl(chunk?.web?.uri, '');
    if (!url || seen.has(url)) {
      continue;
    }
    seen.add(url);
    out.push({
      title: sanitizeText(chunk?.web?.title, 100) || 'Verified source',
      url,
    });
    if (out.length >= 6) {
      break;
    }
  }
  return out;
}

function parseJsonObjectFromGroundedText(
  rawText: string
): Record<string, unknown> {
  const direct = safeParseJson<Record<string, unknown> | null>(rawText, null);
  if (direct && typeof direct === 'object' && !Array.isArray(direct)) {
    return direct;
  }

  const { objects } = extractCompletedArrayObjects(rawText, 0);
  for (const candidate of objects) {
    const parsed = safeParseJson<Record<string, unknown> | null>(
      candidate,
      null
    );
    if (
      parsed &&
      typeof parsed === 'object' &&
      !Array.isArray(parsed) &&
      Array.isArray(parsed.opportunities)
    ) {
      return parsed;
    }
  }
  return {};
}

function normalizeCategory(
  raw: unknown,
  requested: OpportunityCategory
): OpportunityItem['category'] {
  const lower = sanitizeText(raw, 30).toLowerCase();
  if (lower.includes('intern')) {
    return 'internship';
  }
  if (
    lower.includes('open') ||
    lower.includes('gsoc') ||
    lower.includes('oss')
  ) {
    return 'opensource';
  }
  if (lower.includes('comp') || lower.includes('challenge')) {
    return 'competition';
  }
  if (lower.includes('hack')) {
    return 'hackathon';
  }
  return requested === 'all' ? 'hackathon' : requested;
}

function normalizeReadiness(raw: unknown): OpportunityReadiness {
  const lower = sanitizeText(raw, 40).toLowerCase();
  if (lower.includes('now')) {
    return 'Apply now';
  }
  if (lower.includes('portfolio') || lower.includes('build')) {
    return 'Build portfolio first';
  }
  return 'Ready after Week 2';
}

function normalizeOpportunitiesResult(
  raw: Record<string, unknown>,
  params: {
    careerTitle: string;
    category: OpportunityCategory;
    verifiedSources: OpportunitySourceLink[];
  }
): OpportunityRadarResult {
  const rawList = Array.isArray(raw.opportunities) ? raw.opportunities : [];
  const usedLiveSearch = params.verifiedSources.length > 0;
  const groundedHosts = new Set<string>();
  for (const src of params.verifiedSources) {
    try {
      groundedHosts.add(new URL(src.url).hostname.toLowerCase());
    } catch {
      // Ignore malformed verified source URL
    }
  }

  const opportunities: OpportunityItem[] = rawList
    .slice(0, 6)
    .map((item, idx): OpportunityItem | null => {
      if (!item || typeof item !== 'object') {
        return null;
      }
      const rec = item as Record<string, unknown>;
      const title = sanitizeText(rec.title, 120);
      if (!title) {
        return null;
      }
      const category = normalizeCategory(rec.category, params.category);
      const fallbackUrl =
        params.verifiedSources[idx]?.url ||
        PORTAL_FALLBACK_BY_CATEGORY[category];
      const url = sanitizeOpportunityHttpsUrl(
        rec.url,
        fallbackUrl,
        groundedHosts
      );

      return {
        id: sanitizeText(rec.id, 70) || `opp-${category}-${idx + 1}`,
        title,
        organizer:
          sanitizeText(rec.organizer, 90) || 'Student & Tech Community',
        category,
        timingOrWindow:
          sanitizeText(rec.timingOrWindow, 70) || 'Check current cycle',
        mode: sanitizeText(rec.mode, 60) || 'Online / Hybrid',
        fitReason:
          sanitizeText(rec.fitReason, 320) ||
          `Matches your ${params.careerTitle} direction and beginner-friendly build focus.`,
        readiness: normalizeReadiness(rec.readiness),
        firstStep:
          sanitizeText(rec.firstStep, 220) ||
          'Open the portal, verify first-year eligibility, and bookmark the deadline.',
        honestRealityCheck:
          sanitizeText(rec.honestRealityCheck, 240) ||
          'First-years may face tougher competition—use it primarily to ship a public project.',
        url,
        isLiveGrounded: usedLiveSearch,
      };
    })
    .filter((item): item is OpportunityItem => item !== null);

  return {
    careerTitle: params.careerTitle,
    generatedAt: new Date().toISOString(),
    summaryNote:
      sanitizeText(raw.summaryNote, 280) ||
      `Matched to ${params.careerTitle} for a first-year engineering student.`,
    opportunities,
    verifiedSources: params.verifiedSources,
    usedLiveSearch,
  };
}

export function createOpportunitiesRouter(
  deps: OpportunitiesRouterDeps
): Router {
  const router = Router();
  const includeDebug = deps.includeDebug ?? true;

  router.post(
    '/find-opportunities',
    deps.limiter,
    async (req: Request, res: Response) => {
      const attemptLogs: GeminiAttemptLog[] = [];
      try {
        const parsed = validateOpportunitiesBody(req.body);
        const cacheKey = `opportunities:${canonicalizePayload({
          careerTitle: parsed.careerTitle,
          category: parsed.category,
          answers: parsed.answers,
          roadmapSkills: parsed.roadmapSkills,
          locationHint: parsed.locationHint,
        })}`;

        if (!parsed.forceRefresh) {
          const cached = await readCachedResponse<OpportunityRadarResult>(
            deps.cache,
            'opportunities',
            cacheKey
          );
          if (cached) {
            res.json({
              result: cached,
              cached: true,
              ...(includeDebug ? { debugLogs: [] } : {}),
            });
            return;
          }
        }

        const todayIso = new Date().toISOString().slice(0, 10);
        const studentSnapshot = formatFocusedSnapshot(parsed.answers);
        const safeCareer = wrapStudentInput(parsed.careerTitle, 100);
        const safeDomain = wrapStudentInput(
          parsed.chosenPath?.domainLabel || '',
          60
        );
        const safeSkills =
          parsed.roadmapSkills.length > 0
            ? wrapStudentInputArray(parsed.roadmapSkills, 60)
            : wrapStudentInputArray(parsed.chosenPath?.skillsNeeded ?? [], 45);
        const categoryFocus =
          parsed.category === 'all'
            ? 'a balanced mix of beginner hackathons, first-year-friendly internships or micro-internships, beginner open-source programs, and college/national competitions'
            : `opportunities specifically in the "${parsed.category}" category`;

        const promptText =
          `Today's date: ${todayIso}.\n` +
          `Region preference: ${wrapStudentInput(parsed.locationHint, 80)}.\n` +
          `Student profile: ${studentSnapshot}\n` +
          `Target career path: ${safeCareer}${safeDomain ? ` (${safeDomain})` : ''}\n` +
          (safeSkills ? `Active roadmap skills: ${safeSkills}\n` : '') +
          `Use Google Search to find 4 to 5 real, current or upcoming ${categoryFocus} suited for a first-year engineering student exploring this path.\n` +
          'Return ONLY a single valid JSON object (no prose before or after) with this exact shape:\n' +
          '{\n' +
          '  "summaryNote": "1-2 short honest sentences summarizing the current landscape for this path",\n' +
          '  "opportunities": [\n' +
          '    {\n' +
          '      "id": "kebab-case-id",\n' +
          '      "title": "Exact program or hackathon name",\n' +
          '      "organizer": "Organization or platform name",\n' +
          '      "category": "hackathon" | "internship" | "opensource" | "competition",\n' +
          '      "timingOrWindow": "Current dates, rolling status, or typical annual window",\n' +
          '      "mode": "Online / Hybrid / City",\n' +
          '      "fitReason": "1-2 sentences tying this directly to their career path and skills",\n' +
          '      "readiness": "Apply now" | "Ready after Week 2" | "Build portfolio first",\n' +
          '      "firstStep": "1 concrete action they can take today",\n' +
          '      "honestRealityCheck": "1 candid sentence on first-year odds or what to watch out for",\n' +
          '      "url": "https://... official page or registration portal found via search"\n' +
          '    }\n' +
          '  ]\n' +
          '}';

        const inflightKey = parsed.forceRefresh
          ? `${cacheKey}:refresh`
          : cacheKey;
        const coalesced = await coalesceInFlight(inflightKey, async () => {
          const client = deps.getClient();
          const response = (await generateWithResilientRetries(
            async (modelName) =>
              client.models.generateContent({
                model: modelName,
                contents: promptText,
                config: {
                  thinkingConfig: FAST_THINKING_CONFIG,
                  tools: [{ googleSearch: {} }],
                  systemInstruction:
                    'You are Second Compass, a practical, honest career companion for first-year engineering students. ' +
                    'Use Google Search grounding to verify real, current hackathons, beginner internships, open-source programs, and student competitions. ' +
                    'Never invent fake deadlines or fake URLs—if a specific cohort has not opened yet, state its real status or typical cycle honestly. ' +
                    `Be candid about first-year internship competition. ${PROMPT_INJECTION_GUARD} ` +
                    'Output ONLY valid JSON matching the requested keys.',
                },
              }),
            deps.retryDelaysMs,
            undefined,
            {
              feature: 'opportunities',
              clientIp: getClientIp(req),
              dailyLimiter: deps.dailyLimiter,
              onAttemptLog: (log) => attemptLogs.push(log),
            }
          )) as GroundedResponseLike;

          const verifiedSources = extractVerifiedSources(response);
          if (verifiedSources.length === 0) {
            throw Object.assign(
              new Error(
                'Live web search returned no verified source links for current hackathons or internships. Verified event data requires an official listings feed.'
              ),
              { status: 502 }
            );
          }

          const parsedJson = parseJsonObjectFromGroundedText(
            response.text || ''
          );
          const normalized = normalizeOpportunitiesResult(parsedJson, {
            careerTitle: parsed.careerTitle,
            category: parsed.category,
            verifiedSources,
          });

          if (normalized.opportunities.length === 0) {
            throw Object.assign(
              new Error(
                'Could not extract opportunity listings from the search response. Please try again.'
              ),
              { status: 502 }
            );
          }

          await deps.cache.set(cacheKey, normalized);
          return { normalized, attemptLogs };
        });

        res.json({
          result: coalesced.normalized,
          ...(includeDebug ? { debugLogs: coalesced.attemptLogs } : {}),
        });
      } catch (err: unknown) {
        if (err instanceof RequestValidationError) {
          res.status(err.status).json({ error: err.message });
          return;
        }
        if (
          err instanceof Error &&
          (err as { status?: unknown }).status === 502
        ) {
          res
            .status(502)
            .json(
              includeDebug
                ? { error: err.message, debugLogs: attemptLogs }
                : { error: err.message }
            );
          return;
        }
        sendRouteError(res, err, attemptLogs, includeDebug);
      }
    }
  );

  return router;
}
