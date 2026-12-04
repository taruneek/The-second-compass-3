import { X } from 'lucide-react';
import { useRef } from 'react';
import type { ChatMessage } from '../types/career';
import { useDialogFocusTrap } from '../utils/focusTrap';
import { AgentChatPanel } from './AgentChatPanel';

interface SmartAgentDrawerProps {
  open: boolean;
  chosenPathTitle: string | null;
  suggestedPrompts: string[];
  honestMode: boolean;
  chatMessages: ChatMessage[];
  isChatLoading: boolean;
  chatError: string | null;
  onToggleHonestMode: () => void;
  onSendChat: (text: string) => void;
  onRetryChat: () => void;
  onClose: () => void;
}

export function SmartAgentDrawer({
  open,
  chosenPathTitle,
  suggestedPrompts,
  honestMode,
  chatMessages,
  isChatLoading,
  chatError,
  onToggleHonestMode,
  onSendChat,
  onRetryChat,
  onClose,
}: SmartAgentDrawerProps) {
  const dialogRef = useRef<HTMLDivElement | null>(null);
  useDialogFocusTrap(open, dialogRef, onClose);

  if (!open) {
    return null;
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Ask Second Compass"
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#101816]/55 p-0 backdrop-blur-xs sm:items-center sm:p-4"
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="w-full max-w-xl rounded-t-3xl border border-[#DCE2DF] bg-[#F4F6F5] p-3 shadow-2xl sm:rounded-3xl sm:p-4"
      >
        <div className="mb-2 flex items-center justify-between px-2">
          <span className="text-xs font-semibold text-[#0F766E]">
            Second Compass · Quick Ask
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Ask panel"
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-[#DCE2DF] bg-white text-[#4A5954] transition-colors hover:bg-[#EDF2F0] hover:text-[#17211F] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <AgentChatPanel
          chosenPathTitle={chosenPathTitle}
          suggestedPrompts={suggestedPrompts}
          inputId="floating-agent-chat-input"
          honestMode={honestMode}
          chatMessages={chatMessages}
          isChatLoading={isChatLoading}
          chatError={chatError}
          onToggleHonestMode={onToggleHonestMode}
          onSendChat={onSendChat}
          onRetryChat={onRetryChat}
        />

        {chatMessages.length > 0 && (
          <div className="mt-2.5 flex flex-wrap gap-1.5 px-1">
            {suggestedPrompts.slice(0, 3).map((promptText) => (
              <button
                key={promptText}
                type="button"
                disabled={isChatLoading}
                onClick={() => onSendChat(promptText)}
                className="min-h-[36px] rounded-xl border border-[#DCE2DF] bg-white px-3 py-1.5 text-left text-xs font-medium text-[#17211F] transition-colors hover:border-[#0F766E] hover:bg-[#F2F8F7] disabled:opacity-60"
              >
                {promptText}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
