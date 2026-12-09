import { useEffect, useRef, type ReactNode } from 'react';
import type { Translator } from '../i18n';

interface AdviceDialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  t: Translator;
}

const FOCUSABLE_SELECTOR =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Accessible bottom sheet on mobile / centered dialog on desktop.
 * Implements focus trap, Esc-to-close, and restores focus to the trigger element on close.
 */
export function AdviceDialog({ open, onClose, title, children, t }: AdviceDialogProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) return;
    previousFocusRef.current = document.activeElement as HTMLElement | null;

    const container = dialogRef.current;
    if (container) {
      const firstFocusable = container.querySelector<HTMLElement>(FOCUSABLE_SELECTOR);
      firstFocusable?.focus();
    }

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }

      if (e.key === 'Tab' && dialogRef.current) {
        const focusables = Array.from(
          dialogRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
        );
        if (focusables.length === 0) return;

        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last?.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first?.focus();
        }
      }
    }

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      previousFocusRef.current?.focus();
    };
  }, [open, onClose]);

  if (!open) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-ink/50 p-0 md:items-center md:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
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
        {children}
      </div>
    </div>
  );
}

export default AdviceDialog;
