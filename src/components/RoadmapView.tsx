import { AlertCircle, ArrowRight, RefreshCw, RotateCw } from 'lucide-react';
import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import type { CareerPathSuggestion, RoadmapWeek } from '../types/career';
import { isTechnicalCareerPath } from '../utils/pathDomain';
import { CompassMotif } from './CompassMotif';
import { RoadmapWeekContent } from './RoadmapWeekContent';
import { WeekRoadmapSkeleton } from './SkeletonCards';

interface RoadmapViewProps {
  chosenPath: CareerPathSuggestion | null;
  roadmap: RoadmapWeek[];
  loadingWeeks: number[];
  failedWeeks: Record<number, string>;
  streamedWeekOneTheme: string | null;
  isSampleResult: boolean;
  isLoadingWeekOne: boolean;
  activeWeekNumber?: number;
  onSelectWeek?: (weekNumber: number) => void;
  onRetryWeek: (weekNumber: number) => void;
  onRefreshLiveRoadmap: () => void;
  onBackToPaths: () => void;
  onOpenAgent: () => void;
  slowWaitThresholdSec?: number;
}

const WEEK_ONE_LOADING_MESSAGES = [
  'Mapping your first week...',
  'Picking a project for you...',
  'Finding free beginner resources...',
  'Almost ready...',
];

const WEEK_NUMBERS = [1, 2, 3, 4] as const;

