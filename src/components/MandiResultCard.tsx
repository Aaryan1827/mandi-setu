import type { PluralTranslator, Translator } from '../i18n';
import { formatInr } from '../lib/format';
import type { MandiCardViewModel } from '../lib/marketCatalog';
import type { Language } from '../lib/types';
import { AlertTriangleIcon, CheckIcon, SparkleIcon, VolumeIcon } from './Icons';

interface MandiResultCardProps {
  card: MandiCardViewModel;
  quantity: number;
  isBest: boolean;
  language: Language;
  speechSupported: boolean;
  onListen: (card: MandiCardViewModel) => void;
  onOpenAdvice?: () => void;
  t: Translator;
  tPlural: PluralTranslator;
}

/**
 * Sunlight-readable mandi realization card showing rate x qty, terracotta deductions,
 * green take-home box, verified metadata, staleness chip, and speech summary button.
 */
export function MandiResultCard({
  card,
  quantity,
  isBest,
  language,
  speechSupported,
  onListen,
  onOpenAdvice,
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

        <div className="flex items-baseline justify-between border-b border-border pb-2 text-base">
          <span className="font-medium text-ink-muted">
            {t('rateTimesQtyLabel')} ({formatInr(card.row.modalPrice, language)} × {quantity})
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
            <span className="text-base font-bold text-ink">{t('takeHomeLabel')}</span>
            <span className="text-[28px] leading-tight font-bold text-cash sm:text-[32px]">
              {formatInr(card.netRealization, language)}
            </span>
          </div>
          <p className="mt-1 text-base font-semibold text-ink-muted">
            {formatInr(card.perQuintalNet, language)} {t('perQuintalLabel')}
          </p>
        </div>
      </div>

      <div className="mt-4 space-y-3 border-t border-border pt-3">
        <p className="text-base text-ink-muted">
          <strong className="font-semibold text-verified">{t('verifiedMetaPrefix')}:</strong>{' '}
          {card.row.grade} • {card.row.unit} • {card.row.date} • {card.row.source}
        </p>

        {speechSupported && (
          <button
            type="button"
            onClick={() => onListen(card)}
            className="inline-flex min-h-[56px] w-full items-center justify-center gap-2 rounded-2xl border border-brand bg-surface px-4 text-base font-bold text-brand hover:bg-brand-tint"
          >
            <VolumeIcon />
            <span>{t('listenSummaryBtn')}</span>
          </button>
        )}
      </div>
    </article>
  );
}
