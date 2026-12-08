import { useState } from 'react';
import type { TranslationKeys } from '../i18n';
import { fetchAiAdvisory } from '../lib/adviseClient';
import type {
  AdviseResponsePayload,
  Language,
  RealizationInput,
  RealizationResult,
} from '../lib/types';

interface AiAdvisorPanelProps {
  commodity: string;
  language: Language;
  input: RealizationInput;
  farmerNotes: string;
  results: readonly RealizationResult[];
  hasValidationErrors: boolean;
  t: Record<TranslationKeys, string>;
}

/**
 * Lazy-loaded panel for requesting and displaying non-binding Gemini market advisory.
 * Strictly separated from verified market data.
 */
export default function AiAdvisorPanel({
  commodity,
  language,
  input,
  farmerNotes,
  results,
  hasValidationErrors,
  t,
}: AiAdvisorPanelProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [advisory, setAdvisory] = useState<AdviseResponsePayload | null>(null);

  async function handleRequestAdvice() {
    if (hasValidationErrors || results.length === 0) {
      setError(t.fixInputsMessage);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const response = await fetchAiAdvisory({
        commodity,
        language,
        input,
        farmerNotes,
        topMarkets: results.slice(0, 6).map((r) => ({
          market: r.quote.market,
          state: r.quote.state,
          grade: r.quote.grade,
          unit: r.quote.unit,
          modalPricePerQuintal: r.quote.modalPricePerQuintal,
          distanceKm: r.quote.distanceKm,
          estimatedNetRealization: r.estimatedNetRealization,
          date: r.quote.date,
          source: r.quote.source,
        })),
      });
      setAdvisory(response);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unknown error';
      setError(msg);
    } finally {
      setLoading(false);
    }
  }

  return (
    <section
      aria-labelledby="ai-section-heading"
      className="rounded-xl border-2 border-amber-300 bg-amber-50/60 p-5 sm:p-6"
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 id="ai-section-heading" className="text-xl font-semibold text-stone-900">
          {t.aiSectionHeading}
        </h2>
        <span className="inline-flex items-center rounded-full border border-amber-800 bg-amber-100 px-3 py-1 text-base font-semibold text-amber-950">
          ✦ {t.aiBadge}
        </span>
      </div>

      <p className="mb-4 text-base text-stone-800">{t.aiSectionDesc}</p>

      <button
        type="button"
        onClick={handleRequestAdvice}
        disabled={loading}
        className="min-h-11 rounded-lg bg-emerald-800 px-5 py-2.5 text-base font-semibold text-white hover:bg-emerald-900 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {loading ? t.loadingAiButton : t.askAiButton}
      </button>

      <div aria-live="polite" className="mt-4">
        {error && (
          <div
            role="alert"
            className="rounded-lg border border-red-300 bg-red-50 p-4 text-base text-red-900"
          >
            <strong className="font-semibold">{t.aiErrorPrefix}</strong> {error}
          </div>
        )}

        {!error && !advisory && !loading && (
          <p className="text-base text-stone-700">{t.aiEmptyPrompt}</p>
        )}

        {advisory && (
          <div className="space-y-4 rounded-lg border border-amber-200 bg-white p-4 sm:p-5">
            {advisory.cached && (
              <span className="inline-block rounded-md border border-stone-300 bg-stone-100 px-2.5 py-0.5 text-base font-medium text-stone-800">
                {t.cachedResultBadge}
              </span>
            )}

            <p className="text-base leading-relaxed text-stone-900">{advisory.summary}</p>

            {advisory.keyRisks.length > 0 && (
              <div>
                <h3 className="mb-2 text-lg font-semibold text-stone-900">{t.aiKeyRisksTitle}</h3>
                <ul className="list-disc space-y-1 pl-5 text-base text-stone-800">
                  {advisory.keyRisks.map((risk) => (
                    <li key={risk}>{risk}</li>
                  ))}
                </ul>
              </div>
            )}

            {advisory.actionChecklist.length > 0 && (
              <div>
                <h3 className="mb-2 text-lg font-semibold text-stone-900">{t.aiChecklistTitle}</h3>
                <ul className="list-disc space-y-1 pl-5 text-base text-stone-800">
                  {advisory.actionChecklist.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            )}

            <p className="border-t border-stone-200 pt-3 text-base font-medium text-amber-950">
              {advisory.disclaimer}
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
