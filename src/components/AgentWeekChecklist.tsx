import {
  ArrowRight,
  Award,
  Briefcase,
  Check,
  Clock,
  FolderGit2,
  Sparkles,
} from 'lucide-react';
import { useRef, type KeyboardEvent } from 'react';
import type { AdaptationRecord, RoadmapWeek } from '../types/career';
import { getWeekCompletionStats } from '../utils/agentLogic';
import { ErrorRetry } from './ErrorRetry';

function parseEstimatedMinutes(label: string): number {
  const lower = label.toLowerCase();
  const hrMatch = lower.match(/(\d+(?:\.\d+)?)\s*h/);
  const minMatch = lower.match(/(\d+)\s*m/);
  let total = 0;
  if (hrMatch) {
    total += Math.round(parseFloat(hrMatch[1]) * 60);
  }
  if (minMatch) {
    total += parseInt(minMatch[1], 10);
  }
  return total > 0 ? total : 45;
}

function formatMinutes(minutes: number): string {
  if (minutes < 60) {
    return `${minutes}m`;
  }
  const hours = Math.floor(minutes / 60);
  const rem = minutes % 60;
  return rem === 0 ? `${hours}h` : `${hours}h ${rem}m`;
}

interface AgentWeekChecklistProps {
  roadmap: RoadmapWeek[];
  activeWeek: RoadmapWeek;
  isTechnicalPath?: boolean;
  loadingWeeks: number[];
  honestMode: boolean;
  isAdapting: boolean;
  adaptError: string | null;
  latestAdaptation: AdaptationRecord | null;
  onSelectWeek: (weekNum: number) => void;
  onToggleTask: (weekNum: number, taskId: string) => void;
  onAdaptNextWeek: () => void;
  onRetryAdapt: () => void;
}

