/**
 * Accessible bottom sheet on mobile / centered dialog on desktop with focus trap and Esc close.
 */
import { useEffect, useRef, type ReactNode } from 'react';
import type { Translator } from '../i18n/index.js';

interface AdviceDialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  t: Translator;
}

const FOCUSABLE_SELECTOR =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

function trapFocusTab(e: KeyboardEvent, container: HTMLDivElement | null): void {
  if (!container) return;
  const focusables = Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR));
  const first = focusables[0];
  const last = focusables[focusables.length - 1];
  if (!first || !last) return;
  if (e.shiftKey && document.activeElement === first) {
    e.preventDefault();
    last.focus();
  } else if (!e.shiftKey && document.activeElement === last) {
    e.preventDefault();
    first.focus();
  }
}

function useDialogFocusTrap(
  open: boolean,
  onClose: () => void,
  dialogRef: React.RefObject<HTMLDivElement | null>,
): void {
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) return;
    previousFocusRef.current = document.activeElement as HTMLElement | null;
    dialogRef.current?.querySelector<HTMLElement>(FOCUSABLE_SELECTOR)?.focus();

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'Tab') {
        trapFocusTab(e, dialogRef.current);
      }
    }

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      previousFocusRef.current?.focus();
    };
  }, [open, onClose, dialogRef]);
}

/** Renders an accessible modal dialog restoring focus to the trigger element when closed. */
export default function AdviceDialog({ open, onClose, title, children, t }: AdviceDialogProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  useDialogFocusTrap(open, onClose, dialogRef);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-ink/50 p-0 md:items-center md:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="advice-dialog-title"
        className="max-h-[90vh] w-full overflow-y-auto rounded-t-3xl border border-border bg-bg p-4 shadow-xl sm:p-6 md:max-w-4xl md:rounded-2xl"
      >
        <div className="mb-4 flex items-center justify-between gap-3 border-b border-border pb-3">
          <h2 id="advice-dialog-title" className="text-xl font-bold text-ink">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[48px] min-w-[48px] rounded-xl border border-border bg-surface px-4 text-base font-bold text-ink hover:bg-bg"
          >
            {t('aiDialogCloseBtn')}
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