export function RoadmapView({
  chosenPath,
  roadmap,
  loadingWeeks,
  failedWeeks,
  streamedWeekOneTheme,
  isSampleResult,
  isLoadingWeekOne,
  activeWeekNumber,
  onSelectWeek,
  onRetryWeek,
  onRefreshLiveRoadmap,
  onBackToPaths,
  onOpenAgent,
  slowWaitThresholdSec = 12,
}: RoadmapViewProps) {
  const [uncontrolledWeek, setUncontrolledWeek] = useState<number>(1);
  const [msgIdx, setMsgIdx] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const isAnyPersonalising = isLoadingWeekOne || loadingWeeks.length > 0;
  const selectedWeek = activeWeekNumber ?? uncontrolledWeek;

  const selectWeek = (weekNum: number) => {
    setUncontrolledWeek(weekNum);
    onSelectWeek?.(weekNum);
  };

  const effectiveElapsedSec = isAnyPersonalising ? elapsedSec : 0;

  useEffect(() => {
    if (!isAnyPersonalising) {
      const resetId = window.setTimeout(() => setElapsedSec(0), 0);
      return () => window.clearTimeout(resetId);
    }
    const startedAt = Date.now();
    const msgTimer = window.setInterval(() => {
      setMsgIdx((prev) => (prev + 1) % WEEK_ONE_LOADING_MESSAGES.length);
    }, 3000);
    const secTimer = window.setInterval(() => {
      setElapsedSec(Math.floor((Date.now() - startedAt) / 1000));
    }, 1000);
    return () => {
      window.clearInterval(msgTimer);
      window.clearInterval(secTimer);
    };
  }, [isAnyPersonalising]);

  if (!chosenPath) {
    return null;
  }

  const activeWeek = roadmap.find((w) => w.weekNumber === selectedWeek) ?? null;
  const activeWeekFailedMsg = failedWeeks[selectedWeek];
  const isSelectedWeekLoading =
    loadingWeeks.includes(selectedWeek) ||
    (selectedWeek === 1 && isLoadingWeekOne);
  const hasStarterWeeks = roadmap.some((w) => w.isStarter);

  const selectAndFocusWeek = (targetIdx: number) => {
    selectWeek(WEEK_NUMBERS[targetIdx]);
    tabRefs.current[targetIdx]?.focus();
  };

  const handleTabKeyDown = (
    e: KeyboardEvent<HTMLButtonElement>,
    currentIdx: number
  ) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      selectAndFocusWeek((currentIdx + 1) % WEEK_NUMBERS.length);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      selectAndFocusWeek(
        (currentIdx + WEEK_NUMBERS.length - 1) % WEEK_NUMBERS.length
      );
    } else if (e.key === 'Home') {
      e.preventDefault();
      selectAndFocusWeek(0);
    } else if (e.key === 'End') {
      e.preventDefault();
      selectAndFocusWeek(WEEK_NUMBERS.length - 1);
    }
  };

  return (
    <section className="mx-auto max-w-5xl px-4 pb-24 pt-6 sm:px-6 sm:pb-14 sm:pt-10">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#4A5954]">
            <span className="text-[#0F766E]">Step 3 of 4</span>
            <span aria-hidden="true">·</span>
            <span>4-Week Starter Roadmap</span>
            <span aria-hidden="true">·</span>
            <span>{chosenPath.domainLabel}</span>
            {isSampleResult && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-semibold text-[#7C4A15]">
                  Sample result
                </span>
              </>
            )}
            {!isSampleResult && hasStarterWeeks && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-semibold text-[#7C4A15]">
                  {isAnyPersonalising
                    ? 'Starter plan (personalising...)'
                    : 'Starter plan'}
                </span>
              </>
            )}
          </div>
          <h1 className="mt-1.5 font-display text-2xl font-semibold text-[#17211F] text-balance sm:text-4xl">
            {chosenPath.title}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onBackToPaths}
            className="inline-flex min-h-[48px] items-center justify-center rounded-2xl border border-[#DCE2DF] bg-white px-4 py-3 text-xs font-medium text-[#17211F] whitespace-nowrap transition-colors hover:bg-[#EDF2F0] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E] sm:text-sm"
          >
            All paths
          </button>
          {isSampleResult && (
            <button
              type="button"
              disabled={isAnyPersonalising}
              onClick={onRefreshLiveRoadmap}
              className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-2xl border border-[#DCE2DF] bg-white px-4 py-3 text-xs font-medium text-[#17211F] whitespace-nowrap transition-colors hover:bg-[#EDF2F0] disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E] sm:text-sm"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${isAnyPersonalising ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>Generate live</span>
            </button>
          )}
          <button
            type="button"
            onClick={onOpenAgent}
            className="inline-flex min-h-[48px] shrink-0 items-center justify-center gap-2 rounded-2xl bg-[#0F766E] px-5 py-3 text-sm font-semibold text-white whitespace-nowrap transition-colors hover:bg-[#0D5D57] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E]"
          >
            <span>Open AI Career Agent</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {isAnyPersonalising && (
        <div
          role="status"
          aria-live="polite"
          className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#DCE2DF] bg-white px-4 py-3 text-xs sm:text-sm"
        >
          <div className="flex items-center gap-2.5 font-medium text-[#17211F]">
            <CompassMotif
              size={20}
              searching
              className="shrink-0 text-[#0F766E]"
            />
            <span>
              {hasStarterWeeks ? 'Starter plan (personalising...) · ' : ''}
              {effectiveElapsedSec >= slowWaitThresholdSec
                ? 'Still working, Gemini is busy — keeping your spot in line for a real plan...'
                : streamedWeekOneTheme && isLoadingWeekOne
                  ? `Week 1 theme ready: "${streamedWeekOneTheme}"`
                  : WEEK_ONE_LOADING_MESSAGES[msgIdx]}
            </span>
          </div>
          <span className="font-mono-code text-xs text-[#4A5954] tabular-nums">
            {roadmap.filter((w) => !w.isStarter).length}/4 personalised
          </span>
        </div>
      )}

      <div
        role="tablist"
        aria-label="Roadmap weeks"
        className="mb-6 grid grid-cols-4 gap-1.5 rounded-2xl border border-[#DCE2DF] bg-[#EDF2F0] p-1.5"
      >
        {WEEK_NUMBERS.map((weekNum, idx) => {
          const weekData = roadmap.find((w) => w.weekNumber === weekNum);
          const isSelected = selectedWeek === weekNum;
          const isLoadingThis =
            loadingWeeks.includes(weekNum) ||
            (weekNum === 1 && isLoadingWeekOne);
          const hasFailedThis = Boolean(failedWeeks[weekNum]);
          const completedTasks = weekData
            ? weekData.tasks.filter((t) => t.done).length
            : 0;

          return (
            <button
              key={weekNum}
              ref={(el) => {
                tabRefs.current[idx] = el;
              }}
              id={`roadmap-tab-${weekNum}`}
              type="button"
              role="tab"
              aria-selected={isSelected}
              aria-controls="roadmap-panel"
              tabIndex={isSelected ? 0 : -1}
              onClick={() => selectWeek(weekNum)}
              onKeyDown={(e) => handleTabKeyDown(e, idx)}
              className={`flex min-h-[46px] flex-col items-center justify-center rounded-xl px-2 py-2 text-center transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E] ${
                isSelected
                  ? 'bg-white text-[#17211F] shadow-xs'
                  : 'text-[#4A5954] hover:text-[#17211F]'
              }`}
            >
              <span className="text-xs font-semibold tabular-nums sm:text-sm">
                Week {weekNum}
              </span>
              <span
                className={`text-[11px] tabular-nums ${
                  hasFailedThis
                    ? 'font-medium text-[#B43C2E]'
                    : 'text-[#4A5954]'
                }`}
              >
                {hasFailedThis
                  ? 'Needs retry'
                  : isLoadingThis
                    ? `Planning week ${weekNum}...`
                    : weekData?.isStarter
                      ? 'Starter plan'
                      : weekData
                        ? `${completedTasks}/${weekData.tasks.length} done`
                        : weekNum === 1
                          ? 'Pending'
                          : 'Tap to load'}
              </span>
            </button>
          );
        })}
      </div>

      {activeWeekFailedMsg && (
        <div
          role="alert"
          className="mb-5 flex flex-col gap-3 rounded-2xl border border-[#E6C7C2] bg-[#FDF7F6] p-4 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-3">
            <AlertCircle
              className="mt-0.5 h-5 w-5 shrink-0 text-[#B43C2E]"
              aria-hidden="true"
            />
            <div>
              <p className="text-sm font-semibold text-[#6F2219]">
                Couldn&apos;t personalise Week {selectedWeek} right now
              </p>
              <p className="mt-0.5 text-xs leading-relaxed text-[#5D2A24]">
                {activeWeekFailedMsg} Tap Retry this week to try again.
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={isSelectedWeekLoading}
            onClick={() => onRetryWeek(selectedWeek)}
            className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-xl bg-[#0F766E] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#0D5D57] disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E] sm:text-sm"
          >
            <RotateCw
              className={`h-3.5 w-3.5 ${isSelectedWeekLoading ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            <span>
              {isSelectedWeekLoading ? 'Retrying...' : 'Retry this week'}
            </span>
          </button>
        </div>
      )}

      <div
        id="roadmap-panel"
        role="tabpanel"
        aria-labelledby={`roadmap-tab-${selectedWeek}`}
      >
        {!activeWeek ? (
          activeWeekFailedMsg ? null : (
            <WeekRoadmapSkeleton weekNumber={selectedWeek} />
          )
        ) : (
          <RoadmapWeekContent
            activeWeek={activeWeek}
            isSelectedWeekLoading={isSelectedWeekLoading}
            isTechnicalPath={isTechnicalCareerPath(chosenPath)}
            onOpenAgent={onOpenAgent}
          />
        )}
      </div>
    </section>
  );
}
