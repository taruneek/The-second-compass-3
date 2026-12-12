import { CalendarPlus, Check, Flame, ShieldAlert } from 'lucide-react';
import { useState } from 'react';
import type {
  AdaptationRecord,
  CareerPathSuggestion,
  ChatMessage,
  DiscoverAnswers,
  DoubtEntry,
  RoadmapWeek,
  StudentState,
} from '../types/career';
import { isTechnicalCareerPath } from '../utils/pathDomain';
import {
  buildWeeklyScheduleIcs,
  getOverallRoadmapStats,
} from '../utils/agentLogic';
import { AgentChatPanel } from './AgentChatPanel';
import { AgentWeekChecklist } from './AgentWeekChecklist';
import { CompassMotif } from './CompassMotif';
import { MyCompassCard } from './MyCompassCard';

interface CareerAgentDashboardProps {
  answers: DiscoverAnswers;
  chosenPath: CareerPathSuggestion;
  topSuggestedPath: CareerPathSuggestion | null;
  doubts?: DoubtEntry[];
  isDemo: boolean;
  isSampleResult: boolean;
  roadmap: RoadmapWeek[];
  loadingWeeks: number[];
  activeWeekNumber: number;
  honestMode: boolean;
  adaptationHistory: AdaptationRecord[];
  chatMessages: ChatMessage[];
  isAdapting: boolean;
  adaptError: string | null;
  isChatLoading: boolean;
  chatError: string | null;
  suggestedPrompts?: string[];
  fullState?: StudentState;
  onRestoreState?: (restored: StudentState) => void;
  onSelectWeek: (weekNum: number) => void;
  onToggleTask: (weekNum: number, taskId: string) => void;
  onToggleHonestMode: () => void;
  onAdaptNextWeek: () => void;
  onRetryAdapt: () => void;
  onSendChat: (text: string) => void;
  onRetryChat: () => void;
  onOpenRoadmap: () => void;
}

