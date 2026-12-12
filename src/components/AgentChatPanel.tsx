import { Send } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { ChatMessage } from '../types/career';
import { CompassMotif } from './CompassMotif';

interface AgentChatPanelProps {
  chosenPathTitle: string | null;
  suggestedPrompts?: string[];
  inputId?: string;
  honestMode: boolean;
  chatMessages: ChatMessage[];
  isChatLoading: boolean;
  chatError: string | null;
  onToggleHonestMode: () => void;
  onSendChat: (text: string) => void;
  onRetryChat: () => void;
}

const MAX_CHAT_LENGTH = 600;

export function AgentChatPanel({
  chosenPathTitle,
  suggestedPrompts,
  inputId = 'agent-chat-input',
  honestMode,
  chatMessages,
  isChatLoading,
  chatError,
  onToggleHonestMode,
  onSendChat,
  onRetryChat,
}: AgentChatPanelProps) {
  const [input, setInput] = useState('');
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView?.({
      behavior: 'smooth',
      block: 'nearest',
    });
  }, [chatMessages.length, isChatLoading]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || isChatLoading) {
      return;
    }
    setInput('');
    onSendChat(trimmed);
  };

  const quickPrompts =
    suggestedPrompts && suggestedPrompts.length > 0
      ? suggestedPrompts.slice(0, 3)
      : honestMode
        ? [
            'Am I actually making enough progress or fooling myself?',
            'What is the hardest gap I am ignoring right now?',
            'How should I scope this week so I do not quit?',
          ]
        : [
            'How do I balance this week with college exams?',
            'How should I package this mini-project to show someone?',
            'I got stuck on a task—how should I break it down?',
          ];

  const hintPrefix = inputId === 'agent-chat-input' ? 'agent-chat' : inputId;

  return (
    <div
      className={`card-elevated flex flex-col rounded-3xl border bg-white transition-colors ${
        honestMode ? 'border-[#E9CFAF]' : 'border-[#DCE2DF]'
      }`}
    >
      <div
        className={`rounded-t-3xl border-b px-5 py-4 transition-colors sm:px-6 ${
          honestMode
            ? 'border-[#E9CFAF] bg-[#FFFBF4]'
            : 'border-[#EDF1EF] bg-white'
        }`}
      >
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-display text-lg font-semibold text-[#17211F]">
            Ask your career agent
          </h2>
          <button
            type="button"
            onClick={onToggleHonestMode}
            className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border px-3 py-1 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E] ${
              honestMode
                ? 'border-[#D97706] bg-[#FEF6EE] text-[#92400E]'
                : 'border-[#DCE2DF] bg-[#FAFBFB] text-[#4A5954] hover:text-[#17211F]'
            }`}
          >
            <span>{honestMode ? 'Honest mode: On' : 'Honest mode: Off'}</span>
          </button>
        </div>
        <p className="mt-0.5 text-xs text-[#4A5954]">
          Uses your quiz answers, plan progress, and tried tasks. Replies stay
          under 120 words.
        </p>
      </div>

      <div
        role="log"
        aria-live="polite"
        aria-label="Career agent conversation"
        className="flex max-h-[360px] min-h-[240px] flex-1 flex-col gap-3 overflow-y-auto p-5 sm:max-h-[420px] sm:p-6"
      >
        {chatMessages.length === 0 ? (
          <div className="my-auto py-3 text-center">
            <p className="text-sm font-medium text-[#17211F]">
              {chosenPathTitle
                ? `Ask anything on your mind about ${chosenPathTitle}.`
                : 'Ask anything on your mind right now.'}
            </p>
            <p className="mt-1 text-xs text-[#4A5954]">
              Tap a quick question or write your own below:
            </p>
            <div className="mt-4 flex flex-col gap-2">
              {quickPrompts.map((promptText) => (
                <button
                  key={promptText}
                  type="button"
                  disabled={isChatLoading}
                  onClick={() => onSendChat(promptText)}
                  className="min-h-[44px] rounded-2xl border border-[#DCE2DF] bg-[#FAFBFB] px-4 py-2.5 text-left text-xs font-medium text-[#17211F] transition-colors hover:border-[#0F766E] hover:bg-[#F2F8F7] disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E] sm:text-sm"
                >
                  {promptText}
                </button>
              ))}
            </div>
          </div>
        ) : (
          chatMessages.map((msg) => (
            <div
              key={msg.id}
              className={`flex flex-col ${
                msg.role === 'user' ? 'items-end' : 'items-start'
              }`}
            >
              <div
                className={`max-w-[88%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                  msg.role === 'user'
                    ? 'bg-[#17211F] text-white'
                    : msg.honestMode
                      ? 'border border-[#E9CFAF] bg-[#FEF9F2] text-[#3B2611]'
                      : 'border border-[#DCE2DF] bg-[#F4F6F5] text-[#17211F]'
                }`}
              >
                {msg.role === 'agent' && msg.honestMode && (
                  <span className="mb-1 block text-xs font-semibold text-[#92400E]">
                    Honest mode
                  </span>
                )}
                {msg.content}
              </div>
            </div>
          ))
        )}

        {isChatLoading && (
          <div className="flex items-center gap-2.5 self-start rounded-2xl border border-[#DCE2DF] bg-[#F4F6F5] px-4 py-3 text-xs font-medium text-[#4A5954]">
            <CompassMotif size={18} searching honestTone={honestMode} />
            <span>Thinking through your progress...</span>
          </div>
        )}

        {chatError && (
          <div className="rounded-2xl border border-[#E6C7C2] bg-[#FDF7F6] p-3.5 text-xs text-[#6F2219]">
            <p>{chatError}</p>
            <button
              type="button"
              disabled={isChatLoading}
              onClick={onRetryChat}
              className="mt-2 font-semibold text-[#0F766E] underline underline-offset-4 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isChatLoading ? 'Retrying...' : 'Try again'}
            </button>
          </div>
        )}

        <div ref={chatEndRef} />
      </div>

      <form
        onSubmit={handleSubmit}
        className="border-t border-[#EDF1EF] p-3 sm:p-4"
      >
        <div className="flex items-end gap-2">
          <label htmlFor={inputId} className="sr-only">
            Ask your AI career agent
          </label>
          <textarea
            id={inputId}
            rows={1}
            maxLength={MAX_CHAT_LENGTH}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSubmit(e);
              }
            }}
            aria-describedby={`${hintPrefix}-hint ${hintPrefix}-count`}
            placeholder={
              honestMode
                ? 'Ask for frank feedback...'
                : 'Ask about tasks, GitHub, labs, or doubts...'
            }
            className="min-h-[46px] max-h-28 flex-1 resize-none rounded-2xl border border-[#DCE2DF] bg-[#FAFBFB] px-4 py-3 text-sm text-[#17211F] placeholder:text-[#566661] focus:border-[#0F766E] focus:bg-white focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E]"
          />
          <button
            type="submit"
            disabled={!input.trim() || isChatLoading}
            aria-label="Send message"
            className={`inline-flex h-[46px] w-[46px] shrink-0 items-center justify-center rounded-2xl text-white transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E] ${
              !input.trim() || isChatLoading
                ? 'cursor-not-allowed bg-[#A4B2AD]'
                : honestMode
                  ? 'bg-[#B45309] hover:bg-[#92400E]'
                  : 'bg-[#0F766E] hover:bg-[#0D5D57]'
            }`}
          >
            <Send className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
        <div className="mt-1.5 flex items-center justify-between gap-2 px-1 text-[11px] text-[#566661]">
          <span id={`${hintPrefix}-hint`}>
            Press Enter to send, Shift+Enter for newline.
          </span>
          <span
            id={`${hintPrefix}-count`}
            className="font-mono-code tabular-nums"
          >
            {input.length}/{MAX_CHAT_LENGTH}
          </span>
        </div>
      </form>
    </div>
  );
}
