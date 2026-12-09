/**
 * Sunlight-readable mandi result card with verified provenance, editable estimate labels,
 * "Why this ranking?" explainability, and selling-request CTA on the top card.
 */
import type { PluralTranslator, Translator } from '../i18n/index.js';
import type { RankingExplanation } from '../lib/explainability.js';
import { formatInr } from '../lib/format.js';
import type { MandiCardViewModel } from '../lib/marketCatalog.js';
import type { Language } from '../types/index.js';
import {
  AlertTriangleIcon,
  CheckIcon,
  ShieldIcon,
  SparkleIcon,
  TruckIcon,
  VolumeIcon,
} from './Icons.js';

interface MandiResultCardProps {
  card: MandiCardViewModel;
  quantity: number;
  isBest: boolean;
  language: Language;
  speechSupported: boolean;
  explanation?: RankingExplanation | null;
  onListen: (card: MandiCardViewModel) => void;
  onOpenAdvice?: () => void;
  onCreateRequest?: (card: MandiCardViewModel) => void;
  t: Translator;
  tPlural: PluralTranslator;
}

function CardHeader({
  card,
  isBest,
  onOpenAdvice,
  t,
}: {
  card: MandiCardViewModel;
  isBest: boolean;
  onOpenAdvice?: () => void;
  t: Translator;
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-2">
      <h3 className="text-xl font-bold text-ink">
        {card.row.market} {t('mandiSuffix')} - {card.distanceKm} {t('distanceUnit')}
      </h3>
      <div className="flex flex-wrap items-center gap-2">
        {isBest && (
          <span className="inline-flex items-center gap-1 rounded-full bg-brand px-3 py-1 text-base font-bold text-surface">
            <CheckIcon className="h-4 w-4" />
            <span>{t('bestNetBadge')}</span>
          </span>
        )}
        {isBest && onOpenAdvice && (
          <button
            type="button"
            onClick={onOpenAdvice}
            className="inline-flex min-h-[40px] items-center gap-1 rounded-full border border-ai bg-ai-bg px-3 py-1 text-base font-bold text-ai hover:opacity-90"
          >
            <SparkleIcon className="h-4 w-4" />
            <span>{t('checkAiAdviceBtn')}</span>
          </button>
        )}
        {card.stale && (
          <span
            title={card.staleMessage ?? undefined}
            className="inline-flex items-center gap-1 rounded-full border border-pool bg-pool-bg px-3 py-1 text-base font-bold text-pool-ink"
          >
            <AlertTriangleIcon className="h-4 w-4" />
            <span>{t('staleWarningChip')}</span>
          </span>
        )}
      </div>
    </div>
  );
}

function ProvenanceDisclosure({ card, t }: { card: MandiCardViewModel; t: Translator }) {
  const freshnessText = t('verifiedSourceDate')
    .replace('{source}', card.row.source)
    .replace('{date}', card.row.date);
  return (
    <details className="rounded-xl border border-border bg-bg p-2.5 text-base">
      <summary className="cursor-pointer font-semibold text-verified">
        {t('dataDetailsToggle')} — {freshnessText}
      </summary>
      <dl className="mt-2 space-y-1 text-ink">
        <div className="flex justify-between gap-2">
          <dt className="text-ink-muted">{t('colMarket')}</dt>
          <dd className="font-semibold">{card.row.market}</dd>
        </div>
        <div className="flex justify-between gap-2">
          <dt className="text-ink-muted">{t('colCommodityGrade')}</dt>
          <dd className="font-semibold">
            {card.row.commodity} / {card.row.grade} / {card.row.unit}
          </dd>
        </div>
        <div className="flex justify-between gap-2">
          <dt className="text-ink-muted">{t('freshnessLabel')}</dt>
          <dd className="font-semibold">{card.row.date}</dd>
        </div>
        <div className="flex justify-between gap-2">
          <dt className="text-ink-muted">{t('colProvenance')}</dt>
          <dd className="font-semibold">{card.row.source}</dd>
        </div>
      </dl>
    </details>
  );
}

