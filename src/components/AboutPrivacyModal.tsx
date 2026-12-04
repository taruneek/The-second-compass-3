import { ShieldCheck, X } from 'lucide-react';
import { useRef } from 'react';
import { useDialogFocusTrap } from '../utils/focusTrap';

interface AboutPrivacyModalProps {
  open: boolean;
  onClose: () => void;
}

export function AboutPrivacyModal({ open, onClose }: AboutPrivacyModalProps) {
  const dialogRef = useRef<HTMLDivElement | null>(null);
  useDialogFocusTrap(open, dialogRef, onClose);

  if (!open) {
    return null;
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="about-privacy-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#101816]/45 p-4 backdrop-blur-xs sm:items-center"
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-[#DCE2DF] bg-white p-6 shadow-xl sm:p-7"
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#EDF1EF] pb-4">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#EDF7F6] text-[#0F766E]">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <p className="text-xs font-semibold text-[#0F766E]">
                Second Compass
              </p>
              <h2
                id="about-privacy-title"
                className="font-display text-xl font-semibold text-[#17211F]"
              >
                About &amp; Privacy
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close About & Privacy dialog"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#DCE2DF] bg-[#FAFBFB] text-[#4A5954] transition-colors hover:bg-[#EDF2F0] hover:text-[#17211F] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-4 space-y-4 text-sm leading-relaxed text-[#4A5954]">
          <section className="rounded-2xl border border-[#DCE2DF] bg-[#F4F8F7] p-4">
            <h3 className="text-xs font-semibold tracking-wide text-[#0F766E]">
              1. What stays on your device
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-[#1F3532] sm:text-sm">
              Your 8-question check-in answers, 4-week study plan, task
              checkboxes, tried 15-minute exercises, Doubt Decoder notes, and
              saved hackathons or internships stay in your browser&apos;s{' '}
              <code className="font-mono-code rounded bg-white px-1 py-0.5 text-xs">
                localStorage
              </code>
              . There are no accounts, no passwords, and no ad trackers. Use{' '}
              <strong className="font-semibold text-[#17211F]">
                Save / Restore Backup (.json)
              </strong>{' '}
              anytime to move your progress between devices.
            </p>
          </section>

          <section className="rounded-2xl border border-[#DCE2DF] bg-[#FAFBFB] p-4">
            <h3 className="text-xs font-semibold tracking-wide text-[#17211F]">
              2. What goes to AI &amp; Web Search endpoints
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-[#4A5954] sm:text-sm">
              When you ask for personalized career matches, 4-week plans, career
              agent chat, Doubt Decoder answers, or live Hackathon &amp;
              Internship searches, only the relevant profile snippets, question
              answers, or message text are sent to our server endpoints to
              personalize your response (and run Google Search grounding for
              live opportunities). Avoid entering sensitive personal details
              like government IDs, phone numbers, or passwords.
            </p>
          </section>

          <section className="rounded-2xl border border-[#E7E3DC] bg-[#F8F6F2] p-4">
            <h3 className="text-xs font-semibold tracking-wide text-[#7C4A15]">
              3. Estimates &amp; deadline verification
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-[#4F4336] sm:text-sm">
              Entry salary figures, weekly hours, readiness badges, and
              hackathon or internship windows are helpful estimates generated to
              guide exploration—always double-check official organizer portals
              and academic advisors before making major decisions or applying.
            </p>
          </section>
        </div>

        <div className="mt-6 flex justify-end border-t border-[#EDF1EF] pt-4">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[#0F766E] px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#0D5D57] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E]"
          >
            Got it
          </button>
        </div>
      </div>
    </div>
  );
}
