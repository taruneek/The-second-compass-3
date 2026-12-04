import { useRef } from 'react';
import type { AppStage } from '../types/career';
import { isHomeOrQuizStage, isPlanStage } from './BottomNav';
import { CompassMotif } from './CompassMotif';

interface HeaderProps {
  stage: AppStage;
  honestMode: boolean;
  hasProgress: boolean;
  onNavigate: (stage: AppStage) => void;
  onTryDemo: () => void;
  onRequestStartOver: () => void;
  onOpenDebugPanel: () => void;
}

export function Header({
  stage,
  honestMode,
  hasProgress,
  onNavigate,
  onTryDemo,
  onRequestStartOver,
  onOpenDebugPanel,
}: HeaderProps) {
  const tapCountRef = useRef(0);
  const tapTimerRef = useRef<number | null>(null);

  const handleLogoClick = () => {
    if (import.meta.env && import.meta.env.DEV) {
      tapCountRef.current += 1;
      if (tapTimerRef.current !== null) {
        window.clearTimeout(tapTimerRef.current);
      }
      if (tapCountRef.current >= 5) {
        tapCountRef.current = 0;
        tapTimerRef.current = null;
        onOpenDebugPanel();
        return;
      }
      tapTimerRef.current = window.setTimeout(() => {
        tapCountRef.current = 0;
        tapTimerRef.current = null;
      }, 2500);
    }

    onNavigate(hasProgress ? 'home' : 'welcome');
  };

  const navItems: Array<{ id: AppStage; label: string; active: boolean }> = [
    { id: 'home', label: 'Home', active: isHomeOrQuizStage(stage) },
    { id: 'explore', label: 'Explore', active: stage === 'explore' },
    { id: 'plan', label: 'Plan', active: isPlanStage(stage) },
    { id: 'ask', label: 'Ask', active: stage === 'ask' },
  ];

  const bearingByStage: Record<AppStage, number> = {
    welcome: 24,
    home: 0,
    discover: 90,
    suggest: 150,
    explore: 210,
    plan: 270,
    roadmap: 270,
    agent: 315,
    ask: 45,
  };

  return (
    <header className="sticky top-0 z-30 h-12 border-b border-[#DCE2DF] bg-[#F4F6F5]/90 backdrop-blur-md sm:h-14">
      <div className="mx-auto flex h-full max-w-6xl items-center justify-between gap-4 px-4 sm:gap-8 sm:px-6">
        {/* Zone 1: Brand wordmark + small compass motif */}
        <button
          type="button"
          onClick={handleLogoClick}
          className="flex shrink-0 items-center gap-2.5 text-left whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E]"
        >
          <CompassMotif
            size={24}
            bearingDeg={bearingByStage[stage]}
            honestTone={honestMode && isPlanStage(stage)}
            className="text-[#17211F]"
          />
          <span className="font-display text-base font-semibold tracking-tight text-[#17211F] sm:text-lg">
            Second Compass
          </span>
        </button>

        {/* Zone 2: Clean single-line 4-tab navigation links */}
        <nav
          aria-label="Main navigation"
          className="hidden items-center gap-7 md:flex"
        >
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              aria-current={item.active ? 'page' : undefined}
              className={`relative py-1 text-sm font-medium whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E] ${
                item.active
                  ? 'text-[#0F766E]'
                  : 'text-[#566661] hover:text-[#17211F]'
              }`}
            >
              {item.label}
              {item.active && (
                <span
                  aria-hidden="true"
                  className="absolute inset-x-0 -bottom-[15px] h-[2px] bg-[#0F766E]"
                />
              )}
            </button>
          ))}
        </nav>

        {/* Zone 3: Single primary contextual action */}
        <div className="flex shrink-0 items-center">
          {hasProgress || stage !== 'welcome' ? (
            <button
              type="button"
              onClick={onRequestStartOver}
              className="inline-flex min-h-[36px] items-center justify-center rounded-xl border border-[#DCE2DF] bg-white px-3.5 py-1.5 text-xs font-medium text-[#17211F] whitespace-nowrap shrink-0 transition-colors hover:bg-[#EDF2F0] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E] sm:min-h-[40px] sm:px-4 sm:text-sm"
            >
              Start over
            </button>
          ) : (
            <button
              type="button"
              onClick={onTryDemo}
              className="inline-flex min-h-[36px] items-center justify-center rounded-xl border border-[#DCE2DF] bg-white px-3.5 py-1.5 text-xs font-medium text-[#0F766E] whitespace-nowrap shrink-0 transition-colors hover:bg-[#EDF2F0] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E] sm:min-h-[40px] sm:px-4 sm:text-sm"
            >
              Try demo student
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
