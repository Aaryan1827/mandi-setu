/**
 * Compact collapsible grade filter pill with accessible listbox popover.
 */
import { useEffect, useRef, useState } from 'react';
import type { Translator } from '../i18n/index.js';
import { CheckIcon } from './Icons.js';

interface GradePillPopoverProps {
  grade: string;
  grades: readonly string[];
  onSelectGrade: (grade: string) => void;
  t: Translator;
}

function useDismissOnEscOrOutside(
  open: boolean,
  containerRef: React.RefObject<HTMLDivElement | null>,
  onDismiss: () => void,
): void {
  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onDismiss();
    }
    function onMouseDown(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) onDismiss();
    }
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onMouseDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onMouseDown);
    };
  }, [open, containerRef, onDismiss]);
}

function GradeOptionList({
  grade,
  options,
  onSelect,
  t,
}: {
  grade: string;
  options: readonly string[];
  onSelect: (opt: string) => void;
  t: Translator;
}) {
  return (
    <div
      role="listbox"
      aria-label={t('gradeLabel')}
      className="absolute left-0 z-30 mt-2 min-w-[200px] rounded-2xl border border-border bg-surface p-1.5 shadow-lg"
    >
      {options.map((opt) => {
        const selected = grade === opt;
        return (
          <button
            key={opt}
            type="button"
            role="option"
            aria-selected={selected}
            onClick={() => onSelect(opt)}
            className={`flex min-h-[44px] w-full items-center justify-between rounded-xl px-3 text-left text-base font-semibold ${
              selected ? 'bg-brand-tint text-brand' : 'text-ink hover:bg-bg'
            }`}
          >
            <span>{opt === 'ALL' ? t('gradeAll') : opt}</span>
            {selected && <CheckIcon className="h-4 w-4" />}
          </button>
        );
      })}
    </div>
  );
}

/** Renders a 44px+ pill toggling a grade listbox popover with Esc/outside-click dismissal. */
export function GradePillPopover({ grade, grades, onSelectGrade, t }: GradePillPopoverProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  useDismissOnEscOrOutside(open, containerRef, () => setOpen(false));

  const isFiltered = grade !== 'ALL';
  const currentLabel = isFiltered ? grade : t('gradeAll');

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        aria-expanded={open}
        aria-haspopup="listbox"
        onClick={() => setOpen((prev) => !prev)}
        className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-full border-2 px-4 py-1.5 text-base font-bold transition ${
          isFiltered
            ? 'border-brand bg-brand-tint text-brand'
            : 'border-border bg-bg text-ink hover:border-brand/50'
        }`}
      >
        <span className="sr-only">{t('gradeLabel')}: </span>
        <span>
          {t('gradePillPrefix')}: {currentLabel}
        </span>
      </button>
      {open && (
        <GradeOptionList
          grade={grade}
          options={['ALL', ...grades]}
          onSelect={(opt) => {
            onSelectGrade(opt);
            setOpen(false);
          }}
          t={t}
        />
      )}
    </div>
  );
}
