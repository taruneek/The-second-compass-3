import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type Dispatch,
  type SetStateAction,
} from 'react';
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
  const shownHistoryRef = useRef<{ hash: string; labels: string[] }>({
    hash: '',
    labels: [],
  });

  const resetSuggestState = useCallback(() => {
    controllerRef.current?.abort();
    controllerRef.current = null;
    activeSuggestKeyRef.current = null;
    shownHistoryRef.current = { hash: '', labels: [] };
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
      options?: { forceRefresh?: boolean; excludePaths?: string[] }
    ) => {
      const hash = computeAnswersHash(answersToUse);
      const hasCached = pathsAnswersHash === hash && suggestedPathsCount > 0;
      if (
        !options?.forceRefresh &&
        (hasCached || activeSuggestKeyRef.current === hash)
      ) {
        setState((prev) => ({
          ...prev,
          stage: 'suggest',
        }));
        return;
      }

      if (shownHistoryRef.current.hash !== hash) {
        shownHistoryRef.current = { hash, labels: [] };
      }
      const nextExcluded = Array.from(
        new Set([
          ...shownHistoryRef.current.labels,
          ...(options?.excludePaths ?? []),
        ])
      ).slice(-15);
      if (options?.forceRefresh) {
        shownHistoryRef.current = { hash, labels: nextExcluded };
      } else {
        shownHistoryRef.current = { hash, labels: [] };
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
          excludePaths: options?.forceRefresh ? nextExcluded : [],
          forceRefresh: Boolean(options?.forceRefresh),
          signal: controller.signal,
          onPath: (pathItem) => {
            setState((prev) => ({
              ...prev,
              suggestedPaths: [...prev.suggestedPaths, pathItem],
            }));
          },
        });

        const accumulated = Array.from(
          new Set([
            ...(options?.forceRefresh ? nextExcluded : []),
            ...streamedPaths.map((p) => `${p.title} (${p.domainLabel})`),
          ])
        ).slice(-15);
        shownHistoryRef.current = { hash, labels: accumulated };

        setState((prev) => ({
          ...prev,
          stage: 'suggest',
          pathsAnswersHash: hash,
          suggestedPaths: streamedPaths,
          chosenPathId: null,
          isSampleResult: false,
        }));
      } catch (err) {
        if (isAbortError(err)) {
          return;
        }
        setSuggestError(toFriendlyErrorMessage(err));
        setState((prev) => ({
          ...prev,
          stage: 'suggest',
          isSampleResult: false,
          suggestedPaths: [],
          chosenPathId: null,
          roadmap: [],
        }));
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
