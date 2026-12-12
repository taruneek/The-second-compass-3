import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type Dispatch,
  type SetStateAction,
} from 'react';
import { computeAnswersHash } from '../data/questions';
import { fetchRoadmapWeek, streamRoadmapWeek } from '../services/api';
import type { CareerPathSuggestion, StudentState } from '../types/career';
import { isAbortError, toFriendlyErrorMessage } from '../utils/errors';
import {
  applyGeneratedWeekToState,
  buildWeekOneContext,
  resolveCachedRoadmapForPath,
} from '../utils/roadmapState';
import {
  useRoadmapWeekRetry,
  WEEK_RETRY_FALLBACK,
} from './useRoadmapWeekRetry';

interface UseRoadmapActionsParams {
  state: StudentState;
  setState: Dispatch<SetStateAction<StudentState>>;
  chosenPath: CareerPathSuggestion | null;
}

export function useRoadmapActions({
  state,
  setState,
  chosenPath,
}: UseRoadmapActionsParams) {
  const [weekOneLoading, setWeekOneLoading] = useState(false);
  const [streamedWeekOneTheme, setStreamedWeekOneTheme] = useState<
    string | null
  >(null);
  const [loadingWeeks, setLoadingWeeks] = useState<number[]>([]);
  const [failedWeeks, setFailedWeeks] = useState<Record<number, string>>({});
  const activeRoadmapRunRef = useRef<string | null>(null);
  const roadmapControllerRef = useRef<AbortController | null>(null);
  const retryControllersRef = useRef<Map<number, AbortController>>(new Map());

  const inFlightWeeksRef = useRef<Set<string>>(new Set());

  const abortAllRoadmapRequests = useCallback(() => {
    roadmapControllerRef.current?.abort();
    roadmapControllerRef.current = null;
    for (const controller of retryControllersRef.current.values()) {
      controller.abort();
    }
    retryControllersRef.current.clear();
    inFlightWeeksRef.current.clear();
  }, []);

  const createRoadmapController = useCallback(() => {
    abortAllRoadmapRequests();
    const next = new AbortController();
    roadmapControllerRef.current = next;
    return next;
  }, [abortAllRoadmapRequests]);

  const releaseRoadmapController = useCallback(
    (controller: AbortController) => {
      if (roadmapControllerRef.current === controller) {
        roadmapControllerRef.current = null;
      }
    },
    []
  );

  const createWeekRetryController = useCallback((weekNumber: number) => {
    retryControllersRef.current.get(weekNumber)?.abort();
    const next = new AbortController();
    retryControllersRef.current.set(weekNumber, next);
    return next;
  }, []);

  const releaseWeekRetryController = useCallback(
    (weekNumber: number, controller: AbortController) => {
      if (retryControllersRef.current.get(weekNumber) === controller) {
        retryControllersRef.current.delete(weekNumber);
      }
    },
    []
  );

  const resetRoadmapTransientState = useCallback(() => {
    abortAllRoadmapRequests();
    activeRoadmapRunRef.current = null;
    setWeekOneLoading(false);
    setStreamedWeekOneTheme(null);
    setLoadingWeeks([]);
    setFailedWeeks({});
  }, [abortAllRoadmapRequests]);

  useEffect(() => {
    return () => {
      abortAllRoadmapRequests();
    };
  }, [abortAllRoadmapRequests]);

  const runGenerateRoadmap = useCallback(
    async (path: CareerPathSuggestion, forceRefresh = false) => {
      const hash = computeAnswersHash(state.answers);
      const runKey = `${path.id}:${hash}`;
      if (!forceRefresh && activeRoadmapRunRef.current === runKey) {
        setState((prev) => ({
          ...prev,
          stage: 'roadmap',
          chosenPathId: path.id,
        }));
        return;
      }

      const { cachedWeek1, immediateRoadmap, hasCachedWeekOne } =
        resolveCachedRoadmapForPath(
          state.roadmapsByPathId,
          path,
          hash,
          forceRefresh
        );

      if (hasCachedWeekOne && cachedWeek1) {
        resetRoadmapTransientState();
        setState((prev) => ({
          ...prev,
          stage: 'plan',
          chosenPathId: path.id,
          isSampleResult: false,
          roadmap: immediateRoadmap,
          activeWeekNumber: 1,
        }));
        return;
      }

      const controller = createRoadmapController();
      activeRoadmapRunRef.current = runKey;
      setFailedWeeks({});
      setStreamedWeekOneTheme(null);
      setState((prev) => ({
        ...prev,
        stage: 'roadmap',
        chosenPathId: path.id,
        isSampleResult: false,
        roadmap: immediateRoadmap,
        activeWeekNumber: 1,
        adaptationHistory: [],
        chatMessages: [],
      }));

      // Generate only Week 1 up front so Weeks 2-4 do zero unnecessary Gemini calls until opened
      setWeekOneLoading(true);
      try {
        const week1 = await streamRoadmapWeek(
          { answers: state.answers, chosenPath: path, weekNumber: 1 },
          {
            onPartialTheme: setStreamedWeekOneTheme,
            signal: controller.signal,
          }
        );
        setState((prev) =>
          applyGeneratedWeekToState(
            prev,
            path.id,
            hash,
            week1,
            immediateRoadmap
          )
        );
      } catch (err) {
        if (!isAbortError(err)) {
          setFailedWeeks((prev) => ({
            ...prev,
            1: toFriendlyErrorMessage(err, WEEK_RETRY_FALLBACK),
          }));
        }
      } finally {
        setWeekOneLoading(false);
        setStreamedWeekOneTheme(null);
        releaseRoadmapController(controller);
        if (activeRoadmapRunRef.current === runKey) {
          activeRoadmapRunRef.current = null;
        }
      }
    },
    [
      createRoadmapController,
      releaseRoadmapController,
      resetRoadmapTransientState,
      setState,
      state.answers,
      state.roadmapsByPathId,
    ]
  );

  const ensureWeekLoaded = useCallback(
    async (weekNumber: number) => {
      if (
        !chosenPath ||
        state.isSampleResult ||
        weekNumber < 2 ||
        weekNumber > 4
      ) {
        return;
      }
      const alreadyLoaded = state.roadmap.some(
        (w) => w.weekNumber === weekNumber && !w.isStarter
      );
      if (alreadyLoaded || loadingWeeks.includes(weekNumber)) {
        return;
      }
      if (failedWeeks[weekNumber]) {
        // Explicit Retry button must be tapped for failed weeks
        return;
      }
      const week1 = state.roadmap.find(
        (w) => w.weekNumber === 1 && !w.isStarter
      );
      if (!week1) {
        return;
      }

      const hash = computeAnswersHash(state.answers);
      const flightKey = `${chosenPath.id}:${hash}:${weekNumber}`;
      if (inFlightWeeksRef.current.has(flightKey)) {
        return;
      }

      inFlightWeeksRef.current.add(flightKey);
      const controller = createWeekRetryController(weekNumber);
      setLoadingWeeks((prev) => Array.from(new Set([...prev, weekNumber])));

      try {
        const week = await fetchRoadmapWeek(
          {
            answers: state.answers,
            chosenPath: chosenPath,
            weekNumber,
            weekOneContext: buildWeekOneContext(week1),
          },
          { signal: controller.signal }
        );
        setState((prev) =>
          applyGeneratedWeekToState(prev, chosenPath.id, hash, week)
        );
      } catch (err) {
        if (!isAbortError(err)) {
          setFailedWeeks((prev) => ({
            ...prev,
            [weekNumber]: toFriendlyErrorMessage(err, WEEK_RETRY_FALLBACK),
          }));
        }
      } finally {
        inFlightWeeksRef.current.delete(flightKey);
        releaseWeekRetryController(weekNumber, controller);
        setLoadingWeeks((prev) => prev.filter((n) => n !== weekNumber));
      }
    },
    [
      chosenPath,
      createWeekRetryController,
      failedWeeks,
      loadingWeeks,
      releaseWeekRetryController,
      setState,
      state.answers,
      state.isSampleResult,
      state.roadmap,
    ]
  );

  const handleSelectWeek = useCallback(
    async (weekNumber: number) => {
      setState((prev) => ({
        ...prev,
        activeWeekNumber: weekNumber,
      }));
      await ensureWeekLoaded(weekNumber);
    },
    [ensureWeekLoaded, setState]
  );

  const { runGenerateRoadmapBatch, handleRetrySingleWeek } =
    useRoadmapWeekRetry({
      state,
      setState,
      chosenPath,
      weekOneLoading,
      loadingWeeks,
      createRoadmapController,
      releaseRoadmapController,
      createWeekRetryController,
      releaseWeekRetryController,
      setWeekOneLoading,
      setStreamedWeekOneTheme,
      setLoadingWeeks,
      setFailedWeeks,
    });

  return {
    weekOneLoading,
    streamedWeekOneTheme,
    loadingWeeks,
    failedWeeks,
    runGenerateRoadmap,
    runGenerateRoadmapBatch,
    handleRetrySingleWeek,
    handleSelectWeek,
    ensureWeekLoaded,
    resetRoadmapTransientState,
  };
}
