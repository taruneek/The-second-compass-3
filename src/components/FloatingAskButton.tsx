import { MessageCircle } from 'lucide-react';

interface FloatingAskButtonProps {
  onClick: () => void;
}

export function FloatingAskButton({ onClick }: FloatingAskButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="Ask AI career agent"
      className="fixed bottom-16 right-4 z-40 inline-flex min-h-[48px] items-center gap-2 rounded-full border border-[#0D5D57] bg-[#0F766E] px-4 py-2.5 text-sm font-semibold text-white shadow-lg transition-colors hover:bg-[#0D5D57] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E] md:bottom-6 md:right-6"
    >
      <MessageCircle className="h-4 w-4" aria-hidden="true" />
      <span>Ask</span>
    </button>
  );
}
