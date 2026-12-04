import {
  Bookmark,
  Briefcase,
  CheckCircle2,
  Code2,
  ExternalLink,
  Globe,
  MessageSquare,
  RefreshCw,
  Sparkles,
  Trophy,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { buildOpportunityCacheKey } from '../hooks/useOpportunitiesActions';
import type {
  CareerPathSuggestion,
  OpportunityBookmarkStatus,
  OpportunityCategory,
  OpportunityItem,
  OpportunityRadarResult,
  OpportunityReadiness,
} from '../types/career';
import { ErrorRetry } from './ErrorRetry';

interface OpportunitiesPanelProps {
  careerKey: string;
  careerTitle: string;
  chosenPath?: CareerPathSuggestion | null;
  opportunitiesByKey: Record<string, OpportunityRadarResult>;
  opportunityStatusById?: Record<string, OpportunityBookmarkStatus>;
  isLoading: boolean;
  error: string | null;
  isDemoSample?: boolean;
  onLoadOpportunities: (params: {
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
  onAskPrep?: (opportunity: OpportunityItem) => void;
}

const CATEGORY_TABS: Array<{ id: OpportunityCategory; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'hackathon', label: 'Hackathons' },
  { id: 'internship', label: 'Internships' },
  { id: 'opensource', label: 'Open Source' },
  { id: 'competition', label: 'Competitions' },
];

const CATEGORY_META: Record<
  OpportunityItem['category'],
  { label: string; Icon: typeof Trophy; toneClass: string }
> = {
  hackathon: {
    label: 'Hackathon',
    Icon: Trophy,
    toneClass: 'text-[#0F766E]',
  },
  internship: {
    label: 'Internship',
    Icon: Briefcase,
    toneClass: 'text-[#0E5A6F]',
  },
  opensource: {
    label: 'Open Source',
    Icon: Code2,
    toneClass: 'text-[#0F766E]',
  },
  competition: {
    label: 'Competition',
    Icon: Sparkles,
    toneClass: 'text-[#7C4A15]',
  },
};

const READINESS_STYLE: Record<OpportunityReadiness, string> = {
  'Apply now': 'border-[#B8DCD8] bg-[#EDF7F6] text-[#0F766E]',
  'Ready after Week 2': 'border-[#D5E1E6] bg-[#F1F6F8] text-[#0E5A6F]',
  'Build portfolio first': 'border-[#E7DFD3] bg-[#FAF6F0] text-[#7C4A15]',
};

function OpportunitiesSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Searching live hackathons and internships"
      className="space-y-4"
    >
      {[1, 2, 3].map((n) => (
        <div
          key={n}
          className="animate-pulse space-y-3 rounded-3xl border border-[#DCE2DF] bg-white p-6"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="h-3.5 w-28 rounded bg-[#E6ECEA]" />
            <div className="h-5 w-32 rounded bg-[#EDF1EF]" />
          </div>
          <div className="h-6 w-2/3 rounded bg-[#DDE5E2]" />
          <div className="h-4 w-full rounded bg-[#EDF1EF]" />
          <div className="h-14 w-full rounded-2xl bg-[#F8F6F2]" />
        </div>
      ))}
    </div>
  );
}

