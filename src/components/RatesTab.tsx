/**
 * Rates tab container: CropSelector, WeightStepper, DataLegend, AI advice CTA, and MandiResultCards.
 */
import type { PriceSourceMode } from '../hooks/usePrices.js';
import type { PluralTranslator, Translator } from '../i18n/index.js';
import type { RankingExplanation } from '../lib/explainability.js';
import type { MandiCardViewModel } from '../lib/marketCatalog.js';
import type { Language, SupportedCrop } from '../types/index.js';
import type { CropPriceSummary } from './CropSelector.js';
import { CropSelector } from './CropSelector.js';
import { DataLegend } from './DataLegend.js';
import { ShieldIcon, SparkleIcon } from './Icons.js';
import { MandiResultCard } from './MandiResultCard.js';
import { WeightStepper, type LogisticsInputs } from './WeightStepper.js';

interface RatesTabProps {
  crop: SupportedCrop;
  inputs: LogisticsInputs;
  grades: readonly string[];
  validationErrors: readonly string[];
  priceRanges: Partial<Record<SupportedCrop, CropPriceSummary>>;
  priceMode: PriceSourceMode;
  priceUpdatedDate: string;
  cards: readonly MandiCardViewModel[];
  excludedMarkets: readonly string[];
  explanation: RankingExplanation | null;
  language: Language;
  speechSupported: boolean;
  onSelectCrop: (crop: SupportedCrop) => void;
  onInputChange: <K extends keyof LogisticsInputs>(field: K, value: LogisticsInputs[K]) => void;
  onOpenAdvice: () => void;
  onSpeakCard: (card: MandiCardViewModel) => void;
  onCreateRequest: (card: MandiCardViewModel) => void;
  t: Translator;
  tPlural: PluralTranslator;
}

/**
 * Renders the primary comparison tab with verified vs estimated legend and explainability.
 */
export function RatesTab(props: RatesTabProps) {
  const {
    crop,
    inputs,
    grades,
    validationErrors,
    priceRanges,
    priceMode,
    priceUpdatedDate,
    cards,
    excludedMarkets,
    explanation,
    language,
    speechSupported,
    onSelectCrop,
    onInputChange,
    onOpenAdvice,
    onSpeakCard,
    onCreateRequest,
    t,
    tPlural,
  } = props;

  const badgeText =
    priceMode === 'live'
      ? t('liveDataBadge').replace('{date}', priceUpdatedDate || '—')
      : t('offlineDataBadge');

  return (
    <>
      <CropSelector
        selectedCrop={crop}
        priceRanges={priceRanges}
        language={language}
        onSelectCrop={onSelectCrop}
        t={t}
      />

      <WeightStepper
        inputs={inputs}
        grades={grades}
        validationErrors={validationErrors}
        onChange={onInputChange}
        t={t}
      />

      <section aria-labelledby="results-heading" aria-live="polite" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="results-heading" className="text-xl font-bold text-ink">
            {t('resultsHeading')}
          </h2>

          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-base font-bold ${
                priceMode === 'live'
                  ? 'border-verified bg-verified-bg text-verified'
                  : 'border-border bg-surface text-ink-muted'
              }`}
            >
              <ShieldIcon className="h-4 w-4" />
              <span>{badgeText}</span>
            </span>
            <span className="text-base font-semibold text-ink-muted">
              {t('estimatesNotGuaranteedNote')}
            </span>
          </div>
        </div>

        <DataLegend t={t} />

        <div className="space-y-1.5">
          <button
            type="button"
            onClick={onOpenAdvice}
            className="ai-cta-glow inline-flex min-h-[56px] w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-brand to-brand-light px-6 text-base font-bold text-surface transition hover:opacity-95 sm:w-auto"
          >
            <SparkleIcon />
            <span>{t('checkAiAdviceBtn')}</span>
          </button>
          <p className="text-base font-medium text-ink-muted">{t('aiAdviceCaption')}</p>
        </div>

        {excludedMarkets.length > 0 && (
          <p className="rounded-xl border border-border bg-surface px-3.5 py-2 text-base text-ink-muted">
            {t('excludedMarketsNote').replace(
              '{markets}',
              `${excludedMarkets.join(', ')} (${t('distanceUnavailable')})`,
            )}
          </p>
        )}

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {cards.map((card, index) => (
            <MandiResultCard
              key={card.id}
              card={card}
              quantity={inputs.quantity}
              isBest={index === 0}
              language={language}
              speechSupported={speechSupported}
              explanation={index === 0 ? explanation : null}
              onListen={onSpeakCard}
              onOpenAdvice={index === 0 ? onOpenAdvice : undefined}
              onCreateRequest={index === 0 ? onCreateRequest : undefined}
              t={t}
              tPlural={tPlural}
            />
          ))}
        </div>
      </section>
    </>
  );
}
