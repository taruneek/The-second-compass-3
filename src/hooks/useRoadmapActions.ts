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
import type {
  CareerPathSuggestion,
  DiscoverAnswers,
  StudentState,
} from '../types/career';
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

  const abortAllRoadmapRequests = useCallback(() => {
    roadmapControllerRef.current?.abort();
    roadmapControllerRef.current = null;
    for (const controller of retryControllersRef.current.values()) {
      controller.abort();
    }
    retryControllersRef.current.clear();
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

  const fetchRemainingWeeksParallel = useCallback(
    async (
      answersToUse: DiscoverAnswers,
      path: CareerPathSuggestion,
      hash: string,
      weekNums: number[],
      weekOneContext: string,
      signal?: AbortSignal
    ) => {
      if (weekNums.length === 0) {
        return;
      }
      setLoadingWeeks((prev) => Array.from(new Set([...prev, ...weekNums])));
      setFailedWeeks((prev) => {
        const copy = { ...prev };
        for (const n of weekNums) {
          delete copy[n];
        }
        return copy;
      });

      const queue = [...weekNums];
      const workers = Array.from(
        { length: Math.min(2, queue.length) },
        async () => {
          while (queue.length > 0 && !signal?.aborted) {
            const weekNum = queue.shift();
            if (!weekNum) {
              break;
            }
            try {
              const week = await fetchRoadmapWeek(
                {
                  answers: answersToUse,
                  chosenPath: path,
                  weekNumber: weekNum,
                  weekOneContext,
                },
                { signal }
              );
              setState((prev) =>
                applyGeneratedWeekToState(prev, path.id, hash, week)
              );
            } catch (err) {
              if (isAbortError(err)) {
                return;
              }
              setFailedWeeks((prev) => ({
                ...prev,
                [weekNum]: toFriendlyErrorMessage(err, WEEK_RETRY_FALLBACK),
              }));
            } finally {
              setLoadingWeeks((prev) => prev.filter((n) => n !== weekNum));
            }
          }
        }
      );

      await Promise.all(workers);
    },
    [setState]
  );

  const runGenerateRoadmap = useCallback(
    async (path: CareerPathSuggestion, forceRefresh = false) => {
      const hash = computeAnswersHash(state.answers);
      const runKey = `${path.id}:${hash}`;
      if (!forceRefresh && activeRoadmapRunRef.current === runKey) {
        setState((prev) => ({
          ...prev,
          stage: 'plan',
          chosenPathId: path.id,
        }));
        return;
      }

      const {
        liveCached,
        cachedWeek1,
        missingWeeks,
        immediateRoadmap,
        isFullyCached,
      } = resolveCachedRoadmapForPath(
        state.roadmapsByPathId,
        path,
        hash,
        forceRefresh
      );

      if (isFullyCached) {
        resetRoadmapTransientState();
        setState((prev) => ({
          ...prev,
          stage: 'plan',
          chosenPathId: path.id,
          isSampleResult: false,
          roadmap: liveCached,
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

      let week1 = cachedWeek1;
      try {
        if (!week1) {
          setWeekOneLoading(true);
          try {
            week1 = await streamRoadmapWeek(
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
                week1!,
                immediateRoadmap
              )
            );
          } catch (err) {
            if (isAbortError(err)) {
              return;
            }
            setFailedWeeks((prev) => ({
              ...prev,
              1: toFriendlyErrorMessage(err, WEEK_RETRY_FALLBACK),
            }));
            return;
          } finally {
            setWeekOneLoading(false);
            setStreamedWeekOneTheme(null);
          }
        }

        await fetchRemainingWeeksParallel(
          state.answers,
          path,
          hash,
          missingWeeks,
          buildWeekOneContext(week1),
          controller.signal
        );
      } finally {
        releaseRoadmapController(controller);
        if (activeRoadmapRunRef.current === runKey) {
          activeRoadmapRunRef.current = null;
        }
      }
    },
    [
      createRoadmapController,
      fetchRemainingWeeksParallel,
      releaseRoadmapController,
      resetRoadmapTransientState,
      setState,
      state.answers,
      state.roadmapsByPathId,
    ]
  );

  const { runGenerateRoadmapBatch, handleRetrySingleWeek } =
    useRoadmapWeekRetry({
      state,
      setState,
      chosenPath,
      createRoadmapController,
      releaseRoadmapController,
      createWeekRetryController,
      releaseWeekRetryController,
      setWeekOneLoading,
      setStreamedWeekOneTheme,
      setLoadingWeeks,
      setFailedWeeks,
      fetchRemainingWeeksParallel,
    });

  return {
    weekOneLoading,
    streamedWeekOneTheme,
    loadingWeeks,
    failedWeeks,
    runGenerateRoadmap,
    runGenerateRoadmapBatch,
    handleRetrySingleWeek,
    resetRoadmapTransientState,
  };
}
