import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type Dispatch,
  type SetStateAction,
} from 'react';
import { fetchTryItTask, submitTryItFeedback } from '../services/api';
import type {
  DiscoverAnswers,
  StudentState,
  TriedTaskEntry,
  TryItRating,
  TryItTaskPayload,
} from '../types/career';
import { isAbortError, toFriendlyErrorMessage } from '../utils/errors';
import { sanitizeText } from '../utils/sanitize';

interface UseTryItActionsParams {
  answers: DiscoverAnswers;
  triedTasks: TriedTaskEntry[];
  setState: Dispatch<SetStateAction<StudentState>>;
}

export function useTryItActions({
  answers,
  triedTasks,
  setState,
}: UseTryItActionsParams) {
  const [tryItOpen, setTryItOpen] = useState(false);
  const [tryItCareer, setTryItCareer] = useState<{
    id: string;
    title: string;
  } | null>(null);
  const [activeTask, setActiveTask] = useState<TryItTaskPayload | null>(null);
  const [activeEntryId, setActiveEntryId] = useState<string | null>(null);
  const [taskLoading, setTaskLoading] = useState(false);
  const [taskError, setTaskError] = useState<string | null>(null);
  const [feedbackLoading, setFeedbackLoading] = useState(false);
  const [feedbackError, setFeedbackError] = useState<string | null>(null);
  const lastAnswerRef = useRef<string>('');
  const taskControllerRef = useRef<AbortController | null>(null);
  const feedbackControllerRef = useRef<AbortController | null>(null);

  const resetTryItTransientState = useCallback(() => {
    taskControllerRef.current?.abort();
    taskControllerRef.current = null;
    feedbackControllerRef.current?.abort();
    feedbackControllerRef.current = null;
    setTryItOpen(false);
    setTryItCareer(null);
    setActiveTask(null);
    setActiveEntryId(null);
    setTaskLoading(false);
    setTaskError(null);
    setFeedbackLoading(false);
    setFeedbackError(null);
    lastAnswerRef.current = '';
  }, []);

  useEffect(() => {
    return () => {
      taskControllerRef.current?.abort();
      taskControllerRef.current = null;
      feedbackControllerRef.current?.abort();
      feedbackControllerRef.current = null;
    };
  }, []);

  const loadTaskForCareer = useCallback(
    async (careerId: string, careerTitle: string) => {
      if (taskLoading) {
        return;
      }
      taskControllerRef.current?.abort();
      const controller = new AbortController();
      taskControllerRef.current = controller;

      setTaskError(null);
      setTaskLoading(true);
      try {
        const task = await fetchTryItTask(
          { careerId, careerTitle, answers },
          { signal: controller.signal }
        );
        setActiveTask(task);
      } catch (err) {
        if (isAbortError(err)) {
          return;
        }
        setTaskError(toFriendlyErrorMessage(err));
      } finally {
        if (taskControllerRef.current === controller) {
          taskControllerRef.current = null;
          setTaskLoading(false);
        }
      }
    },
    [answers, taskLoading]
  );

  const handleStartTryIt = useCallback(
    (careerId: string, careerTitle: string) => {
      const existing = triedTasks.find((t) => t.careerId === careerId) ?? null;
      setTryItCareer({ id: careerId, title: careerTitle });
      setFeedbackError(null);
      setTaskError(null);
      setTryItOpen(true);

      if (existing) {
        taskControllerRef.current?.abort();
        taskControllerRef.current = null;
        setTaskLoading(false);
        setActiveEntryId(existing.id);
        setActiveTask({
          careerId: existing.careerId,
          careerTitle: existing.careerTitle,
          taskTitle: existing.taskTitle,
          prompt: existing.prompt,
          steps: existing.steps,
          examplePlaceholder: 'Write your updated attempt...',
        });
        return;
      }

      setActiveEntryId(null);
      setActiveTask(null);
      void loadTaskForCareer(careerId, careerTitle);
    },
    [loadTaskForCareer, triedTasks]
  );

  const handleOpenSavedTryIt = useCallback((entry: TriedTaskEntry) => {
    taskControllerRef.current?.abort();
    taskControllerRef.current = null;
    setTaskLoading(false);
    setTryItCareer({ id: entry.careerId, title: entry.careerTitle });
    setActiveEntryId(entry.id);
    setActiveTask({
      careerId: entry.careerId,
      careerTitle: entry.careerTitle,
      taskTitle: entry.taskTitle,
      prompt: entry.prompt,
      steps: entry.steps,
      examplePlaceholder: 'Write your updated attempt...',
    });
    setTaskError(null);
    setFeedbackError(null);
    setTryItOpen(true);
  }, []);

  const handleSubmitTryItAnswer = useCallback(
    async (rawAnswer: string) => {
      if (!activeTask || !tryItCareer || feedbackLoading) {
        return;
      }
      const cleanAnswer = sanitizeText(rawAnswer, 1000);
      if (!cleanAnswer) {
        return;
      }
      feedbackControllerRef.current?.abort();
      const controller = new AbortController();
      feedbackControllerRef.current = controller;

      lastAnswerRef.current = cleanAnswer;
      setFeedbackError(null);
      setFeedbackLoading(true);

      try {
        const res = await submitTryItFeedback(
          {
            careerTitle: tryItCareer.title,
            taskTitle: activeTask.taskTitle,
            prompt: activeTask.prompt,
            userAnswer: cleanAnswer,
          },
          { signal: controller.signal }
        );

        const existing = triedTasks.find((t) => t.id === activeEntryId);
        const entryId = existing?.id ?? `try-${tryItCareer.id}-${Date.now()}`;
        const nextEntry: TriedTaskEntry = {
          id: entryId,
          careerId: tryItCareer.id,
          careerTitle: tryItCareer.title,
          taskTitle: activeTask.taskTitle,
          prompt: activeTask.prompt,
          steps: activeTask.steps,
          userAnswer: cleanAnswer,
          feedback: res.feedback,
          whatWorked: res.whatWorked,
          rating: existing?.rating ?? null,
          updatedAt: new Date().toISOString(),
        };

        setActiveEntryId(entryId);
        setState((prev) => ({
          ...prev,
          triedTasks: [
            nextEntry,
            ...prev.triedTasks.filter((t) => t.careerId !== tryItCareer.id),
          ],
        }));
      } catch (err) {
        if (isAbortError(err)) {
          return;
        }
        setFeedbackError(toFriendlyErrorMessage(err));
      } finally {
        if (feedbackControllerRef.current === controller) {
          feedbackControllerRef.current = null;
          setFeedbackLoading(false);
        }
      }
    },
    [
      activeEntryId,
      activeTask,
      feedbackLoading,
      setState,
      triedTasks,
      tryItCareer,
    ]
  );

  const handleSelectTryItRating = useCallback(
    (entryId: string, rating: TryItRating) => {
      setState((prev) => ({
        ...prev,
        triedTasks: prev.triedTasks.map((item) =>
          item.id === entryId ? { ...item, rating } : item
        ),
      }));
    },
    [setState]
  );

  const savedEntry =
    triedTasks.find((t) => t.id === activeEntryId) ??
    (tryItCareer
      ? (triedTasks.find((t) => t.careerId === tryItCareer.id) ?? null)
      : null);

  return {
    tryItOpen,
    tryItCareer,
    activeTask,
    savedEntry,
    taskLoading,
    taskError,
    feedbackLoading,
    feedbackError,
    lastAnswerRef,
    handleStartTryIt,
    handleOpenSavedTryIt,
    loadTaskForCareer,
    handleSubmitTryItAnswer,
    handleSelectTryItRating,
    closeTryIt: () => setTryItOpen(false),
    resetTryItTransientState,
  };
}
