import { useState } from 'react';
import type { ChatMessage, DoubtEntry } from '../types/career';
import { AgentChatPanel } from './AgentChatPanel';
import { DoubtDecoder } from './DoubtDecoder';

interface AskHubViewProps {
  chosenPathTitle: string | null;
  suggestedPrompts: string[];
  honestMode: boolean;
  chatMessages: ChatMessage[];
  isChatLoading: boolean;
  chatError: string | null;
  doubts: DoubtEntry[];
  doubtLoading: boolean;
  doubtError: string | null;
  onToggleHonestMode: () => void;
  onSendChat: (text: string) => void;
  onRetryChat: () => void;
  onSubmitDoubt: (params: {
    selectedCards: string[];
    messyText: string;
    followUpQuestion?: string;
  }) => void;
  onRetryDoubt: () => void;
}

export function AskHubView({
  chosenPathTitle,
  suggestedPrompts,
  honestMode,
  chatMessages,
  isChatLoading,
  chatError,
  doubts,
  doubtLoading,
  doubtError,
  onToggleHonestMode,
  onSendChat,
  onRetryChat,
  onSubmitDoubt,
  onRetryDoubt,
}: AskHubViewProps) {
  const [mode, setMode] = useState<'chat' | 'doubts'>('chat');

  return (
    <section className="mx-auto max-w-4xl px-4 pb-24 pt-6 sm:px-6 sm:pb-16 sm:pt-10">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium text-[#0F766E]">Ask anytime</p>
          <h1 className="mt-1 font-display text-2xl font-semibold text-[#17211F] text-balance sm:text-4xl">
            Get quick answers or sort out messy doubts
          </h1>
        </div>

        <div
          role="group"
          aria-label="Ask mode"
          className="inline-flex w-fit rounded-2xl border border-[#DCE2DF] bg-[#EDF2F0] p-1"
        >
          <button
            type="button"
            aria-pressed={mode === 'chat'}
            onClick={() => setMode('chat')}
            className={`min-h-[40px] rounded-xl px-4 py-1.5 text-xs font-semibold transition-colors sm:text-sm ${
              mode === 'chat'
                ? 'bg-white text-[#17211F] shadow-xs'
                : 'text-[#4A5954] hover:text-[#17211F]'
            }`}
          >
            Quick chat
          </button>
          <button
            type="button"
            aria-pressed={mode === 'doubts'}
            onClick={() => setMode('doubts')}
            className={`min-h-[40px] rounded-xl px-4 py-1.5 text-xs font-semibold transition-colors sm:text-sm ${
              mode === 'doubts'
                ? 'bg-white text-[#17211F] shadow-xs'
                : 'text-[#4A5954] hover:text-[#17211F]'
            }`}
          >
            Decode a feeling
          </button>
        </div>
      </div>

      {mode === 'chat' ? (
        <AgentChatPanel
          chosenPathTitle={chosenPathTitle}
          suggestedPrompts={suggestedPrompts}
          inputId="ask-tab-chat-input"
          honestMode={honestMode}
          chatMessages={chatMessages}
          isChatLoading={isChatLoading}
          chatError={chatError}
          onToggleHonestMode={onToggleHonestMode}
          onSendChat={onSendChat}
          onRetryChat={onRetryChat}
        />
      ) : (
        <DoubtDecoder
          doubts={doubts}
          isLoading={doubtLoading}
          error={doubtError}
          onSubmitDoubt={onSubmitDoubt}
          onRetry={onRetryDoubt}
        />
      )}
    </section>
  );
}
