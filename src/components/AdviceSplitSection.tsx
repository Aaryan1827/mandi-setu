/**
 * Lazy-loaded container separating Verified Data (navy/shield) from AI Suggestion (amber/sparkle).
 */
import { useCallback, useEffect, useState } from 'react';
import { API_CONFIG, DEFAULT_LOGISTICS, INPUT_LIMITS } from '../config/constants.js';
import type { Translator } from '../i18n/index.js';
import { fetchAiAdvisory } from '../lib/adviseClient.js';
import { formatInr } from '../lib/format.js';
import type { MandiCardViewModel } from '../lib/marketCatalog.js';
import type { AdviseResponsePayload, Language, SupportedCrop } from '../types/index.js';
import { AdviceResultBody } from './AdviceResultBody.js';
import { ShieldIcon, SparkleIcon } from './Icons.js';

interface AdviceSplitSectionProps {
  crop: SupportedCrop;
  language: Language;
  quantity: number;
  transportCostPerTrip: number;
  handlingPerUnit: number;
  farmerNotes: string;
  cards: readonly MandiCardViewModel[];
  hasValidationErrors: boolean;
  t: Translator;
}

function VerifiedDataCard({
  topCard,
  language,
  t,
}: {
  topCard: MandiCardViewModel | undefined;
  language: Language;
  t: Translator;
}) {
  return (
    <article className="rounded-2xl border-2 border-verified bg-verified-bg p-5 shadow-sm">
      <span className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-verified px-3 py-1 text-base font-bold text-surface">
        <ShieldIcon className="h-4 w-4" />
        <span>{t('verifiedBadge')}</span>
      </span>
      <h2 className="text-xl font-bold text-verified">{t('verifiedCardTitle')}</h2>
      <p className="mt-2 text-base text-ink">{t('verifiedCardBody')}</p>
      {topCard && (
        <dl className="mt-4 space-y-1.5 rounded-xl border border-verified/25 bg-surface p-3.5 text-base">
          <div className="flex justify-between gap-2">
            <dt className="font-semibold text-ink-muted">{t('colMarket')}</dt>
            <dd className="font-bold text-ink">{topCard.row.market}</dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt className="font-semibold text-ink-muted">{t('colCommodityGrade')}</dt>
            <dd className="font-bold text-ink">
              {topCard.row.commodity} ({topCard.row.grade}) • {topCard.row.unit}
            </dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt className="font-semibold text-ink-muted">{t('colVerifiedPrice')}</dt>
            <dd className="font-bold text-ink">
              {formatInr(topCard.row.modalPrice, language)} (
              {formatInr(topCard.row.minPrice, language)}–
              {formatInr(topCard.row.maxPrice, language)})
            </dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt className="font-semibold text-ink-muted">{t('colProvenance')}</dt>
            <dd className="text-right font-medium text-ink">
              {topCard.row.date} • {topCard.row.source}
            </dd>
          </div>
        </dl>
      )}
    </article>
  );
}

/** Displays Verified Data and AI Suggestion as two strictly separated cards. */
export default function AdviceSplitSection(props: AdviceSplitSectionProps) {
  const {
    crop,
    language,
    quantity,
    transportCostPerTrip,
    handlingPerUnit,
    farmerNotes,
    cards,
    hasValidationErrors,
    t,
  } = props;
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [advisory, setAdvisory] = useState<AdviseResponsePayload | null>(null);

  const handleAskAi = useCallback(
    async (bypassCache = false) => {
      if (hasValidationErrors || cards.length === 0) {
        setError(t('fixInputsMessage'));
        return;
      }
      setLoading(true);
      setError(null);
      try {
        const result = await fetchAiAdvisory(
          {
            commodity: crop,
            language,
            input: {
              quantityQuintals: quantity,
              transportRatePerKmPerQuintal: Math.min(
                INPUT_LIMITS.transportRatePerKmPerQuintal.max,
                Math.max(0, transportCostPerTrip / DEFAULT_LOGISTICS.transportScaleDivisor),
              ),
              handlingCostPerQuintal: Math.min(
                INPUT_LIMITS.handlingCostPerQuintal.max,
                Math.max(0, handlingPerUnit),
              ),
              spoilagePercent: DEFAULT_LOGISTICS.spoilageFallbackPct,
            },
            farmerNotes,
            topMarkets: cards.slice(0, API_CONFIG.factsPreviewCount * 2).map((c) => ({
              market: `${c.row.market} Mandi`,
              state: 'Maharashtra',
              grade: c.row.grade,
              unit: c.row.unit,
              modalPricePerQuintal: c.row.modalPrice,
              distanceKm: c.distanceKm,
              estimatedNetRealization: c.netRealization,
              date: c.row.date,
              source: c.row.source,
            })),
          },
          { bypassCache },
        );
        setAdvisory(result);
      } catch {
        setError(t('aiFriendlyError'));
      } finally {
        setLoading(false);
      }
    },
    [
      hasValidationErrors,
      cards,
      t,
      crop,
      language,
      quantity,
      transportCostPerTrip,
      handlingPerUnit,
      farmerNotes,
    ],
  );

  useEffect(() => {
    void handleAskAi(false);
  }, [handleAskAi]);

  const isFallback = advisory?.source === 'fallback';

  return (
    <section
      aria-label="Market data and AI advisory"
      className="grid grid-cols-1 gap-4 lg:grid-cols-2"
    >
      <VerifiedDataCard topCard={cards[0]} language={language} t={t} />
      <article className="rounded-2xl border-2 border-ai bg-ai-bg p-5 shadow-sm">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-ai px-3 py-1 text-base font-bold text-surface">
            <SparkleIcon className="h-4 w-4" />
            <span>{isFallback ? t('fallbackSummaryBadge') : t('aiBadge')}</span>
          </span>
          <span className="text-base font-bold text-ai">{t('estimatesNotGuaranteedNote')}</span>
        </div>
        <h2 className="text-xl font-bold text-ink">{t('aiCardTitle')}</h2>
        <p className="mt-1.5 text-base text-ink-muted">{t('aiSectionDesc')}</p>
        <button
          type="button"
          onClick={() => void handleAskAi(false)}
          disabled={loading}
          className="mt-4 inline-flex min-h-[56px] w-full items-center justify-center gap-2 rounded-2xl bg-brand px-5 text-base font-bold text-surface hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
        >
          <SparkleIcon />
          <span>{loading ? t('loadingAiButton') : t('askAiButton')}</span>
        </button>
        <div aria-live="polite" className="mt-4">
          {error && (
            <div
              role="alert"
              className="rounded-xl border border-deduction bg-deduction-bg p-3.5 text-base font-semibold text-deduction"
            >
              {error}
            </div>
          )}
          {!error && !advisory && !loading && (
            <p className="text-base text-ink-muted">{t('aiEmptyPrompt')}</p>
          )}
          {advisory && (
            <AdviceResultBody
              advisory={advisory}
              loading={loading}
              onRetryAi={() => void handleAskAi(true)}
              t={t}
            />
          )}
        </div>
      </article>
    </section>
  );
}
