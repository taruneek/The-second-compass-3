import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type Dispatch,
  type SetStateAction,
} from 'react';
import { decodeDoubt } from '../services/api';
import type {
  CareerPathSuggestion,
  DoubtEntry,
  StudentState,
} from '../types/career';
import { isAbortError, toFriendlyErrorMessage } from '../utils/errors';
import { sanitizeText } from '../utils/sanitize';

interface UseDoubtActionsParams {
  state: StudentState;
  setState: Dispatch<SetStateAction<StudentState>>;
  chosenPath: CareerPathSuggestion | null;
}

export function useDoubtActions({
  state,
  setState,
  chosenPath,
}: UseDoubtActionsParams) {
  const [doubtLoading, setDoubtLoading] = useState(false);
  const [doubtError, setDoubtError] = useState<string | null>(null);
  const lastDoubtPayloadRef = useRef<{
    selectedCards: string[];
    messyText: string;
    followUpQuestion?: string;
  } | null>(null);
  const controllerRef = useRef<AbortController | null>(null);

  const resetDoubtTransientState = useCallback(() => {
    controllerRef.current?.abort();
    controllerRef.current = null;
    setDoubtLoading(false);
    setDoubtError(null);
    lastDoubtPayloadRef.current = null;
  }, []);

  useEffect(() => {
    return () => {
      controllerRef.current?.abort();
      controllerRef.current = null;
    };
  }, []);

  const handleSubmitDoubt = useCallback(
    async (payload: {
      selectedCards: string[];
      messyText: string;
      followUpQuestion?: string;
    }) => {
      if (doubtLoading) {
        return;
      }
      const cleanMessy = sanitizeText(payload.messyText, 500);
      const cleanFollowUp = payload.followUpQuestion
        ? sanitizeText(payload.followUpQuestion, 240)
        : undefined;

      setDoubtError(null);
      lastDoubtPayloadRef.current = {
        selectedCards: payload.selectedCards,
        messyText: cleanMessy,
        followUpQuestion: cleanFollowUp,
      };

      const matchingCached = state.doubts.find(
        (d) =>
          JSON.stringify(d.selectedCards) ===
            JSON.stringify(payload.selectedCards) &&
          d.messyText === cleanMessy &&
          (d.followUpQuestion ?? '') === (cleanFollowUp ?? '')
      );

      if (matchingCached) {
        setState((prev) => ({
          ...prev,
          doubts: [
            ...prev.doubts.filter((d) => d.id !== matchingCached.id),
            matchingCached,
          ],
        }));
        return;
      }

      controllerRef.current?.abort();
      const controller = new AbortController();
      controllerRef.current = controller;

      setDoubtLoading(true);
      try {
        const decoded = await decodeDoubt(
          {
            selectedCards: payload.selectedCards,
            messyText: cleanMessy,
            followUpQuestion: cleanFollowUp,
            answers: state.answers,
            chosenPath,
            roadmap: state.roadmap,
            pastDoubts: state.doubts,
          },
          { signal: controller.signal }
        );

        const entry: DoubtEntry = {
          id: `doubt-${Date.now()}`,
          selectedCards: payload.selectedCards,
          messyText: cleanMessy,
          followUpQuestion: cleanFollowUp,
          response: decoded,
          timestamp: new Date().toISOString(),
        };

        lastDoubtPayloadRef.current = null;
        setState((prev) => ({
          ...prev,
          doubts: [...prev.doubts, entry],
        }));
      } catch (err) {
        if (isAbortError(err)) {
          return;
        }
        setDoubtError(toFriendlyErrorMessage(err));
      } finally {
        if (controllerRef.current === controller) {
          controllerRef.current = null;
          setDoubtLoading(false);
        }
      }
    },
    [
      chosenPath,
      doubtLoading,
      setState,
      state.answers,
      state.doubts,
      state.roadmap,
    ]
  );

  return {
    doubtLoading,
    doubtError,
    lastDoubtPayloadRef,
    handleSubmitDoubt,
    resetDoubtTransientState,
  };
}
