import {
  CalendarCheck2,
  Compass,
  Home,
  MessageCircleQuestion,
} from 'lucide-react';
import type { AppStage } from '../types/career';

interface BottomNavProps {
  stage: AppStage;
  onNavigate: (stage: AppStage) => void;
}

export function isPlanStage(stage: AppStage): boolean {
  return stage === 'plan' || stage === 'roadmap' || stage === 'agent';
}

export function isHomeOrQuizStage(stage: AppStage): boolean {
  return stage === 'home' || stage === 'welcome' || stage === 'suggest';
}

export function BottomNav({ stage, onNavigate }: BottomNavProps) {
  if (stage === 'discover') {
    return null;
  }

  const tabs: Array<{
    id: AppStage;
    label: string;
    active: boolean;
    Icon: typeof Home;
  }> = [
    {
      id: 'home',
      label: 'Home',
      active: isHomeOrQuizStage(stage),
      Icon: Home,
    },
    {
      id: 'explore',
      label: 'Explore',
      active: stage === 'explore',
      Icon: Compass,
    },
    {
      id: 'plan',
      label: 'Plan',
      active: isPlanStage(stage),
      Icon: CalendarCheck2,
    },
    {
      id: 'ask',
      label: 'Ask',
      active: stage === 'ask',
      Icon: MessageCircleQuestion,
    },
  ];

  return (
    <nav
      aria-label="Mobile navigation"
      className="fixed bottom-0 left-0 right-0 z-30 border-t border-[#DCE2DF] bg-white/95 backdrop-blur-md md:hidden"
    >
      <div className="grid h-14 grid-cols-4 items-center px-2">
        {tabs.map(({ id, label, active, Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => onNavigate(id)}
            aria-current={active ? 'page' : undefined}
            className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-xl transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E] ${
              active
                ? 'text-[#0F766E]'
                : 'text-[#566661] active:bg-[#EDF2F0] hover:text-[#17211F]'
            }`}
          >
            <Icon
              className="h-[20px] w-[20px]"
              strokeWidth={active ? 2.25 : 1.75}
              aria-hidden="true"
            />
            <span className="text-[11px] font-medium tracking-tight">
              {label}
            </span>
          </button>
        ))}
      </div>
    </nav>
  );
}
