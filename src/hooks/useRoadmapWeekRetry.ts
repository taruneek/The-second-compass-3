import { useCallback, type Dispatch, type SetStateAction } from 'react';
import { computeAnswersHash } from '../data/questions';
import {
  fetchRoadmapBatch,
  fetchRoadmapWeek,
  streamRoadmapWeek,
} from '../services/api';
import type { CareerPathSuggestion, StudentState } from '../types/career';
import { isAbortError, toFriendlyErrorMessage } from '../utils/errors';
import {
  applyGeneratedWeekToState,
  buildWeekOneContext,
} from '../utils/roadmapState';

export const WEEK_RETRY_FALLBACK =
  'Gemini is very busy right now. Your answers are saved, so tap Retry this week.';

interface UseRoadmapWeekRetryParams {
  state: StudentState;
  setState: Dispatch<SetStateAction<StudentState>>;
  chosenPath: CareerPathSuggestion | null;
  weekOneLoading: boolean;
  loadingWeeks: number[];
  createRoadmapController: () => AbortController;
  releaseRoadmapController: (controller: AbortController) => void;
  createWeekRetryController: (weekNumber: number) => AbortController;
  releaseWeekRetryController: (
    weekNumber: number,
    controller: AbortController
  ) => void;
  setWeekOneLoading: Dispatch<SetStateAction<boolean>>;
  setStreamedWeekOneTheme: Dispatch<SetStateAction<string | null>>;
  setLoadingWeeks: Dispatch<SetStateAction<number[]>>;
  setFailedWeeks: Dispatch<SetStateAction<Record<number, string>>>;
}

export function useRoadmapWeekRetry({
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
}: UseRoadmapWeekRetryParams) {
  const runGenerateRoadmapBatch = useCallback(
    async (path: CareerPathSuggestion) => {
      const controller = createRoadmapController();
      const hash = computeAnswersHash(state.answers);
      setWeekOneLoading(true);
      setLoadingWeeks([1, 2, 3, 4]);
      setFailedWeeks({});

      try {
        const weeks = await fetchRoadmapBatch(
          { answers: state.answers, chosenPath: path },
          { signal: controller.signal }
        );
        setState((prev) => ({
          ...prev,
          stage: 'roadmap',
          chosenPathId: path.id,
          isSampleResult: false,
          roadmap: weeks,
          roadmapsByPathId: {
            ...prev.roadmapsByPathId,
            [path.id]: { answersHash: hash, weeks },
          },
        }));
      } catch (err) {
        if (!isAbortError(err)) {
          setFailedWeeks({ 1: toFriendlyErrorMessage(err) });
        }
      } finally {
        releaseRoadmapController(controller);
        setWeekOneLoading(false);
        setLoadingWeeks([]);
      }
    },
    [
      createRoadmapController,
      releaseRoadmapController,
      setFailedWeeks,
      setLoadingWeeks,
      setState,
      setWeekOneLoading,
      state.answers,
    ]
  );

  const handleRetrySingleWeek = useCallback(
    async (weekNumber: number) => {
      if (!chosenPath) {
        return;
      }
      if (
        loadingWeeks.includes(weekNumber) ||
        (weekNumber === 1 && weekOneLoading)
      ) {
        return;
      }
      const controller = createWeekRetryController(weekNumber);
      const { signal } = controller;
      const hash = computeAnswersHash(state.answers);
      const week1 = state.roadmap.find((w) => w.weekNumber === 1);
      const weekOneContext = buildWeekOneContext(week1);

      if (weekNumber === 1) {
        setWeekOneLoading(true);
      }
      setFailedWeeks((prev) => {
        const copy = { ...prev };
        delete copy[weekNumber];
        return copy;
      });
      setLoadingWeeks((prev) => Array.from(new Set([...prev, weekNumber])));

      try {
        const week =
          weekNumber === 1
            ? await streamRoadmapWeek(
                { answers: state.answers, chosenPath, weekNumber: 1 },
                { onPartialTheme: setStreamedWeekOneTheme, signal }
              )
            : await fetchRoadmapWeek(
                {
                  answers: state.answers,
                  chosenPath,
                  weekNumber,
                  weekOneContext,
                },
                { signal }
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
        releaseWeekRetryController(weekNumber, controller);
        setLoadingWeeks((prev) => prev.filter((n) => n !== weekNumber));
        if (weekNumber === 1) {
          setWeekOneLoading(false);
          setStreamedWeekOneTheme(null);
        }
      }
    },
    [
      chosenPath,
      createWeekRetryController,
      loadingWeeks,
      releaseWeekRetryController,
      setFailedWeeks,
      setLoadingWeeks,
      setState,
      setStreamedWeekOneTheme,
      setWeekOneLoading,
      state.answers,
      state.roadmap,
      weekOneLoading,
    ]
  );

  return { runGenerateRoadmapBatch, handleRetrySingleWeek };
}
