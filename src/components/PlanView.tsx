import { Compass, Sparkles } from 'lucide-react';
import { useState } from 'react';
import type {
  AdaptationRecord,
  CareerPathSuggestion,
  ChatMessage,
  DiscoverAnswers,
  DoubtEntry,
  OpportunityBookmarkStatus,
  OpportunityCategory,
  OpportunityItem,
  OpportunityRadarResult,
  RoadmapWeek,
  SkillStatus,
  StudentState,
} from '../types/career';
import { CareerAgentDashboard } from './CareerAgentDashboard';
import { OpportunitiesPanel } from './OpportunitiesPanel';
import { RoadmapView } from './RoadmapView';
import { SkillGapChecklist } from './SkillGapChecklist';

interface PlanViewProps {
  answers: DiscoverAnswers;
  chosenPath: CareerPathSuggestion | null;
  topSuggestedPath: CareerPathSuggestion | null;
  doubts: DoubtEntry[];
  isDemo: boolean;
  isSampleResult: boolean;
  roadmap: RoadmapWeek[];
  loadingWeeks: number[];
  failedWeeks: Record<number, string>;
  streamedWeekOneTheme: string | null;
  isLoadingWeekOne: boolean;
  activeWeekNumber: number;
  honestMode: boolean;
  adaptationHistory: AdaptationRecord[];
  chatMessages: ChatMessage[];
  isAdapting: boolean;
  adaptError: string | null;
  isChatLoading: boolean;
  chatError: string | null;
  suggestedPrompts: string[];
  skillStatusOverrides: Record<string, SkillStatus>;
  onSelectWeek: (weekNum: number) => void;
  onToggleTask: (weekNum: number, taskId: string) => void;
  onToggleSkillStatus: (skill: string, nextStatus: SkillStatus) => void;
  onAddSkillToWeek: (skill: string) => boolean;
  onToggleHonestMode: () => void;
  onAdaptNextWeek: () => void;
  onRetryAdapt: () => void;
  onSendChat: (text: string) => void;
  onRetryChat: () => void;
  onRetryWeek: (weekNumber: number) => void;
  onRefreshLiveRoadmap: () => void;
  onBackToPaths: () => void;
  onOpenExplore: () => void;
  onStartQuiz: () => void;
  opportunitiesByKey?: Record<string, OpportunityRadarResult>;
  opportunityStatusById?: Record<string, OpportunityBookmarkStatus>;
  opportunitiesLoading?: boolean;
  opportunitiesError?: string | null;
  subView?: 'weekly' | 'overview' | 'opportunities';
  onSubViewChange?: (next: 'weekly' | 'overview' | 'opportunities') => void;
  onLoadOpportunities?: (params: {
    careerKey: string;
    careerTitle: string;
    chosenPath?: CareerPathSuggestion | null;
    category?: OpportunityCategory;
    locationHint?: string;
    forceRefresh?: boolean;
  }) => void;
  onSetOpportunityStatus?: (
    opportunityId: string,
    status: OpportunityBookmarkStatus
  ) => void;
  onAskOpportunityPrep?: (opportunity: OpportunityItem) => void;
  fullState?: StudentState;
  onRestoreState?: (restored: StudentState) => void;
}