/**
 * Displays verified modal rate, terracotta deductions, green estimated take-home box,
 * provenance disclosure, explainability ("Why this ranking?"), and action buttons.
 */
export function MandiResultCard({
  card,
  quantity,
  isBest,
  language,
  speechSupported,
  explanation,
  onListen,
  onOpenAdvice,
  onCreateRequest,
  t,
  tPlural,
}: MandiResultCardProps) {
  return (
    <article
      className={`flex flex-col justify-between rounded-2xl border-2 bg-surface p-4 shadow-sm sm:p-5 ${
        isBest ? 'border-brand' : 'border-border'
      }`}
    >
      <div className="space-y-3">
        <CardHeader card={card} isBest={isBest} onOpenAdvice={onOpenAdvice} t={t} />
        <div className="flex items-baseline justify-between border-b border-border pb-2 text-base">
          <span className="inline-flex items-center gap-1 font-medium text-verified">
            <ShieldIcon className="h-4 w-4" />
            <span>
              {t('rateTimesQtyLabel')} ({formatInr(card.row.modalPrice, language)} × {quantity})
            </span>
          </span>
          <span className="text-lg font-bold text-ink">
            {formatInr(card.grossRevenue, language)}
          </span>
        </div>

        <dl className="space-y-1.5 text-base font-medium text-deduction">
          <div className="flex items-center justify-between">
            <dt>
              {t('deductionTransport')} ({tPlural('trips', card.trips)})
            </dt>
            <dd>− {formatInr(card.transportCost, language)}</dd>
          </div>
          <div className="flex items-center justify-between">
            <dt>{t('deductionHandling')}</dt>
            <dd>− {formatInr(card.handlingCost, language)}</dd>
          </div>
          <div className="flex items-center justify-between">
            <dt>{t('deductionCommission')}</dt>
            <dd>− {formatInr(card.commissionCost, language)}</dd>
          </div>
        </dl>

        <div className="rounded-xl border border-cash/30 bg-cash-bg p-3.5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <span className="block text-base font-bold text-ink">{t('takeHomeLabel')}</span>
              <span className="text-base font-medium text-ink-muted">
                {t('estimatedEditableLabel')}
              </span>
            </div>
            <span className="text-[28px] leading-tight font-bold text-cash sm:text-[32px]">
              {formatInr(card.netRealization, language)}
            </span>
          </div>
          <p className="mt-1 text-base font-semibold text-ink-muted">
            {formatInr(card.perQuintalNet, language)} {t('perQuintalLabel')}
          </p>
        </div>

        {isBest && explanation && (
          <details className="rounded-xl border border-brand/30 bg-brand-tint p-3 text-base">
            <summary className="cursor-pointer font-bold text-brand">
              {t('whyRankingTitle')}
            </summary>
            <p className="mt-2 font-semibold text-ink">{explanation.headline}</p>
            <ul className="mt-1 list-disc space-y-0.5 pl-5 text-ink">
              {explanation.costLines.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
            <p className="mt-1.5 font-semibold text-brand">{explanation.comparisonLine}</p>
          </details>
        )}
      </div>

      <div className="mt-4 space-y-2.5 border-t border-border pt-3">
        <ProvenanceDisclosure card={card} t={t} />
        {isBest && onCreateRequest && (
          <button
            type="button"
            onClick={() => onCreateRequest(card)}
            className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-brand px-4 text-base font-bold text-surface hover:opacity-95"
          >
            <TruckIcon className="h-4 w-4" />
            <span>{t('createSellingRequestBtn')}</span>
          </button>
        )}
        {speechSupported && (
          <button
            type="button"
            onClick={() => onListen(card)}
            className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl border border-brand bg-surface px-4 text-base font-bold text-brand hover:bg-brand-tint"
          >
            <VolumeIcon />
            <span>{isBest ? t('readThisAloudBtn') : t('listenSummaryBtn')}</span>
          </button>
        )}
      </div>
    </article>
  );
}
