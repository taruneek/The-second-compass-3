import {
  ArrowLeft,
  ArrowRight,
  Code2,
  Compass,
  Cpu,
  FlaskConical,
  Layers,
  Search,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  catalogItemToCareerPath,
  EXPLORE_CAREERS_CATALOG,
  findCatalogCareer,
} from '../data/exploreCareers';
import type {
  CareerPathSuggestion,
  ExploredCareerDetails,
  OpportunityBookmarkStatus,
  OpportunityCategory,
  OpportunityItem,
  OpportunityRadarResult,
  TriedTaskEntry,
  TryItRating,
} from '../types/career';
import { ErrorRetry } from './ErrorRetry';
import { OpportunitiesPanel } from './OpportunitiesPanel';

interface ExploreViewProps {
  exploredCareersById: Record<string, ExploredCareerDetails>;
  activeExploredCareerId: string | null;
  triedTasks: TriedTaskEntry[];
  isLoading: boolean;
  error: string | null;
  onSelectCareer: (careerId: string) => void;
  onRetryCareer: (careerId: string) => void;
  onClearSelectedCareer: () => void;
  onStartTryIt: (careerId: string, careerTitle: string) => void;
  onBuildPlan: (path: CareerPathSuggestion) => void;
  onTakeQuiz: () => void;
  activeCareerPath?: CareerPathSuggestion | null;
  opportunitiesByKey?: Record<string, OpportunityRadarResult>;
  opportunityStatusById?: Record<string, OpportunityBookmarkStatus>;
  opportunitiesLoading?: boolean;
  opportunitiesError?: string | null;
  isDemoSample?: boolean;
  exploreTab?: 'careers' | 'opportunities';
  onExploreTabChange?: (next: 'careers' | 'opportunities') => void;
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
}

const RATING_TEXT: Record<TryItRating, string> = {
  yes: 'Tried · Yes',
  meh: 'Tried · Meh',
  no: 'Tried · No',
};

const DIFFICULTY_TONE = {
  Easy: 'text-[#0F766E]',
  Medium: 'text-[#7C4A15]',
  Hard: 'text-[#8C3B31]',
} as const;

function getExploreAccent(domainLabel: string) {
  const lower = domainLabel.toLowerCase();
  if (/design|ui|ux|creative|web/.test(lower)) {
    return {
      Icon: Layers,
      boxClass: 'border-[#DCE2DF] bg-[#F4F8F7] text-[#0F766E]',
      lineClass: 'bg-[#0F766E]',
    };
  }
  if (/ai|data|ml|analytics/.test(lower)) {
    return {
      Icon: Cpu,
      boxClass: 'border-[#DCE5E9] bg-[#F3F7F9] text-[#0E5A6F]',
      lineClass: 'bg-[#0E5A6F]',
    };
  }
  if (/game|system|hardware|cloud|security/.test(lower)) {
    return {
      Icon: Code2,
      boxClass: 'border-[#E7DFD3] bg-[#FAF6F0] text-[#7C4A15]',
      lineClass: 'bg-[#92400E]',
    };
  }
  return {
    Icon: Compass,
    boxClass: 'border-[#DCE2DF] bg-[#F4F8F7] text-[#0F766E]',
    lineClass: 'bg-[#0F766E]',
  };
}

function ExploreCardSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading career details"
      className="animate-pulse space-y-5 rounded-3xl border border-[#DCE2DF] bg-white p-6 sm:p-8"
    >
      <div className="space-y-2">
        <div className="h-3.5 w-32 rounded bg-[#E6ECEA]" />
        <div className="h-7 w-64 rounded bg-[#DDE5E2]" />
      </div>
      <div className="space-y-2.5 rounded-2xl border border-[#EDF1EF] bg-[#FAFBFB] p-4">
        <div className="h-3 w-28 rounded bg-[#E6ECEA]" />
        <div className="h-3.5 w-full rounded bg-[#EDF1EF]" />
        <div className="h-3.5 w-11/12 rounded bg-[#EDF1EF]" />
        <div className="h-3.5 w-4/5 rounded bg-[#EDF1EF]" />
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="h-20 rounded-2xl bg-[#F4F6F5]" />
        <div className="h-20 rounded-2xl bg-[#F4F6F5]" />
        <div className="h-20 rounded-2xl bg-[#F4F6F5]" />
      </div>
      <div className="h-12 w-48 rounded-2xl bg-[#DCE2DF]" />
    </div>
  );
}

