import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { AboutPrivacyModal } from './components/AboutPrivacyModal';
import { BottomNav } from './components/BottomNav';
import { ConfirmModal } from './components/ConfirmModal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { FloatingAskButton } from './components/FloatingAskButton';
import { Header } from './components/Header';
import { NotFoundView } from './components/NotFoundView';
import { SmartAgentDrawer } from './components/SmartAgentDrawer';
import { TryItModal } from './components/TryItModal';
import { WelcomeScreen } from './components/WelcomeScreen';
import { useCompassApp } from './hooks/useCompassApp';
import type { AppStage } from './types/career';
import { usePwaInstallAndOffline } from './utils/pwa';

function isUnknownAppPath(): boolean {
  if (typeof window === 'undefined') {
    return false;
  }
  const path = window.location.pathname;
  return path !== '' && path !== '/' && path !== '/index.html';
}

const HomeScreen = lazy(() =>
  import('./components/HomeScreen').then((m) => ({ default: m.HomeScreen }))
);
const DiscoverFlow = lazy(() =>
  import('./components/DiscoverFlow').then((m) => ({ default: m.DiscoverFlow }))
);
const SuggestPaths = lazy(() =>
  import('./components/SuggestPaths').then((m) => ({ default: m.SuggestPaths }))
);
const ExploreView = lazy(() =>
  import('./components/ExploreView').then((m) => ({ default: m.ExploreView }))
);
const PlanView = lazy(() =>
  import('./components/PlanView').then((m) => ({ default: m.PlanView }))
);
const RoadmapView = lazy(() =>
  import('./components/RoadmapView').then((m) => ({ default: m.RoadmapView }))
);
const CareerAgentDashboard = lazy(() =>
  import('./components/CareerAgentDashboard').then((m) => ({
    default: m.CareerAgentDashboard,
  }))
);
const AskHubView = lazy(() =>
  import('./components/AskHubView').then((m) => ({ default: m.AskHubView }))
);
const DebugPanel =
  import.meta.env && import.meta.env.DEV
    ? lazy(() =>
        import('./components/DebugPanel').then((m) => ({
          default: m.DebugPanel,
        }))
      )
    : null;

const STAGE_TITLES: Record<AppStage, string> = {
  welcome: 'Second Compass — Career Companion for Engineering Students',
  home: 'Second Compass — Today',
  discover: 'Second Compass — Discover Yourself (8 Questions)',
  suggest: 'Second Compass — 3 Personalized Career Paths',
  explore: 'Second Compass — Explore Any Career',
  plan: 'Second Compass — Your 4-Week Plan',
  roadmap: 'Second Compass — 4-Week Starter Roadmap',
  agent: 'Second Compass — AI Career Agent',
  ask: 'Second Compass — Ask & Doubt Decoder',
};

const STAGE_ANNOUNCEMENTS: Record<AppStage, string> = {
  welcome: 'Now on Welcome screen',
  home: 'Now on Home screen',
  discover: 'Now on Step 1: Discover Check-in',
  suggest: 'Now on Step 2: Three Career Path Suggestions',
  explore: 'Now on Explore Any Career',
  plan: 'Now on Your 4-Week Plan',
  roadmap: 'Now on Step 3: Four-Week Starter Roadmap',
  agent: 'Now on Step 4: AI Career Agent Dashboard',
  ask: 'Now on Ask & Doubt Decoder',
};

function ViewFallback() {
  return (
    <div
      role="status"
      className="mx-auto max-w-2xl px-4 py-12 text-center text-sm text-[#4A5954]"
    >
      Loading view...
    </div>
  );
}

