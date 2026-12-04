import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type Dispatch,
  type SetStateAction,
} from 'react';
import {
  buildStarterRoadmapForPath,
  SAMPLE_CAREER_PATHS,
} from '../data/demoSample';
import { computeAnswersHash } from '../data/questions';
import { streamSuggestedPaths } from '../services/api';
import type { DiscoverAnswers, StudentState } from '../types/career';
import { isAbortError, toFriendlyErrorMessage } from '../utils/errors';

interface UsePathSuggestionsParams {
  pathsAnswersHash: string | null;
  suggestedPathsCount: number;
  setState: Dispatch<SetStateAction<StudentState>>;
}

export function usePathSuggestions({
  pathsAnswersHash,
  suggestedPathsCount,
  setState,
}: UsePathSuggestionsParams) {
  const [suggestLoading, setSuggestLoading] = useState(false);
  const [suggestError, setSuggestError] = useState<string | null>(null);
  const activeSuggestKeyRef = useRef<string | null>(null);
  const controllerRef = useRef<AbortController | null>(null);

  const resetSuggestState = useCallback(() => {
    controllerRef.current?.abort();
    controllerRef.current = null;
    activeSuggestKeyRef.current = null;
    setSuggestError(null);
    setSuggestLoading(false);
  }, []);

  useEffect(() => {
    return () => {
      controllerRef.current?.abort();
      controllerRef.current = null;
    };
  }, []);

  const runSuggestPaths = useCallback(
    async (
      answersToUse: DiscoverAnswers,
      options?: { forceRefresh?: boolean; targetStage?: 'home' | 'suggest' }
    ) => {
      const targetStage = options?.targetStage ?? 'suggest';
      const hash = computeAnswersHash(answersToUse);
      const hasCached = pathsAnswersHash === hash && suggestedPathsCount > 0;
      if (
        !options?.forceRefresh &&
        (hasCached || activeSuggestKeyRef.current === hash)
      ) {
        setState((prev) => {
          const top = prev.suggestedPaths[0] ?? null;
          const nextChosenId = prev.chosenPathId ?? top?.id ?? null;
          const nextRoadmap =
            prev.roadmap.length > 0 || !top
              ? prev.roadmap
              : buildStarterRoadmapForPath(top);
          return {
            ...prev,
            stage: targetStage,
            chosenPathId: nextChosenId,
            roadmap: nextRoadmap,
          };
        });
        return;
      }

      controllerRef.current?.abort();
      const controller = new AbortController();
      controllerRef.current = controller;
      activeSuggestKeyRef.current = hash;
      setSuggestError(null);
      setSuggestLoading(true);
      setState((prev) => ({
        ...prev,
        stage: 'suggest',
        isSampleResult: false,
        suggestedPaths: [],
        chosenPathId: null,
        roadmap: [],
        activeWeekNumber: 1,
        adaptationHistory: [],
        chatMessages: [],
      }));

      try {
        const streamedPaths = await streamSuggestedPaths(answersToUse, {
          signal: controller.signal,
          onPath: (pathItem) => {
            setState((prev) => ({
              ...prev,
              suggestedPaths: [...prev.suggestedPaths, pathItem],
            }));
          },
        });

        setState((prev) => {
          const top = streamedPaths[0] ?? null;
          const shouldLandHome = targetStage === 'home' && top !== null;
          return {
            ...prev,
            stage: targetStage,
            pathsAnswersHash: hash,
            suggestedPaths: streamedPaths,
            chosenPathId: shouldLandHome ? top.id : prev.chosenPathId,
            roadmap: shouldLandHome
              ? buildStarterRoadmapForPath(top)
              : prev.roadmap,
            isSampleResult: false,
          };
        });
      } catch (err) {
        if (isAbortError(err)) {
          return;
        }
        setSuggestError(toFriendlyErrorMessage(err));
        setState((prev) => {
          const paths =
            prev.suggestedPaths.length > 0
              ? prev.suggestedPaths
              : SAMPLE_CAREER_PATHS;
          const top = paths[0] ?? null;
          return {
            ...prev,
            stage: targetStage,
            isSampleResult: true,
            suggestedPaths: paths,
            chosenPathId:
              targetStage === 'home' && top ? top.id : prev.chosenPathId,
            roadmap:
              targetStage === 'home' && top
                ? buildStarterRoadmapForPath(top)
                : prev.roadmap,
          };
        });
      } finally {
        if (activeSuggestKeyRef.current === hash) {
          activeSuggestKeyRef.current = null;
        }
        if (controllerRef.current === controller) {
          controllerRef.current = null;
          setSuggestLoading(false);
        }
      }
    },
    [pathsAnswersHash, setState, suggestedPathsCount]
  );

  return {
    suggestLoading,
    suggestError,
    runSuggestPaths,
    resetSuggestState,
  };
}
