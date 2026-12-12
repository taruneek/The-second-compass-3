import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type Dispatch,
  type SetStateAction,
} from 'react';
import type {
  CareerPathSuggestion,
  DiscoverAnswers,
  OpportunityCategory,
  OpportunityRadarResult,
  RoadmapWeek,
  StudentState,
} from '../types/career';

interface UseOpportunitiesActionsParams {
  opportunitiesByKey: Record<string, OpportunityRadarResult>;
  answers: DiscoverAnswers;
  roadmap: RoadmapWeek[];
  isSampleResult: boolean;
  setState: Dispatch<SetStateAction<StudentState>>;
}

export function buildOpportunityCacheKey(
  careerIdOrTitle: string,
  category: OpportunityCategory
): string {
  const slug =
    careerIdOrTitle
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'general';
  return `${slug}:${category}`;
}

export function useOpportunitiesActions(
  _params: UseOpportunitiesActionsParams
) {
  const [opportunitiesLoading, setOpportunitiesLoading] = useState(false);
  const [opportunitiesError, setOpportunitiesError] = useState<string | null>(
    null
  );
  const controllerRef = useRef<AbortController | null>(null);

  const resetOpportunitiesTransientState = useCallback(() => {
    controllerRef.current?.abort();
    controllerRef.current = null;
    setOpportunitiesLoading(false);
    setOpportunitiesError(null);
  }, []);

  useEffect(() => {
    return () => {
      controllerRef.current?.abort();
      controllerRef.current = null;
    };
  }, []);

  const handleLoadOpportunities = useCallback(
    async (_params: {
      careerKey: string;
      careerTitle: string;
      chosenPath?: CareerPathSuggestion | null;
      category?: OpportunityCategory;
      locationHint?: string;
      forceRefresh?: boolean;
    }) => {
      // Feature hidden ("Coming soon") until backed by a real structured listings API.
      setOpportunitiesLoading(false);
      setOpportunitiesError(null);
    },
    []
  );

  return {
    opportunitiesLoading,
    opportunitiesError,
    handleLoadOpportunities,
    resetOpportunitiesTransientState,
  };
}
