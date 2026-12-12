import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  getSampleRoadmapForPath,
  SAMPLE_CAREER_PATHS,
  SAMPLE_ROADMAPS_BY_PATH,
} from '../data/demoSample';
import {
  catalogItemToCareerPath,
  findCatalogCareer,
} from '../data/exploreCareers';
import { computeAnswersHash, DEMO_STUDENT_ANSWERS } from '../data/questions';
import {
  clearStudentState,
  createInitialState,
  hasSavedProgress,
  loadStudentState,
  saveStudentState,
} from '../services/storage';
import type {
  AppStage,
  CareerPathSuggestion,
  OpportunityBookmarkStatus,
  OpportunityItem,
  QuestionKey,
  RoadmapWeek,
  SkillStatus,
  StudentState,
} from '../types/career';
import { toggleTaskInWeek } from '../utils/agentLogic';
import { sanitizeText } from '../utils/sanitize';
import { addSkillPracticeTaskToWeek } from '../utils/skillGap';
import { getSuggestedQuestionsForScreen } from '../utils/smartPrompts';
import { useAgentActions } from './useAgentActions';
import { useDoubtActions } from './useDoubtActions';
import { useExploreActions } from './useExploreActions';
import { useOpportunitiesActions } from './useOpportunitiesActions';
import { usePathSuggestions } from './usePathSuggestions';
import { useRoadmapActions } from './useRoadmapActions';
import { useTryItActions } from './useTryItActions';

const SESSION_FLAG_KEY = 'second_compass_session_active';
const SAVE_DEBOUNCE_MS = 350;

function loadInitialAppState(): StudentState {
  const loaded = loadStudentState();
  if (typeof window !== 'undefined') {
    try {
      const hasSession = window.sessionStorage?.getItem(SESSION_FLAG_KEY);
      if (!hasSession) {
        window.sessionStorage?.setItem(SESSION_FLAG_KEY, '1');
        if (hasSavedProgress(loaded) && loaded.stage !== 'discover') {
          return { ...loaded, stage: 'home' };
        }
      }
    } catch {
      // Ignore sessionStorage restrictions cleanly
    }
  }
  return loaded;
}

