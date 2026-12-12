import { computeAnswersHash } from '../data/questions';
import type {
  AdaptationRecord,
  CareerPathSuggestion,
  ChatMessage,
  DiscoverAnswers,
  DoubtDecodedResponse,
  DoubtEntry,
  ExploredCareerDetails,
  GeminiCallAttemptLog,
  OpportunityCategory,
  OpportunityRadarResult,
  RoadmapWeek,
  TriedTaskEntry,
  TryItTaskPayload,
} from '../types/career';
import { FRIENDLY_BUSY_ERROR } from '../utils/errors';
import { sanitizeText } from '../utils/sanitize';
import { recordGeminiAttemptLogs } from './debugLog';
import {
  CSRF_REQUEST_HEADERS,
  dedupeInFlight,
  fetchStreamResponse,
  logClientNetworkFailure,
  postJson,
  runWithClientConcurrencyLimit,
} from './httpClient';
import { consumeSseStream } from './sse';

export { CSRF_REQUEST_HEADERS, consumeSseStream };

export async function streamSuggestedPaths(
  answers: DiscoverAnswers,
  callbacks: {
    onPath: (path: CareerPathSuggestion) => void;
    excludePaths?: string[];
    forceRefresh?: boolean;
    signal?: AbortSignal;
  }
): Promise<CareerPathSuggestion[]> {
  const answersHash = computeAnswersHash(answers);
  const excludeKey = (callbacks.excludePaths ?? []).join('|');
  const dedupeKey = callbacks.forceRefresh
    ? `stream-paths-refresh:${answersHash}:${excludeKey}`
    : `stream-paths:${answersHash}:${excludeKey}`;
  let streamedLocally = false;

  const result = await dedupeInFlight(
    dedupeKey,
    (sharedSignal) =>
      runWithClientConcurrencyLimit(async () => {
        streamedLocally = true;
        const payload = {
          answers,
          ...(callbacks.excludePaths && callbacks.excludePaths.length > 0
            ? { excludePaths: callbacks.excludePaths }
            : {}),
          ...(callbacks.forceRefresh ? { forceRefresh: true } : {}),
        };
        const { res, startedAt } = await fetchStreamResponse(
          '/api/suggest-paths-stream',
          payload,
          'paths',
          sharedSignal
        );

        const collected: CareerPathSuggestion[] = [];
        let streamError: string | null = null;
        let sawServerDebug = false;

        await consumeSseStream(res, (eventName, eventPayload) => {
          if (eventName === 'debug' && eventPayload.log) {
            sawServerDebug = true;
            recordGeminiAttemptLogs([eventPayload.log as GeminiCallAttemptLog]);
          } else if (eventName === 'path' && eventPayload.path) {
            const pathItem = eventPayload.path as CareerPathSuggestion;
            collected.push(pathItem);
            callbacks.onPath(pathItem);
          } else if (
            eventName === 'done' &&
            Array.isArray(eventPayload.debugLogs)
          ) {
            sawServerDebug = true;
            recordGeminiAttemptLogs(
              eventPayload.debugLogs as GeminiCallAttemptLog[]
            );
          } else if (eventName === 'error') {
            if (Array.isArray(eventPayload.debugLogs)) {
              sawServerDebug = true;
              recordGeminiAttemptLogs(
                eventPayload.debugLogs as GeminiCallAttemptLog[]
              );
            }
            streamError =
              typeof eventPayload.error === 'string'
                ? eventPayload.error
                : FRIENDLY_BUSY_ERROR;
          }
        });

        if (streamError && collected.length === 0) {
          if (!sawServerDebug) {
            logClientNetworkFailure('paths', 503, streamError, startedAt);
          }
          throw new Error(streamError);
        }
        if (collected.length === 0) {
          if (!sawServerDebug) {
            logClientNetworkFailure(
              'paths',
              500,
              'Empty path stream',
              startedAt
            );
          }
          throw new Error(FRIENDLY_BUSY_ERROR);
        }

        return collected;
      }),
    callbacks.signal
  );

  if (!streamedLocally) {
    result.forEach((item) => callbacks.onPath(item));
  }
  return result;
}

