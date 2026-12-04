import { Check, Plus } from 'lucide-react';
import { useState } from 'react';
import type { DiscoverAnswers, SkillStatus } from '../types/career';
import { buildSkillGapList } from '../utils/skillGap';

interface SkillGapChecklistProps {
  careerTitle: string;
  skills: string[];
  answers: DiscoverAnswers;
  statusOverrides: Record<string, SkillStatus>;
  activeWeekNumber: number;
  onToggleSkillStatus: (skill: string, nextStatus: SkillStatus) => void;
  onAddSkillToWeek: (skill: string) => boolean;
}

export function SkillGapChecklist({
  careerTitle,
  skills,
  answers,
  statusOverrides,
  activeWeekNumber,
  onToggleSkillStatus,
  onAddSkillToWeek,
}: SkillGapChecklistProps) {
  const [recentlyAdded, setRecentlyAdded] = useState<string | null>(null);
  const items = buildSkillGapList({
    skills,
    answers,
    overrides: statusOverrides,
  });

  if (items.length === 0) {
    return null;
  }

  const haveCount = items.filter((item) => item.status === 'have').length;

  const handleAddClick = (skill: string) => {
    onAddSkillToWeek(skill);
    setRecentlyAdded(skill);
    window.setTimeout(() => {
      setRecentlyAdded((cur) => (cur === skill ? null : cur));
    }, 2000);
  };

  return (
    <section
      aria-label={`Skills for ${careerTitle}`}
      className="mb-6 rounded-3xl border border-[#DCE2DF] bg-white p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2 className="font-display text-lg font-semibold text-[#17211F]">
            Skills for {careerTitle}
          </h2>
          <p className="mt-0.5 text-xs text-[#4A5954]">
            Tap a skill you still need to learn to add a 30-min practice task to
            Week {activeWeekNumber}.
          </p>
        </div>
        <span className="font-mono-code text-xs font-semibold text-[#0F766E] tabular-nums">
          {haveCount}/{items.length} ready
        </span>
      </div>

      <ul className="mt-4 divide-y divide-[#EDF1EF]">
        {items.map((item) => {
          const isHave = item.status === 'have';
          const justAdded = recentlyAdded === item.skill;
          return (
            <li
              key={item.skill}
              className="flex flex-wrap items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
            >
              <button
                type="button"
                aria-pressed={isHave}
                onClick={() =>
                  onToggleSkillStatus(item.skill, isHave ? 'learn' : 'have')
                }
                className="flex min-h-[44px] flex-1 items-center gap-3 rounded-xl px-2 py-1 text-left transition-colors hover:bg-[#F7F9F8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E]"
              >
                <span
                  aria-hidden="true"
                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors ${
                    isHave
                      ? 'border-[#0F766E] bg-[#0F766E] text-white'
                      : 'border-[#BFC9C5] bg-white'
                  }`}
                >
                  {isHave && (
                    <Check className="h-3.5 w-3.5" strokeWidth={2.5} />
                  )}
                </span>
                <span className="text-sm font-medium text-[#17211F]">
                  {item.skill}
                </span>
              </button>

              <div className="flex shrink-0 items-center gap-2">
                {isHave ? (
                  <span className="text-xs font-semibold text-[#0F766E]">
                    I have this
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleAddClick(item.skill)}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#DCE2DF] bg-[#FAFBFB] px-3 py-1.5 text-xs font-semibold text-[#17211F] transition-colors hover:border-[#0F766E] hover:bg-[#F2F8F7] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E]"
                  >
                    <Plus
                      className="h-3.5 w-3.5 text-[#0F766E]"
                      aria-hidden="true"
                    />
                    <span>
                      {justAdded
                        ? `Added to Week ${activeWeekNumber}`
                        : `Still to learn · Add to Week ${activeWeekNumber}`}
                    </span>
                  </button>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
