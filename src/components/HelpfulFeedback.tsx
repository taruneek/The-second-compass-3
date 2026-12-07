import { Check, ThumbsDown, ThumbsUp } from 'lucide-react';
import { type FormEvent, useId, useState } from 'react';
import { submitHelpfulFeedback } from '../services/api';

export type FeedbackTargetType = 'path' | 'roadmap_week' | 'doubt' | 'app';

interface HelpfulFeedbackProps {
  targetType: FeedbackTargetType;
  targetId: string;
  label?: string;
  compact?: boolean;
}

function HelpfulFeedbackInner({
  targetType,
  targetId,
  label = 'Is this helpful?',
  compact = false,
}: HelpfulFeedbackProps) {
  const [rating, setRating] = useState<'up' | 'down' | null>(null);
  const [comment, setComment] = useState('');
  const [noteSubmitted, setNoteSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const inputId = useId();

  const handleVote = async (nextRating: 'up' | 'down') => {
    setRating(nextRating);
    setNoteSubmitted(false);
    setSubmitError(null);
    try {
      await submitHelpfulFeedback({
        targetType,
        targetId,
        rating: nextRating,
      });
    } catch {
      // Non-blocking: allow optional note submission or retry quietly
    }
  };

  const handleSubmitNote = async (e: FormEvent) => {
    e.preventDefault();
    if (!rating || submitting) {
      return;
    }
    setSubmitting(true);
    setSubmitError(null);
    try {
      await submitHelpfulFeedback({
        targetType,
        targetId,
        rating,
        comment: comment.trim(),
      });
      setNoteSubmitted(true);
    } catch {
      setSubmitError('Could not send right now—please try again later.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className={
        compact
          ? 'border-t border-[#EDF1EF] pt-3'
          : 'rounded-2xl border border-[#DCE2DF] bg-[#FAFBFB] px-4 py-3'
      }
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-medium text-[#4A5954]">{label}</span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => void handleVote('up')}
            aria-label="Helpful (thumbs up)"
            aria-pressed={rating === 'up'}
            className={`inline-flex min-h-[36px] min-w-[40px] items-center justify-center gap-1 rounded-xl border px-2.5 py-1 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E] ${
              rating === 'up'
                ? 'border-[#0F766E] bg-[#EDF7F6] text-[#0F766E]'
                : 'border-[#DCE2DF] bg-white text-[#4A5954] hover:border-[#0F766E] hover:text-[#17211F]'
            }`}
          >
            <ThumbsUp className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="sr-only">Yes</span>
          </button>
          <button
            type="button"
            onClick={() => void handleVote('down')}
            aria-label="Not helpful (thumbs down)"
            aria-pressed={rating === 'down'}
            className={`inline-flex min-h-[36px] min-w-[40px] items-center justify-center gap-1 rounded-xl border px-2.5 py-1 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E] ${
              rating === 'down'
                ? 'border-[#8C3B31] bg-[#FDF5F3] text-[#8C3B31]'
                : 'border-[#DCE2DF] bg-white text-[#4A5954] hover:border-[#8C3B31] hover:text-[#17211F]'
            }`}
          >
            <ThumbsDown className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="sr-only">No</span>
          </button>
        </div>
      </div>

      {rating && !noteSubmitted && (
        <form onSubmit={handleSubmitNote} className="mt-2.5 space-y-2">
          <label htmlFor={inputId} className="block text-xs text-[#4A5954]">
            Optional note (no personal info please):
          </label>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <input
              id={inputId}
              type="text"
              maxLength={300}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder={
                rating === 'up'
                  ? 'What helped most?'
                  : 'What felt generic or off?'
              }
              className="min-h-[38px] flex-1 rounded-xl border border-[#DCE2DF] bg-white px-3 py-1.5 text-xs text-[#17211F] placeholder:text-[#566661] focus:border-[#0F766E] focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E]"
            />
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex min-h-[38px] shrink-0 items-center justify-center rounded-xl bg-[#0F766E] px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#0D5D57] disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E]"
            >
              {submitting ? 'Sending...' : 'Send feedback'}
            </button>
          </div>
          {submitError && (
            <p role="alert" className="text-xs text-[#8C3B31]">
              {submitError}
            </p>
          )}
        </form>
      )}

      {noteSubmitted && (
        <p
          role="status"
          className="mt-2 flex items-center gap-1.5 text-xs font-medium text-[#0F766E]"
        >
          <Check className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Thank you — your feedback helps improve Second Compass.</span>
        </p>
      )}
    </div>
  );
}

export function HelpfulFeedback(props: HelpfulFeedbackProps) {
  return (
    <HelpfulFeedbackInner
      key={`${props.targetType}:${props.targetId}`}
      {...props}
    />
  );
}
