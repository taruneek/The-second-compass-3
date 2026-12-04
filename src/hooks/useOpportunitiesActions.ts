import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type Dispatch,
  type SetStateAction,
} from 'react';
import { getSampleOpportunitiesForCareer } from '../data/demoSample';
import { findOpportunities } from '../services/api';
import type {
  CareerPathSuggestion,
  DiscoverAnswers,
  OpportunityCategory,
  OpportunityRadarResult,
  RoadmapWeek,
  StudentState,
} from '../types/career';
import { isAbortError, toFriendlyErrorMessage } from '../utils/errors';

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

function filterSampleByCategory(
  sample: OpportunityRadarResult,
  category: OpportunityCategory
): OpportunityRadarResult {
  if (category === 'all') {
    return sample;
  }
  const matching = sample.opportunities.filter((o) => o.category === category);
  return {
    ...sample,
    opportunities: matching.length > 0 ? matching : sample.opportunities,
  };
}

export function useOpportunitiesActions({
  opportunitiesByKey,
  answers,
  roadmap,
  isSampleResult,
  setState,
}: UseOpportunitiesActionsParams) {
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
    async (params: {
      careerKey: string;
      careerTitle: string;
      chosenPath?: CareerPathSuggestion | null;
      category?: OpportunityCategory;
      locationHint?: string;
      forceRefresh?: boolean;
    }) => {
      const category = params.category ?? 'all';
      const storageKey = buildOpportunityCacheKey(params.careerKey, category);

      setOpportunitiesError(null);

      if (!params.forceRefresh && opportunitiesByKey[storageKey]) {
        controllerRef.current?.abort();
        controllerRef.current = null;
        setOpportunitiesLoading(false);
        return;
      }

      if (!params.forceRefresh && isSampleResult) {
        const sample = filterSampleByCategory(
          getSampleOpportunitiesForCareer(params.careerTitle),
          category
        );
        setState((prev) => ({
          ...prev,
          opportunitiesByKey: {
            ...prev.opportunitiesByKey,
            [storageKey]: sample,
          },
        }));
        return;
      }

      controllerRef.current?.abort();
      const controller = new AbortController();
      controllerRef.current = controller;

      const roadmapSkills = Array.from(
        new Set(
          roadmap.flatMap((w) => w.skills.map((s) => s.name)).filter(Boolean)
        )
      ).slice(0, 12);

      setOpportunitiesLoading(true);
      try {
        const result = await findOpportunities(
          {
            careerTitle: params.careerTitle,
            chosenPath: params.chosenPath ?? null,
            answers,
            category,
            roadmapSkills,
            locationHint: params.locationHint ?? 'India / Global Remote',
            forceRefresh: params.forceRefresh,
          },
          { signal: controller.signal }
        );

        setState((prev) => ({
          ...prev,
          opportunitiesByKey: {
            ...prev.opportunitiesByKey,
            [storageKey]: result,
          },
        }));
      } catch (err) {
        if (isAbortError(err)) {
          return;
        }
        setOpportunitiesError(toFriendlyErrorMessage(err));
      } finally {
        if (controllerRef.current === controller) {
          controllerRef.current = null;
          setOpportunitiesLoading(false);
        }
      }
    },
    [answers, isSampleResult, opportunitiesByKey, roadmap, setState]
  );

  return {
    opportunitiesLoading,
    opportunitiesError,
    handleLoadOpportunities,
    resetOpportunitiesTransientState,
  };
}