export function CareerAgentDashboard({
  answers,
  chosenPath,
  topSuggestedPath,
  doubts = [],
  isDemo,
  isSampleResult,
  roadmap,
  loadingWeeks,
  activeWeekNumber,
  honestMode,
  adaptationHistory,
  chatMessages,
  isAdapting,
  adaptError,
  isChatLoading,
  chatError,
  suggestedPrompts,
  fullState,
  onRestoreState,
  onSelectWeek,
  onToggleTask,
  onToggleHonestMode,
  onAdaptNextWeek,
  onRetryAdapt,
  onSendChat,
  onRetryChat,
  onOpenRoadmap,
}: CareerAgentDashboardProps) {
  const [icsDownloaded, setIcsDownloaded] = useState(false);

  const activeWeek =
    roadmap.find((w) => w.weekNumber === activeWeekNumber) ?? roadmap[0];
  const overallStats = getOverallRoadmapStats(roadmap);
  const latestAdaptation =
    adaptationHistory.length > 0
      ? adaptationHistory[adaptationHistory.length - 1]
      : null;

  if (!activeWeek) {
    return null;
  }

  const handleDownloadIcs = () => {
    const icsContent = buildWeeklyScheduleIcs({
      chosenPath,
      week: activeWeek,
    });
    const blob = new Blob([icsContent], {
      type: 'text/calendar;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `second-compass-week-${activeWeek.weekNumber}.ics`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    setIcsDownloaded(true);
    window.setTimeout(() => setIcsDownloaded(false), 2200);
  };

  return (
    <section className="mx-auto max-w-6xl px-4 pb-24 pt-6 sm:px-6 sm:pb-14 sm:pt-10">
      <div
        className={`card-elevated mb-6 flex flex-col gap-4 rounded-3xl border p-5 transition-colors sm:flex-row sm:items-center sm:justify-between sm:p-6 ${
          honestMode
            ? 'border-[#E9CFAF] bg-[#FFFDF9]'
            : 'border-[#DCE2DF] bg-white'
        }`}
      >
        <div className="flex items-start gap-3.5">
          <CompassMotif
            size={38}
            bearingDeg={honestMode ? 180 : 0}
            searching={isAdapting}
            honestTone={honestMode}
            className="mt-0.5 shrink-0 text-[#17211F]"
          />
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#4A5954]">
              <span
                className={honestMode ? 'text-[#92400E]' : 'text-[#0F766E]'}
              >
                Step 4 · AI Career Agent
              </span>
              <span aria-hidden="true">·</span>
              <span>{chosenPath.title}</span>
              {isSampleResult && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-semibold text-[#7C4A15]">
                    Sample result
                  </span>
                </>
              )}
              {!isSampleResult && activeWeek.isStarter && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-semibold text-[#7C4A15]">
                    {loadingWeeks.includes(activeWeek.weekNumber)
                      ? 'Starter plan (personalising...)'
                      : 'Starter plan'}
                  </span>
                </>
              )}
            </div>
            <h1 className="mt-1 font-display text-xl font-semibold text-[#17211F] sm:text-2xl">
              Week {activeWeek.weekNumber}: {activeWeek.theme}
            </h1>
            <div className="mt-2.5 flex flex-wrap items-center gap-2.5 text-xs text-[#4A5954]">
              <span className="font-medium text-[#17211F]">
                4-week milestone:
              </span>
              <div
                role="progressbar"
                aria-label="Overall 4-week roadmap progress"
                aria-valuenow={overallStats.percent}
                aria-valuemin={0}
                aria-valuemax={100}
                className="h-1.5 w-28 overflow-hidden rounded-full bg-[#EDF1EF]"
              >
                <div
                  className={`h-full rounded-full transition-[width] duration-300 ${
                    honestMode ? 'bg-[#B45309]' : 'bg-[#0F766E]'
                  }`}
                  style={{ width: `${overallStats.percent}%` }}
                />
              </div>
              <span className="font-mono-code tabular-nums">
                {overallStats.completedCount}/{overallStats.totalTasks} tasks (
                {overallStats.percent}%) · {overallStats.weeksCompleted}/
                {overallStats.totalWeeks} weeks done
              </span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            role="switch"
            aria-checked={honestMode}
            onClick={onToggleHonestMode}
            className={`inline-flex min-h-[44px] items-center gap-2.5 rounded-2xl border px-4 py-2 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E] ${
              honestMode
                ? 'border-[#D97706] bg-[#FEF6EE] text-[#92400E]'
                : 'border-[#DCE2DF] bg-[#FAFBFB] text-[#17211F] hover:bg-[#EDF2F0]'
            }`}
          >
            <ShieldAlert
              className={`h-4 w-4 ${honestMode ? 'text-[#92400E]' : 'text-[#4A5954]'}`}
              aria-hidden="true"
            />
            <span>Honest mode</span>
            <span
              aria-hidden="true"
              className={`ml-1 inline-flex h-5 w-9 items-center rounded-full p-0.5 transition-colors ${
                honestMode ? 'bg-[#B45309]' : 'bg-[#C8D1CD]'
              }`}
            >
              <span
                className={`h-4 w-4 rounded-full bg-white transition-transform ${
                  honestMode ? 'translate-x-4' : 'translate-x-0'
                }`}
              />
            </span>
          </button>

          <button
            type="button"
            onClick={handleDownloadIcs}
            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-2xl border border-[#DCE2DF] bg-[#FAFBFB] px-3.5 py-2 text-xs font-medium text-[#17211F] transition-colors hover:bg-[#EDF2F0] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E]"
          >
            {icsDownloaded ? (
              <>
                <Check
                  className="h-3.5 w-3.5 text-[#0F766E]"
                  aria-hidden="true"
                />
                <span>Downloaded .ics</span>
              </>
            ) : (
              <>
                <CalendarPlus
                  className="h-3.5 w-3.5 text-[#0F766E]"
                  aria-hidden="true"
                />
                <span>Download Weekly Schedule (.ics)</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onOpenRoadmap}
            className="inline-flex min-h-[44px] items-center justify-center rounded-2xl border border-[#DCE2DF] bg-white px-4 py-2 text-xs font-medium text-[#4A5954] transition-colors hover:bg-[#EDF2F0] hover:text-[#17211F] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E]"
          >
            Full roadmap
          </button>
        </div>
      </div>

      {honestMode && (
        <div className="mb-6 flex items-start gap-3 rounded-2xl border border-[#E9CFAF] bg-[#FEF9F2] px-4 py-3 text-sm text-[#7C3A0B]">
          <Flame
            className="mt-0.5 h-4 w-4 shrink-0 text-[#92400E]"
            aria-hidden="true"
          />
          <p>
            <strong className="font-semibold">Honest mode active:</strong> Your
            agent will skip soft encouragement and give candid, frank feedback
            on your progress and choices.
          </p>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        <AgentWeekChecklist
          roadmap={roadmap}
          activeWeek={activeWeek}
          isTechnicalPath={isTechnicalCareerPath(chosenPath)}
          loadingWeeks={loadingWeeks}
          honestMode={honestMode}
          isAdapting={isAdapting}
          adaptError={adaptError}
          latestAdaptation={latestAdaptation}
          onSelectWeek={onSelectWeek}
          onToggleTask={onToggleTask}
          onAdaptNextWeek={onAdaptNextWeek}
          onRetryAdapt={onRetryAdapt}
        />

        <div className="space-y-6 lg:col-span-6">
          <AgentChatPanel
            chosenPathTitle={chosenPath.title}
            suggestedPrompts={suggestedPrompts}
            honestMode={honestMode}
            chatMessages={chatMessages}
            isChatLoading={isChatLoading}
            chatError={chatError}
            onToggleHonestMode={onToggleHonestMode}
            onSendChat={onSendChat}
            onRetryChat={onRetryChat}
          />

          <MyCompassCard
            answers={answers}
            chosenPath={chosenPath}
            topSuggestedPath={topSuggestedPath}
            roadmap={roadmap}
            doubts={doubts}
            activeWeekNumber={activeWeekNumber}
            isDemo={isDemo}
            isSampleResult={isSampleResult}
            fullState={fullState}
            onRestoreState={onRestoreState}
          />
        </div>
      </div>
    </section>
  );
}
