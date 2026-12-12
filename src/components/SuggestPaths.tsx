import {
  ArrowRight,
  CheckCircle2,
  Code2,
  Compass,
  Cpu,
  FlaskConical,
  HelpCircle,
  Layers,
  RefreshCw,
  SlidersHorizontal,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import type { CareerPathSuggestion } from '../types/career';
import { CompassMotif } from './CompassMotif';
import { ErrorRetry } from './ErrorRetry';
import { HelpfulFeedback } from './HelpfulFeedback';
import { PathCardSkeleton } from './SkeletonCards';

interface SuggestPathsProps {
  paths: CareerPathSuggestion[];
  chosenPathId: string | null;
  isDemo: boolean;
  isSampleResult: boolean;
  isLoading: boolean;
  error: string | null;
  onSelectPath: (path: CareerPathSuggestion) => void;
  onTryIt?: (careerId: string, careerTitle: string) => void;
  onEditAnswers: () => void;
  onRegenerate: () => void;
  onOpenRoadmap: () => void;
  onOpenAsk: () => void;
  slowWaitThresholdSec?: number;
}

const STREAM_MESSAGES = [
  'Reading your answers...',
  'Matching paths to you...',
  'Checking creative and technical fits...',
  'Almost there...',
];

function getDomainAccent(domainLabel: string) {
  const lower = domainLabel.toLowerCase();
  if (/design|ui|ux|creative|art|media|music/.test(lower)) {
    return {
      Icon: Layers,
      boxClass: 'border-[#DCE2DF] bg-[#F4F8F7] text-[#0F766E]',
      lineClass: 'bg-[#0F766E]',
    };
  }
  if (/ai|data|ml|intelligence|analytics/.test(lower)) {
    return {
      Icon: Cpu,
      boxClass: 'border-[#DCE5E9] bg-[#F3F7F9] text-[#0E5A6F]',
      lineClass: 'bg-[#0E5A6F]',
    };
  }
  if (/game|3d|graphics|system|cloud|hardware|backend/.test(lower)) {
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

export function SuggestPaths({
  paths,
  chosenPathId,
  isDemo,
  isSampleResult,
  isLoading,
  error,
  onSelectPath,
  onTryIt,
  onEditAnswers,
  onRegenerate,
  onOpenRoadmap,
  onOpenAsk,
  slowWaitThresholdSec = 12,
}: SuggestPathsProps) {
  const [msgIdx, setMsgIdx] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);

  const effectiveElapsedSec = isLoading ? elapsedSec : 0;

  useEffect(() => {
    if (!isLoading) {
      const resetId = window.setTimeout(() => setElapsedSec(0), 0);
      return () => window.clearTimeout(resetId);
    }
    const startedAt = Date.now();
    const id = window.setInterval(() => {
      setMsgIdx((prev) => (prev + 1) % STREAM_MESSAGES.length);
    }, 2400);
    const secId = window.setInterval(() => {
      setElapsedSec(Math.floor((Date.now() - startedAt) / 1000));
    }, 1000);
    return () => {
      window.clearInterval(id);
      window.clearInterval(secId);
    };
  }, [isLoading]);

  const skeletonCount = isLoading ? Math.max(0, 3 - paths.length) : 0;
  const lowConfidencePath = paths.find((p) => p.isLowConfidence) ?? null;

  return (
    <section className="mx-auto max-w-6xl px-4 pb-24 pt-6 sm:px-6 sm:pb-14 sm:pt-10">
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#4A5954]">
            <span className="text-[#0F766E]">Step 2 of 4</span>
            <span aria-hidden="true">·</span>
            <span>Personalized Directions</span>
            {isSampleResult && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-semibold text-[#7C4A15]">
                  Sample result{isDemo ? ' (Demo student)' : ''}
                </span>
              </>
            )}
          </div>
          <h1 className="mt-1.5 font-display text-2xl font-semibold text-[#17211F] text-balance sm:text-4xl">
            Three paths that fit how you actually work
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#4A5954] sm:text-base">
            Pick one direction to test for the next 4 weeks. You are not locking
            in a lifelong title—just choosing an experiment worth your time.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onEditAnswers}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[#DCE2DF] bg-white px-4 py-2 text-xs font-medium text-[#17211F] whitespace-nowrap transition-colors hover:bg-[#EDF2F0] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E] sm:text-sm"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Edit answers</span>
          </button>
          {isSampleResult && (
            <button
              type="button"
              onClick={onRegenerate}
              disabled={isLoading}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[#DCE2DF] bg-white px-4 py-2 text-xs font-medium text-[#17211F] whitespace-nowrap transition-colors hover:bg-[#EDF2F0] disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E] sm:text-sm"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>Generate live with Gemini</span>
            </button>
          )}
        </div>
      </div>

      {/* Live streaming progress bar */}
      {isLoading && (
        <div
          role="status"
          aria-live="polite"
          className="mb-6 flex items-center gap-3 rounded-2xl border border-[#DCE2DF] bg-white px-4 py-3 text-sm font-medium text-[#17211F]"
        >
          <CompassMotif
            size={22}
            searching
            className="shrink-0 text-[#0F766E]"
          />
          <span>
            {effectiveElapsedSec >= slowWaitThresholdSec
              ? 'Still working, Gemini is busy — keeping your spot in line...'
              : STREAM_MESSAGES[msgIdx]}
          </span>
          <span className="ml-auto font-mono-code text-xs text-[#4A5954] tabular-nums">
            {paths.length}/3 ready
          </span>
        </div>
      )}

      {/* Friendly retry banner if Gemini failed (never shows fake personalized results) */}
      {error && !isLoading && (
        <div className="mb-6">
          <ErrorRetry
            message={error}
            isRetrying={isLoading}
            onRetry={onRegenerate}
            onSecondaryAction={{
              label: 'Review my answers',
              onClick: onEditAnswers,
            }}
          />
        </div>
      )}

      {/* Honest low-confidence exploratory notice when student answers are still broad/unsure */}
      {lowConfidencePath && !isLoading && (
        <div className="mb-6 rounded-2xl border border-[#E7DFD3] bg-[#FAF6F0] px-4 py-3.5 text-sm text-[#4F4336]">
          <p className="font-semibold text-[#7C4A15]">
            Exploratory mode · Low confidence based on broad answers
          </p>
          <p className="mt-0.5 text-xs leading-relaxed sm:text-sm">
            {lowConfidencePath.confidenceNote ||
              'Since your answers left things open, these 3 paths span very different fields. Try one 15-minute check below before committing.'}
          </p>
        </div>
      )}

      {/* 3 Career Path Cards (streamed cards + skeleton placeholders) */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3 lg:items-stretch">
        {paths.map((path, index) => {
          const isChosen = chosenPathId === path.id;
          const domainAccent = getDomainAccent(path.domainLabel);
          const DomainIcon = domainAccent.Icon;
          return (
            <article
              key={`${path.id}-${index}`}
              className={`animate-fade-slide card-interactive flex flex-col justify-between overflow-hidden rounded-3xl border bg-white p-6 ${
                isChosen
                  ? 'border-[#0F766E] ring-1 ring-[#0F766E]/25'
                  : 'border-[#DCE2DF]'
              }`}
            >
              <div>
                <div
                  aria-hidden="true"
                  className={`-mx-6 -mt-6 mb-5 h-1 ${domainAccent.lineClass}`}
                />
                <div className="flex items-center justify-between gap-2 text-xs font-medium text-[#4A5954]">
                  <div className="flex items-center gap-2.5">
                    <span
                      className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-xl border ${domainAccent.boxClass}`}
                      aria-hidden="true"
                    >
                      <DomainIcon className="h-3.5 w-3.5" />
                    </span>
                    <span className="font-mono-code tabular-nums">
                      0{index + 1} · {path.domainLabel}
                    </span>
                  </div>
                  {isChosen && (
                    <span className="inline-flex items-center gap-1 text-[#0F766E]">
                      <CheckCircle2
                        className="h-3.5 w-3.5"
                        aria-hidden="true"
                      />
                      <span>Active path</span>
                    </span>
                  )}
                </div>

                <h2 className="mt-3 font-display text-xl font-semibold leading-snug text-[#17211F] sm:text-2xl">
                  {path.title}
                </h2>

                {/* Why this fits you */}
                <div className="mt-4 rounded-2xl border border-[#DCE2DF] bg-[#F4F8F7] p-4">
                  <h3 className="text-xs font-semibold tracking-wide text-[#0F766E]">
                    Why this fits you
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#1F3532]">
                    {path.whyItFitsYou}
                  </p>
                </div>

                {/* Skills it needs */}
                <div className="mt-5">
                  <h3 className="text-xs font-semibold tracking-wide text-[#4A5954]">
                    Skills it needs
                  </h3>
                  <ul className="mt-2 space-y-1.5 text-sm text-[#17211F]">
                    {path.skillsNeeded.map((skill) => (
                      <li key={skill} className="flex items-start gap-2">
                        <span
                          aria-hidden="true"
                          className="mt-2 h-1 w-1 shrink-0 rounded-full bg-[#0F766E]"
                        />
                        <span>{skill}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* What's hard about this path */}
                <div className="mt-5 rounded-2xl border border-[#E7E3DC] bg-[#F8F6F2] p-4">
                  <h3 className="text-xs font-semibold text-[#7C4A15]">
                    What&apos;s hard about this path
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#4F4336] sm:text-sm">
                    {path.honestChallenge}
                  </p>
                </div>

                {/* How to test if this fits */}
                {path.howToTestThis && (
                  <div className="mt-4 rounded-2xl border border-[#DCE2DF] bg-[#FAFBFB] p-4">
                    <h3 className="text-xs font-semibold text-[#17211F]">
                      How to find out if this fits
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-[#4A5954] sm:text-sm">
                      {path.howToTestThis}
                    </p>
                  </div>
                )}
              </div>

              <div className="mt-6 space-y-2.5 pt-2">
                {isChosen ? (
                  <button
                    type="button"
                    onClick={onOpenRoadmap}
                    className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-[#17211F] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#273633] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#17211F]"
                  >
                    <span>View 4-week roadmap</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => onSelectPath(path)}
                    className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-[#0F766E] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#0D5D57] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E]"
                  >
                    <span>Choose this path</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                )}

                {onTryIt && (
                  <button
                    type="button"
                    onClick={() => onTryIt(path.id, path.title)}
                    className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-2xl border border-[#DCE2DF] bg-[#FAFBFB] px-4 py-2.5 text-xs font-semibold text-[#17211F] transition-colors hover:border-[#0F766E] hover:bg-[#F2F8F7] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E] sm:text-sm"
                  >
                    <FlaskConical
                      className="h-3.5 w-3.5 text-[#0F766E]"
                      aria-hidden="true"
                    />
                    <span>Try it (15 min)</span>
                  </button>
                )}

                <HelpfulFeedback
                  targetType="path"
                  targetId={path.id}
                  label="Is this path match helpful?"
                  compact
                />
              </div>
            </article>
          );
        })}

        {Array.from({ length: skeletonCount }).map((_, idx) => (
          <PathCardSkeleton
            key={`skeleton-${paths.length + idx}`}
            index={paths.length + idx}
            label="Personalizing path..."
          />
        ))}
      </div>

      {/* None of these fit -> show 3 different ones */}
      {!isSampleResult && paths.length > 0 && (
        <div className="mt-6 flex flex-col items-start justify-between gap-3 rounded-3xl border border-[#DCE2DF] bg-[#FAFBFB] p-5 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm font-semibold text-[#17211F]">
              Don&apos;t feel drawn to any of these three?
            </p>
            <p className="mt-0.5 text-xs text-[#4A5954] sm:text-sm">
              Generate 3 different paths in unrelated fields based on your
              answers.
            </p>
          </div>
          <button
            type="button"
            onClick={onRegenerate}
            disabled={isLoading}
            className="inline-flex min-h-[46px] shrink-0 items-center justify-center gap-2 rounded-2xl border border-[#DCE2DF] bg-white px-5 py-2.5 text-sm font-semibold text-[#17211F] transition-colors hover:border-[#0F766E] hover:bg-[#EDF2F0] disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E]"
          >
            <RefreshCw
              className={`h-4 w-4 text-[#0F766E] ${isLoading ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            <span>None of these fit, show me 3 different ones</span>
          </button>
        </div>
      )}

      {/* Still confused? Ask me anything CTA */}
      <div className="mt-6 flex flex-col items-start justify-between gap-4 rounded-3xl border border-[#DCE2DF] bg-white p-5 sm:flex-row sm:items-center sm:p-6">
        <div>
          <h2 className="font-display text-lg font-semibold text-[#17211F]">
            Still torn or unsure how you feel?
          </h2>
          <p className="mt-0.5 text-sm text-[#4A5954]">
            Open Doubt Decoder to tap what feels true or type it messy—no
            judgment.
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenAsk}
          className="inline-flex min-h-[48px] shrink-0 items-center justify-center gap-2 rounded-2xl border border-[#DCE2DF] bg-[#F4F6F5] px-5 py-2.5 text-sm font-semibold text-[#0F766E] whitespace-nowrap transition-colors hover:border-[#0F766E] hover:bg-[#EEF5F4] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E]"
        >
          <HelpCircle className="h-4 w-4" aria-hidden="true" />
          <span>Still confused? Ask me anything</span>
        </button>
      </div>
    </section>
  );
}
