/**
 * Legend distinguishing Verified data, Editable estimates, and AI suggestions.
 */
import type { Translator } from '../i18n/index.js';
import { ShieldIcon, SparkleIcon, TruckIcon } from './Icons.js';

interface DataLegendProps {
  t: Translator;
}

/**
 * Explains the three number labels used across MandiSetu without mixing verified and predicted values.
 */
export function DataLegend({ t }: DataLegendProps) {
  return (
    <div
      aria-label={t('legendTitle')}
      className="flex flex-wrap items-center gap-2 rounded-2xl border border-border bg-surface px-3.5 py-2.5 text-base"
    >
      <span className="font-bold text-ink">{t('legendTitle')}:</span>
      <span className="inline-flex items-center gap-1 rounded-full bg-verified-bg px-2.5 py-0.5 font-semibold text-verified">
        <ShieldIcon className="h-4 w-4" />
        <span>{t('legendVerified')}</span>
      </span>
      <span className="inline-flex items-center gap-1 rounded-full bg-cash-bg px-2.5 py-0.5 font-semibold text-cash">
        <TruckIcon className="h-4 w-4" />
        <span>{t('legendEstimated')}</span>
      </span>
      <span className="inline-flex items-center gap-1 rounded-full bg-ai-bg px-2.5 py-0.5 font-semibold text-ai">
        <SparkleIcon className="h-4 w-4" />
        <span>{t('legendAi')}</span>
      </span>
    </div>
  );
}
