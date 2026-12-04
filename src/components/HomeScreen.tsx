import {
  ArrowRight,
  CheckCircle2,
  Compass,
  FlaskConical,
  RotateCcw,
  Trophy,
} from 'lucide-react';
import type {
  CareerPathSuggestion,
  RoadmapWeek,
  TriedTaskEntry,
  TryItRating,
} from '../types/career';
import { getOverallRoadmapStats } from '../utils/agentLogic';

interface HomeScreenProps {
  topCareer: CareerPathSuggestion | null;
  hasQuizMatches: boolean;
  roadmap: RoadmapWeek[];
  activeWeekNumber: number;
  triedTasks: TriedTaskEntry[];
  isSampleResult: boolean;
  onCompleteTask: (weekNumber: number, taskId: string) => void;
  onStartTryIt: (careerId: string, careerTitle: string) => void;
  onOpenPlan: () => void;
  onOpenExplore: () => void;
  onOpenOpportunities?: () => void;
  onOpenMatches: () => void;
  onRetakeQuiz: () => void;
  onOpenTriedEntry: (entry: TriedTaskEntry) => void;
}

const RATING_LABELS: Record<TryItRating, string> = {
  yes: 'Enjoyed: Yes',
  meh: 'Enjoyed: Meh',
  no: 'Enjoyed: No',
};

const RATING_TEXT_TONE: Record<TryItRating, string> = {
  yes: 'text-[#0F766E]',
  meh: 'text-[#7C4A15]',
  no: 'text-[#8C3B31]',
};

