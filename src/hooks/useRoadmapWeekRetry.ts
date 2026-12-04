import { useCallback, type Dispatch, type SetStateAction } from 'react';
import { computeAnswersHash } from '../data/questions';
import {
  fetchRoadmapBatch,
  fetchRoadmapWeek,
  streamRoadmapWeek,
} from '../services/api';
import type {
  CareerPathSuggestion,
  DiscoverAnswers,
  StudentState,
} from '../types/career';
import { isAbortError, toFriendlyErrorMessage } from '../utils/errors';
import {
  applyGeneratedWeekToState,
  buildWeekOneContext,
  getMissingWeekNumbers,
} from '../utils/roadmapState';

export const WEEK_RETRY_FALLBACK =
  'Gemini is very busy right now. Your answers are saved, so tap Retry this week.';

interface UseRoadmapWeekRetryParams {
  state: StudentState;
  setState: Dispatch<SetStateAction<StudentState>>;
  chosenPath: CareerPathSuggestion | null;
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
  fetchRemainingWeeksParallel: (
    answersToUse: DiscoverAnswers,
    path: CareerPathSuggestion,
    hash: string,
    weekNums: number[],
    weekOneContext: string,
    signal?: AbortSignal
  ) => Promise<void>;
}

export function useRoadmapWeekRetry({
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

        if (weekNumber === 1) {
          const missing = getMissingWeekNumbers(state.roadmap).filter(
            (n) => n !== 1
          );
          if (missing.length > 0) {
            const parallelController = createRoadmapController();
            void fetchRemainingWeeksParallel(
              state.answers,
              chosenPath,
              hash,
              missing,
              buildWeekOneContext(week),
              parallelController.signal
            ).finally(() => {
              releaseRoadmapController(parallelController);
            });
          }
        }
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
      createRoadmapController,
      createWeekRetryController,
      fetchRemainingWeeksParallel,
      releaseRoadmapController,
      releaseWeekRetryController,
      setFailedWeeks,
      setLoadingWeeks,
      setState,
      setStreamedWeekOneTheme,
      setWeekOneLoading,
      state.answers,
      state.roadmap,
    ]
  );

  return { runGenerateRoadmapBatch, handleRetrySingleWeek };
}
