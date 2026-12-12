import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type Dispatch,
  type SetStateAction,
} from 'react';
import { findCatalogCareer } from '../data/exploreCareers';
import { computeAnswersHash } from '../data/questions';
import { fetchAdaptedWeek, sendAgentChat } from '../services/api';
import type {
  CareerPathSuggestion,
  ChatMessage,
  StudentState,
} from '../types/career';
import { applyAdaptedWeek } from '../utils/agentLogic';
import { isAbortError, toFriendlyErrorMessage } from '../utils/errors';
import { sanitizeText } from '../utils/sanitize';

interface UseAgentActionsParams {
  state: StudentState;
  setState: Dispatch<SetStateAction<StudentState>>;
  chosenPath: CareerPathSuggestion | null;
}

export function useAgentActions({
  state,
  setState,
  chosenPath,
}: UseAgentActionsParams) {
  const [adaptLoading, setAdaptLoading] = useState(false);
  const [adaptError, setAdaptError] = useState<string | null>(null);
  const [chatLoading, setChatLoading] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const lastFailedChatRef = useRef<string | null>(null);
  const adaptControllerRef = useRef<AbortController | null>(null);
  const chatControllerRef = useRef<AbortController | null>(null);

  const resetAgentTransientState = useCallback(() => {
    adaptControllerRef.current?.abort();
    adaptControllerRef.current = null;
    chatControllerRef.current?.abort();
    chatControllerRef.current = null;
    setAdaptLoading(false);
    setChatLoading(false);
    setAdaptError(null);
    setChatError(null);
    lastFailedChatRef.current = null;
  }, []);

  useEffect(() => {
    return () => {
      adaptControllerRef.current?.abort();
      adaptControllerRef.current = null;
      chatControllerRef.current?.abort();
      chatControllerRef.current = null;
    };
  }, []);

  const handleAdaptNextWeek = useCallback(async () => {
    if (!chosenPath || adaptLoading) {
      return;
    }
    const currentWeek =
      state.roadmap.find((w) => w.weekNumber === state.activeWeekNumber) ??
      state.roadmap[0];
    if (!currentWeek) {
      return;
    }

    const nextWeek =
      state.roadmap.find((w) => w.weekNumber === currentWeek.weekNumber + 1) ??
      null;

    adaptControllerRef.current?.abort();
    const controller = new AbortController();
    adaptControllerRef.current = controller;

    setAdaptError(null);
    setAdaptLoading(true);
    try {
      const { adaptationReason, updatedWeek } = await fetchAdaptedWeek(
        {
          answers: state.answers,
          chosenPath,
          currentWeek,
          nextWeek,
          pastDoubts: state.doubts,
          honestMode: state.honestMode,
        },
        { signal: controller.signal }
      );

      const completedCount = currentWeek.tasks.filter((t) => t.done).length;
      const skippedCount = currentWeek.tasks.length - completedCount;

      setState((prev) => {
        const nextRoadmap = applyAdaptedWeek(prev.roadmap, updatedWeek);
        const record = {
          id: `adapt-${Date.now()}`,
          fromWeek: currentWeek.weekNumber,
          toWeek: updatedWeek.weekNumber,
          completedCount,
          skippedCount,
          reason: adaptationReason,
          honestModeUsed: prev.honestMode,
          timestamp: new Date().toISOString(),
        };
        const hash = computeAnswersHash(prev.answers);

        return {
          ...prev,
          isSampleResult: false,
          roadmap: nextRoadmap,
          roadmapsByPathId: prev.chosenPathId
            ? {
                ...prev.roadmapsByPathId,
                [prev.chosenPathId]: { answersHash: hash, weeks: nextRoadmap },
              }
            : prev.roadmapsByPathId,
          activeWeekNumber: updatedWeek.weekNumber,
          adaptationHistory: [...prev.adaptationHistory, record],
        };
      });
    } catch (err) {
      if (isAbortError(err)) {
        return;
      }
      setAdaptError(toFriendlyErrorMessage(err));
    } finally {
      if (adaptControllerRef.current === controller) {
        adaptControllerRef.current = null;
        setAdaptLoading(false);
      }
    }
  }, [
    adaptLoading,
    chosenPath,
    setState,
    state.activeWeekNumber,
    state.answers,
    state.doubts,
    state.honestMode,
    state.roadmap,
  ]);

  const handleSendChat = useCallback(
    async (text: string, isRetry = false) => {
      const cleanText = sanitizeText(text, 600);
      if (!cleanText || (isRetry && chatLoading)) {
        return;
      }

      chatControllerRef.current?.abort();
      const controller = new AbortController();
      chatControllerRef.current = controller;

      setChatError(null);
      lastFailedChatRef.current = cleanText;

      const userMsg: ChatMessage = {
        id: `user-${Date.now()}`,
        role: 'user',
        content: cleanText,
        honestMode: state.honestMode,
        timestamp: new Date().toISOString(),
      };

      const nextHistory = isRetry
        ? state.chatMessages
        : [...state.chatMessages, userMsg];

      if (!isRetry) {
        setState((prev) => ({
          ...prev,
          chatMessages: nextHistory,
        }));
      }

      const exploredCatalog = findCatalogCareer(state.activeExploredCareerId);
      const exploredTitle =
        (state.activeExploredCareerId
          ? state.exploredCareersById[state.activeExploredCareerId]?.title
          : null) ??
        exploredCatalog?.title ??
        null;

      setChatLoading(true);
      try {
        const reply = await sendAgentChat(
          {
            answers: state.answers,
            chosenPath,
            roadmap: state.roadmap,
            activeWeekNumber: state.activeWeekNumber,
            adaptationHistory: state.adaptationHistory,
            pastDoubts: state.doubts,
            triedTasks: state.triedTasks,
            screenContext: {
              stage: state.stage,
              exploredCareerTitle: exploredTitle,
            },
            honestMode: state.honestMode,
            chatHistory: nextHistory,
            message: cleanText,
          },
          { signal: controller.signal }
        );

        const agentMsg: ChatMessage = {
          id: `agent-${Date.now()}`,
          role: 'agent',
          content: reply,
          honestMode: state.honestMode,
          timestamp: new Date().toISOString(),
        };

        lastFailedChatRef.current = null;
        setState((prev) => ({
          ...prev,
          chatMessages: [...prev.chatMessages, agentMsg],
        }));
      } catch (err) {
        if (isAbortError(err)) {
          return;
        }
        setChatError(toFriendlyErrorMessage(err));
      } finally {
        if (chatControllerRef.current === controller) {
          chatControllerRef.current = null;
          setChatLoading(false);
        }
      }
    },
    [
      chatLoading,
      chosenPath,
      setState,
      state.activeExploredCareerId,
      state.activeWeekNumber,
      state.adaptationHistory,
      state.answers,
      state.chatMessages,
      state.doubts,
      state.exploredCareersById,
      state.honestMode,
      state.roadmap,
      state.stage,
      state.triedTasks,
    ]
  );

  return {
    adaptLoading,
    adaptError,
    chatLoading,
    chatError,
    lastFailedChatRef,
    handleAdaptNextWeek,
    handleSendChat,
    resetAgentTransientState,
  };
}
