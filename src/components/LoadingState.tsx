import { useEffect, useState } from 'react';
import { CompassMotif } from './CompassMotif';

interface LoadingStateProps {
  title: string;
  subtitle: string;
  messages?: string[];
  intervalMs?: number;
  honestTone?: boolean;
}

const DEFAULT_MESSAGES = [
  'Reading your answers...',
  'Connecting patterns across your interests...',
  'Almost there...',
];

export function LoadingState({
  title,
  subtitle,
  messages = DEFAULT_MESSAGES,
  intervalMs = 3000,
  honestTone = false,
}: LoadingStateProps) {
  const [messageIndex, setMessageIndex] = useState(0);

  useEffect(() => {
    if (messages.length <= 1) {
      return;
    }

    const interval = window.setInterval(() => {
      setMessageIndex((prev) => prev + 1);
    }, intervalMs);

    return () => window.clearInterval(interval);
  }, [messages.length, intervalMs]);

  const rotatingMessage = messages[messageIndex % messages.length] ?? title;

  return (
    <div
      role="status"
      aria-live="polite"
      className="mx-auto my-8 max-w-lg rounded-3xl border border-[#DCE2DF] bg-white p-8 text-center"
    >
      <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-[#EDF2F0] text-[#17211F]">
        <CompassMotif size={44} searching honestTone={honestTone} />
      </div>
      <h2 className="font-display text-xl font-semibold text-[#17211F] text-balance">
        {rotatingMessage}
      </h2>
      <p className="mt-2 text-sm leading-relaxed text-[#4A5954]">{subtitle}</p>
    </div>
  );
}
