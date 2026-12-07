import { Check, Copy, Download, Maximize2, Upload, X } from 'lucide-react';
import { type ChangeEvent, useCallback, useRef, useState } from 'react';
import {
  createInitialState,
  parseBackupStudentState,
  serializeStudentStateBackup,
} from '../services/storage';
import type {
  CareerPathSuggestion,
  DiscoverAnswers,
  DoubtEntry,
  RoadmapWeek,
  StudentState,
} from '../types/career';
import {
  buildCompassSummaryText,
  buildStudyLogMarkdown,
  deriveStudentStrengths,
} from '../utils/agentLogic';
import { useDialogFocusTrap } from '../utils/focusTrap';
import { CompassMotif } from './CompassMotif';

interface MyCompassCardProps {
  answers: DiscoverAnswers;
  chosenPath: CareerPathSuggestion | null;
  topSuggestedPath: CareerPathSuggestion | null;
  roadmap: RoadmapWeek[];
  doubts?: DoubtEntry[];
  activeWeekNumber: number;
  isDemo: boolean;
  isSampleResult: boolean;
  fullState?: StudentState;
  onRestoreState?: (restored: StudentState) => void;
}

export function MyCompassCard({
  answers,
  chosenPath,
  topSuggestedPath,
  roadmap,
  doubts = [],
  activeWeekNumber,
  isDemo,
  isSampleResult,
  fullState,
  onRestoreState,
}: MyCompassCardProps) {
  const [copied, setCopied] = useState(false);
  const [exported, setExported] = useState(false);
  const [backupSaved, setBackupSaved] = useState(false);
  const [backupRestored, setBackupRestored] = useState(false);
  const [restoreError, setRestoreError] = useState<string | null>(null);
  const [expanded, setExpanded] = useState(false);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const restoreInputRef = useRef<HTMLInputElement | null>(null);

  const closeExpanded = useCallback(() => {
    setExpanded(false);
  }, []);

  useDialogFocusTrap(expanded, dialogRef, closeExpanded);

  const displayPath = chosenPath ?? topSuggestedPath;
  if (!displayPath) {
    return null;
  }

  const strengths = deriveStudentStrengths(answers);
  const activeWeek =
    roadmap.find((w) => w.weekNumber === activeWeekNumber) ??
    roadmap[0] ??
    null;
  const doneCount = activeWeek
    ? activeWeek.tasks.filter((t) => t.done).length
    : 0;
  const branchLabel = answers.branch.selected[0] ?? 'First-Year Engineering';

  const handleCopySummary = async () => {
    const text = buildCompassSummaryText({
      answers,
      displayPath,
      activeWeek,
      isDemo: isDemo || isSampleResult,
    });
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      // Ignore clipboard failures cleanly
    }
  };

  const triggerDownload = (blob: Blob, filename: string) => {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const handleExportMarkdown = () => {
    const markdown = buildStudyLogMarkdown({
      answers,
      chosenPath: displayPath,
      roadmap,
      doubts,
      isSampleResult: isDemo || isSampleResult,
    });
    const blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8' });
    triggerDownload(blob, 'second-compass-study-log.md');
    setExported(true);
    window.setTimeout(() => setExported(false), 2200);
  };

  const handleSaveBackupJson = () => {
    const snapshot: StudentState = fullState ?? {
      ...createInitialState(),
      stage: 'plan',
      isDemo,
      isSampleResult,
      answers,
      suggestedPaths: topSuggestedPath ? [topSuggestedPath] : [displayPath],
      chosenPathId: displayPath.id,
      roadmap,
      activeWeekNumber,
      doubts,
    };
    const jsonText = serializeStudentStateBackup(snapshot);
    const blob = new Blob([jsonText], {
      type: 'application/json;charset=utf-8',
    });
    triggerDownload(blob, 'second-compass-backup.json');
    setBackupSaved(true);
    window.setTimeout(() => setBackupSaved(false), 2200);
  };

  const handleRestoreFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !onRestoreState) {
      return;
    }

    setRestoreError(null);
    try {
      const text = await file.text();
      const { state: parsedState, error } = parseBackupStudentState(text);
      if (!parsedState || error) {
        setRestoreError(error ?? 'Could not restore that backup file.');
        return;
      }
      onRestoreState(parsedState);
      setBackupRestored(true);
      window.setTimeout(() => setBackupRestored(false), 2500);
    } catch {
      setRestoreError('Could not read the selected backup file.');
    }
  };

  const renderCardBody = (screenshotMode = false) => (
    <div
      className={`rounded-3xl border border-[#C9D6D2] bg-white ${
        screenshotMode ? 'p-7 shadow-xl sm:p-9' : 'p-5 sm:p-6'
      }`}
    >
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#EDF1EF] pb-4">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#EDF2F0] text-[#17211F]">
            <CompassMotif size={28} bearingDeg={28} />
          </div>
          <div>
            <p className="text-xs font-medium text-[#0F766E]">
              My Compass{isSampleResult ? ' · Sample result' : ''}
            </p>
            <h3 className="font-display text-lg font-semibold text-[#17211F] sm:text-xl">
              {branchLabel}
            </h3>
          </div>
        </div>

        {!screenshotMode && (
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={handleExportMarkdown}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#DCE2DF] bg-[#FAFBFB] px-3 py-1.5 text-xs font-medium text-[#17211F] transition-colors hover:bg-[#EDF2F0] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E]"
            >
              {exported ? (
                <>
                  <Check
                    className="h-3.5 w-3.5 text-[#0F766E]"
                    aria-hidden="true"
                  />
                  <span>Exported .md</span>
                </>
              ) : (
                <>
                  <Download
                    className="h-3.5 w-3.5 text-[#4A5954]"
                    aria-hidden="true"
                  />
                  <span>Export Study Log (.md)</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={handleSaveBackupJson}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#DCE2DF] bg-[#FAFBFB] px-3 py-1.5 text-xs font-medium text-[#17211F] transition-colors hover:bg-[#EDF2F0] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E]"
            >
              {backupSaved ? (
                <>
                  <Check
                    className="h-3.5 w-3.5 text-[#0F766E]"
                    aria-hidden="true"
                  />
                  <span>Saved .json</span>
                </>
              ) : (
                <>
                  <Download
                    className="h-3.5 w-3.5 text-[#4A5954]"
                    aria-hidden="true"
                  />
                  <span>Save Backup (.json)</span>
                </>
              )}
            </button>
            {onRestoreState && (
              <>
                <input
                  ref={restoreInputRef}
                  type="file"
                  accept=".json,application/json"
                  tabIndex={-1}
                  aria-hidden="true"
                  className="hidden"
                  onChange={handleRestoreFileChange}
                />
                <button
                  type="button"
                  onClick={() => restoreInputRef.current?.click()}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#DCE2DF] bg-[#FAFBFB] px-3 py-1.5 text-xs font-medium text-[#17211F] transition-colors hover:bg-[#EDF2F0] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E]"
                >
                  {backupRestored ? (
                    <>
                      <Check
                        className="h-3.5 w-3.5 text-[#0F766E]"
                        aria-hidden="true"
                      />
                      <span>Restored</span>
                    </>
                  ) : (
                    <>
                      <Upload
                        className="h-3.5 w-3.5 text-[#4A5954]"
                        aria-hidden="true"
                      />
                      <span>Restore Backup (.json)</span>
                    </>
                  )}
                </button>
              </>
            )}
            <button
              type="button"
              onClick={handleCopySummary}
              aria-label="Copy summary text"
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#DCE2DF] bg-[#FAFBFB] px-3 py-1.5 text-xs font-medium text-[#17211F] transition-colors hover:bg-[#EDF2F0] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E]"
            >
              {copied ? (
                <>
                  <Check
                    className="h-3.5 w-3.5 text-[#0F766E]"
                    aria-hidden="true"
                  />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy
                    className="h-3.5 w-3.5 text-[#4A5954]"
                    aria-hidden="true"
                  />
                  <span>Copy</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => setExpanded(true)}
              aria-label="Open screenshot view"
              className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl border border-[#DCE2DF] bg-[#FAFBFB] text-[#4A5954] transition-colors hover:bg-[#EDF2F0] hover:text-[#17211F] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E]"
            >
              <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        )}
      </div>

      {!screenshotMode && restoreError && (
        <p
          role="alert"
          className="mt-3 rounded-xl border border-[#E7C8C2] bg-[#FDF5F3] px-3 py-2 text-xs text-[#8C3B31]"
        >
          {restoreError}
        </p>
      )}

      <div className="mt-4">
        <p className="text-xs font-semibold tracking-wide text-[#4A5954]">
          Top path
        </p>
        <p className="mt-1 font-display text-xl font-semibold text-[#17211F]">
          {displayPath.title}
        </p>
        <p className="mt-0.5 text-xs text-[#0F766E]">
          {displayPath.domainLabel}
        </p>
      </div>

      <div className="mt-4 border-t border-[#EDF1EF] pt-4">
        <p className="text-xs font-semibold tracking-wide text-[#4A5954]">
          Strengths &amp; sparks
        </p>
        <p className="mt-1.5 text-sm leading-relaxed text-[#17211F]">
          {strengths.join(' · ')}
        </p>
      </div>

      <div className="mt-4 rounded-2xl border border-[#DCE2DF] bg-[#F4F6F5] p-4">
        <div className="flex items-center justify-between gap-2 text-xs font-semibold text-[#0F766E]">
          <span>
            {activeWeek ? `Week ${activeWeek.weekNumber} focus` : 'Weekly pace'}
          </span>
          {activeWeek && (
            <span className="font-mono-code text-[#4A5954] tabular-nums">
              {doneCount}/{activeWeek.tasks.length} done
            </span>
          )}
        </div>
        <p className="mt-1 text-sm font-medium text-[#17211F]">
          {activeWeek
            ? activeWeek.theme
            : (answers.weeklyHours.selected[0] ?? 'Ready to begin')}
        </p>
        {activeWeek && (
          <p className="mt-0.5 text-xs text-[#4A5954]">
            Mini-project: {activeWeek.project.title}
          </p>
        )}
      </div>

      <div className="mt-4 flex items-center justify-between text-xs text-[#4A5954]">
        <span>Second Compass · secondcompass.app</span>
        <span>
          {answers.weeklyHours.selected[0] ?? 'First-year build plan'}
        </span>
      </div>
    </div>
  );

  return (
    <>
      {renderCardBody(false)}

      {expanded && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Shareable My Compass card"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#101816]/55 p-4 backdrop-blur-xs"
        >
          <div
            ref={dialogRef}
            tabIndex={-1}
            className="w-full max-w-md space-y-3"
          >
            <div className="flex items-center justify-between text-xs text-white">
              <span>Ready to screenshot and share</span>
              <button
                type="button"
                onClick={closeExpanded}
                aria-label="Close screenshot view"
                className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-white/20 text-white transition-colors hover:bg-white/30 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            {renderCardBody(true)}
          </div>
        </div>
      )}
    </>
  );
}
