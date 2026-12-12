import { Check, Download, ShieldCheck, Trash2, Upload, X } from 'lucide-react';
import { type ChangeEvent, useEffect, useRef, useState } from 'react';
import {
  clearStudentState,
  loadStudentState,
  parseBackupStudentState,
  saveStudentState,
  serializeStudentStateBackup,
} from '../services/storage';
import type { StudentState } from '../types/career';
import { useDialogFocusTrap } from '../utils/focusTrap';
import { HelpfulFeedback } from './HelpfulFeedback';

interface AboutPrivacyModalProps {
  open: boolean;
  onClose: () => void;
  fullState?: StudentState;
  onImportState?: (restored: StudentState) => void;
  onDeleteData?: () => void;
  focusSection?: 'about' | 'feedback';
}

export function AboutPrivacyModal({
  open,
  onClose,
  fullState,
  onImportState,
  onDeleteData,
  focusSection = 'about',
}: AboutPrivacyModalProps) {
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const feedbackSectionRef = useRef<HTMLElement | null>(null);
  const importInputRef = useRef<HTMLInputElement | null>(null);

  const [exportSaved, setExportSaved] = useState(false);
  const [importSuccess, setImportSuccess] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [deletedSuccess, setDeletedSuccess] = useState(false);

  useDialogFocusTrap(open, dialogRef, onClose);

  useEffect(() => {
    if (open && focusSection === 'feedback') {
      feedbackSectionRef.current?.scrollIntoView?.({ block: 'nearest' });
    }
  }, [open, focusSection]);

  if (!open) {
    return null;
  }

  const handleExportData = () => {
    const snapshot = fullState ?? loadStudentState();
    const jsonText = serializeStudentStateBackup(snapshot);
    const blob = new Blob([jsonText], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'second-compass-backup.json';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    setExportSaved(true);
    window.setTimeout(() => setExportSaved(false), 2500);
  };

  const handleImportFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) {
      return;
    }

    setImportError(null);
    setImportSuccess(false);
    try {
      const text = await file.text();
      const { state: parsedState, error } = parseBackupStudentState(text);
      if (!parsedState || error) {
        setImportError(error ?? 'Could not import that backup file.');
        return;
      }
      if (onImportState) {
        onImportState(parsedState);
      } else {
        saveStudentState(parsedState);
      }
      setImportSuccess(true);
      window.setTimeout(() => setImportSuccess(false), 2500);
    } catch {
      setImportError('Could not read the selected JSON file.');
    }
  };

  const handleConfirmDelete = () => {
    if (onDeleteData) {
      onDeleteData();
    } else {
      clearStudentState();
    }
    setConfirmDeleteOpen(false);
    setDeletedSuccess(true);
    window.setTimeout(() => {
      setDeletedSuccess(false);
      onClose();
    }, 900);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="about-privacy-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#101816]/45 p-4 backdrop-blur-xs sm:items-center"
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-[#DCE2DF] bg-white p-6 shadow-xl sm:p-7"
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#EDF1EF] pb-4">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#EDF7F6] text-[#0F766E]">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <p className="text-xs font-semibold text-[#0F766E]">
                Second Compass
              </p>
              <h2
                id="about-privacy-title"
                className="font-display text-xl font-semibold text-[#17211F]"
              >
                About &amp; Privacy
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close About & Privacy dialog"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#DCE2DF] bg-[#FAFBFB] text-[#4A5954] transition-colors hover:bg-[#EDF2F0] hover:text-[#17211F] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-4 space-y-4 text-sm leading-relaxed text-[#4A5954]">
          <section className="rounded-2xl border border-[#DCE2DF] bg-white p-4">
            <h3 className="text-xs font-semibold tracking-wide text-[#17211F]">
              About Second Compass
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-[#4A5954] sm:text-sm">
              Second Compass is an interactive career companion built for
              first-year engineering and college students across streams in
              India who want calm, honest direction without hype. It turns an
              8-question check-in into 3 tailored directions across tech,
              business, science, design, media, law, health, or bridge fields,
              with a 4-week starter roadmap, 15-minute role try-outs, and Doubt
              Decoder support.
            </p>
          </section>

          <div className="flex items-center justify-between gap-2 rounded-xl border border-[#E7DFD3] bg-[#FAF6F0] px-3.5 py-2 text-xs font-semibold text-[#7C4A15]">
            <span>Privacy Policy Notice</span>
            <span>Draft — needs legal review</span>
          </div>

          <section className="rounded-2xl border border-[#DCE2DF] bg-[#F4F8F7] p-4">
            <h3 className="text-xs font-semibold tracking-wide text-[#0F766E]">
              1. What stays on your device
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-[#1F3532] sm:text-sm">
              Your 8-question check-in answers, 4-week study plan, task
              checkboxes, tried 15-minute exercises, Doubt Decoder notes, and
              saved hackathons or internships stay in your browser&apos;s{' '}
              <code className="font-mono-code rounded bg-white px-1 py-0.5 text-xs">
                localStorage
              </code>
              . There are no accounts, no passwords, no ads, and your answers
              are never sold.
            </p>
          </section>

          <section className="rounded-2xl border border-[#DCE2DF] bg-[#FAFBFB] p-4">
            <h3 className="text-xs font-semibold tracking-wide text-[#17211F]">
              2. What goes to AI &amp; Web Search endpoints
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-[#4A5954] sm:text-sm">
              When you request career matches, 4-week plans, AI Career Agent
              replies, Doubt Decoder answers, or Hackathon &amp; Internship
              searches, only the relevant prompt answers or message text are
              sent to our server endpoints to generate responses (using Google
              Gemini and Google Search grounding). Optional thumbs-up/down
              feedback is recorded without your name or profile. Avoid typing
              sensitive personal details like phone numbers, government IDs, or
              passwords.
            </p>
          </section>

          <section className="rounded-2xl border border-[#E7E3DC] bg-[#F8F6F2] p-4">
            <h3 className="text-xs font-semibold tracking-wide text-[#7C4A15]">
              3. Estimates &amp; deadline verification
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-[#4F4336] sm:text-sm">
              Entry salary figures, weekly hours, readiness badges, and
              hackathon or internship windows are helpful estimates generated to
              guide exploration—always double-check official organizer portals
              and academic advisors before making major decisions or applying.
            </p>
          </section>

          <section className="rounded-2xl border border-[#DCE2DF] bg-white p-4">
            <h3 className="text-xs font-semibold tracking-wide text-[#17211F]">
              Your data on this device
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-[#4A5954]">
              Switching phones or clearing browser history? Export a JSON backup
              anytime, import it on another browser, or delete everything stored
              here immediately.
            </p>

            <input
              ref={importInputRef}
              type="file"
              accept=".json,application/json"
              tabIndex={-1}
              aria-hidden="true"
              className="hidden"
              onChange={handleImportFileChange}
            />

            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleExportData}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#DCE2DF] bg-[#FAFBFB] px-3 py-1.5 text-xs font-semibold text-[#17211F] transition-colors hover:bg-[#EDF2F0] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E]"
              >
                {exportSaved ? (
                  <>
                    <Check
                      className="h-3.5 w-3.5 text-[#0F766E]"
                      aria-hidden="true"
                    />
                    <span>Exported JSON</span>
                  </>
                ) : (
                  <>
                    <Download
                      className="h-3.5 w-3.5 text-[#0F766E]"
                      aria-hidden="true"
                    />
                    <span>Export my data</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => importInputRef.current?.click()}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#DCE2DF] bg-[#FAFBFB] px-3 py-1.5 text-xs font-semibold text-[#17211F] transition-colors hover:bg-[#EDF2F0] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E]"
              >
                {importSuccess ? (
                  <>
                    <Check
                      className="h-3.5 w-3.5 text-[#0F766E]"
                      aria-hidden="true"
                    />
                    <span>Imported</span>
                  </>
                ) : (
                  <>
                    <Upload
                      className="h-3.5 w-3.5 text-[#0F766E]"
                      aria-hidden="true"
                    />
                    <span>Import my data</span>
                  </>
                )}
              </button>

              {!confirmDeleteOpen ? (
                <button
                  type="button"
                  onClick={() => setConfirmDeleteOpen(true)}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#E7C8C2] bg-[#FDF5F3] px-3 py-1.5 text-xs font-semibold text-[#8C3B31] transition-colors hover:bg-[#F9E7E3] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8C3B31]"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Delete my data</span>
                </button>
              ) : (
                <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[#E7C8C2] bg-[#FDF5F3] px-3 py-2 text-xs">
                  <span className="font-medium text-[#6F2219]">
                    Erase all saved answers and plans?
                  </span>
                  <button
                    type="button"
                    onClick={handleConfirmDelete}
                    className="inline-flex min-h-[34px] items-center rounded-lg bg-[#8C3B31] px-2.5 py-1 font-semibold text-white hover:bg-[#6F2219] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8C3B31]"
                  >
                    Yes, delete all
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteOpen(false)}
                    className="inline-flex min-h-[34px] items-center rounded-lg border border-[#DCE2DF] bg-white px-2.5 py-1 font-medium text-[#17211F] hover:bg-[#EDF2F0]"
                  >
                    Cancel
                  </button>
                </div>
              )}
            </div>

            {importError && (
              <p
                role="alert"
                className="mt-2 rounded-xl border border-[#E7C8C2] bg-[#FDF5F3] px-3 py-2 text-xs text-[#8C3B31]"
              >
                {importError}
              </p>
            )}

            {deletedSuccess && (
              <p
                role="status"
                className="mt-2 text-xs font-medium text-[#0F766E]"
              >
                All local progress has been deleted from this browser.
              </p>
            )}
          </section>

          <section ref={feedbackSectionRef}>
            <HelpfulFeedback
              targetType="app"
              targetId="general"
              label="Share feedback on Second Compass"
            />
          </section>
        </div>

        <div className="mt-6 flex justify-end border-t border-[#EDF1EF] pt-4">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[#0F766E] px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#0D5D57] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E]"
          >
            Got it
          </button>
        </div>
      </div>
    </div>
  );
}