export function OpportunitiesPanel({
  careerKey,
  careerTitle,
  chosenPath = null,
  opportunitiesByKey,
  opportunityStatusById = {},
  isLoading,
  error,
  isDemoSample = false,
  onLoadOpportunities,
  onSetOpportunityStatus,
  onAskPrep,
}: OpportunitiesPanelProps) {
  const [category, setCategory] = useState<OpportunityCategory>('all');
  const [locationHint, setLocationHint] = useState('India / Global Remote');
  const [trackedOnly, setTrackedOnly] = useState(false);

  const cacheKey = buildOpportunityCacheKey(careerKey, category);
  const activeResult = opportunitiesByKey[cacheKey] ?? null;

  useEffect(() => {
    if (!activeResult && !isLoading && !error) {
      onLoadOpportunities({
        careerKey,
        careerTitle,
        chosenPath,
        category,
        locationHint,
      });
    }
  }, [
    activeResult,
    careerKey,
    careerTitle,
    category,
    chosenPath,
    error,
    isLoading,
    locationHint,
    onLoadOpportunities,
  ]);

  const handleRefresh = () => {
    onLoadOpportunities({
      careerKey,
      careerTitle,
      chosenPath,
      category,
      locationHint,
      forceRefresh: true,
    });
  };

  const trackedCount = activeResult
    ? activeResult.opportunities.filter((o) =>
        Boolean(opportunityStatusById[o.id])
      ).length
    : 0;

  const displayedOpportunities = activeResult
    ? trackedOnly
      ? activeResult.opportunities.filter((o) =>
          Boolean(opportunityStatusById[o.id])
        )
      : activeResult.opportunities
    : [];

  return (
    <section
      aria-label="Hackathons and internships radar"
      className="mx-auto max-w-6xl px-4 pb-24 pt-2 sm:px-6 sm:pb-16"
    >
      <div className="card-elevated rounded-3xl border border-[#DCE2DF] bg-white p-5 sm:p-7">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="text-xs font-semibold tracking-wide text-[#0F766E]">
              Opportunity Radar · Google Search Grounded
            </p>
            <h2 className="mt-1 font-display text-xl font-semibold text-[#17211F] sm:text-2xl">
              Hackathons, internships &amp; beginner programs
            </h2>
            <p className="mt-1 max-w-2xl text-sm leading-relaxed text-[#4A5954]">
              Matched to{' '}
              <strong className="font-semibold text-[#17211F]">
                {careerTitle}
              </strong>{' '}
              with honest first-year odds—so you spend weekends shipping real
              work instead of blind-applying.
            </p>
          </div>

          <button
            type="button"
            onClick={handleRefresh}
            disabled={isLoading}
            className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-2xl border border-[#DCE2DF] bg-[#FAFBFB] px-4 py-2 text-xs font-semibold text-[#0F766E] transition-colors hover:border-[#0F766E] hover:bg-[#F2F8F7] disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E] sm:text-sm"
          >
            <RefreshCw
              className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            <span>
              {activeResult?.usedLiveSearch
                ? 'Refresh live search'
                : 'Search live openings'}
            </span>
          </button>
        </div>

        {/* Category + Region filter bar */}
        <div className="mt-5 flex flex-col gap-3 border-t border-[#EDF1EF] pt-4 sm:flex-row sm:items-center sm:justify-between">
          <div
            role="group"
            aria-label="Filter opportunities by type"
            className="flex flex-wrap gap-2"
          >
            {CATEGORY_TABS.map((tab) => {
              const active = category === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setCategory(tab.id)}
                  className={`min-h-[40px] rounded-xl border px-3.5 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E] sm:text-sm ${
                    active
                      ? 'border-[#0F766E] bg-[#0F766E] text-white'
                      : 'border-[#DCE2DF] bg-[#FAFBFB] text-[#4A5954] hover:border-[#B6C2BD] hover:text-[#17211F]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}

            {onSetOpportunityStatus && (trackedCount > 0 || trackedOnly) && (
              <button
                type="button"
                aria-pressed={trackedOnly}
                onClick={() => setTrackedOnly((v) => !v)}
                className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3.5 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E] sm:text-sm ${
                  trackedOnly
                    ? 'border-[#7C4A15] bg-[#FAF6F0] text-[#7C4A15]'
                    : 'border-[#DCE2DF] bg-[#FAFBFB] text-[#4A5954] hover:border-[#B6C2BD] hover:text-[#17211F]'
                }`}
              >
                <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Saved &amp; Applied ({trackedCount})</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <Globe
              className="h-4 w-4 shrink-0 text-[#566661]"
              aria-hidden="true"
            />
            <label htmlFor="opportunity-region-select" className="sr-only">
              Region preference
            </label>
            <select
              id="opportunity-region-select"
              value={locationHint}
              onChange={(e) => {
                const next = e.target.value;
                setLocationHint(next);
                onLoadOpportunities({
                  careerKey,
                  careerTitle,
                  chosenPath,
                  category,
                  locationHint: next,
                  forceRefresh: true,
                });
              }}
              className="min-h-[40px] rounded-xl border border-[#DCE2DF] bg-[#FAFBFB] px-3 py-1.5 text-xs font-medium text-[#17211F] focus:border-[#0F766E] focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E]"
            >
              <option value="India / Global Remote">
                India + Global Remote
              </option>
              <option value="Global Online">Global Online</option>
              <option value="US / International Remote">
                US / International Remote
              </option>
            </select>
          </div>
        </div>

        {activeResult && !activeResult.usedLiveSearch && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#E7DFD3] bg-[#FAF6F0] px-4 py-2.5 text-xs text-[#6B4316]">
            <span>
              {isDemoSample
                ? 'Showing sample radar for the demo profile. Tap "Search live openings" for real-time Google Search results.'
                : activeResult.summaryNote}
            </span>
          </div>
        )}

        {activeResult && activeResult.usedLiveSearch && (
          <p className="mt-4 rounded-2xl border border-[#DCE2DF] bg-[#F4F8F7] px-4 py-2.5 text-xs leading-relaxed text-[#1F3532]">
            {activeResult.summaryNote}
          </p>
        )}
      </div>

      <div className="mt-5">
        {isLoading && !activeResult ? (
          <OpportunitiesSkeleton />
        ) : error && !activeResult ? (
          <ErrorRetry message={error} onRetry={handleRefresh} />
        ) : activeResult ? (
          <div className="space-y-4">
            {error && <ErrorRetry message={error} onRetry={handleRefresh} />}

            {displayedOpportunities.length === 0 ? (
              <div className="rounded-3xl border border-[#DCE2DF] bg-white p-8 text-center">
                <p className="text-sm font-medium text-[#17211F]">
                  No saved or applied opportunities in this tab yet.
                </p>
                <button
                  type="button"
                  onClick={() => setTrackedOnly(false)}
                  className="mt-3 inline-flex min-h-[44px] items-center rounded-xl border border-[#DCE2DF] bg-[#FAFBFB] px-4 py-2 text-xs font-semibold text-[#0F766E] hover:bg-[#EDF2F0]"
                >
                  Show all opportunities
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                {displayedOpportunities.map((opp) => {
                  const meta = CATEGORY_META[opp.category];
                  const CatIcon = meta.Icon;
                  const bookmarkStatus = opportunityStatusById[opp.id];
                  const isSaved = bookmarkStatus === 'saved';
                  const isApplied = bookmarkStatus === 'applied';

                  return (
                    <article
                      key={opp.id}
                      className="card-elevated flex flex-col justify-between rounded-3xl border border-[#DCE2DF] bg-white p-5 sm:p-6"
                    >
                      <div>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2 text-xs font-semibold">
                            <CatIcon
                              className={`h-4 w-4 shrink-0 ${meta.toneClass}`}
                              aria-hidden="true"
                            />
                            <span className={meta.toneClass}>{meta.label}</span>
                            <span aria-hidden="true" className="text-[#9AA8A3]">
                              ·
                            </span>
                            <span className="font-mono-code font-normal text-[#4A5954]">
                              {opp.timingOrWindow}
                            </span>
                          </div>

                          <span
                            className={`rounded-lg border px-2.5 py-0.5 text-[11px] font-semibold ${READINESS_STYLE[opp.readiness]}`}
                          >
                            {opp.readiness}
                          </span>
                        </div>

                        <h3 className="mt-2.5 font-display text-lg font-semibold leading-snug text-[#17211F] sm:text-xl">
                          {opp.title}
                        </h3>
                        <p className="mt-0.5 text-xs font-medium text-[#566661]">
                          {opp.organizer} · {opp.mode}
                        </p>

                        <p className="mt-3 text-sm leading-relaxed text-[#1F3532]">
                          {opp.fitReason}
                        </p>

                        <div className="mt-3.5 rounded-2xl border border-[#E7E3DC] bg-[#F8F6F2] p-3.5">
                          <p className="text-xs leading-relaxed text-[#4F4336]">
                            <strong className="font-semibold text-[#7C4A15]">
                              First-year reality check:
                            </strong>{' '}
                            {opp.honestRealityCheck}
                          </p>
                        </div>

                        <p className="mt-3 text-xs leading-relaxed text-[#4A5954] sm:text-sm">
                          <strong className="font-semibold text-[#17211F]">
                            First step today:
                          </strong>{' '}
                          {opp.firstStep}
                        </p>
                      </div>

                      <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-[#EDF1EF] pt-4">
                        <a
                          href={opp.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-[#0F766E] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#0D5D57] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E]"
                        >
                          <span>Open program</span>
                          <ExternalLink
                            className="h-3.5 w-3.5"
                            aria-hidden="true"
                          />
                        </a>

                        {onSetOpportunityStatus && (
                          <>
                            <button
                              type="button"
                              aria-pressed={isSaved}
                              aria-label={`${isSaved ? 'Remove saved' : 'Save'} ${opp.title}`}
                              onClick={() =>
                                onSetOpportunityStatus(opp.id, 'saved')
                              }
                              className={`inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E] ${
                                isSaved
                                  ? 'border-[#0F766E] bg-[#EDF7F6] text-[#0F766E]'
                                  : 'border-[#DCE2DF] bg-[#FAFBFB] text-[#17211F] hover:bg-[#EDF2F0]'
                              }`}
                            >
                              <Bookmark
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                              <span>{isSaved ? 'Saved' : 'Save'}</span>
                            </button>

                            <button
                              type="button"
                              aria-pressed={isApplied}
                              aria-label={`${isApplied ? 'Unmark applied' : 'Mark applied'} for ${opp.title}`}
                              onClick={() =>
                                onSetOpportunityStatus(opp.id, 'applied')
                              }
                              className={`inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E] ${
                                isApplied
                                  ? 'border-[#7C4A15] bg-[#FAF6F0] text-[#7C4A15]'
                                  : 'border-[#DCE2DF] bg-[#FAFBFB] text-[#17211F] hover:bg-[#EDF2F0]'
                              }`}
                            >
                              <CheckCircle2
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                              <span>{isApplied ? 'Applied' : 'Applied'}</span>
                            </button>
                          </>
                        )}

                        {onAskPrep && (
                          <button
                            type="button"
                            onClick={() => onAskPrep(opp)}
                            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-[#DCE2DF] bg-[#FAFBFB] px-4 py-2 text-xs font-semibold text-[#17211F] transition-colors hover:bg-[#EDF2F0] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E]"
                          >
                            <MessageSquare
                              className="h-3.5 w-3.5 text-[#0F766E]"
                              aria-hidden="true"
                            />
                            <span>Ask Agent how to prep</span>
                          </button>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}

            {activeResult.verifiedSources.length > 0 && (
              <div className="rounded-2xl border border-[#DCE2DF] bg-white p-4 sm:p-5">
                <h3 className="text-xs font-semibold tracking-wide text-[#4A5954]">
                  Web sources verified via Google Search
                </h3>
                <ul className="mt-2.5 flex flex-wrap gap-2">
                  {activeResult.verifiedSources.map((src) => (
                    <li key={src.url}>
                      <a
                        href={src.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-[#DCE2DF] bg-[#FAFBFB] px-3 py-1.5 text-xs font-medium text-[#0F766E] transition-colors hover:border-[#0F766E] hover:bg-[#F2F8F7] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E]"
                      >
                        <span className="max-w-[220px] truncate">
                          {src.title}
                        </span>
                        <ExternalLink
                          className="h-3 w-3 shrink-0"
                          aria-hidden="true"
                        />
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        ) : null}
      </div>
    </section>
  );
}
