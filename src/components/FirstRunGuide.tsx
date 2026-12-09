/**
 * Dismissible 3-step onboarding guide for low-digital-literacy users.
 */
import type { Translator } from '../i18n/index.js';
import { CheckIcon, StoreIcon, TruckIcon } from './Icons.js';

interface FirstRunGuideProps {
  onDismiss: () => void;
  t: Translator;
}

/**
 * Displays a compact 3-icon-step guide remembered in sessionStorage when dismissed.
 */
export function FirstRunGuide({ onDismiss, t }: FirstRunGuideProps) {
  const steps = [
    { label: t('guideStep1'), icon: <StoreIcon className="h-5 w-5 text-brand" /> },
    { label: t('guideStep2'), icon: <TruckIcon className="h-5 w-5 text-brand" /> },
    { label: t('guideStep3'), icon: <CheckIcon className="h-5 w-5 text-cash" /> },
  ];

  return (
    <aside
      aria-labelledby="first-run-guide-title"
      className="rounded-2xl border border-brand/30 bg-brand-tint p-4 shadow-xs"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="first-run-guide-title" className="text-lg font-bold text-brand">
          {t('guideTitle')}
        </h2>
        <button
          type="button"
          onClick={onDismiss}
          className="min-h-[44px] rounded-xl border border-brand bg-surface px-4 text-base font-bold text-brand hover:bg-bg"
        >
          {t('guideDismissBtn')}
        </button>
      </div>

      <ol className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
        {steps.map((step) => (
          <li
            key={step.label}
            className="flex items-center gap-2 rounded-xl border border-border bg-surface px-3 py-2 text-base font-semibold text-ink"
          >
            {step.icon}
            <span>{step.label}</span>
          </li>
        ))}
      </ol>
    </aside>
  );
}
