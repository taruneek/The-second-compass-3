import { Compass } from 'lucide-react';

interface OpportunitiesPanelProps {
  careerTitle: string;
}

export function OpportunitiesPanel({ careerTitle }: OpportunitiesPanelProps) {
  return (
    <section
      aria-label="Hackathons and internships coming soon"
      className="mx-auto max-w-4xl px-4 pb-24 pt-2 sm:px-6 sm:pb-16"
    >
      <div className="card-elevated rounded-3xl border border-[#DCE2DF] bg-white p-6 sm:p-8">
        <div className="flex items-center gap-2 text-xs font-semibold tracking-wide text-[#0F766E]">
          <Compass className="h-4 w-4" aria-hidden="true" />
          <span>Hackathons &amp; Internships · Coming soon</span>
        </div>
        <h2 className="mt-2 font-display text-xl font-semibold text-[#17211F] sm:text-2xl">
          Verified event &amp; internship listings are not live yet
        </h2>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#4A5954]">
          We turned off live hackathon and internship cards for{' '}
          <strong className="font-semibold text-[#17211F]">
            {careerTitle}
          </strong>{' '}
          so you never see made-up deadlines, unverified eligibility notes, or
          guessed links. Real listings need a direct event/internship data feed
          with verified dates and URLs.
        </p>
      </div>
    </section>
  );
}