export function useCompassApp() {
  const [state, setState] = useState<StudentState>(() => loadInitialAppState());
  const [startOverOpen, setStartOverOpen] = useState(false);
  const [debugOpen, setDebugOpen] = useState(false);
  const [askDrawerOpen, setAskDrawerOpen] = useState(false);

  const latestStateRef = useRef<StudentState>(state);
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const dirtyRef = useRef(false);
  const skipNextSaveRef = useRef(false);

  const flushPendingSave = useCallback(() => {
    if (saveTimerRef.current !== null) {
      clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
    if (dirtyRef.current) {
      dirtyRef.current = false;
      saveStudentState(latestStateRef.current);
    }
  }, []);

  useEffect(() => {
    latestStateRef.current = state;
    if (skipNextSaveRef.current) {
      skipNextSaveRef.current = false;
      return;
    }
    dirtyRef.current = true;
    if (saveTimerRef.current !== null) {
      clearTimeout(saveTimerRef.current);
    }
    saveTimerRef.current = setTimeout(() => {
      saveTimerRef.current = null;
      if (dirtyRef.current) {
        dirtyRef.current = false;
        saveStudentState(latestStateRef.current);
      }
    }, SAVE_DEBOUNCE_MS);
  }, [state]);

  useEffect(() => {
    if (typeof window === 'undefined') {
      return flushPendingSave;
    }
    window.addEventListener('pagehide', flushPendingSave);
    window.addEventListener('beforeunload', flushPendingSave);
    return () => {
      window.removeEventListener('pagehide', flushPendingSave);
      window.removeEventListener('beforeunload', flushPendingSave);
      flushPendingSave();
    };
  }, [flushPendingSave]);

  const chosenPath = useMemo<CareerPathSuggestion | null>(() => {
    const id = state.chosenPathId;
    if (!id) {
      return null;
    }
    const fromSuggested = state.suggestedPaths.find((p) => p.id === id);
    if (fromSuggested) {
      return fromSuggested;
    }
    const fromExplored = state.exploredCareersById[id];
    const fromCatalog = findCatalogCareer(id);
    if (fromCatalog) {
      return catalogItemToCareerPath(
        fromCatalog,
        fromExplored?.skillsNeeded,
        fromExplored?.honestChallenge
      );
    }
    return null;
  }, [state.chosenPathId, state.exploredCareersById, state.suggestedPaths]);

  const activeExploredTitle = useMemo(() => {
    if (!state.activeExploredCareerId) {
      return null;
    }
    return (
      state.exploredCareersById[state.activeExploredCareerId]?.title ??
      findCatalogCareer(state.activeExploredCareerId)?.title ??
      null
    );
  }, [state.activeExploredCareerId, state.exploredCareersById]);

  const suggestedPrompts = useMemo(
    () =>
      getSuggestedQuestionsForScreen({
        stage: state.stage,
        activeCareerTitle: chosenPath?.title ?? null,
        exploredCareerTitle: activeExploredTitle,
      }),
    [activeExploredTitle, chosenPath?.title, state.stage]
  );

  const pathActions = usePathSuggestions({
    pathsAnswersHash: state.pathsAnswersHash,
    suggestedPathsCount: state.suggestedPaths.length,
    setState,
  });

  const roadmapActions = useRoadmapActions({
    state,
    setState,
    chosenPath,
  });

  const agentActions = useAgentActions({
    state,
    setState,
    chosenPath,
  });

  const doubtActions = useDoubtActions({
    state,
    setState,
    chosenPath,
  });

  const exploreActions = useExploreActions({
    exploredCareersById: state.exploredCareersById,
    answers: state.answers,
    setState,
  });

  const tryItActions = useTryItActions({
    answers: state.answers,
    triedTasks: state.triedTasks,
    setState,
  });

  const opportunitiesActions = useOpportunitiesActions({
    opportunitiesByKey: state.opportunitiesByKey,
    answers: state.answers,
    roadmap: state.roadmap,
    isSampleResult: state.isSampleResult,
    setState,
  });

  const canOpenSuggest =
    state.suggestedPaths.length > 0 ||
    pathActions.suggestLoading ||
    Boolean(pathActions.suggestError);
  const canOpenRoadmap =
    state.roadmap.length > 0 ||
    roadmapActions.weekOneLoading ||
    Object.keys(roadmapActions.failedWeeks).length > 0;
  const canOpenAgent = state.roadmap.length > 0 && chosenPath !== null;

  const hasProgress = hasSavedProgress(state) || state.stage !== 'welcome';

  const handleTryDemo = useCallback(() => {
    pathActions.resetSuggestState();
    roadmapActions.resetRoadmapTransientState();
    agentActions.resetAgentTransientState();
    doubtActions.resetDoubtTransientState();
    exploreActions.resetExploreTransientState();
    tryItActions.resetTryItTransientState();
    opportunitiesActions.resetOpportunitiesTransientState();

    const demoHash = computeAnswersHash(DEMO_STUDENT_ANSWERS);
    const defaultPath = SAMPLE_CAREER_PATHS[0];
    const defaultWeeks = getSampleRoadmapForPath(defaultPath.id);

    const preCachedRoadmaps: Record<
      string,
      { answersHash: string; weeks: RoadmapWeek[] }
    > = {};
    for (const p of SAMPLE_CAREER_PATHS) {
      preCachedRoadmaps[p.id] = {
        answersHash: demoHash,
        weeks: SAMPLE_ROADMAPS_BY_PATH[p.id] ?? getSampleRoadmapForPath(p.id),
      };
    }

    const demoState: StudentState = {
      ...createInitialState(),
      stage: 'suggest',
      isDemo: true,
      isSampleResult: true,
      currentQuestionIndex: 7,
      answers: DEMO_STUDENT_ANSWERS,
      pathsAnswersHash: demoHash,
      suggestedPaths: SAMPLE_CAREER_PATHS,
      chosenPathId: defaultPath.id,
      roadmapsByPathId: preCachedRoadmaps,
      roadmap: defaultWeeks,
      activeWeekNumber: 1,
    };
    latestStateRef.current = demoState;
    setState(demoState);
  }, [
    agentActions,
    doubtActions,
    exploreActions,
    opportunitiesActions,
    pathActions,
    roadmapActions,
    tryItActions,
  ]);

  const handleUpdateAnswer = useCallback(
    (key: QuestionKey, selected: string[], note: string) => {
      const cleanNote = sanitizeText(note, 240);
      setState((prev) => ({
        ...prev,
        answers: {
          ...prev.answers,
          [key]: { selected, note: cleanNote },
        },
      }));
    },
    []
  );

  const handleToggleTask = useCallback((weekNum: number, taskId: string) => {
    setState((prev) => {
      const nextRoadmap = toggleTaskInWeek(prev.roadmap, weekNum, taskId);
      const hash = computeAnswersHash(prev.answers);
      const personalisedOnly = nextRoadmap.filter((w) => !w.isStarter);
      return {
        ...prev,
        roadmap: nextRoadmap,
        roadmapsByPathId:
          prev.chosenPathId && personalisedOnly.length > 0
            ? {
                ...prev.roadmapsByPathId,
                [prev.chosenPathId]: {
                  answersHash: hash,
                  weeks: personalisedOnly,
                },
              }
            : prev.roadmapsByPathId,
      };
    });
  }, []);

  const handleToggleSkillStatus = useCallback(
    (skill: string, nextStatus: SkillStatus) => {
      if (!chosenPath) {
        return;
      }
      setState((prev) => ({
        ...prev,
        skillStatusByCareer: {
          ...prev.skillStatusByCareer,
          [chosenPath.id]: {
            ...(prev.skillStatusByCareer[chosenPath.id] ?? {}),
            [skill]: nextStatus,
          },
        },
      }));
    },
    [chosenPath]
  );

  const handleAddSkillToWeek = useCallback((skill: string): boolean => {
    const current = latestStateRef.current;
    const check = addSkillPracticeTaskToWeek(
      current.roadmap,
      current.activeWeekNumber,
      skill
    );
    if (!check.added) {
      return false;
    }

    const hash = computeAnswersHash(current.answers);
    const personalisedOnly = check.roadmap.filter((w) => !w.isStarter);
    latestStateRef.current = {
      ...current,
      roadmap: check.roadmap,
      roadmapsByPathId:
        current.chosenPathId && personalisedOnly.length > 0
          ? {
              ...current.roadmapsByPathId,
              [current.chosenPathId]: {
                answersHash: hash,
                weeks: personalisedOnly,
              },
            }
          : current.roadmapsByPathId,
    };

    setState((prev) => {
      const res = addSkillPracticeTaskToWeek(
        prev.roadmap,
        prev.activeWeekNumber,
        skill
      );
      if (!res.added) {
        return prev;
      }
      const prevHash = computeAnswersHash(prev.answers);
      const prevPersonalisedOnly = res.roadmap.filter((w) => !w.isStarter);
      return {
        ...prev,
        roadmap: res.roadmap,
        roadmapsByPathId:
          prev.chosenPathId && prevPersonalisedOnly.length > 0
            ? {
                ...prev.roadmapsByPathId,
                [prev.chosenPathId]: {
                  answersHash: prevHash,
                  weeks: prevPersonalisedOnly,
                },
              }
            : prev.roadmapsByPathId,
      };
    });

    return true;
  }, []);

  const handleRetakeQuiz = useCallback(() => {
    setState((prev) => ({
      ...prev,
      stage: 'discover',
      currentQuestionIndex: 0,
    }));
    window.scrollTo?.({ top: 0, behavior: 'smooth' });
  }, []);

  const handleConfirmStartOver = useCallback(() => {
    if (saveTimerRef.current !== null) {
      clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
    dirtyRef.current = false;
    skipNextSaveRef.current = true;
    clearStudentState();

    pathActions.resetSuggestState();
    roadmapActions.resetRoadmapTransientState();
    agentActions.resetAgentTransientState();
    doubtActions.resetDoubtTransientState();
    exploreActions.resetExploreTransientState();
    tryItActions.resetTryItTransientState();
    opportunitiesActions.resetOpportunitiesTransientState();
    setAskDrawerOpen(false);
    const resetState = createInitialState();
    latestStateRef.current = resetState;
    setState(resetState);
    setStartOverOpen(false);
  }, [
    agentActions,
    doubtActions,
    exploreActions,
    opportunitiesActions,
    pathActions,
    roadmapActions,
    tryItActions,
  ]);

  const handleRestoreBackupState = useCallback(
    (restored: StudentState) => {
      if (saveTimerRef.current !== null) {
        clearTimeout(saveTimerRef.current);
        saveTimerRef.current = null;
      }
      dirtyRef.current = false;
      saveStudentState(restored);

      pathActions.resetSuggestState();
      roadmapActions.resetRoadmapTransientState();
      agentActions.resetAgentTransientState();
      doubtActions.resetDoubtTransientState();
      exploreActions.resetExploreTransientState();
      tryItActions.resetTryItTransientState();
      opportunitiesActions.resetOpportunitiesTransientState();
      setAskDrawerOpen(false);
      latestStateRef.current = restored;
      setState(restored);
    },
    [
      agentActions,
      doubtActions,
      exploreActions,
      opportunitiesActions,
      pathActions,
      roadmapActions,
      tryItActions,
    ]
  );

  const handleToggleOpportunityStatus = useCallback(
    (opportunityId: string, nextStatus: OpportunityBookmarkStatus) => {
      const cleanId = sanitizeText(opportunityId, 70);
      if (!cleanId) {
        return;
      }
      setState((prev) => {
        const current = prev.opportunityStatusById[cleanId];
        const nextMap = { ...prev.opportunityStatusById };
        if (current === nextStatus) {
          delete nextMap[cleanId];
        } else {
          nextMap[cleanId] = nextStatus;
        }
        return {
          ...prev,
          opportunityStatusById: nextMap,
          savedOpportunityIds: Object.keys(nextMap),
        };
      });
    },
    []
  );

  const handleNavigate = useCallback((nextStage: AppStage) => {
    setState((prev) => {
      if (nextStage === 'home' && !hasSavedProgress(prev)) {
        return { ...prev, stage: 'welcome' };
      }
      return { ...prev, stage: nextStage };
    });
    window.scrollTo?.({ top: 0, behavior: 'smooth' });
  }, []);

  return {
    state,
    setState,
    chosenPath,
    suggestedPrompts,
    canOpenSuggest,
    canOpenRoadmap,
    canOpenAgent,
    hasProgress,
    startOverOpen,
    setStartOverOpen,
    debugOpen,
    setDebugOpen,
    askDrawerOpen,
    setAskDrawerOpen,
    suggestLoading: pathActions.suggestLoading,
    suggestError: pathActions.suggestError,
    weekOneLoading: roadmapActions.weekOneLoading,
    streamedWeekOneTheme: roadmapActions.streamedWeekOneTheme,
    loadingWeeks: roadmapActions.loadingWeeks,
    failedWeeks: roadmapActions.failedWeeks,
    adaptLoading: agentActions.adaptLoading,
    adaptError: agentActions.adaptError,
    chatLoading: agentActions.chatLoading,
    chatError: agentActions.chatError,
    lastFailedChatRef: agentActions.lastFailedChatRef,
    doubtLoading: doubtActions.doubtLoading,
    doubtError: doubtActions.doubtError,
    lastDoubtPayloadRef: doubtActions.lastDoubtPayloadRef,
    exploreLoading: exploreActions.exploreLoading,
    exploreError: exploreActions.exploreError,
    tryItOpen: tryItActions.tryItOpen,
    tryItCareer: tryItActions.tryItCareer,
    activeTask: tryItActions.activeTask,
    savedTryItEntry: tryItActions.savedEntry,
    taskLoading: tryItActions.taskLoading,
    taskError: tryItActions.taskError,
    feedbackLoading: tryItActions.feedbackLoading,
    feedbackError: tryItActions.feedbackError,
    lastTryItAnswerRef: tryItActions.lastAnswerRef,
    runSuggestPaths: pathActions.runSuggestPaths,
    runGenerateRoadmap: roadmapActions.runGenerateRoadmap,
    runGenerateRoadmapBatch: roadmapActions.runGenerateRoadmapBatch,
    handleRetrySingleWeek: roadmapActions.handleRetrySingleWeek,
    handleSelectWeek: roadmapActions.handleSelectWeek,
    ensureWeekLoaded: roadmapActions.ensureWeekLoaded,
    handleTryDemo,
    handleUpdateAnswer,
    handleToggleTask,
    handleToggleSkillStatus,
    handleAddSkillToWeek,
    handleAdaptNextWeek: agentActions.handleAdaptNextWeek,
    handleSendChat: agentActions.handleSendChat,
    handleSubmitDoubt: doubtActions.handleSubmitDoubt,
    handleSelectExploreCareer: exploreActions.handleSelectExploreCareer,
    handleClearExploreCareer: exploreActions.handleClearExploreCareer,
    handleStartTryIt: tryItActions.handleStartTryIt,
    handleOpenSavedTryIt: tryItActions.handleOpenSavedTryIt,
    handleRetryLoadTryItTask: () => {
      if (tryItActions.tryItCareer) {
        void tryItActions.loadTaskForCareer(
          tryItActions.tryItCareer.id,
          tryItActions.tryItCareer.title
        );
      }
    },
    handleSubmitTryItAnswer: tryItActions.handleSubmitTryItAnswer,
    handleRetrySubmitTryItAnswer: () => {
      if (tryItActions.lastAnswerRef.current) {
        void tryItActions.handleSubmitTryItAnswer(
          tryItActions.lastAnswerRef.current
        );
      }
    },
    handleSelectTryItRating: tryItActions.handleSelectTryItRating,
    closeTryIt: tryItActions.closeTryIt,
    opportunitiesLoading: opportunitiesActions.opportunitiesLoading,
    opportunitiesError: opportunitiesActions.opportunitiesError,
    handleLoadOpportunities: opportunitiesActions.handleLoadOpportunities,
    handleToggleOpportunityStatus,
    handleAskOpportunityPrep: (opportunity: OpportunityItem) => {
      setAskDrawerOpen(true);
      void agentActions.handleSendChat(
        `How should a first-year student prepare for "${opportunity.title}" (${opportunity.category})? Give me a realistic 3-step prep plan.`
      );
    },
    handleRestoreBackupState,
    handleRetakeQuiz,
    handleConfirmStartOver,
    handleNavigate,
  };
}
