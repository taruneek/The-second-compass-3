import { RefreshCw, Trash2, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import {
  clearGeminiLogs,
  getLastGeminiLogs,
  subscribeDebugLogs,
} from '../services/debugLog';
import type { GeminiCallAttemptLog } from '../types/career';
import { useDialogFocusTrap } from '../utils/focusTrap';

interface DiagnosticsSnapshot {
  primaryModel: string;
  featureModels: Record<string, string>;
  thinkingLevel: string;
  maxConcurrentCalls: number;
  timeoutSeconds: number;
  activeGeminiCalls: number;
  queuedGeminiCalls: number;
  hasApiKeyConfigured: boolean;
  nodeEnv: string;
}

interface DebugPanelProps {
  open: boolean;
  onClose: () => void;
}

export function DebugPanel({ open, onClose }: DebugPanelProps) {
  const [logs, setLogs] = useState<GeminiCallAttemptLog[]>(() =>
    getLastGeminiLogs(10)
  );
  const [diag, setDiag] = useState<DiagnosticsSnapshot | null>(null);
  const [diagLoading, setDiagLoading] = useState(false);
  const dialogRef = useRef<HTMLDivElement | null>(null);

  useDialogFocusTrap(open, dialogRef, onClose);

  const loadDiagnostics = async () => {
    setDiagLoading(true);
    try {
      const res = await fetch('/api/gemini-diagnostics');
      if (res.ok) {
        const data = (await res.json()) as DiagnosticsSnapshot;
        setDiag(data);
      }
    } catch {
      // Ignore diagnostic network failures inside debug modal
    } finally {
      setDiagLoading(false);
    }
  };

  useEffect(() => {
    if (!open) {
      return;
    }
    let active = true;
    void Promise.resolve().then(() => {
      if (active) {
        setLogs(getLastGeminiLogs(10));
      }
    });
    void fetch('/api/gemini-diagnostics')
      .then((res) =>
        res.ok ? (res.json() as Promise<DiagnosticsSnapshot>) : null
      )
      .then((data) => {
        if (active && data) {
          setDiag(data);
        }
      })
      .catch(() => {
        // Ignore diagnostic network failures inside debug modal
      });
    const unsubscribe = subscribeDebugLogs(() => {
      setLogs(getLastGeminiLogs(10));
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, [open]);

  if (!open) {
    return null;
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="debug-panel-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#17211F]/55 p-3 backdrop-blur-xs sm:items-center sm:p-6"
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border border-[#DCE2DF] bg-white shadow-xl"
      >
        <div className="flex items-center justify-between gap-3 border-b border-[#EDF1EF] px-5 py-4">
          <div>
            <h2
              id="debug-panel-title"
              className="font-display text-base font-semibold text-[#17211F] sm:text-lg"
            >
              Gemini Diagnostics (Last 10 Calls)
            </h2>
            <p className="text-xs text-[#4A5954]">
              Hidden developer log · Max 4 per-IP concurrent calls · 45s
              per-attempt timeout
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void loadDiagnostics()}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-[#DCE2DF] bg-[#FAFBFB] px-3 py-1.5 text-xs font-medium text-[#17211F] hover:bg-[#EDF2F0] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E]"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${diagLoading ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>Refresh</span>
            </button>
            <button
              type="button"
              onClick={clearGeminiLogs}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-[#DCE2DF] bg-[#FAFBFB] px-3 py-1.5 text-xs font-medium text-[#4A5954] hover:bg-[#EDF2F0] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E]"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Clear</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close diagnostics"
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#DCE2DF] bg-white text-[#17211F] hover:bg-[#EDF2F0] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="overflow-y-auto p-5 space-y-4">
          {diag && (
            <div className="rounded-2xl border border-[#DCE2DF] bg-[#F7F9F8] p-3.5 text-xs text-[#394844]">
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <div>
                  <span className="font-semibold text-[#17211F]">
                    Primary model:
                  </span>{' '}
                  <span className="font-mono-code">{diag.primaryModel}</span>
                </div>
                <div>
                  <span className="font-semibold text-[#17211F]">
                    Thinking / Queue:
                  </span>{' '}
                  <span className="font-mono-code">
                    {diag.thinkingLevel} · max {diag.maxConcurrentCalls}/IP ·{' '}
                    {diag.timeoutSeconds}s timeout
                  </span>
                </div>
                <div>
                  <span className="font-semibold text-[#17211F]">
                    Env / Key:
                  </span>{' '}
                  <span className="font-mono-code">
                    {diag.nodeEnv} · GEMINI_API_KEY{' '}
                    {diag.hasApiKeyConfigured ? 'present' : 'missing'}
                  </span>
                </div>
                <div>
                  <span className="font-semibold text-[#17211F]">
                    Active / Queued:
                  </span>{' '}
                  <span className="font-mono-code tabular-nums">
                    {diag.activeGeminiCalls} active, {diag.queuedGeminiCalls}{' '}
                    queued
                  </span>
                </div>
              </div>
              <p className="mt-2 text-[11px] text-[#4A5954]">
                All features (paths, roadmap weeks, agent plan, agent chat,
                Doubt Decoder) use{' '}
                <span className="font-mono-code">{diag.primaryModel}</span>.
                Preview and published URLs read the same Settings &gt; Secrets
                key and share its daily/minute quota.
              </p>
            </div>
          )}

          {logs.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#DCE2DF] p-6 text-center text-sm text-[#4A5954]">
              No Gemini requests recorded in this browser session yet.
            </div>
          ) : (
            <div className="space-y-2.5">
              {logs.map((entry) => (
                <div
                  key={entry.id}
                  className={`rounded-2xl border p-3.5 text-xs ${
                    entry.ok
                      ? 'border-[#DCE2DF] bg-white'
                      : 'border-[#E6C7C2] bg-[#FDF7F6]'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2 font-mono-code">
                      <span className="font-semibold text-[#17211F]">
                        {entry.feature}
                      </span>
                      <span className="text-[#4A5954]">·</span>
                      <span className="text-[#4A5954]">{entry.model}</span>
                    </div>
                    <div className="flex items-center gap-2 font-mono-code tabular-nums">
                      <span
                        className={`font-semibold ${
                          entry.ok ? 'text-[#0F766E]' : 'text-[#B43C2E]'
                        }`}
                      >
                        HTTP {entry.status}
                      </span>
                      <span className="text-[#4A5954]">·</span>
                      <span className="text-[#17211F]">
                        {entry.durationSec}s
                      </span>
                      <span className="text-[#4A5954]">·</span>
                      <span className="text-[#4A5954]">
                        Attempt #{entry.attempt}
                      </span>
                    </div>
                  </div>
                  <p className="mt-1.5 break-words font-mono-code text-[11px] leading-relaxed text-[#394844]">
                    {entry.rawError}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
