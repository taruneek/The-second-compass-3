import {
  ArrowRight,
  Briefcase,
  ExternalLink,
  FolderGit2,
  Sparkles,
} from 'lucide-react';
import type { RoadmapWeek } from '../types/career';
import { HelpfulFeedback } from './HelpfulFeedback';

interface RoadmapWeekContentProps {
  activeWeek: RoadmapWeek;
  isSelectedWeekLoading: boolean;
  isTechnicalPath?: boolean;
  onOpenAgent: () => void;
}

export function RoadmapWeekContent({
  activeWeek,
  isSelectedWeekLoading,
  isTechnicalPath = true,
  onOpenAgent,
}: RoadmapWeekContentProps) {
  return (
    <div
      key={`${activeWeek.weekNumber}-${activeWeek.isStarter ? 'starter' : 'live'}`}
      className="animate-fade-slide grid grid-cols-1 gap-6 lg:grid-cols-12"
    >
      <div className="rounded-3xl border border-[#DCE2DF] bg-white p-6 sm:p-8 lg:col-span-7">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="font-mono-code text-xs font-medium text-[#0F766E] tabular-nums">
            Week {activeWeek.weekNumber} theme
          </p>
          {activeWeek.isStarter && (
            <span className="text-xs font-medium text-[#7C4A15]">
              {isSelectedWeekLoading
                ? 'Starter plan (personalising...)'
                : 'Starter plan'}
            </span>
          )}
        </div>
        <h2 className="mt-1 font-display text-xl font-semibold text-[#17211F] sm:text-2xl">
          {activeWeek.theme}
        </h2>

        {activeWeek.adaptationNote && (
          <div className="mt-4 rounded-2xl border border-[#C6DEDB] bg-[#F2F8F7] p-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#0F766E]">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Adapted by your AI Career Agent</span>
            </div>
            <p className="mt-1 text-sm leading-relaxed text-[#264642]">
              {activeWeek.adaptationNote}
            </p>
          </div>
        )}

        <div className="mt-6">
          <h3 className="text-xs font-semibold tracking-wide text-[#4A5954]">
            3 skills to learn this week
          </h3>
          <ol className="mt-3 divide-y divide-[#EDF1EF]">
            {activeWeek.skills.map((skill, idx) => (
              <li
                key={`${skill.name}-${idx}`}
                className="py-4 first:pt-2 last:pb-0"
              >
                <div className="flex items-start gap-3">
                  <span className="font-mono-code mt-0.5 text-xs font-semibold text-[#0F766E] tabular-nums">
                    0{idx + 1}
                  </span>
                  <div className="flex-1">
                    <h4 className="text-sm font-semibold text-[#17211F] sm:text-base">
                      {skill.name}
                    </h4>
                    <p className="mt-1 text-sm leading-relaxed text-[#4A5954]">
                      {skill.summary}
                    </p>
                    <a
                      href={skill.resourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-2 inline-flex min-h-[36px] items-center gap-1.5 text-xs font-medium text-[#0F766E] underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E]"
                    >
                      <span>Free resource: {skill.resourceName}</span>
                      <ExternalLink
                        className="h-3.5 w-3.5"
                        aria-hidden="true"
                      />
                    </a>
                  </div>
                </div>
              </li>
            ))}
          </ol>
        </div>

        <div className="mt-6">
          <HelpfulFeedback
            targetType="roadmap_week"
            targetId={`week-${activeWeek.weekNumber}`}
            label={`Is Week ${activeWeek.weekNumber} helpful?`}
          />
        </div>
      </div>

      <div className="flex flex-col justify-between gap-5 lg:col-span-5">
        <div className="rounded-3xl border border-[#DCE2DF] bg-white p-6 sm:p-7">
          <p className="text-xs font-semibold tracking-wide text-[#0F766E]">
            Week {activeWeek.weekNumber} mini-project
          </p>
          <h3 className="mt-1.5 font-display text-xl font-semibold text-[#17211F]">
            {activeWeek.project.title}
          </h3>
          <p className="mt-2.5 text-sm leading-relaxed text-[#394844]">
            {activeWeek.project.description}
          </p>

          {isTechnicalPath && activeWeek.project.githubTip ? (
            <div className="mt-6 rounded-2xl border border-[#DCE2DF] bg-[#F4F6F5] p-4 sm:p-5">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#17211F]">
                <FolderGit2
                  className="h-4 w-4 text-[#0F766E]"
                  aria-hidden="true"
                />
                <span>Put this on GitHub</span>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-[#394844]">
                {activeWeek.project.githubTip}
              </p>
            </div>
          ) : activeWeek.project.showcaseTip ? (
            <div className="mt-6 rounded-2xl border border-[#DCE2DF] bg-[#F4F6F5] p-4 sm:p-5">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#17211F]">
                <Briefcase
                  className="h-4 w-4 text-[#0F766E]"
                  aria-hidden="true"
                />
                <span>How to showcase this</span>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-[#394844]">
                {activeWeek.project.showcaseTip}
              </p>
            </div>
          ) : null}
        </div>

        <div className="rounded-3xl border border-[#DCE2DF] bg-[#EDF2F0]/80 p-5 sm:p-6">
          <h3 className="text-sm font-semibold text-[#17211F]">
            Ready to turn this into your weekly checklist?
          </h3>
          <p className="mt-1 text-sm leading-relaxed text-[#4A5954]">
            Your AI Career Agent tracks what you finish, adapts next week if
            life gets busy, and answers questions based on your profile.
          </p>
          <button
            type="button"
            onClick={onOpenAgent}
            className="mt-4 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-[#17211F] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#273633] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#17211F]"
          >
            <span>Go to AI Career Agent</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