export function HomeScreen({
  topCareer,
  hasQuizMatches,
  roadmap,
  activeWeekNumber,
  triedTasks,
  isSampleResult,
  onCompleteTask,
  onStartTryIt,
  onOpenPlan,
  onOpenExplore,
  onOpenOpportunities,
  onOpenMatches,
  onRetakeQuiz,
  onOpenTriedEntry,
}: HomeScreenProps) {
  const stats = getOverallRoadmapStats(roadmap);
  const currentWeek =
    roadmap.find((w) => w.weekNumber === activeWeekNumber) ??
    roadmap[0] ??
    null;
  const nextTask =
    currentWeek?.tasks.find((t) => !t.done) ??
    roadmap
      .flatMap((w) =>
        w.tasks.map((t) => ({ weekNumber: w.weekNumber, task: t }))
      )
      .find((item) => !item.task.done)?.task ??
    null;

  const nextTaskWeekNumber = currentWeek?.tasks.some((t) => !t.done)
    ? currentWeek.weekNumber
    : (roadmap.find((w) => w.tasks.some((t) => !t.done))?.weekNumber ??
      activeWeekNumber);

  const tryTargetId = topCareer?.id ?? 'ai-product-engineer';
  const tryTargetTitle = topCareer?.title ?? 'AI App & Product Builder';

  return (
    <section className="mx-auto max-w-4xl px-4 pb-24 pt-6 sm:px-6 sm:pb-16 sm:pt-10">
      {/* (a) Greeting + Top Matched Career */}
      <div className="mb-6">
        <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#4A5954]">
          <span className="text-[#0F766E]">Today</span>
          {isSampleResult && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-semibold text-[#7C4A15]">Demo mode</span>
            </>
          )}
        </div>

        {topCareer ? (
          <div className="mt-2 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-medium text-[#4A5954]">
                Your current focus career
              </p>
              <h1 className="mt-0.5 font-display text-2xl font-semibold tracking-tight text-[#17211F] text-balance sm:text-4xl">
                {topCareer.title}
              </h1>
              <p className="mt-1 text-sm text-[#4A5954]">
                {topCareer.domainLabel}
              </p>
            </div>
            {hasQuizMatches && (
              <button
                type="button"
                onClick={onOpenMatches}
                className="inline-flex min-h-[44px] w-fit items-center text-sm font-semibold text-[#0F766E] underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E]"
              >
                See all 3 quiz matches
              </button>
            )}
          </div>
        ) : (
          <div className="mt-2">
            <h1 className="font-display text-2xl font-semibold tracking-tight text-[#17211F] text-balance sm:text-4xl">
              Your calm career home base
            </h1>
            <p className="mt-1.5 text-sm leading-relaxed text-[#4A5954]">
              Pick a career to test for 15 minutes, or answer 8 quick questions
              to find 3 fits.
            </p>
          </div>
        )}
      </div>

      {/* (b) ONE big "Do this next" card */}
      <div className="card-elevated rounded-3xl border border-[#C6DEDB] bg-white p-6 sm:p-8">
        <div className="flex items-center gap-2 text-xs font-semibold tracking-wide text-[#0F766E]">
          <span>Do this next</span>
          {nextTask && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-mono-code tabular-nums">
                Week {nextTaskWeekNumber} · {nextTask.estimatedTime}
              </span>
            </>
          )}
          {!nextTask && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-mono-code tabular-nums">15 min test</span>
            </>
          )}
        </div>

        {nextTask ? (
          <>
            <h2 className="mt-2 font-display text-xl font-semibold leading-snug text-[#17211F] sm:text-2xl">
              {nextTask.label}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#4A5954]">
              One small step from your Week {nextTaskWeekNumber} plan. Tick it
              when you finish—no rush.
            </p>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
              <button
                type="button"
                onClick={() => onCompleteTask(nextTaskWeekNumber, nextTask.id)}
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-2xl bg-[#0F766E] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#0D5D57] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E]"
              >
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                <span>Mark this done</span>
              </button>
              <button
                type="button"
                onClick={() => onStartTryIt(tryTargetId, tryTargetTitle)}
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-2xl border border-[#DCE2DF] bg-[#FAFBFB] px-5 py-3 text-sm font-medium text-[#17211F] transition-colors hover:bg-[#EDF2F0] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E]"
              >
                <FlaskConical
                  className="h-4 w-4 text-[#0F766E]"
                  aria-hidden="true"
                />
                <span>Or try a 15-min task</span>
              </button>
            </div>
          </>
        ) : (
          <>
            <h2 className="mt-2 font-display text-xl font-semibold leading-snug text-[#17211F] sm:text-2xl">
              {topCareer
                ? `Try a 15-minute ${topCareer.title} task`
                : 'Try one 15-minute beginner career task'}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#4A5954]">
              See what the real work actually feels like before you commit weeks
              to learning it.
            </p>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
              <button
                type="button"
                onClick={() => onStartTryIt(tryTargetId, tryTargetTitle)}
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-2xl bg-[#0F766E] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#0D5D57] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E]"
              >
                <FlaskConical className="h-4 w-4" aria-hidden="true" />
                <span>Try it (15 min)</span>
              </button>
              {!topCareer && (
                <button
                  type="button"
                  onClick={onRetakeQuiz}
                  className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-2xl border border-[#DCE2DF] bg-[#FAFBFB] px-5 py-3 text-sm font-medium text-[#17211F] transition-colors hover:bg-[#EDF2F0] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E]"
                >
                  <span>Take 8-question quiz</span>
                </button>
              )}
            </div>
          </>
        )}
      </div>

      {/* (c) Small progress bar for 4-week plan */}
      {roadmap.length > 0 && (
        <div className="card-elevated mt-5 rounded-3xl border border-[#DCE2DF] bg-white p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-[#17211F]">
                Your 4-week plan
              </h2>
              <p className="mt-0.5 font-mono-code text-xs text-[#4A5954] tabular-nums">
                {stats.completedCount} of {stats.totalTasks} tasks done (
                {stats.percent}%)
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenPlan}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#DCE2DF] bg-[#FAFBFB] px-4 py-2 text-xs font-semibold text-[#0F766E] whitespace-nowrap transition-colors hover:bg-[#EDF2F0] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E]"
            >
              <span>Open plan</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
          <div
            role="progressbar"
            aria-label="4-week plan progress"
            aria-valuenow={stats.percent}
            aria-valuemin={0}
            aria-valuemax={100}
            className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[#EDF1EF]"
          >
            <div
              className="h-full rounded-full bg-[#0F766E] transition-[width] duration-300"
              style={{ width: `${stats.percent}%` }}
            />
          </div>
        </div>
      )}

      {/* (d) Action row: Explore another career + Hackathons & internships + Retake quiz */}
      <div
        className={`mt-5 grid grid-cols-1 gap-3 ${
          onOpenOpportunities ? 'sm:grid-cols-3' : 'sm:grid-cols-2'
        }`}
      >
        <button
          type="button"
          onClick={onOpenExplore}
          className="card-interactive flex min-h-[56px] items-center justify-between gap-3 rounded-2xl border border-[#DCE2DF] bg-white px-5 py-3.5 text-left hover:border-[#0F766E] hover:bg-[#F7FBF9] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E]"
        >
          <div className="flex items-center gap-3">
            <Compass
              className="h-5 w-5 shrink-0 text-[#0F766E]"
              aria-hidden="true"
            />
            <div>
              <span className="block text-sm font-semibold text-[#17211F]">
                Explore another career
              </span>
              <span className="block text-xs text-[#4A5954]">
                Browse 12 real tech &amp; creative paths
              </span>
            </div>
          </div>
          <ArrowRight
            className="h-4 w-4 shrink-0 text-[#4A5954]"
            aria-hidden="true"
          />
        </button>

        {onOpenOpportunities && (
          <button
            type="button"
            onClick={onOpenOpportunities}
            className="card-interactive flex min-h-[56px] items-center justify-between gap-3 rounded-2xl border border-[#DCE2DF] bg-white px-5 py-3.5 text-left hover:border-[#0F766E] hover:bg-[#F7FBF9] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E]"
          >
            <div className="flex items-center gap-3">
              <Trophy
                className="h-5 w-5 shrink-0 text-[#0F766E]"
                aria-hidden="true"
              />
              <div>
                <span className="block text-sm font-semibold text-[#17211F]">
                  Hackathons &amp; internships
                </span>
                <span className="block text-xs text-[#4A5954]">
                  Beginner programs for your path
                </span>
              </div>
            </div>
            <ArrowRight
              className="h-4 w-4 shrink-0 text-[#4A5954]"
              aria-hidden="true"
            />
          </button>
        )}

        <button
          type="button"
          onClick={onRetakeQuiz}
          className="card-interactive flex min-h-[56px] items-center justify-between gap-3 rounded-2xl border border-[#DCE2DF] bg-white px-5 py-3.5 text-left hover:border-[#0F766E] hover:bg-[#F7FBF9] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E]"
        >
          <div className="flex items-center gap-3">
            <RotateCcw
              className="h-5 w-5 shrink-0 text-[#4A5954]"
              aria-hidden="true"
            />
            <div>
              <span className="block text-sm font-semibold text-[#17211F]">
                Retake quiz
              </span>
              <span className="block text-xs text-[#4A5954]">
                Update your 8 answers anytime
              </span>
            </div>
          </div>
          <ArrowRight
            className="h-4 w-4 shrink-0 text-[#4A5954]"
            aria-hidden="true"
          />
        </button>
      </div>

      {/* (e) Careers I've tried */}
      <div className="card-elevated mt-6 rounded-3xl border border-[#DCE2DF] bg-white p-5 sm:p-6">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-display text-lg font-semibold text-[#17211F]">
            Careers I&apos;ve tried
          </h2>
          {triedTasks.length > 0 && (
            <span className="font-mono-code text-xs text-[#4A5954] tabular-nums">
              {triedTasks.length} tried
            </span>
          )}
        </div>

        {triedTasks.length === 0 ? (
          <p className="mt-2 text-sm text-[#4A5954]">
            Nothing tried yet. Tap &ldquo;Try it (15 min)&rdquo; on any career
            to test what it feels like and save your rating here.
          </p>
        ) : (
          <ul className="mt-4 divide-y divide-[#EDF1EF]">
            {triedTasks.map((entry) => (
              <li key={entry.id} className="py-2 first:pt-0 last:pb-0">
                <button
                  type="button"
                  onClick={() => onOpenTriedEntry(entry)}
                  className="flex min-h-[52px] w-full items-center justify-between gap-3 rounded-2xl px-2 py-2 text-left transition-colors hover:bg-[#F4F6F5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E]"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[#17211F]">
                      {entry.careerTitle}
                    </p>
                    <p className="truncate text-xs text-[#4A5954]">
                      {entry.taskTitle}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2 text-xs font-semibold">
                    {entry.rating ? (
                      <span className={RATING_TEXT_TONE[entry.rating]}>
                        {RATING_LABELS[entry.rating]}
                      </span>
                    ) : (
                      <span className="text-[#4A5954]">Not rated</span>
                    )}
                    <ArrowRight
                      className="h-3.5 w-3.5 text-[#4A5954]"
                      aria-hidden="true"
                    />
                  </div>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
