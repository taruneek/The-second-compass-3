import { ArrowLeft, Compass } from 'lucide-react';

interface NotFoundViewProps {
  onGoHome: () => void;
}

export function NotFoundView({ onGoHome }: NotFoundViewProps) {
  return (
    <section className="mx-auto max-w-xl px-4 py-16 sm:px-6 sm:py-24">
      <div className="rounded-3xl border border-[#DCE2DF] bg-white p-7 text-center sm:p-10">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-[#DCE2DF] bg-[#F4F8F7] text-[#0F766E]">
          <Compass className="h-6 w-6" aria-hidden="true" />
        </div>
        <p className="mt-4 font-mono-code text-xs font-semibold text-[#0F766E]">
          404 · Page not found
        </p>
        <h1 className="mt-1.5 font-display text-2xl font-semibold text-[#17211F] sm:text-3xl">
          This route isn&apos;t on the map
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-[#4A5954]">
          The link you opened doesn&apos;t match a Second Compass screen. Your
          saved progress in this browser is untouched.
        </p>
        <div className="mt-6 flex justify-center">
          <button
            type="button"
            onClick={onGoHome}
            className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-2xl bg-[#0F766E] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#0D5D57] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back to Second Compass</span>
          </button>
        </div>
      </div>
    </section>
  );
}
