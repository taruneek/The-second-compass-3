import { ArrowRight, Play } from 'lucide-react';
import { useState } from 'react';
import { CompassMotif } from './CompassMotif';

interface WelcomeScreenProps {
  onStartDiscover: () => void;
  onTryDemo: () => void;
  onOpenAsk: () => void;
}

export function WelcomeScreen({
  onStartDiscover,
  onTryDemo,
  onOpenAsk,
}: WelcomeScreenProps) {
  const [hoveredStep, setHoveredStep] = useState<number | null>(null);

  const steps = [
    {
      num: '01',
      bearing: 38,
      title: 'Discover in 8 quick questions',
      desc: 'Share your stream or branch, what pulls your curiosity, what drains you, and realistic weekly hours.',
    },
    {
      num: '02',
      bearing: 118,
      title: 'See 3 paths built around you',
      desc: 'Directions across engineering, business, design, media, law, science, health, or bridge fields—with honest trade-offs.',
    },
    {
      num: '03',
      bearing: 212,
      title: 'Get a 4-week starter roadmap',
      desc: 'Three skills with free resources, one small project per week, and a field-matched portfolio or GitHub tip.',
    },
    {
      num: '04',
      bearing: 308,
      title: 'AI Career Agent + Doubt Decoder',
      desc: 'Tick off weekly tasks, adapt next week based on what you did, or untangle messy doubts anytime.',
    },
  ];

  const activeBearing =
    hoveredStep !== null ? (steps[hoveredStep]?.bearing ?? 38) : 38;

  return (
    <section className="mx-auto max-w-6xl px-4 pb-24 pt-8 sm:px-6 sm:py-14">
      <div className="grid items-stretch gap-8 lg:grid-cols-12 lg:gap-10">
        {/* Left editorial hero column */}
        <div className="animate-fade-slide card-elevated flex flex-col justify-between rounded-3xl border border-[#DCE2DF] bg-white p-6 sm:p-10 lg:col-span-7">
          <div>
            <div className="mb-6 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3.5 text-sm text-[#4A5954]">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-[#DCE2DF] bg-[#F4F8F7]">
                  <CompassMotif
                    size={38}
                    bearingDeg={activeBearing}
                    className="text-[#17211F]"
                  />
                </div>
                <div>
                  <span className="block font-semibold text-[#17211F]">
                    Second Compass
                  </span>
                  <span className="block text-xs text-[#566661]">
                    Built for first-year engineering &amp; college students
                    across every stream
                  </span>
                </div>
              </div>
              <span className="font-mono-code hidden text-xs font-medium text-[#0F766E] tabular-nums sm:inline">
                Bearing {activeBearing}°
              </span>
            </div>

            <h1 className="font-display text-3xl font-semibold leading-[1.15] tracking-tight text-[#17211F] text-balance sm:text-5xl">
              Not sure where your degree is taking you yet?
            </h1>

            <p className="mt-4 max-w-xl text-base leading-relaxed text-[#4E5E59] sm:text-lg">
              Starting college is noisy—everyone tells you to chase hype or copy
              someone else’s checklist. Whether you are in engineering, commerce
              and business, science, arts and humanities, design, fashion and
              media, law, or health, Second Compass listens to how you think and
              maps realistic paths you can test this month.
            </p>
          </div>

          <div className="mt-8 space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <button
                type="button"
                onClick={onStartDiscover}
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-2xl bg-[#0F766E] px-6 py-3 text-sm font-semibold text-white transition-all hover:bg-[#0D5D57] active:scale-[0.985] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E]"
              >
                <span>Begin 8-question check-in</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={onTryDemo}
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-2xl border border-[#DCE2DF] bg-[#F4F6F5] px-5 py-3 text-sm font-medium text-[#17211F] transition-all hover:border-[#B6C2BD] hover:bg-[#E8ECEA] active:scale-[0.985] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E]"
              >
                <Play
                  className="h-3.5 w-3.5 text-[#0F766E]"
                  aria-hidden="true"
                />
                <span>Try demo student</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs text-[#566661]">
              <span>
                Takes about 3 minutes · Answers stay on your device, never sold
              </span>
              <button
                type="button"
                onClick={onOpenAsk}
                className="font-medium text-[#0F766E] underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E]"
              >
                Just want to talk it out? Open Doubt Decoder
              </button>
            </div>
          </div>
        </div>

        {/* Right 4-step journey card + sample career preview */}
        <div className="animate-fade-slide card-elevated flex flex-col justify-between rounded-3xl border border-[#DCE2DF] bg-[#EDF2F0]/80 p-6 sm:p-8 lg:col-span-5">
          <div>
            <p className="text-xs font-semibold tracking-wide text-[#0F766E]">
              How your companion works
            </p>
            <ol className="mt-4 divide-y divide-[#DCE2DF]">
              {steps.map((step, index) => {
                const handleStepClick =
                  index === 0
                    ? onStartDiscover
                    : index === 3
                      ? onOpenAsk
                      : onTryDemo;
                return (
                  <li key={step.num} className="py-1.5 first:pt-0 last:pb-0">
                    <button
                      type="button"
                      onClick={handleStepClick}
                      onMouseEnter={() => setHoveredStep(index)}
                      onMouseLeave={() => setHoveredStep(null)}
                      onFocus={() => setHoveredStep(index)}
                      onBlur={() => setHoveredStep(null)}
                      className="flex w-full items-baseline gap-3 rounded-2xl px-2.5 py-2.5 text-left transition-colors hover:bg-white/75 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E]"
                    >
                      <span className="font-mono-code text-xs font-medium text-[#0F766E] tabular-nums">
                        {step.num}
                      </span>
                      <div>
                        <span className="block text-sm font-semibold text-[#17211F] sm:text-base">
                          {step.title}
                        </span>
                        <span className="mt-1 block text-sm leading-relaxed text-[#4A5954]">
                          {step.desc}
                        </span>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ol>
          </div>

          <div className="mt-5 border-t border-[#DCE2DF] pt-4">
            <div className="flex items-center justify-between gap-2 text-xs text-[#4A5954]">
              <span className="font-semibold text-[#0F766E]">
                Sample career preview
              </span>
              <span className="font-mono-code tabular-nums">
                4-week starter · 4 hrs/wk
              </span>
            </div>
            <p className="mt-1.5 font-display text-base font-semibold text-[#17211F]">
              Creative Technologist &amp; UI Engineer
            </p>
            <p className="mt-0.5 text-xs leading-relaxed text-[#4A5954]">
              Week 1 project: Build a 1-screen interactive layout and push a
              clean README screenshot to GitHub.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