export default function App() {
  const {
    state,
    setState,
    chosenPath,
    suggestedPrompts,
    hasProgress,
    startOverOpen,
    setStartOverOpen,
    debugOpen,
    setDebugOpen,
    askDrawerOpen,
    setAskDrawerOpen,
    suggestLoading,
    suggestError,
    weekOneLoading,
    streamedWeekOneTheme,
    loadingWeeks,
    failedWeeks,
    adaptLoading,
    adaptError,
    chatLoading,
    chatError,
    lastFailedChatRef,
    doubtLoading,
    doubtError,
    lastDoubtPayloadRef,
    exploreLoading,
    exploreError,
    tryItOpen,
    tryItCareer,
    activeTask,
    savedTryItEntry,
    taskLoading,
    taskError,
    feedbackLoading,
    feedbackError,
    runSuggestPaths,
    runGenerateRoadmap,
    handleRetrySingleWeek,
    handleTryDemo,
    handleUpdateAnswer,
    handleToggleTask,
    handleToggleSkillStatus,
    handleAddSkillToWeek,
    handleAdaptNextWeek,
    handleSendChat,
    handleSubmitDoubt,
    handleSelectExploreCareer,
    handleClearExploreCareer,
    handleStartTryIt,
    handleOpenSavedTryIt,
    handleRetryLoadTryItTask,
    handleSubmitTryItAnswer,
    handleRetrySubmitTryItAnswer,
    handleSelectTryItRating,
    closeTryIt,
    opportunitiesLoading,
    opportunitiesError,
    handleLoadOpportunities,
    handleToggleOpportunityStatus,
    handleAskOpportunityPrep,
    handleRestoreBackupState,
    handleRetakeQuiz,
    handleConfirmStartOver,
    handleNavigate,
  } = useCompassApp();

  const [planSubView, setPlanSubView] = useState<
    'weekly' | 'overview' | 'opportunities'
  >('weekly');
  const [exploreTab, setExploreTab] = useState<'careers' | 'opportunities'>(
    'careers'
  );
  const [aboutPrivacyOpen, setAboutPrivacyOpen] = useState(false);
  const [aboutSection, setAboutSection] = useState<'about' | 'feedback'>(
    'about'
  );
  const [isNotFound, setIsNotFound] = useState<boolean>(() =>
    isUnknownAppPath()
  );
  const { canInstall, isOffline, promptInstall } = usePwaInstallAndOffline();
  const mainRef = useRef<HTMLElement | null>(null);
  const prevStageRef = useRef<AppStage>(state.stage);

  useEffect(() => {
    const onPopState = () => {
      setIsNotFound(isUnknownAppPath());
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    document.title = isNotFound
      ? 'Page not found (404) — Second Compass'
      : STAGE_TITLES[state.stage];
  }, [isNotFound, state.stage]);

  const handleReturnFromNotFound = () => {
    if (typeof window !== 'undefined' && window.history?.pushState) {
      window.history.pushState({}, '', '/');
    }
    setIsNotFound(false);
    handleNavigate(hasProgress ? 'home' : 'welcome');
  };

  useEffect(() => {
    if (prevStageRef.current === state.stage) {
      return;
    }
    prevStageRef.current = state.stage;

    const tryFocusHeading = (): boolean => {
      const mainEl = mainRef.current;
      if (!mainEl) {
        return true;
      }
      const headings = Array.from(mainEl.querySelectorAll('h1'));
      const heading = headings.find((el): el is HTMLHeadingElement => {
        if (!(el instanceof HTMLElement)) {
          return false;
        }
        let cur: HTMLElement | null = el;
        while (cur && cur !== mainEl) {
          if (
            cur.style.display === 'none' ||
            cur.style.visibility === 'hidden' ||
            cur.hidden ||
            cur.getAttribute('aria-hidden') === 'true' ||
            cur.hasAttribute('inert')
          ) {
            return false;
          }
          if (
            typeof window !== 'undefined' &&
            typeof window.getComputedStyle === 'function'
          ) {
            const computed = window.getComputedStyle(cur);
            if (
              computed.display === 'none' ||
              computed.visibility === 'hidden'
            ) {
              return false;
            }
          }
          cur = cur.parentElement;
        }
        return true;
      });
      if (heading) {
        if (!heading.hasAttribute('tabindex')) {
          heading.setAttribute('tabindex', '-1');
        }
        heading.focus({ preventScroll: true });
        return true;
      }
      return false;
    };

    let rafId = 0;
    let initTimerId: ReturnType<typeof setTimeout> | null = null;
    let observer: MutationObserver | null = null;
    let timeoutId: ReturnType<typeof setTimeout> | null = null;

    const scheduleFocus = () => {
      if (tryFocusHeading()) {
        return;
      }
      const mainEl = mainRef.current;
      if (!mainEl) {
        return;
      }
      mainEl.focus({ preventScroll: true });
      const ObserverCtor =
        typeof MutationObserver !== 'undefined'
          ? MutationObserver
          : typeof window !== 'undefined'
            ? window.MutationObserver
            : undefined;
      if (ObserverCtor) {
        observer = new ObserverCtor(() => {
          if (tryFocusHeading()) {
            observer?.disconnect();
            observer = null;
            if (timeoutId !== null) {
              clearTimeout(timeoutId);
              timeoutId = null;
            }
          }
        });
        observer.observe(mainEl, {
          childList: true,
          subtree: true,
          attributes: true,
          attributeFilter: ['style', 'hidden'],
        });
        timeoutId = setTimeout(() => {
          observer?.disconnect();
          observer = null;
        }, 2000);
      }
    };

    if (
      typeof window !== 'undefined' &&
      typeof window.requestAnimationFrame === 'function'
    ) {
      rafId = window.requestAnimationFrame(scheduleFocus);
    } else {
      initTimerId = setTimeout(scheduleFocus, 0);
    }

    return () => {
      if (
        rafId &&
        typeof window !== 'undefined' &&
        typeof window.cancelAnimationFrame === 'function'
      ) {
        window.cancelAnimationFrame(rafId);
      }
      if (initTimerId !== null) {
        clearTimeout(initTimerId);
      }
      observer?.disconnect();
      if (timeoutId !== null) {
        clearTimeout(timeoutId);
      }
    };
  }, [state.stage]);

  const skillOverrides = chosenPath
    ? (state.skillStatusByCareer[chosenPath.id] ?? {})
    : {};

  return (
    <ErrorBoundary onReset={handleConfirmStartOver}>
      <div className="bg-compass-canvas flex min-h-screen flex-col text-[#17211F]">
        <div className="sr-only" aria-live="polite">
          {STAGE_ANNOUNCEMENTS[state.stage]}
        </div>

        <Header
          stage={state.stage}
          honestMode={state.honestMode}
          hasProgress={hasProgress}
          onNavigate={handleNavigate}
          onTryDemo={handleTryDemo}
          onRequestStartOver={() => setStartOverOpen(true)}
          onOpenDebugPanel={() => {
            if (import.meta.env && import.meta.env.DEV) {
              setDebugOpen(true);
            }
          }}
        />

        <main ref={mainRef} tabIndex={-1} className="flex-1 focus:outline-none">
          <Suspense fallback={<ViewFallback />}>
            {isNotFound ? (
              <NotFoundView onGoHome={handleReturnFromNotFound} />
            ) : (
              <>
                {state.stage === 'welcome' && (
                  <WelcomeScreen
                    onStartDiscover={() => handleNavigate('discover')}
                    onTryDemo={handleTryDemo}
                    onOpenAsk={() => handleNavigate('ask')}
                  />
                )}

                {state.stage === 'home' && (
                  <HomeScreen
                    topCareer={chosenPath}
                    hasQuizMatches={state.suggestedPaths.length > 0}
                    roadmap={state.roadmap}
                    activeWeekNumber={state.activeWeekNumber}
                    triedTasks={state.triedTasks}
                    isSampleResult={state.isSampleResult}
                    onCompleteTask={handleToggleTask}
                    onStartTryIt={handleStartTryIt}
                    onOpenPlan={() => {
                      setPlanSubView('weekly');
                      handleNavigate('plan');
                    }}
                    onOpenExplore={() => {
                      setExploreTab('careers');
                      handleNavigate('explore');
                    }}
                    onOpenOpportunities={() => {
                      if (chosenPath && state.roadmap.length > 0) {
                        setPlanSubView('opportunities');
                        handleNavigate('plan');
                      } else {
                        setExploreTab('opportunities');
                        handleNavigate('explore');
                      }
                    }}
                    onOpenMatches={() => handleNavigate('suggest')}
                    onRetakeQuiz={handleRetakeQuiz}
                    onOpenTriedEntry={handleOpenSavedTryIt}
                  />
                )}

                {state.stage === 'discover' && (
                  <DiscoverFlow
                    answers={state.answers}
                    currentIndex={state.currentQuestionIndex}
                    onChangeIndex={(idx) =>
                      setState((prev) => ({
                        ...prev,
                        currentQuestionIndex: idx,
                      }))
                    }
                    onUpdateAnswer={handleUpdateAnswer}
                    onComplete={() => {
                      void runSuggestPaths(state.answers, {
                        targetStage: 'home',
                      });
                    }}
                    onTryDemo={handleTryDemo}
                    onOpenAsk={() => handleNavigate('ask')}
                  />
                )}

                {state.stage === 'suggest' && (
                  <SuggestPaths
                    paths={state.suggestedPaths}
                    chosenPathId={state.chosenPathId}
                    isDemo={state.isDemo}
                    isSampleResult={state.isSampleResult}
                    isLoading={suggestLoading}
                    error={suggestError}
                    onSelectPath={(path) => void runGenerateRoadmap(path)}
                    onTryIt={handleStartTryIt}
                    onEditAnswers={() => handleNavigate('discover')}
                    onRegenerate={() =>
                      void runSuggestPaths(state.answers, {
                        forceRefresh: true,
                        targetStage: 'suggest',
                      })
                    }
                    onOpenRoadmap={() => handleNavigate('plan')}
                    onOpenAsk={() => handleNavigate('ask')}
                  />
                )}

                {state.stage === 'explore' && (
                  <ExploreView
                    exploredCareersById={state.exploredCareersById}
                    activeExploredCareerId={state.activeExploredCareerId}
                    triedTasks={state.triedTasks}
                    isLoading={exploreLoading}
                    error={exploreError}
                    onSelectCareer={(id) => void handleSelectExploreCareer(id)}
                    onRetryCareer={(id) =>
                      void handleSelectExploreCareer(id, true)
                    }
                    onClearSelectedCareer={handleClearExploreCareer}
                    onStartTryIt={handleStartTryIt}
                    onBuildPlan={(path) => void runGenerateRoadmap(path)}
                    onTakeQuiz={handleRetakeQuiz}
                    activeCareerPath={chosenPath}
                    opportunitiesByKey={state.opportunitiesByKey}
                    opportunityStatusById={state.opportunityStatusById}
                    opportunitiesLoading={opportunitiesLoading}
                    opportunitiesError={opportunitiesError}
                    isDemoSample={state.isSampleResult}
                    exploreTab={exploreTab}
                    onExploreTabChange={setExploreTab}
                    onLoadOpportunities={(params) =>
                      void handleLoadOpportunities(params)
                    }
                    onSetOpportunityStatus={handleToggleOpportunityStatus}
                    onAskOpportunityPrep={handleAskOpportunityPrep}
                  />
                )}

                {state.stage === 'plan' && (
                  <PlanView
                    answers={state.answers}
                    chosenPath={chosenPath}
                    topSuggestedPath={state.suggestedPaths[0] ?? null}
                    doubts={state.doubts}
                    isDemo={state.isDemo}
                    isSampleResult={state.isSampleResult}
                    roadmap={state.roadmap}
                    loadingWeeks={loadingWeeks}
                    failedWeeks={failedWeeks}
                    streamedWeekOneTheme={streamedWeekOneTheme}
                    isLoadingWeekOne={weekOneLoading}
                    activeWeekNumber={state.activeWeekNumber}
                    honestMode={state.honestMode}
                    adaptationHistory={state.adaptationHistory}
                    chatMessages={state.chatMessages}
                    isAdapting={adaptLoading}
                    adaptError={adaptError}
                    isChatLoading={chatLoading}
                    chatError={chatError}
                    suggestedPrompts={suggestedPrompts}
                    skillStatusOverrides={skillOverrides}
                    fullState={state}
                    onRestoreState={handleRestoreBackupState}
                    onSelectWeek={(weekNum) =>
                      setState((prev) => ({
                        ...prev,
                        activeWeekNumber: weekNum,
                      }))
                    }
                    onToggleTask={handleToggleTask}
                    onToggleSkillStatus={handleToggleSkillStatus}
                    onAddSkillToWeek={handleAddSkillToWeek}
                    onToggleHonestMode={() =>
                      setState((prev) => ({
                        ...prev,
                        honestMode: !prev.honestMode,
                      }))
                    }
                    onAdaptNextWeek={() => void handleAdaptNextWeek()}
                    onRetryAdapt={() => void handleAdaptNextWeek()}
                    onSendChat={(text) => void handleSendChat(text)}
                    onRetryChat={() => {
                      if (lastFailedChatRef.current) {
                        void handleSendChat(lastFailedChatRef.current, true);
                      }
                    }}
                    onRetryWeek={(weekNum) =>
                      void handleRetrySingleWeek(weekNum)
                    }
                    onRefreshLiveRoadmap={() => {
                      if (chosenPath) {
                        void runGenerateRoadmap(chosenPath, true);
                      }
                    }}
                    onBackToPaths={() => handleNavigate('suggest')}
                    onOpenExplore={() => handleNavigate('explore')}
                    onStartQuiz={handleRetakeQuiz}
                    opportunitiesByKey={state.opportunitiesByKey}
                    opportunityStatusById={state.opportunityStatusById}
                    opportunitiesLoading={opportunitiesLoading}
                    opportunitiesError={opportunitiesError}
                    subView={planSubView}
                    onSubViewChange={setPlanSubView}
                    onLoadOpportunities={(params) =>
                      void handleLoadOpportunities(params)
                    }
                    onSetOpportunityStatus={handleToggleOpportunityStatus}
                    onAskOpportunityPrep={handleAskOpportunityPrep}
                  />
                )}

                {state.stage === 'roadmap' && (
                  <RoadmapView
                    chosenPath={chosenPath}
                    roadmap={state.roadmap}
                    loadingWeeks={loadingWeeks}
                    failedWeeks={failedWeeks}
                    streamedWeekOneTheme={streamedWeekOneTheme}
                    isSampleResult={state.isSampleResult}
                    isLoadingWeekOne={weekOneLoading}
                    onRetryWeek={(weekNum) =>
                      void handleRetrySingleWeek(weekNum)
                    }
                    onRefreshLiveRoadmap={() => {
                      if (chosenPath) {
                        void runGenerateRoadmap(chosenPath, true);
                      }
                    }}
                    onBackToPaths={() => handleNavigate('suggest')}
                    onOpenAgent={() => handleNavigate('plan')}
                  />
                )}

                {state.stage === 'agent' && chosenPath && (
                  <CareerAgentDashboard
                    answers={state.answers}
                    chosenPath={chosenPath}
                    topSuggestedPath={state.suggestedPaths[0] ?? null}
                    doubts={state.doubts}
                    isDemo={state.isDemo}
                    isSampleResult={state.isSampleResult}
                    roadmap={state.roadmap}
                    loadingWeeks={loadingWeeks}
                    activeWeekNumber={state.activeWeekNumber}
                    honestMode={state.honestMode}
                    adaptationHistory={state.adaptationHistory}
                    chatMessages={state.chatMessages}
                    suggestedPrompts={suggestedPrompts}
                    isAdapting={adaptLoading}
                    adaptError={adaptError}
                    isChatLoading={chatLoading}
                    chatError={chatError}
                    fullState={state}
                    onRestoreState={handleRestoreBackupState}
                    onSelectWeek={(weekNum) =>
                      setState((prev) => ({
                        ...prev,
                        activeWeekNumber: weekNum,
                      }))
                    }
                    onToggleTask={handleToggleTask}
                    onToggleHonestMode={() =>
                      setState((prev) => ({
                        ...prev,
                        honestMode: !prev.honestMode,
                      }))
                    }
                    onAdaptNextWeek={() => void handleAdaptNextWeek()}
                    onRetryAdapt={() => void handleAdaptNextWeek()}
                    onSendChat={(text) => void handleSendChat(text)}
                    onRetryChat={() => {
                      if (lastFailedChatRef.current) {
                        void handleSendChat(lastFailedChatRef.current, true);
                      }
                    }}
                    onOpenRoadmap={() => handleNavigate('roadmap')}
                  />
                )}

                {state.stage === 'ask' && (
                  <AskHubView
                    chosenPathTitle={chosenPath?.title ?? null}
                    suggestedPrompts={suggestedPrompts}
                    honestMode={state.honestMode}
                    chatMessages={state.chatMessages}
                    isChatLoading={chatLoading}
                    chatError={chatError}
                    doubts={state.doubts}
                    doubtLoading={doubtLoading}
                    doubtError={doubtError}
                    onToggleHonestMode={() =>
                      setState((prev) => ({
                        ...prev,
                        honestMode: !prev.honestMode,
                      }))
                    }
                    onSendChat={(text) => void handleSendChat(text)}
                    onRetryChat={() => {
                      if (lastFailedChatRef.current) {
                        void handleSendChat(lastFailedChatRef.current, true);
                      }
                    }}
                    onSubmitDoubt={(payload) => void handleSubmitDoubt(payload)}
                    onRetryDoubt={() => {
                      if (lastDoubtPayloadRef.current) {
                        void handleSubmitDoubt(lastDoubtPayloadRef.current);
                      }
                    }}
                  />
                )}
              </>
            )}
          </Suspense>
        </main>

        <footer className="border-t border-[#E3E8E5] bg-[#F4F6F5] px-4 py-4 pb-20 text-center text-xs text-[#4A5954] md:pb-5">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-x-4 gap-y-1.5">
            <span>Free to use. Your answers stay on your device.</span>
            {isOffline && (
              <span role="status" className="font-semibold text-[#7C4A15]">
                Offline — saved plan available
              </span>
            )}
            <button
              type="button"
              onClick={() => {
                setAboutSection('about');
                setAboutPrivacyOpen(true);
              }}
              className="inline-flex min-h-[36px] items-center font-semibold text-[#0F766E] underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E]"
            >
              About &amp; Privacy
            </button>
            <button
              type="button"
              onClick={() => {
                setAboutSection('feedback');
                setAboutPrivacyOpen(true);
              }}
              className="inline-flex min-h-[36px] items-center font-semibold text-[#0F766E] underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E]"
            >
              Feedback
            </button>
            {canInstall && (
              <button
                type="button"
                onClick={() => void promptInstall()}
                className="inline-flex min-h-[36px] items-center rounded-lg border border-[#DCE2DF] bg-white px-2.5 py-1 font-semibold text-[#0F766E] transition-colors hover:bg-[#EDF2F0] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E]"
              >
                Install app
              </button>
            )}
          </div>
        </footer>

        <BottomNav stage={state.stage} onNavigate={handleNavigate} />

        {!askDrawerOpen && !tryItOpen && (
          <FloatingAskButton onClick={() => setAskDrawerOpen(true)} />
        )}

        <SmartAgentDrawer
          open={askDrawerOpen}
          chosenPathTitle={chosenPath?.title ?? null}
          suggestedPrompts={suggestedPrompts}
          honestMode={state.honestMode}
          chatMessages={state.chatMessages}
          isChatLoading={chatLoading}
          chatError={chatError}
          onToggleHonestMode={() =>
            setState((prev) => ({ ...prev, honestMode: !prev.honestMode }))
          }
          onSendChat={(text) => void handleSendChat(text)}
          onRetryChat={() => {
            if (lastFailedChatRef.current) {
              void handleSendChat(lastFailedChatRef.current, true);
            }
          }}
          onClose={() => setAskDrawerOpen(false)}
        />

        <TryItModal
          open={tryItOpen}
          careerTitle={tryItCareer?.title ?? ''}
          task={activeTask}
          savedEntry={savedTryItEntry}
          isTaskLoading={taskLoading}
          taskError={taskError}
          isFeedbackLoading={feedbackLoading}
          feedbackError={feedbackError}
          onRetryLoadTask={handleRetryLoadTryItTask}
          onSubmitAnswer={(ans) => void handleSubmitTryItAnswer(ans)}
          onRetrySubmitAnswer={handleRetrySubmitTryItAnswer}
          onSelectRating={handleSelectTryItRating}
          onClose={closeTryIt}
        />

        <ConfirmModal
          open={startOverOpen}
          title="Start over from scratch?"
          description="This clears your saved answers, career paths, 4-week plan, tried tasks, and progress from this browser."
          confirmLabel="Yes, start over"
          onConfirm={handleConfirmStartOver}
          onCancel={() => setStartOverOpen(false)}
        />

        <AboutPrivacyModal
          open={aboutPrivacyOpen}
          onClose={() => setAboutPrivacyOpen(false)}
          fullState={state}
          onImportState={handleRestoreBackupState}
          onDeleteData={handleConfirmStartOver}
          focusSection={aboutSection}
        />

        {import.meta.env && import.meta.env.DEV && DebugPanel && debugOpen && (
          <Suspense fallback={null}>
            <DebugPanel open={debugOpen} onClose={() => setDebugOpen(false)} />
          </Suspense>
        )}
      </div>
    </ErrorBoundary>
  );
}