export function PlanView({
  answers,
  chosenPath,
  topSuggestedPath,
  doubts,
  isDemo,
  isSampleResult,
  roadmap,
  loadingWeeks,
  failedWeeks,
  streamedWeekOneTheme,
  isLoadingWeekOne,
  activeWeekNumber,
  honestMode,
  adaptationHistory,
  chatMessages,
  isAdapting,
  adaptError,
  isChatLoading,
  chatError,
  suggestedPrompts,
  skillStatusOverrides,
  onSelectWeek,
  onToggleTask,
  onToggleSkillStatus,
  onAddSkillToWeek,
  onToggleHonestMode,
  onAdaptNextWeek,
  onRetryAdapt,
  onSendChat,
  onRetryChat,
  onRetryWeek,
  onRefreshLiveRoadmap,
  onBackToPaths,
  onOpenExplore,
  onStartQuiz,
  opportunitiesByKey = {},
  opportunityStatusById = {},
  opportunitiesLoading = false,
  opportunitiesError = null,
  subView: controlledSubView,
  onSubViewChange,
  onLoadOpportunities,
  onSetOpportunityStatus,
  onAskOpportunityPrep,
  fullState,
  onRestoreState,
}: PlanViewProps) {
  const [uncontrolledSubView, setUncontrolledSubView] = useState<
    'weekly' | 'overview' | 'opportunities'
  >('weekly');
  const subView = controlledSubView ?? uncontrolledSubView;
  const setSubView = (next: 'weekly' | 'overview' | 'opportunities') => {
    setUncontrolledSubView(next);
    onSubViewChange?.(next);
  };

  if (!chosenPath || roadmap.length === 0) {
    return (
      <section className="mx-auto max-w-2xl px-4 pb-24 pt-10 sm:px-6 sm:pt-14">
        <div className="rounded-3xl border border-[#DCE2DF] bg-white p-6 text-center sm:p-10">
          <p className="text-xs font-semibold text-[#0F766E]">
            Your 4-week plan
          </p>
          <h1 className="mt-2 font-display text-2xl font-semibold text-[#17211F] sm:text-3xl">
            Pick a career first to build your plan
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[#4A5954]">
            Choose any career from Explore or take the 8-question quiz to get a
            personalized 4-week starter plan.
          </p>
          <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
            <button
              type="button"
              onClick={onOpenExplore}
              className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-2xl bg-[#0F766E] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#0D5D57]"
            >
              <Compass className="h-4 w-4" aria-hidden="true" />
              <span>Explore 12 careers</span>
            </button>
            <button
              type="button"
              onClick={onStartQuiz}
              className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-2xl border border-[#DCE2DF] bg-[#FAFBFB] px-5 py-3 text-sm font-semibold text-[#17211F] transition-colors hover:bg-[#EDF2F0]"
            >
              <Sparkles className="h-4 w-4 text-[#0F766E]" aria-hidden="true" />
              <span>Take 8-question quiz</span>
            </button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <>
      <div className="mx-auto max-w-6xl px-4 pt-6 sm:px-6 sm:pt-8">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div
            role="group"
            aria-label="Plan view mode"
            className="inline-flex rounded-2xl border border-[#DCE2DF] bg-[#EDF2F0] p-1"
          >
            <button
              type="button"
              aria-pressed={subView === 'weekly'}
              onClick={() => setSubView('weekly')}
              className={`min-h-[40px] rounded-xl px-4 py-1.5 text-xs font-semibold transition-colors sm:text-sm ${
                subView === 'weekly'
                  ? 'bg-white text-[#17211F] shadow-xs'
                  : 'text-[#4A5954] hover:text-[#17211F]'
              }`}
            >
              This week&apos;s tasks
            </button>
            <button
              type="button"
              aria-pressed={subView === 'overview'}
              onClick={() => setSubView('overview')}
              className={`min-h-[40px] rounded-xl px-4 py-1.5 text-xs font-semibold transition-colors sm:text-sm ${
                subView === 'overview'
                  ? 'bg-white text-[#17211F] shadow-xs'
                  : 'text-[#4A5954] hover:text-[#17211F]'
              }`}
            >
              Full 4-week overview
            </button>
            {onLoadOpportunities && (
              <button
                type="button"
                aria-pressed={subView === 'opportunities'}
                onClick={() => setSubView('opportunities')}
                className={`min-h-[40px] rounded-xl px-4 py-1.5 text-xs font-semibold transition-colors sm:text-sm ${
                  subView === 'opportunities'
                    ? 'bg-white text-[#17211F] shadow-xs'
                    : 'text-[#4A5954] hover:text-[#17211F]'
                }`}
              >
                Hackathons &amp; Internships
              </button>
            )}
          </div>
        </div>

        {subView !== 'opportunities' && (
          <SkillGapChecklist
            careerTitle={chosenPath.title}
            skills={chosenPath.skillsNeeded}
            answers={answers}
            statusOverrides={skillStatusOverrides}
            activeWeekNumber={activeWeekNumber}
            onToggleSkillStatus={onToggleSkillStatus}
            onAddSkillToWeek={onAddSkillToWeek}
          />
        )}
      </div>

      {subView === 'weekly' ? (
        <CareerAgentDashboard
          answers={answers}
          chosenPath={chosenPath}
          topSuggestedPath={topSuggestedPath}
          doubts={doubts}
          isDemo={isDemo}
          isSampleResult={isSampleResult}
          roadmap={roadmap}
          loadingWeeks={loadingWeeks}
          activeWeekNumber={activeWeekNumber}
          honestMode={honestMode}
          adaptationHistory={adaptationHistory}
          chatMessages={chatMessages}
          suggestedPrompts={suggestedPrompts}
          isAdapting={isAdapting}
          adaptError={adaptError}
          isChatLoading={isChatLoading}
          chatError={chatError}
          fullState={fullState}
          onRestoreState={onRestoreState}
          onSelectWeek={onSelectWeek}
          onToggleTask={onToggleTask}
          onToggleHonestMode={onToggleHonestMode}
          onAdaptNextWeek={onAdaptNextWeek}
          onRetryAdapt={onRetryAdapt}
          onSendChat={onSendChat}
          onRetryChat={onRetryChat}
          onOpenRoadmap={() => setSubView('overview')}
        />
      ) : subView === 'overview' ? (
        <RoadmapView
          chosenPath={chosenPath}
          roadmap={roadmap}
          loadingWeeks={loadingWeeks}
          failedWeeks={failedWeeks}
          streamedWeekOneTheme={streamedWeekOneTheme}
          isSampleResult={isSampleResult}
          isLoadingWeekOne={isLoadingWeekOne}
          onRetryWeek={onRetryWeek}
          onRefreshLiveRoadmap={onRefreshLiveRoadmap}
          onBackToPaths={onBackToPaths}
          onOpenAgent={() => setSubView('weekly')}
        />
      ) : onLoadOpportunities ? (
        <OpportunitiesPanel
          careerKey={chosenPath.id}
          careerTitle={chosenPath.title}
          chosenPath={chosenPath}
          opportunitiesByKey={opportunitiesByKey}
          opportunityStatusById={opportunityStatusById}
          isLoading={opportunitiesLoading}
          error={opportunitiesError}
          isDemoSample={isSampleResult}
          onLoadOpportunities={onLoadOpportunities}
          onSetOpportunityStatus={onSetOpportunityStatus}
          onAskPrep={onAskOpportunityPrep}
        />
      ) : null}
    </>
  );
}