export function ExploreView({
  exploredCareersById,
  activeExploredCareerId,
  triedTasks,
  isLoading,
  error,
  onSelectCareer,
  onRetryCareer,
  onClearSelectedCareer,
  onStartTryIt,
  onBuildPlan,
  onTakeQuiz,
  activeCareerPath = null,
  opportunitiesByKey = {},
  opportunityStatusById = {},
  opportunitiesLoading = false,
  opportunitiesError = null,
  isDemoSample = false,
  exploreTab: controlledExploreTab,
  onExploreTabChange,
  onLoadOpportunities,
  onSetOpportunityStatus,
  onAskOpportunityPrep,
}: ExploreViewProps) {
  const [query, setQuery] = useState('');
  const [uncontrolledExploreTab, setUncontrolledExploreTab] = useState<
    'careers' | 'opportunities'
  >('careers');
  const [opportunityTarget, setOpportunityTarget] =
    useState<CareerPathSuggestion | null>(null);

  const exploreTab = controlledExploreTab ?? uncontrolledExploreTab;
  const setExploreTab = (next: 'careers' | 'opportunities') => {
    setUncontrolledExploreTab(next);
    onExploreTabChange?.(next);
  };

  const filteredCatalog = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) {
      return EXPLORE_CAREERS_CATALOG;
    }
    return EXPLORE_CAREERS_CATALOG.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.domainLabel.toLowerCase().includes(q) ||
        item.shortHook.toLowerCase().includes(q) ||
        item.keywords.some((k) => k.includes(q))
    );
  }, [query]);

  const selectedCatalogItem = findCatalogCareer(activeExploredCareerId);
  const selectedDetails = activeExploredCareerId
    ? (exploredCareersById[activeExploredCareerId] ?? null)
    : null;

  if (selectedCatalogItem) {
    const triedEntry = triedTasks.find(
      (t) => t.careerId === selectedCatalogItem.id
    );
    const planPath = catalogItemToCareerPath(
      selectedCatalogItem,
      selectedDetails?.skillsNeeded,
      selectedDetails?.honestChallenge
    );

    return (
      <section className="mx-auto max-w-4xl px-4 pb-24 pt-6 sm:px-6 sm:pb-16 sm:pt-10">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={onClearSelectedCareer}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#DCE2DF] bg-white px-4 py-2 text-xs font-medium text-[#17211F] transition-colors hover:bg-[#EDF2F0] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E] sm:text-sm"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>All 12 careers</span>
          </button>

          <button
            type="button"
            onClick={onTakeQuiz}
            className="inline-flex min-h-[44px] items-center text-xs font-semibold text-[#0F766E] underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E] sm:text-sm"
          >
            Not sure? Take the quiz
          </button>
        </div>

        {isLoading && !selectedDetails ? (
          <ExploreCardSkeleton />
        ) : error && !selectedDetails ? (
          <ErrorRetry
            message={error}
            onRetry={() => onRetryCareer(selectedCatalogItem.id)}
            onSecondaryAction={{
              label: 'Pick another career',
              onClick: onClearSelectedCareer,
            }}
          />
        ) : selectedDetails ? (
          <article className="animate-fade-slide card-elevated rounded-3xl border border-[#DCE2DF] bg-white p-6 sm:p-8">
            <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#4A5954]">
              <span className="text-[#0F766E]">
                {selectedDetails.domainLabel}
              </span>
              {triedEntry?.rating && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-semibold text-[#17211F]">
                    {RATING_TEXT[triedEntry.rating]}
                  </span>
                </>
              )}
            </div>

            <h1 className="mt-1.5 font-display text-2xl font-semibold text-[#17211F] text-balance sm:text-4xl">
              {selectedDetails.title}
            </h1>

            {/* Day in the life (3 lines) */}
            <div className="mt-6 rounded-2xl border border-[#DCE2DF] bg-[#F4F8F7] p-5">
              <h2 className="text-xs font-semibold tracking-wide text-[#0F766E]">
                Day in the life
              </h2>
              <ul className="mt-2.5 space-y-2 text-sm leading-relaxed text-[#1F3532]">
                {selectedDetails.dayInTheLife.slice(0, 3).map((line, i) => (
                  <li key={`${i}-${line}`} className="flex items-start gap-2.5">
                    <span
                      aria-hidden="true"
                      className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#0F766E]"
                    />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Reality check */}
            <div className="mt-5 rounded-2xl border border-[#E7E3DC] bg-[#F8F6F2] p-5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="text-xs font-semibold tracking-wide text-[#7C4A15]">
                  Reality check
                </h2>
                <span className="text-[11px] text-[#6B5B4A]">
                  {selectedDetails.realityCheck.disclaimer}
                </span>
              </div>

              <dl className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="rounded-xl bg-white/80 p-3.5">
                  <dt className="text-[11px] font-medium text-[#566661]">
                    Entry pay in India
                  </dt>
                  <dd className="mt-1 font-display text-base font-semibold text-[#17211F]">
                    {selectedDetails.realityCheck.indiaEntrySalary}
                  </dd>
                </div>
                <div className="rounded-xl bg-white/80 p-3.5">
                  <dt className="text-[11px] font-medium text-[#566661]">
                    Usual work hours
                  </dt>
                  <dd className="mt-1 font-display text-base font-semibold text-[#17211F]">
                    {selectedDetails.realityCheck.workHours}
                  </dd>
                </div>
                <div className="rounded-xl bg-white/80 p-3.5">
                  <dt className="text-[11px] font-medium text-[#566661]">
                    Difficulty to enter
                  </dt>
                  <dd
                    className={`mt-1 font-display text-base font-semibold ${DIFFICULTY_TONE[selectedDetails.realityCheck.difficulty]}`}
                  >
                    {selectedDetails.realityCheck.difficulty}
                  </dd>
                </div>
              </dl>

              <p className="mt-3 text-xs leading-relaxed text-[#4F4336] sm:text-sm">
                <strong className="font-semibold">Honest catch:</strong>{' '}
                {selectedDetails.honestChallenge}
              </p>
            </div>

            {/* Skills you need */}
            <div className="mt-5">
              <h2 className="text-xs font-semibold tracking-wide text-[#4A5954]">
                Skills you need
              </h2>
              <ul className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {selectedDetails.skillsNeeded.map((skill) => (
                  <li
                    key={skill}
                    className="flex items-center gap-2.5 rounded-xl border border-[#EDF1EF] bg-[#FAFBFB] px-3.5 py-2.5 text-sm text-[#17211F]"
                  >
                    <span
                      aria-hidden="true"
                      className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#0F766E]"
                    />
                    <span>{skill}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Primary CTA: Try it (15 min) + secondary Build 4-week plan */}
            <div className="mt-7 flex flex-col gap-3 border-t border-[#EDF1EF] pt-6 sm:flex-row sm:items-center">
              <button
                type="button"
                onClick={() =>
                  onStartTryIt(selectedDetails.id, selectedDetails.title)
                }
                className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-2xl bg-[#0F766E] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#0D5D57] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E]"
              >
                <FlaskConical className="h-4 w-4" aria-hidden="true" />
                <span>Try it (15 min)</span>
              </button>
              <button
                type="button"
                onClick={() => onBuildPlan(planPath)}
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-2xl border border-[#DCE2DF] bg-white px-5 py-3 text-sm font-semibold text-[#17211F] transition-colors hover:bg-[#EDF2F0] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E]"
              >
                <span>Start 4-week plan</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
              {onLoadOpportunities && (
                <button
                  type="button"
                  onClick={() => {
                    setOpportunityTarget(planPath);
                    onClearSelectedCareer();
                    setExploreTab('opportunities');
                  }}
                  className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-2xl border border-[#DCE2DF] bg-[#FAFBFB] px-5 py-3 text-sm font-semibold text-[#0F766E] transition-colors hover:border-[#0F766E] hover:bg-[#F2F8F7] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E]"
                >
                  <span>Hackathons &amp; internships</span>
                </button>
              )}
            </div>
          </article>
        ) : null}
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-6xl px-4 pb-24 pt-6 sm:px-6 sm:pb-16 sm:pt-10">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium text-[#0F766E]">
            Explore any career
          </p>
          <h1 className="mt-1 font-display text-2xl font-semibold text-[#17211F] text-balance sm:text-4xl">
            Peek inside real tech &amp; creative jobs
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-[#4A5954]">
            Tap any career to see a normal day, honest India pay &amp; hours,
            and a 15-minute beginner test.
          </p>
        </div>

        <button
          type="button"
          onClick={onTakeQuiz}
          className="inline-flex min-h-[44px] w-fit shrink-0 items-center justify-center gap-2 rounded-2xl border border-[#DCE2DF] bg-white px-4 py-2.5 text-xs font-semibold text-[#0F766E] whitespace-nowrap transition-colors hover:border-[#0F766E] hover:bg-[#F2F8F7] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E] sm:text-sm"
        >
          <Compass className="h-4 w-4" aria-hidden="true" />
          <span>Not sure? Take the quiz</span>
        </button>
      </div>

      {onLoadOpportunities && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div
            role="group"
            aria-label="Explore view mode"
            className="inline-flex rounded-2xl border border-[#DCE2DF] bg-[#EDF2F0] p-1"
          >
            <button
              type="button"
              aria-pressed={exploreTab === 'careers'}
              onClick={() => setExploreTab('careers')}
              className={`min-h-[40px] rounded-xl px-4 py-1.5 text-xs font-semibold transition-colors sm:text-sm ${
                exploreTab === 'careers'
                  ? 'bg-white text-[#17211F] shadow-xs'
                  : 'text-[#4A5954] hover:text-[#17211F]'
              }`}
            >
              12 Careers
            </button>
            <button
              type="button"
              aria-pressed={exploreTab === 'opportunities'}
              onClick={() => setExploreTab('opportunities')}
              className={`min-h-[40px] rounded-xl px-4 py-1.5 text-xs font-semibold transition-colors sm:text-sm ${
                exploreTab === 'opportunities'
                  ? 'bg-white text-[#17211F] shadow-xs'
                  : 'text-[#4A5954] hover:text-[#17211F]'
              }`}
            >
              Hackathons &amp; Internships
            </button>
          </div>
        </div>
      )}

      {exploreTab === 'opportunities' && onLoadOpportunities ? (
        <div className="-mx-4 sm:-mx-6">
          <OpportunitiesPanel
            careerKey={
              opportunityTarget?.id ??
              activeCareerPath?.id ??
              'first-year-engineering'
            }
            careerTitle={
              opportunityTarget?.title ??
              activeCareerPath?.title ??
              'First-Year Engineering & Creative Tech'
            }
            chosenPath={opportunityTarget ?? activeCareerPath}
            opportunitiesByKey={opportunitiesByKey}
            opportunityStatusById={opportunityStatusById}
            isLoading={opportunitiesLoading}
            error={opportunitiesError}
            isDemoSample={isDemoSample}
            onLoadOpportunities={onLoadOpportunities}
            onSetOpportunityStatus={onSetOpportunityStatus}
            onAskPrep={onAskOpportunityPrep}
          />
        </div>
      ) : (
        <>
          {/* Search bar */}
          <div className="mb-6">
            <label htmlFor="explore-search-input" className="sr-only">
              Search careers
            </label>
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#566661]"
                aria-hidden="true"
              />
              <input
                id="explore-search-input"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by interest (e.g. design, AI, data, games, hardware)..."
                className="min-h-[48px] w-full rounded-2xl border border-[#DCE2DF] bg-white pl-11 pr-4 text-sm text-[#17211F] placeholder:text-[#566661] focus:border-[#0F766E] focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E]"
              />
            </div>
          </div>

          {filteredCatalog.length === 0 ? (
            <div className="rounded-3xl border border-[#DCE2DF] bg-white p-8 text-center">
              <p className="text-sm font-medium text-[#17211F]">
                No careers matched &ldquo;{query}&rdquo;.
              </p>
              <button
                type="button"
                onClick={() => setQuery('')}
                className="mt-3 inline-flex min-h-[44px] items-center rounded-xl border border-[#DCE2DF] bg-[#FAFBFB] px-4 py-2 text-xs font-semibold text-[#0F766E] hover:bg-[#EDF2F0]"
              >
                Show all 12 careers
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filteredCatalog.map((item) => {
                const tried = triedTasks.find((t) => t.careerId === item.id);
                const accent = getExploreAccent(item.domainLabel);
                const DomainIcon = accent.Icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onSelectCareer(item.id)}
                    className="card-interactive flex min-h-[144px] flex-col justify-between overflow-hidden rounded-3xl border border-[#DCE2DF] bg-white p-5 text-left hover:border-[#0F766E] hover:bg-[#FAFDFC] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E]"
                  >
                    <div className="w-full">
                      <div
                        aria-hidden="true"
                        className={`-mx-5 -mt-5 mb-4 h-1 ${accent.lineClass}`}
                      />
                      <div className="flex items-center justify-between gap-2 text-xs font-medium text-[#4A5954]">
                        <div className="flex items-center gap-2">
                          <span
                            className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border ${accent.boxClass}`}
                            aria-hidden="true"
                          >
                            <DomainIcon className="h-3.5 w-3.5" />
                          </span>
                          <span className="text-[#0F766E]">
                            {item.domainLabel}
                          </span>
                        </div>
                        {tried?.rating && (
                          <span className="font-semibold text-[#17211F]">
                            {RATING_TEXT[tried.rating]}
                          </span>
                        )}
                      </div>
                      <h2 className="mt-2 font-display text-lg font-semibold text-[#17211F]">
                        {item.title}
                      </h2>
                      <p className="mt-1.5 text-sm leading-relaxed text-[#4A5954]">
                        {item.shortHook}
                      </p>
                    </div>

                    <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F766E]">
                      <span>See day &amp; reality check</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </>
      )}
    </section>
  );
}