export function AgentWeekChecklist({
  roadmap,
  activeWeek,
  isTechnicalPath = true,
  loadingWeeks,
  honestMode,
  isAdapting,
  adaptError,
  latestAdaptation,
  onSelectWeek,
  onToggleTask,
  onAdaptNextWeek,
  onRetryAdapt,
}: AgentWeekChecklistProps) {
  const weekTabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const {
    completedCount,
    totalTasks,
    percent: completionPct,
  } = getWeekCompletionStats(activeWeek.tasks);
  const totalMinutes = activeWeek.tasks.reduce(
    (sum, t) => sum + parseEstimatedMinutes(t.estimatedTime),
    0
  );
  const completedMinutes = activeWeek.tasks
    .filter((t) => t.done)
    .reduce((sum, t) => sum + parseEstimatedMinutes(t.estimatedTime), 0);
  const isWeekComplete = totalTasks > 0 && completedCount === totalTasks;

  const handleWeekTabKeyDown = (
    e: KeyboardEvent<HTMLButtonElement>,
    currentIdx: number
  ) => {
    if (roadmap.length === 0) {
      return;
    }
    let nextIdx = -1;
    if (e.key === 'ArrowRight') {
      nextIdx = (currentIdx + 1) % roadmap.length;
    } else if (e.key === 'ArrowLeft') {
      nextIdx = (currentIdx + roadmap.length - 1) % roadmap.length;
    } else if (e.key === 'Home') {
      nextIdx = 0;
    } else if (e.key === 'End') {
      nextIdx = roadmap.length - 1;
    }

    if (nextIdx >= 0) {
      e.preventDefault();
      const targetWeek = roadmap[nextIdx];
      if (targetWeek) {
        onSelectWeek(targetWeek.weekNumber);
        weekTabRefs.current[nextIdx]?.focus();
      }
    }
  };

  return (
    <div className="space-y-6 lg:col-span-6">
      <div className="flex items-center gap-1.5 overflow-x-auto rounded-2xl border border-[#DCE2DF] bg-[#EDF2F0] p-1.5">
        <div
          role="tablist"
          aria-label="Career agent weeks"
          className="flex flex-1 items-center gap-1.5"
        >
          {roadmap.map((w, idx) => {
            const isSelected = w.weekNumber === activeWeek.weekNumber;
            return (
              <button
                key={w.weekNumber}
                ref={(el) => {
                  weekTabRefs.current[idx] = el;
                }}
                id={`agent-tab-${w.weekNumber}`}
                type="button"
                role="tab"
                aria-selected={isSelected}
                aria-controls="agent-tabpanel"
                tabIndex={isSelected ? 0 : -1}
                onClick={() => onSelectWeek(w.weekNumber)}
                onKeyDown={(e) => handleWeekTabKeyDown(e, idx)}
                className={`min-h-[44px] flex-1 whitespace-nowrap rounded-xl px-3 py-1.5 text-xs font-semibold tabular-nums transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E] ${
                  isSelected
                    ? 'bg-white text-[#17211F] shadow-xs'
                    : 'text-[#4A5954] hover:text-[#17211F]'
                }`}
              >
                Week {w.weekNumber}
              </button>
            );
          })}
        </div>
        {loadingWeeks
          .filter((num) => !roadmap.some((w) => w.weekNumber === num))
          .map((num) => (
            <span
              key={`loading-tab-${num}`}
              className="flex min-h-[44px] items-center justify-center whitespace-nowrap px-2 text-[11px] font-medium text-[#4A5954] tabular-nums"
            >
              Planning week {num}...
            </span>
          ))}
      </div>

      <div
        id="agent-tabpanel"
        role="tabpanel"
        aria-labelledby={`agent-tab-${activeWeek.weekNumber}`}
        className={`card-elevated rounded-3xl border bg-white p-5 sm:p-7 ${
          honestMode ? 'border-[#E9CFAF]' : 'border-[#DCE2DF]'
        }`}
      >
        <div className="flex items-baseline justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#17211F] sm:text-xl">
              This week’s action plan
            </h2>
            <p className="mt-0.5 text-xs text-[#4A5954]">
              Tick what you actually finish. Skipped items help your agent
              calibrate next week.
            </p>
          </div>
          <span
            className={`font-mono-code shrink-0 text-sm font-semibold tabular-nums ${
              honestMode ? 'text-[#92400E]' : 'text-[#0F766E]'
            }`}
          >
            {completedCount}/{totalTasks}
          </span>
        </div>

        <div
          role="progressbar"
          aria-label={`Week ${activeWeek.weekNumber} task completion`}
          aria-valuenow={completionPct}
          aria-valuemin={0}
          aria-valuemax={100}
          className="mt-4 h-2 w-full overflow-hidden rounded-full bg-[#EDF1EF]"
        >
          <div
            className={`h-full rounded-full transition-[width] duration-300 ${
              honestMode ? 'bg-[#B45309]' : 'bg-[#0F766E]'
            }`}
            style={{ width: `${completionPct}%` }}
          />
        </div>

        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-[#4A5954]">
          <span className="inline-flex items-center gap-1.5">
            <Clock
              className={`h-3.5 w-3.5 ${honestMode ? 'text-[#92400E]' : 'text-[#0F766E]'}`}
              aria-hidden="true"
            />
            <span className="font-mono-code tabular-nums">
              Weekly time budget: {formatMinutes(completedMinutes)} /{' '}
              {formatMinutes(totalMinutes)}
            </span>
          </span>
          <span className="font-mono-code tabular-nums">
            {completionPct}% complete
          </span>
        </div>

        {isWeekComplete && (
          <div
            role="status"
            className={`animate-celebrate mt-4 flex items-center gap-2.5 rounded-2xl border px-3.5 py-2.5 text-xs font-semibold ${
              honestMode
                ? 'border-[#E9CFAF] bg-[#FEF9F2] text-[#7C3A0B]'
                : 'border-[#C6DEDB] bg-[#F2F8F7] text-[#0F766E]'
            }`}
          >
            <Award className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              Week {activeWeek.weekNumber} complete — ready to adapt your next
              step.
            </span>
          </div>
        )}

        <ul className="mt-5 divide-y divide-[#EDF1EF]">
          {activeWeek.tasks.map((task) => (
            <li key={task.id} className="py-1.5 first:pt-0 last:pb-0">
              <button
                type="button"
                onClick={() => onToggleTask(activeWeek.weekNumber, task.id)}
                aria-pressed={task.done}
                className="flex min-h-[48px] w-full items-start gap-3 rounded-2xl px-2 py-2.5 text-left transition-colors hover:bg-[#F7F9F8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E]"
              >
                <span
                  aria-hidden="true"
                  className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors ${
                    task.done
                      ? 'border-[#0F766E] bg-[#0F766E] text-white'
                      : 'border-[#BFC9C5] bg-white'
                  }`}
                >
                  {task.done && (
                    <Check className="h-3.5 w-3.5" strokeWidth={2.5} />
                  )}
                </span>
                <div className="flex-1">
                  <span
                    className={`block text-sm leading-snug ${
                      task.done
                        ? 'text-[#5C6B66] line-through'
                        : 'font-medium text-[#17211F]'
                    }`}
                  >
                    {task.label}
                  </span>
                  <span className="font-mono-code mt-0.5 block text-xs text-[#4A5954] tabular-nums">
                    Est. {task.estimatedTime}
                  </span>
                </div>
              </button>
            </li>
          ))}
        </ul>

        <div className="mt-5 rounded-2xl border border-[#DCE2DF] bg-[#F7F9F8] p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#17211F]">
            {isTechnicalPath && activeWeek.project.githubTip ? (
              <FolderGit2
                className="h-4 w-4 text-[#0F766E]"
                aria-hidden="true"
              />
            ) : (
              <Briefcase
                className="h-4 w-4 text-[#0F766E]"
                aria-hidden="true"
              />
            )}
            <span>Mini-project: {activeWeek.project.title}</span>
          </div>
          <p className="mt-1 text-xs leading-relaxed text-[#4A5954]">
            {isTechnicalPath && activeWeek.project.githubTip
              ? activeWeek.project.githubTip
              : activeWeek.project.showcaseTip ||
                activeWeek.project.description}
          </p>
        </div>

        <div className="mt-6 border-t border-[#EDF1EF] pt-5">
          <button
            type="button"
            disabled={isAdapting}
            onClick={onAdaptNextWeek}
            className={`inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl px-5 py-3 text-sm font-semibold text-white transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E] ${
              isAdapting
                ? 'cursor-wait bg-[#3F6B66]'
                : honestMode
                  ? 'bg-[#B45309] hover:bg-[#92400E]'
                  : 'bg-[#17211F] hover:bg-[#273633]'
            }`}
          >
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            <span>
              {isAdapting
                ? 'Reviewing tasks & past doubts...'
                : `Finish Week ${activeWeek.weekNumber} & adapt next week`}
            </span>
            {!isAdapting && (
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
          <p className="mt-2 text-center text-xs text-[#4A5954]">
            Reads your {completedCount} completed, {totalTasks - completedCount}{' '}
            skipped tasks, and past doubts to adjust Week{' '}
            {activeWeek.weekNumber + 1}.
          </p>
        </div>
      </div>

      {adaptError && (
        <ErrorRetry
          message={adaptError}
          isRetrying={isAdapting}
          onRetry={onRetryAdapt}
        />
      )}

      {(activeWeek.adaptationNote || latestAdaptation) && (
        <div className="animate-fade-slide rounded-3xl border border-[#C6DEDB] bg-[#F2F8F7] p-5 sm:p-6">
          <div className="flex items-center justify-between gap-2 text-xs font-semibold text-[#0F766E]">
            <span>Why your agent adjusted the plan</span>
            {latestAdaptation && (
              <span className="font-mono-code tabular-nums text-[#355551]">
                Week {latestAdaptation.fromWeek} → Week{' '}
                {latestAdaptation.toWeek}
              </span>
            )}
          </div>
          <p className="mt-2 text-sm leading-relaxed text-[#1E3B37]">
            {activeWeek.adaptationNote ?? latestAdaptation?.reason}
          </p>
          {latestAdaptation && (
            <p className="mt-2.5 text-xs text-[#355551] tabular-nums">
              Based on {latestAdaptation.completedCount} done ·{' '}
              {latestAdaptation.skippedCount} skipped
              {latestAdaptation.honestModeUsed ? ' · Honest mode' : ''}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