export async function streamRoadmapWeek(
  params: {
    answers: DiscoverAnswers;
    chosenPath: CareerPathSuggestion;
    weekNumber: number;
    weekOneContext?: string;
  },
  callbacks?: {
    onPartialTheme?: (theme: string) => void;
    signal?: AbortSignal;
  }
): Promise<RoadmapWeek> {
  const feature = `roadmap-week-${params.weekNumber}`;
  const dedupeKey = `stream-week:${params.chosenPath.id}:${computeAnswersHash(params.answers)}:${params.weekNumber}`;

  return dedupeInFlight(
    dedupeKey,
    (sharedSignal) =>
      runWithClientConcurrencyLimit(async () => {
        const { res } = await fetchStreamResponse(
          '/api/generate-roadmap-week-stream',
          params,
          feature,
          sharedSignal
        );

        let resolvedWeek: RoadmapWeek | null = null;
        let streamError: string | null = null;

        await consumeSseStream(res, (eventName, payload) => {
          if (eventName === 'debug' && payload.log) {
            recordGeminiAttemptLogs([payload.log as GeminiCallAttemptLog]);
          } else if (
            eventName === 'partial' &&
            typeof payload.theme === 'string'
          ) {
            callbacks?.onPartialTheme?.(payload.theme);
          } else if (eventName === 'week' && payload.week) {
            if (Array.isArray(payload.debugLogs)) {
              recordGeminiAttemptLogs(
                payload.debugLogs as GeminiCallAttemptLog[]
              );
            }
            resolvedWeek = payload.week as RoadmapWeek;
          } else if (eventName === 'error') {
            if (Array.isArray(payload.debugLogs)) {
              recordGeminiAttemptLogs(
                payload.debugLogs as GeminiCallAttemptLog[]
              );
            }
            streamError =
              typeof payload.error === 'string'
                ? payload.error
                : FRIENDLY_BUSY_ERROR;
          }
        });

        if (resolvedWeek) {
          return resolvedWeek;
        }
        throw new Error(streamError || FRIENDLY_BUSY_ERROR);
      }),
    callbacks?.signal
  );
}

export async function fetchRoadmapWeek(
  params: {
    answers: DiscoverAnswers;
    chosenPath: CareerPathSuggestion;
    weekNumber: number;
    weekOneContext?: string;
  },
  options?: { signal?: AbortSignal }
): Promise<RoadmapWeek> {
  const dedupeKey = `week:${params.chosenPath.id}:${computeAnswersHash(params.answers)}:${params.weekNumber}`;
  const data = await postJson<{ week: RoadmapWeek }>(
    '/api/generate-roadmap-week',
    params,
    `roadmap-week-${params.weekNumber}`,
    { dedupeKey, signal: options?.signal }
  );
  return data.week;
}

export async function fetchRoadmapBatch(
  params: {
    answers: DiscoverAnswers;
    chosenPath: CareerPathSuggestion;
  },
  options?: { signal?: AbortSignal }
): Promise<RoadmapWeek[]> {
  const dedupeKey = `roadmap-batch:${params.chosenPath.id}:${computeAnswersHash(params.answers)}`;
  const data = await postJson<{ weeks: RoadmapWeek[] }>(
    '/api/generate-roadmap-batch',
    params,
    'roadmap-batch',
    { dedupeKey, signal: options?.signal }
  );
  return data.weeks;
}

export async function fetchAdaptedWeek(
  params: {
    answers: DiscoverAnswers;
    chosenPath: CareerPathSuggestion;
    currentWeek: RoadmapWeek;
    nextWeek: RoadmapWeek | null;
    pastDoubts: DoubtEntry[];
    honestMode: boolean;
  },
  options?: { signal?: AbortSignal }
): Promise<{ adaptationReason: string; updatedWeek: RoadmapWeek }> {
  return postJson<{ adaptationReason: string; updatedWeek: RoadmapWeek }>(
    '/api/adapt-week',
    params,
    'agent-plan',
    {
      dedupeKey: `adapt:${params.chosenPath.id}:${params.currentWeek.weekNumber}:${computeAnswersHash(params.answers)}`,
      signal: options?.signal,
    }
  );
}

