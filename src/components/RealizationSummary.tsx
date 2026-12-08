import type { TranslationKeys } from '../i18n';
import { formatInr } from '../lib/format';
import type { Language, RealizationResult } from '../lib/types';

interface RealizationSummaryProps {
  topResult: RealizationResult | undefined;
  language: Language;
  t: Record<TranslationKeys, string>;
}

/**
 * Displays high-level estimated net-realization KPIs with explicit non-guarantee framing.
 */
export function RealizationSummary({ topResult, language, t }: RealizationSummaryProps) {
  if (!topResult) {
    return null;
  }

  return (
    <section
      aria-labelledby="summary-heading"
      aria-live="polite"
      className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-5 sm:p-6"
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 id="summary-heading" className="text-xl font-semibold text-emerald-950">
          {t.bestOptionLabel}: {topResult.quote.market}
        </h2>
        <span className="inline-flex items-center rounded-full border border-emerald-700 bg-emerald-800 px-3 py-1 text-base font-medium text-white">
          ✓ {t.verifiedBadge}
        </span>
      </div>

      <p className="mb-4 text-base text-stone-800">{t.estimateDisclaimer}</p>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-lg border border-emerald-200 bg-white p-4">
          <p className="text-base font-medium text-stone-700">{t.netRealizationLabel}</p>
          <p className="mt-1 text-2xl font-bold text-emerald-900">
            {formatInr(topResult.estimatedNetRealization, language)}
          </p>
        </div>

        <div className="rounded-lg border border-emerald-200 bg-white p-4">
          <p className="text-base font-medium text-stone-700">{t.netRangeLabel}</p>
          <p className="mt-1 text-lg font-semibold text-stone-900">
            {formatInr(topResult.minEstimatedNet, language)} –{' '}
            {formatInr(topResult.maxEstimatedNet, language)}
          </p>
        </div>

        <div className="rounded-lg border border-emerald-200 bg-white p-4">
          <p className="text-base font-medium text-stone-700">{t.netPerQuintalLabel}</p>
          <p className="mt-1 text-xl font-bold text-stone-900">
            {formatInr(topResult.netPerQuintal, language)}
          </p>
        </div>

        <div className="rounded-lg border border-emerald-200 bg-white p-4">
          <p className="text-base font-medium text-stone-700">{t.effectiveQtyLabel}</p>
          <p className="mt-1 text-xl font-bold text-stone-900">
            {topResult.effectiveQuantityQuintals} qtl
          </p>
        </div>
      </div>
    </section>
  );
}
