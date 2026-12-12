import { AlertCircle, RotateCw } from 'lucide-react';

interface ErrorRetryProps {
  message: string;
  onRetry: () => void;
  isRetrying?: boolean;
  onSecondaryAction?: { label: string; onClick: () => void };
}

export function ErrorRetry({
  message,
  onRetry,
  isRetrying = false,
  onSecondaryAction,
}: ErrorRetryProps) {
  const safeMessage =
    !message || message.trim().startsWith('{')
      ? 'Gemini is very busy right now. Your answers are saved, so tap Try again in a moment.'
      : message;

  return (
    <div
      role="alert"
      className="mx-auto my-6 max-w-xl rounded-2xl border border-[#E6C7C2] bg-[#FDF7F6] p-5 sm:p-6"
    >
      <div className="flex items-start gap-3.5">
        <AlertCircle
          className="mt-0.5 h-5 w-5 shrink-0 text-[#B43C2E]"
          aria-hidden="true"
        />
        <div className="flex-1">
          <h3 className="text-sm font-semibold text-[#6F2219]">
            We hit a temporary pause
          </h3>
          <p className="mt-1 text-sm leading-relaxed text-[#5D2A24]">
            {safeMessage}
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <button
              type="button"
              disabled={isRetrying}
              onClick={onRetry}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#0F766E] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#0D5D57] disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E]"
            >
              <RotateCw
                className={`h-4 w-4 ${isRetrying ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>{isRetrying ? 'Retrying...' : 'Try again'}</span>
            </button>
            {onSecondaryAction && (
              <button
                type="button"
                onClick={onSecondaryAction.onClick}
                className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-[#DCE2DF] bg-white px-4 py-2 text-sm font-medium text-[#17211F] transition-colors hover:bg-[#EDF2F0]"
              >
                {onSecondaryAction.label}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
