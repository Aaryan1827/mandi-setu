import type { TranslationKeys } from '../i18n';
import { formatInr } from '../lib/format';
import type { Language, RealizationResult } from '../lib/types';

interface MandiComparisonTableProps {
  results: readonly RealizationResult[];
  language: Language;
  t: Record<TranslationKeys, string>;
}

/**
 * Renders verified mandi quotes alongside computed net-realization estimates.
 */
export function MandiComparisonTable({ results, language, t }: MandiComparisonTableProps) {
  return (
    <section
      aria-labelledby="verified-table-heading"
      className="rounded-xl border border-stone-200 bg-white p-5 shadow-xs sm:p-6"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h2 id="verified-table-heading" className="text-xl font-semibold text-stone-900">
          {t.verifiedTableHeading}
        </h2>
        <span className="inline-flex items-center rounded-full border border-emerald-700 bg-emerald-800 px-3 py-1 text-base font-medium text-white">
          ✓ {t.verifiedBadge}
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-base">
          <caption className="sr-only">{t.verifiedTableHeading}</caption>
          <thead>
            <tr className="border-b-2 border-stone-300 bg-stone-100 text-stone-900">
              <th scope="col" className="px-3 py-3 font-semibold">
                {t.colMarket}
              </th>
              <th scope="col" className="px-3 py-3 font-semibold">
                {t.colCommodityGrade}
              </th>
              <th scope="col" className="px-3 py-3 font-semibold">
                {t.colVerifiedPrice}
              </th>
              <th scope="col" className="px-3 py-3 font-semibold">
                {t.colDeductions}
              </th>
              <th scope="col" className="px-3 py-3 font-semibold">
                {t.colEstimatedNet}
              </th>
              <th scope="col" className="px-3 py-3 font-semibold">
                {t.colProvenance}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-200">
            {results.map((row, index) => {
              const isTop = index === 0;
              return (
                <tr key={row.quote.id} className={isTop ? 'bg-emerald-50/50' : 'bg-white'}>
                  <td className="px-3 py-3 align-top">
                    <div className="font-semibold text-stone-900">{row.quote.market}</div>
                    <div className="text-stone-700">
                      {row.quote.district}, {row.quote.state} ({row.quote.distanceKm}{' '}
                      {t.distanceUnit})
                    </div>
                    {isTop && (
                      <span className="mt-1 inline-block rounded-md border border-emerald-700 bg-emerald-100 px-2 py-0.5 text-base font-semibold text-emerald-950">
                        ★ {t.topRankLabel}
                      </span>
                    )}
                  </td>

                  <td className="px-3 py-3 align-top text-stone-800">
                    <div className="font-medium">{row.quote.commodity}</div>
                    <div>{row.quote.grade}</div>
                    <div className="text-stone-700">{row.quote.unit}</div>
                  </td>

                  <td className="px-3 py-3 align-top text-stone-900">
                    <div className="font-semibold">
                      {formatInr(row.quote.modalPricePerQuintal, language)}
                    </div>
                    <div className="text-stone-700">
                      {formatInr(row.quote.minPricePerQuintal, language)} –{' '}
                      {formatInr(row.quote.maxPricePerQuintal, language)}
                    </div>
                  </td>

                  <td className="px-3 py-3 align-top text-stone-800">
                    <div className="font-medium">{formatInr(row.totalCosts, language)}</div>
                    <div className="text-stone-700">
                      {formatInr(row.transportCost, language)} +{' '}
                      {formatInr(row.mandiDeduction, language)} ({row.quote.mandiFeePercent}%{' '}
                      {t.feeLabel}) + {formatInr(row.handlingCost, language)}
                    </div>
                  </td>

                  <td className="px-3 py-3 align-top">
                    <div className="font-bold text-emerald-900">
                      {formatInr(row.estimatedNetRealization, language)}
                    </div>
                    <div className="text-stone-700">
                      ({formatInr(row.minEstimatedNet, language)} –{' '}
                      {formatInr(row.maxEstimatedNet, language)})
                    </div>
                  </td>

                  <td className="px-3 py-3 align-top text-stone-800">
                    <div className="font-medium">{row.quote.date}</div>
                    <div className="text-stone-700">{row.quote.source}</div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
