import { ArrowLeft, ArrowRight, Check, HelpCircle } from 'lucide-react';
import { DISCOVER_QUESTIONS } from '../data/questions';
import type { DiscoverAnswers, QuestionKey } from '../types/career';
import { CompassMotif } from './CompassMotif';

interface DiscoverFlowProps {
  answers: DiscoverAnswers;
  currentIndex: number;
  onChangeIndex: (nextIndex: number) => void;
  onUpdateAnswer: (key: QuestionKey, selected: string[], note: string) => void;
  onComplete: () => void;
  onTryDemo: () => void;
  onOpenAsk: () => void;
}

const MAX_NOTE_LENGTH = 240;

export function DiscoverFlow({
  answers,
  currentIndex,
  onChangeIndex,
  onUpdateAnswer,
  onComplete,
  onTryDemo,
  onOpenAsk,
}: DiscoverFlowProps) {
  const question = DISCOVER_QUESTIONS[currentIndex];
  const currentResponse = answers[question.key];
  const totalQuestions = DISCOVER_QUESTIONS.length;
  const progressPercent = Math.round(
    ((currentIndex + 1) / totalQuestions) * 100
  );
  const compassBearing = Math.round(
    (currentIndex / Math.max(1, totalQuestions - 1)) * 360
  );

  const hasAnswer =
    currentResponse.selected.length > 0 ||
    currentResponse.note.trim().length > 0;
  const isLast = currentIndex === totalQuestions - 1;

  const toggleOption = (option: string) => {
    if (question.multiSelect) {
      const exists = currentResponse.selected.includes(option);
      const nextSelected = exists
        ? currentResponse.selected.filter((item) => item !== option)
        : [...currentResponse.selected, option];
      onUpdateAnswer(question.key, nextSelected, currentResponse.note);
    } else {
      const nextSelected =
        currentResponse.selected[0] === option ? [] : [option];
      onUpdateAnswer(question.key, nextSelected, currentResponse.note);
    }
  };

  const handleNoteChange = (value: string) => {
    onUpdateAnswer(question.key, currentResponse.selected, value);
  };

  const handleNext = () => {
    if (!hasAnswer) {
      return;
    }
    if (isLast) {
      onComplete();
    } else {
      onChangeIndex(currentIndex + 1);
    }
  };

  const handleBack = () => {
    if (currentIndex > 0) {
      onChangeIndex(currentIndex - 1);
    }
  };

  const hintId = `note-hint-${question.key}`;
  const countId = `note-count-${question.key}`;

  return (
    <section className="mx-auto max-w-2xl px-4 pb-32 pt-6 sm:px-6 sm:pb-12 sm:pt-10">
      {/* Progress bar + bearing */}
      <div className="mb-6">
        <div className="mb-2.5 flex items-center justify-between text-xs font-medium text-[#566661]">
          <div className="flex items-center gap-2">
            <CompassMotif
              size={22}
              bearingDeg={compassBearing}
              className="text-[#17211F]"
            />
            <span className="tabular-nums">
              Question {currentIndex + 1} of {totalQuestions}
            </span>
          </div>
          <button
            type="button"
            onClick={onTryDemo}
            className="text-xs font-medium text-[#0F766E] underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E]"
          >
            Fill with demo student
          </button>
        </div>

        <div
          role="progressbar"
          aria-valuenow={progressPercent}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Discovery progress"
          className="h-1.5 w-full overflow-hidden rounded-full bg-[#DCE2DF]"
        >
          <div
            className="h-full rounded-full bg-[#0F766E] transition-[width] duration-300 ease-out"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      {/* Question Card */}
      <div
        key={question.key}
        className="animate-fade-slide card-elevated rounded-3xl border border-[#DCE2DF] bg-white p-5 sm:p-8"
      >
        <p className="text-xs font-medium text-[#0F766E]">
          {question.multiSelect ? 'Pick any that fit' : 'Pick one option'}
        </p>

        <h1 className="mt-1.5 font-display text-2xl font-semibold leading-snug text-[#17211F] text-balance sm:text-3xl">
          {question.prompt}
        </h1>

        <p className="mt-2 text-sm leading-relaxed text-[#566661]">
          {question.helperText}
        </p>

        {/* Tappable Options Grid */}
        <div className="mt-6 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {question.options.map((option) => {
            const isSelected = currentResponse.selected.includes(option);
            return (
              <button
                key={option}
                type="button"
                onClick={() => toggleOption(option)}
                aria-pressed={isSelected}
                className={`flex min-h-[48px] w-full items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-left text-sm transition-all active:scale-[0.985] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E] ${
                  isSelected
                    ? 'border-[#0F766E] bg-[#0F766E]/8 font-medium text-[#113D39]'
                    : 'border-[#DCE2DF] bg-[#FAFBFB] text-[#17211F] hover:border-[#B6C2BD] hover:bg-[#F1F5F3]'
                }`}
              >
                <span className="leading-snug">{option}</span>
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

        {/* Short free-text field */}
        <div className="mt-6 border-t border-[#EDF1EF] pt-5">
          <label
            htmlFor={`note-${question.key}`}
            className="block text-xs font-medium text-[#566661]"
          >
            Add a quick note in your own words (optional)
          </label>
          <textarea
            id={`note-${question.key}`}
            rows={2}
            maxLength={MAX_NOTE_LENGTH}
            value={currentResponse.note}
            onChange={(e) => handleNoteChange(e.target.value)}
            aria-describedby={`${hintId} ${countId}`}
            placeholder={question.notePlaceholder}
            className="mt-2 w-full resize-none rounded-2xl border border-[#DCE2DF] bg-[#FAFBFB] px-4 py-3 text-sm text-[#17211F] placeholder:text-[#566661] focus:border-[#0F766E] focus:bg-white focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E]"
          />
          <div className="mt-1.5 flex items-center justify-between gap-2 text-xs text-[#566661]">
            <span id={hintId}>
              Your own words help personalize your 3 paths.
            </span>
            <span id={countId} className="font-mono-code tabular-nums">
              {currentResponse.note.length}/{MAX_NOTE_LENGTH}
            </span>
          </div>
        </div>
      </div>

      {/* "Still confused? Ask me anything" button after the 8 questions */}
      {isLast && (
        <div className="mt-4 flex flex-col items-center justify-between gap-3 rounded-2xl border border-[#DCE2DF] bg-white/80 px-5 py-3.5 sm:flex-row">
          <span className="text-xs text-[#566661]">
            Don&apos;t even know how to answer these yet?
          </span>
          <button
            type="button"
            onClick={onOpenAsk}
            className="inline-flex min-h-[44px] items-center gap-2 text-xs font-semibold text-[#0F766E] underline-offset-4 hover:underline sm:text-sm"
          >
            <HelpCircle className="h-4 w-4" aria-hidden="true" />
            <span>Still confused? Ask me anything</span>
          </button>
        </div>
      )}

      {/* Thumb-zone navigation bar */}
      <div className="fixed bottom-0 left-0 right-0 z-20 border-t border-[#DCE2DF] bg-white/95 px-4 py-3 backdrop-blur-md sm:static sm:mt-6 sm:border-0 sm:bg-transparent sm:p-0">
        <div className="mx-auto flex max-w-2xl items-center justify-between gap-3">
          <button
            type="button"
            onClick={handleBack}
            disabled={currentIndex === 0}
            className={`inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-2xl border px-4 py-2.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E] ${
              currentIndex === 0
                ? 'cursor-not-allowed border-[#E6EBE9] bg-[#F4F6F5] text-[#566661]'
                : 'border-[#DCE2DF] bg-white text-[#17211F] hover:bg-[#EDF2F0]'
            }`}
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back</span>
          </button>

          <button
            type="button"
            onClick={handleNext}
            disabled={!hasAnswer}
            className={`inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-2xl px-5 py-2.5 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E] sm:flex-none sm:px-7 ${
              hasAnswer
                ? 'bg-[#0F766E] text-white hover:bg-[#0D5D57]'
                : 'cursor-not-allowed bg-[#DCE2DF] text-[#4A5954]'
            }`}
          >
            <span>{isLast ? 'See my 3 career paths' : 'Continue'}</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </section>
  );
}
