import {
  ArrowRight,
  Check,
  MessageCircleQuestion,
  RotateCcw,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { DOUBT_FEELING_CARDS } from '../data/questions';
import type { DoubtEntry } from '../types/career';
import { ErrorRetry } from './ErrorRetry';
import { HelpfulFeedback } from './HelpfulFeedback';
import { LoadingState } from './LoadingState';

interface DoubtDecoderProps {
  doubts: DoubtEntry[];
  isLoading: boolean;
  error: string | null;
  onSubmitDoubt: (params: {
    selectedCards: string[];
    messyText: string;
    followUpQuestion?: string;
  }) => void;
  onRetry: () => void;
}

const MAX_DOUBT_LENGTH = 500;

export function DoubtDecoder({
  doubts,
  isLoading,
  error,
  onSubmitDoubt,
  onRetry,
}: DoubtDecoderProps) {
  const [selectedCards, setSelectedCards] = useState<string[]>([]);
  const [messyText, setMessyText] = useState('');

  const latestDoubt = doubts.length > 0 ? doubts[doubts.length - 1] : null;
  const olderDoubts = doubts.length > 1 ? doubts.slice(0, -1).reverse() : [];

  const toggleCard = (card: string) => {
    setSelectedCards((prev) =>
      prev.includes(card)
        ? prev.filter((item) => item !== card)
        : [...prev, card]
    );
  };

  const canSubmit = selectedCards.length > 0 || messyText.trim().length > 0;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!canSubmit || isLoading) {
      return;
    }
    onSubmitDoubt({
      selectedCards,
      messyText: messyText.trim(),
    });
  };

  const handleFollowUp = (question: string) => {
    if (isLoading) {
      return;
    }
    onSubmitDoubt({
      selectedCards: latestDoubt?.selectedCards ?? selectedCards,
      messyText: '',
      followUpQuestion: question,
    });
  };

  const handleAskAnother = () => {
    setSelectedCards([]);
    setMessyText('');
    window.scrollTo?.({ top: 0, behavior: 'smooth' });
  };

  return (
    <section className="mx-auto max-w-4xl px-4 pb-24 pt-6 sm:px-6 sm:pb-14 sm:pt-10">
      <div className="mb-6">
        <div className="flex items-center gap-2 text-xs font-medium text-[#0F766E]">
          <span>Doubt Decoder</span>
          <span aria-hidden="true">·</span>
          <span className="text-[#566661]">No right way to ask</span>
        </div>
        <h1 className="mt-1.5 font-display text-2xl font-semibold leading-snug text-[#17211F] text-balance sm:text-4xl">
          Not sure how to say it? Just tap what feels true.
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#566661] sm:text-base">
          Pick one or more feelings below, or dump your messy thoughts. We’ll
          translate it into something clear, honest, and doable today.
        </p>
      </div>

      {/* Feeling Cards + Messy Text Input */}
      <form
        onSubmit={handleSubmit}
        className="rounded-3xl border border-[#DCE2DF] bg-white p-5 sm:p-8"
      >
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {DOUBT_FEELING_CARDS.map((card) => {
            const isSelected = selectedCards.includes(card);
            return (
              <button
                key={card}
                type="button"
                onClick={() => toggleCard(card)}
                aria-pressed={isSelected}
                className={`flex min-h-[48px] items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-left text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E] ${
                  isSelected
                    ? 'border-[#0F766E] bg-[#0F766E]/8 font-medium text-[#113D39]'
                    : 'border-[#DCE2DF] bg-[#FAFBFB] text-[#17211F] hover:border-[#B6C2BD] hover:bg-[#F1F5F3]'
                }`}
              >
                <span className="leading-snug">{card}</span>
                <span
                  aria-hidden="true"
                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors ${
                    isSelected
                      ? 'border-[#0F766E] bg-[#0F766E] text-white'
                      : 'border-[#C8D1CD] bg-white'
                  }`}
                >
                  {isSelected && (
                    <Check className="h-3.5 w-3.5" strokeWidth={2.5} />
                  )}
                </span>
              </button>
            );
          })}
        </div>

        <div className="mt-6 border-t border-[#EDF1EF] pt-5">
          <label
            htmlFor="doubt-messy-input"
            className="block text-sm font-medium text-[#17211F]"
          >
            Or say it messy, in your own words. It doesn&apos;t have to make
            sense.
          </label>
          <textarea
            id="doubt-messy-input"
            rows={3}
            maxLength={MAX_DOUBT_LENGTH}
            value={messyText}
            onChange={(e) => setMessyText(e.target.value)}
            aria-describedby="doubt-messy-hint doubt-messy-count"
            placeholder="e.g. Everyone in hostel talks about LeetCode and AI packages, I barely understand C pointers and I just like making posters and music..."
            className="mt-2.5 w-full resize-none rounded-2xl border border-[#DCE2DF] bg-[#FAFBFB] px-4 py-3 text-sm leading-relaxed text-[#17211F] placeholder:text-[#566661] focus:border-[#0F766E] focus:bg-white focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E]"
          />
          <div className="mt-1.5 flex items-center justify-between gap-2 text-xs text-[#566661]">
            <span id="doubt-messy-hint">
              Uses your quiz answers and current progress automatically.
            </span>
            <span
              id="doubt-messy-count"
              className="font-mono-code tabular-nums"
            >
              {messyText.length}/{MAX_DOUBT_LENGTH}
            </span>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-end gap-3">
          <button
            type="submit"
            disabled={!canSubmit || isLoading}
            className={`inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl px-6 py-3 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E] sm:w-auto ${
              canSubmit && !isLoading
                ? 'bg-[#0F766E] text-white hover:bg-[#0D5D57]'
                : 'cursor-not-allowed bg-[#DCE2DF] text-[#4A5954]'
            }`}
          >
            <span>
              {isLoading ? 'Listening...' : 'Decode what I’m feeling'}
            </span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </form>

      {/* Loading State */}
      {isLoading && (
        <LoadingState
          title="Reading between the lines..."
          subtitle="Connecting your feelings with everything you shared earlier."
          messages={[
            'Listening to what is underneath...',
            'Connecting this with your answers...',
            'Finding one honest, doable step for today...',
          ]}
        />
      )}

      {/* Error State */}
      {error && !isLoading && (
        <ErrorRetry message={error} isRetrying={isLoading} onRetry={onRetry} />
      )}

      {/* Latest Decoded Result: 3 Clean Cards + Follow-up Buttons */}
      {latestDoubt && !isLoading && !error && (
        <div key={latestDoubt.id} className="animate-fade-slide mt-8 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-medium text-[#566661]">
              {latestDoubt.followUpQuestion
                ? `Follow-up: "${latestDoubt.followUpQuestion}"`
                : 'Here is what came through'}
            </p>
            <button
              type="button"
              onClick={handleAskAnother}
              className="inline-flex min-h-[36px] items-center gap-1.5 text-xs font-medium text-[#0F766E] underline-offset-4 hover:underline"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Ask something else</span>
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3 lg:items-stretch">
            <article className="flex flex-col rounded-3xl border border-[#DCE2DF] bg-white p-6">
              <p className="text-xs font-semibold tracking-wide text-[#0F766E]">
                What you&apos;re really asking
              </p>
              <p className="mt-2.5 text-sm leading-relaxed text-[#17211F] sm:text-base">
                {latestDoubt.response.whatYoureReallyAsking}
              </p>
            </article>

            <article className="flex flex-col rounded-3xl border border-[#DCE2DF] bg-white p-6">
              <p className="text-xs font-semibold tracking-wide text-[#566661]">
                Honest answer
              </p>
              <p className="mt-2.5 text-sm leading-relaxed text-[#2F3D39]">
                {latestDoubt.response.honestAnswer}
              </p>
            </article>

            <article className="flex flex-col rounded-3xl border border-[#C6DEDB] bg-[#F2F8F7] p-6">
              <p className="text-xs font-semibold tracking-wide text-[#0F766E]">
                Try this today (under 30 mins)
              </p>
              <p className="mt-2.5 text-sm font-medium leading-relaxed text-[#163834]">
                {latestDoubt.response.tinyStepToday}
              </p>
            </article>
          </div>

          {latestDoubt.response.followUps.length > 0 && (
            <div className="rounded-3xl border border-[#DCE2DF] bg-white p-5 sm:p-6">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#566661]">
                <MessageCircleQuestion
                  className="h-4 w-4 text-[#0F766E]"
                  aria-hidden="true"
                />
                <span>Want to unpack this a bit more? Tap one:</span>
              </div>
              <div className="mt-3 flex flex-wrap gap-2.5">
                {latestDoubt.response.followUps.map((q) => (
                  <button
                    key={q}
                    type="button"
                    disabled={isLoading}
                    onClick={() => handleFollowUp(q)}
                    className="inline-flex min-h-[44px] items-center justify-start rounded-2xl border border-[#DCE2DF] bg-[#FAFBFB] px-4 py-2.5 text-left text-sm font-medium text-[#17211F] transition-colors hover:border-[#0F766E] hover:bg-[#F2F8F7] disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E]"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          )}

          <HelpfulFeedback
            targetType="doubt"
            targetId={latestDoubt.id}
            label="Was this answer helpful?"
          />
        </div>
      )}

      {/* Past Doubts History */}
      {olderDoubts.length > 0 && (
        <div className="mt-10 border-t border-[#DCE2DF] pt-6">
          <h2 className="text-xs font-semibold tracking-wide text-[#566661]">
            Earlier doubts saved on this device ({olderDoubts.length})
          </h2>
          <div className="mt-3 space-y-3">
            {olderDoubts.map((item) => (
              <div
                key={item.id}
                className="rounded-2xl border border-[#DCE2DF] bg-white/80 p-4 text-sm"
              >
                <p className="font-medium text-[#17211F]">
                  {item.response.whatYoureReallyAsking}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[#566661]">
                  Try today: {item.response.tinyStepToday}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
