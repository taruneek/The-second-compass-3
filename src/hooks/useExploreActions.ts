import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type Dispatch,
  type SetStateAction,
} from 'react';
import { findCatalogCareer } from '../data/exploreCareers';
import { fetchExploreCareer } from '../services/api';
import type { DiscoverAnswers, StudentState } from '../types/career';
import { isAbortError, toFriendlyErrorMessage } from '../utils/errors';

interface UseExploreActionsParams {
  exploredCareersById: StudentState['exploredCareersById'];
  answers: DiscoverAnswers;
  setState: Dispatch<SetStateAction<StudentState>>;
}

export function useExploreActions({
  exploredCareersById,
  answers,
  setState,
}: UseExploreActionsParams) {
  const [exploreLoading, setExploreLoading] = useState(false);
  const [exploreError, setExploreError] = useState<string | null>(null);
  const controllerRef = useRef<AbortController | null>(null);

  const resetExploreTransientState = useCallback(() => {
    controllerRef.current?.abort();
    controllerRef.current = null;
    setExploreLoading(false);
    setExploreError(null);
  }, []);

  useEffect(() => {
    return () => {
      controllerRef.current?.abort();
      controllerRef.current = null;
    };
  }, []);

  const handleSelectExploreCareer = useCallback(
    async (careerId: string, forceRefresh = false) => {
      const catalogItem = findCatalogCareer(careerId);
      if (!catalogItem) {
        return;
      }

      setExploreError(null);
      setState((prev) => ({
        ...prev,
        stage: 'explore',
        activeExploredCareerId: careerId,
      }));

      if (forceRefresh && exploreLoading) {
        return;
      }
      if (!forceRefresh && exploredCareersById[careerId]) {
        controllerRef.current?.abort();
        controllerRef.current = null;
        setExploreLoading(false);
        return;
      }

      controllerRef.current?.abort();
      const controller = new AbortController();
      controllerRef.current = controller;

      setExploreLoading(true);
      try {
        const career = await fetchExploreCareer(
          {
            careerId: catalogItem.id,
            careerTitle: catalogItem.title,
            domainLabel: catalogItem.domainLabel,
            answers,
          },
          { signal: controller.signal }
        );

        setState((prev) => ({
          ...prev,
          exploredCareersById: {
            ...prev.exploredCareersById,
            [careerId]: career,
          },
        }));
      } catch (err) {
        if (isAbortError(err)) {
          return;
        }
        setExploreError(toFriendlyErrorMessage(err));
      } finally {
        if (controllerRef.current === controller) {
          controllerRef.current = null;
          setExploreLoading(false);
        }
      }
    },
    [answers, exploreLoading, exploredCareersById, setState]
  );

  const handleClearExploreCareer = useCallback(() => {
    controllerRef.current?.abort();
    controllerRef.current = null;
    setExploreLoading(false);
    setExploreError(null);
    setState((prev) => ({
      ...prev,
      activeExploredCareerId: null,
    }));
  }, [setState]);

  return {
    exploreLoading,
    exploreError,
    handleSelectExploreCareer,
    handleClearExploreCareer,
    resetExploreTransientState,
  };
}