export async function sendAgentChat(
  params: {
    answers: DiscoverAnswers;
    chosenPath: CareerPathSuggestion | null;
    roadmap: RoadmapWeek[];
    activeWeekNumber: number;
    adaptationHistory: AdaptationRecord[];
    pastDoubts: DoubtEntry[];
    triedTasks?: TriedTaskEntry[];
    screenContext?: {
      stage: string;
      exploredCareerTitle?: string | null;
    };
    honestMode: boolean;
    chatHistory: ChatMessage[];
    message: string;
  },
  options?: { signal?: AbortSignal }
): Promise<string> {
  const cleanMessage = sanitizeText(params.message, 600);
  const data = await postJson<{ reply: string }>(
    '/api/agent-chat',
    { ...params, message: cleanMessage },
    'agent-chat',
    { signal: options?.signal }
  );
  return data.reply;
}

export async function decodeDoubt(
  params: {
    selectedCards: string[];
    messyText: string;
    followUpQuestion?: string;
    answers: DiscoverAnswers;
    chosenPath: CareerPathSuggestion | null;
    roadmap: RoadmapWeek[];
    pastDoubts: DoubtEntry[];
  },
  options?: { signal?: AbortSignal }
): Promise<DoubtDecodedResponse> {
  const cleanMessy = sanitizeText(params.messyText, 500);
  const dedupeKey = `doubt:${params.selectedCards.join('|')}:${cleanMessy}:${params.followUpQuestion ?? ''}`;
  const data = await postJson<{ decoded: DoubtDecodedResponse }>(
    '/api/decode-doubt',
    { ...params, messyText: cleanMessy },
    'doubt-decoder',
    { dedupeKey, signal: options?.signal }
  );
  return data.decoded;
}

export async function fetchExploreCareer(
  params: {
    careerId: string;
    careerTitle: string;
    domainLabel?: string;
    answers?: DiscoverAnswers;
  },
  options?: { signal?: AbortSignal }
): Promise<ExploredCareerDetails> {
  const data = await postJson<{ career: ExploredCareerDetails }>(
    '/api/explore-career',
    params,
    'explore-career',
    {
      dedupeKey: `explore:${params.careerId}`,
      signal: options?.signal,
    }
  );
  return data.career;
}

export async function fetchTryItTask(
  params: {
    careerId: string;
    careerTitle: string;
    answers?: DiscoverAnswers;
  },
  options?: { signal?: AbortSignal }
): Promise<TryItTaskPayload> {
  const data = await postJson<{ task: TryItTaskPayload }>(
    '/api/try-it-task',
    params,
    'try-it-task',
    {
      dedupeKey: `try-it-task:${params.careerId}`,
      signal: options?.signal,
    }
  );
  return data.task;
}

export async function submitTryItFeedback(
  params: {
    careerTitle: string;
    taskTitle: string;
    prompt: string;
    userAnswer: string;
  },
  options?: { signal?: AbortSignal }
): Promise<{ feedback: string; whatWorked: string }> {
  const cleanAnswer = sanitizeText(params.userAnswer, 1000);
  return postJson<{ feedback: string; whatWorked: string }>(
    '/api/try-it-feedback',
    { ...params, userAnswer: cleanAnswer },
    'try-it-feedback',
    { signal: options?.signal }
  );
}

export async function findOpportunities(
  params: {
    careerTitle: string;
    chosenPath?: CareerPathSuggestion | null;
    answers?: DiscoverAnswers;
    category?: OpportunityCategory;
    roadmapSkills?: string[];
    locationHint?: string;
    forceRefresh?: boolean;
  },
  options?: { signal?: AbortSignal }
): Promise<OpportunityRadarResult> {
  const category = params.category ?? 'all';
  const dedupeKey = `opportunities:${params.careerTitle}:${category}:${params.locationHint ?? 'default'}`;
  const data = await postJson<{ result: OpportunityRadarResult }>(
    '/api/find-opportunities',
    params,
    'opportunities',
    {
      dedupeKey: params.forceRefresh ? undefined : dedupeKey,
      signal: options?.signal,
    }
  );
  return data.result;
}

export async function submitHelpfulFeedback(params: {
  targetType: 'path' | 'roadmap_week' | 'doubt' | 'app';
  targetId: string;
  rating: 'up' | 'down';
  comment?: string;
}): Promise<{ ok: boolean }> {
  const cleanComment = params.comment
    ? sanitizeText(params.comment, 300)
    : undefined;
  return postJson<{ ok: boolean }>(
    '/api/feedback',
    {
      targetType: params.targetType,
      targetId: sanitizeText(params.targetId, 80) || 'general',
      rating: params.rating,
      ...(cleanComment ? { comment: cleanComment } : {}),
    },
    'feedback'
  );
}
