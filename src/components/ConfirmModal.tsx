import { useRef } from 'react';
import { useDialogFocusTrap } from '../utils/focusTrap';

interface ConfirmModalProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmModal({
  open,
  title,
  description,
  confirmLabel,
  onConfirm,
  onCancel,
}: ConfirmModalProps) {
  const dialogRef = useRef<HTMLDivElement | null>(null);
  useDialogFocusTrap(open, dialogRef, onCancel);

  if (!open) {
    return null;
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-modal-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#101816]/45 p-4 backdrop-blur-xs sm:items-center"
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="w-full max-w-md rounded-3xl border border-[#DCE2DF] bg-white p-6 shadow-xl"
      >
        <h2
          id="confirm-modal-title"
          className="font-display text-xl font-semibold text-[#17211F]"
        >
          {title}
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-[#4A5954]">
          {description}
        </p>
        <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-[#DCE2DF] bg-white px-4 py-2 text-sm font-medium text-[#17211F] transition-colors hover:bg-[#EDF2F0] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E]"
          >
            Keep my progress
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[#B43C2E] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#993024] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B43C2E]"
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
