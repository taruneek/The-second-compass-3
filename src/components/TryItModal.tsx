import { ArrowRight, CheckCircle2, FlaskConical, X } from 'lucide-react';
import { useRef, useState, type FormEvent } from 'react';
import type {
  TriedTaskEntry,
  TryItRating,
  TryItTaskPayload,
} from '../types/career';
import { useDialogFocusTrap } from '../utils/focusTrap';
import { ErrorRetry } from './ErrorRetry';

interface TryItModalProps {
  open: boolean;
  careerTitle: string;
  task: TryItTaskPayload | null;
  savedEntry: TriedTaskEntry | null;
  isTaskLoading: boolean;
  taskError: string | null;
  isFeedbackLoading: boolean;
  feedbackError: string | null;
  onRetryLoadTask: () => void;
  onSubmitAnswer: (answer: string) => void;
  onRetrySubmitAnswer: () => void;
  onSelectRating: (entryId: string, rating: TryItRating) => void;
  onClose: () => void;
}

const MAX_ANSWER_LENGTH = 1000;

const RATING_OPTIONS: Array<{ value: TryItRating; label: string }> = [
  { value: 'yes', label: 'Yes' },
  { value: 'meh', label: 'Meh' },
  { value: 'no', label: 'No' },
];

function TryItModalForm({
  initialAnswer,
  task,
  savedEntry,
  isFeedbackLoading,
  feedbackError,
  onSubmitAnswer,
  onRetrySubmitAnswer,
  onSelectRating,
}: {
  initialAnswer: string;
  task: TryItTaskPayload | null;
  savedEntry: TriedTaskEntry | null;
  isFeedbackLoading: boolean;
  feedbackError: string | null;
  onSubmitAnswer: (answer: string) => void;
  onRetrySubmitAnswer: () => void;
  onSelectRating: (entryId: string, rating: TryItRating) => void;
}) {
  const [answer, setAnswer] = useState(initialAnswer);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = answer.trim();
    if (!trimmed || isFeedbackLoading) {
      return;
    }
    onSubmitAnswer(trimmed);
  };

  return (
    <div className="mt-5 space-y-5">
      <p className="text-sm leading-relaxed text-[#17211F]">
        {savedEntry?.prompt ?? task?.prompt}
      </p>

      <div className="rounded-2xl border border-[#DCE2DF] bg-[#FAFBFB] p-4">
        <p className="text-xs font-semibold text-[#4A5954]">Step-by-step</p>
        <ol className="mt-2 space-y-1.5 text-sm text-[#17211F]">
          {(savedEntry?.steps ?? task?.steps ?? []).map((step, idx) => (
            <li key={`${idx}-${step}`} className="flex gap-2">
              <span className="font-mono-code text-xs font-semibold text-[#0F766E] tabular-nums">
                {idx + 1}.
              </span>
              <span>{step}</span>
            </li>
          ))}
        </ol>
      </div>

      <form onSubmit={handleSubmit} className="space-y-3">
        <div>
          <label
            htmlFor="try-it-answer-input"
            className="block text-sm font-medium text-[#17211F]"
          >
            Your attempt
          </label>
          <textarea
            id="try-it-answer-input"
            rows={4}
            maxLength={MAX_ANSWER_LENGTH}
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
            aria-describedby="try-it-hint try-it-count"
            placeholder={
              task?.examplePlaceholder ??
              'Write your rough attempt here in plain words...'
            }
            className="mt-2 w-full resize-none rounded-2xl border border-[#DCE2DF] bg-[#FAFBFB] px-4 py-3 text-sm leading-relaxed text-[#17211F] placeholder:text-[#566661] focus:border-[#0F766E] focus:bg-white focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E]"
          />
          <div className="mt-1 flex items-center justify-between text-xs text-[#566661]">
            <span id="try-it-hint">
              Rough drafts are welcome. This saves to your device.
            </span>
            <span id="try-it-count" className="font-mono-code tabular-nums">
              {answer.length}/{MAX_ANSWER_LENGTH}
            </span>
          </div>
        </div>

        <button
          type="submit"
          disabled={!answer.trim() || isFeedbackLoading}
          className={`inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl px-5 py-3 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E] ${
            answer.trim() && !isFeedbackLoading
              ? 'bg-[#0F766E] text-white hover:bg-[#0D5D57]'
              : 'cursor-not-allowed bg-[#DCE2DF] text-[#4A5954]'
          }`}
        >
          <span>
            {isFeedbackLoading
              ? 'Getting feedback...'
              : savedEntry
                ? 'Update attempt & get feedback'
                : 'Submit my answer'}
          </span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </form>

      {feedbackError && (
        <ErrorRetry
          message={feedbackError}
          isRetrying={isFeedbackLoading}
          onRetry={onRetrySubmitAnswer}
        />
      )}

      {savedEntry && (
        <div className="animate-fade-slide space-y-4 rounded-2xl border border-[#C6DEDB] bg-[#F2F8F7] p-5">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#0F766E]">
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            <span>Feedback on your try</span>
          </div>
          <p className="text-sm leading-relaxed text-[#17211F]">
            {savedEntry.feedback}
          </p>
          <p className="text-xs leading-relaxed text-[#1E3B37]">
            <strong className="font-semibold">What worked:</strong>{' '}
            {savedEntry.whatWorked}
          </p>

          <div className="border-t border-[#D2E4E1] pt-4">
            <p className="text-sm font-semibold text-[#17211F]">
              Did you enjoy this?
            </p>
            <div className="mt-2.5 grid grid-cols-3 gap-2">
              {RATING_OPTIONS.map((opt) => {
                const active = savedEntry.rating === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onSelectRating(savedEntry.id, opt.value)}
                    className={`min-h-[44px] rounded-xl border px-3 py-2 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E] ${
                      active
                        ? 'border-[#0F766E] bg-[#0F766E] text-white'
                        : 'border-[#DCE2DF] bg-white text-[#17211F] hover:border-[#0F766E]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function TryItModal({
  open,
  careerTitle,
  task,
  savedEntry,
  isTaskLoading,
  taskError,
  isFeedbackLoading,
  feedbackError,
  onRetryLoadTask,
  onSubmitAnswer,
  onRetrySubmitAnswer,
  onSelectRating,
  onClose,
}: TryItModalProps) {
  const dialogRef = useRef<HTMLDivElement | null>(null);

  useDialogFocusTrap(open, dialogRef, onClose);

  if (!open) {
    return null;
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="try-it-modal-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#101816]/55 p-0 backdrop-blur-xs sm:items-center sm:p-4"
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-t-3xl border border-[#DCE2DF] bg-white p-6 shadow-xl sm:rounded-3xl sm:p-8"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F766E]">
              <FlaskConical className="h-3.5 w-3.5" aria-hidden="true" />
              <span>15-minute try-it · {careerTitle}</span>
            </p>
            <h2
              id="try-it-modal-title"
              className="mt-1 font-display text-xl font-semibold text-[#17211F] sm:text-2xl"
            >
              {savedEntry?.taskTitle ??
                task?.taskTitle ??
                'Loading your task...'}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close try-it task"
            className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl border border-[#DCE2DF] bg-[#FAFBFB] text-[#4A5954] transition-colors hover:bg-[#EDF2F0] hover:text-[#17211F] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {isTaskLoading && !task && !savedEntry && (
          <div
            role="status"
            aria-live="polite"
            className="mt-5 animate-pulse space-y-3"
          >
            <div className="h-4 w-full rounded bg-[#EDF1EF]" />
            <div className="h-4 w-5/6 rounded bg-[#EDF1EF]" />
            <div className="h-24 w-full rounded-2xl bg-[#F4F6F5]" />
          </div>
        )}

        {taskError && !task && !savedEntry && (
          <div className="mt-5">
            <ErrorRetry
              message={taskError}
              isRetrying={isTaskLoading}
              onRetry={onRetryLoadTask}
            />
          </div>
        )}

        {(task || savedEntry) && (
          <TryItModalForm
            key={`${careerTitle}-${savedEntry?.id ?? 'new'}`}
            initialAnswer={savedEntry?.userAnswer ?? ''}
            task={task}
            savedEntry={savedEntry}
            isFeedbackLoading={isFeedbackLoading}
            feedbackError={feedbackError}
            onSubmitAnswer={onSubmitAnswer}
            onRetrySubmitAnswer={onRetrySubmitAnswer}
            onSelectRating={onSelectRating}
          />
        )}
      </div>
    </div>
  );
}
