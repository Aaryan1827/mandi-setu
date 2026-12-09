import { useMemo, useState } from 'react';
import { SAMPLE_BUYERS } from '../data/community';
import type { Translator } from '../i18n';
import { formatInr } from '../lib/format';
import type { MandiCardViewModel } from '../lib/marketCatalog';
import { calculatePoolComparison } from '../lib/pool';
import type { Language } from '../lib/types';
import { CheckIcon, ShieldIcon, TruckIcon } from './Icons';

interface GroupPoolTabProps {
  topCard: MandiCardViewModel | undefined;
  quantity: number;
  truckCapacity: number;
  transportCostPerTrip: number;
  language: Language;
  t: Translator;
}

const POOL_FILLED_QTL = 6.5;
const POOL_CAPACITY_QTL = 10;

/**
 * Lazy-loaded Group Pool tab: FPO Truck Pool card (marigold header, accessible progressbar,
 * capacity-aware pool math) + Buyer Discovery.
 */
export default function GroupPoolTab({
  topCard,
  quantity,
  truckCapacity,
  transportCostPerTrip,
  language,
  t,
}: GroupPoolTabProps) {
  const [joinedPool, setJoinedPool] = useState(false);

  const fillPercent = Math.round((POOL_FILLED_QTL / POOL_CAPACITY_QTL) * 100);
  const distanceKm = topCard?.distanceKm ?? 0;
  const transportPerKm = distanceKm > 0 ? transportCostPerTrip / distanceKm : 0;

  const poolCalc = useMemo(
    () =>
      calculatePoolComparison({
        qty: quantity,
        cap: Math.min(POOL_CAPACITY_QTL, Math.max(1, truckCapacity)),
        poolFilled: POOL_FILLED_QTL,
        transportPerKm,
        distanceKm,
        grossRevenue: topCard?.grossRevenue ?? 0,
        handlingCost: topCard?.handlingCost ?? 0,
        commissionCost: topCard?.commissionCost ?? 0,
      }),
    [quantity, truckCapacity, transportPerKm, distanceKm, topCard],
  );

  const capacityNotice =
    poolCalc.remainingSpace === 0
      ? t('poolFullNote')
      : poolCalc.overflowQty > 0
        ? t('poolFitsPartNote')
            .replace('{fit}', String(poolCalc.fitQty))
            .replace('{overflow}', String(poolCalc.overflowQty))
        : null;

  const formulaSummary = t('poolFormulaSummary')
    .replace('{solo}', formatInr(poolCalc.soloTransport, language))
    .replace('{qty}', String(quantity))
    .replace('{cap}', String(POOL_CAPACITY_QTL))
    .replace('{truckCost}', formatInr(poolCalc.truckCost, language))
    .replace('{fit}', String(poolCalc.fitQty))
    .replace('{pooled}', formatInr(poolCalc.pooledTransport, language))
    .replace('{saving}', formatInr(poolCalc.saving, language));

  return (
    <div className="space-y-6">
      {/* FPO Truck Pool Card */}
      <section
        aria-labelledby="fpo-pool-heading"
        className="overflow-hidden rounded-2xl border-2 border-pool bg-surface shadow-sm"
      >
        <div className="bg-pool px-5 py-4 text-pool-ink">
          <div className="flex items-center gap-2">
            <TruckIcon className="h-6 w-6" />
            <h2 id="fpo-pool-heading" className="text-xl font-bold">
              {t('fpoPoolTitle')}
            </h2>
          </div>
          <p className="mt-1 text-base font-semibold">{t('poolTargetMarket')}</p>
        </div>

        <div className="space-y-4 p-5">
          <p className="text-base text-ink">{t('fpoPoolSubtitle')}</p>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-base font-bold text-ink">
              <span>{t('fpoProgressText')}</span>
              <span>{fillPercent}%</span>
            </div>
            <div
              role="progressbar"
              aria-valuenow={POOL_FILLED_QTL}
              aria-valuemin={0}
              aria-valuemax={POOL_CAPACITY_QTL}
              aria-label={t('fpoProgressText')}
              className="h-5 w-full overflow-hidden rounded-full border border-border bg-bg"
            >
              <div
                className="h-full rounded-full bg-pool transition-all"
                style={{ width: `${fillPercent}%` }}
              />
            </div>
          </div>

          {capacityNotice && (
            <p className="rounded-xl border border-pool bg-pool-bg px-3.5 py-2 text-base font-semibold text-pool-ink">
              {capacityNotice}
            </p>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-border bg-bg p-3.5">
              <p className="text-base font-medium text-ink-muted">{t('soloNetLabel')}</p>
              <p className="mt-1 text-xl font-bold text-ink">
                {formatInr(poolCalc.netSolo, language)}
              </p>
            </div>
            <div className="rounded-xl border border-cash/30 bg-cash-bg p-3.5">
              <p className="text-base font-medium text-ink-muted">{t('pooledNetLabel')}</p>
              <p className="mt-1 text-[28px] leading-tight font-bold text-cash">
                {formatInr(poolCalc.netPooled, language)}
              </p>
            </div>
            <div className="rounded-xl border border-pool bg-pool-bg p-3.5">
              <p className="text-base font-semibold text-pool-ink">{t('poolSavingsLabel')}</p>
              <p className="mt-1 text-xl font-bold text-pool-ink">
                + {formatInr(poolCalc.saving, language)}
              </p>
            </div>
          </div>

          <details className="rounded-xl border border-border bg-bg p-3">
            <summary className="cursor-pointer text-base font-bold text-ink">
              {t('howCalculatedTitle')}
            </summary>
            <p className="mt-2 text-base text-ink-muted">{formulaSummary}</p>
          </details>

          <button
            type="button"
            aria-pressed={joinedPool}
            onClick={() => setJoinedPool((prev) => !prev)}
            className={`inline-flex min-h-[56px] w-full items-center justify-center gap-2 rounded-2xl px-5 text-base font-bold transition sm:w-auto ${
              joinedPool
                ? 'border-2 border-brand bg-brand-tint text-brand'
                : 'bg-brand text-surface hover:opacity-95'
            }`}
          >
            {joinedPool ? <CheckIcon /> : <TruckIcon />}
            <span>{joinedPool ? t('joinedPoolBtn') : t('joinPoolBtn')}</span>
          </button>

          <p className="text-base text-ink-muted">{t('estimatesNotGuaranteedNote')}</p>
        </div>
      </section>

      {/* Buyer Discovery */}
      <section aria-labelledby="buyers-heading" className="space-y-3">
        <div>
          <h2 id="buyers-heading" className="text-xl font-bold text-ink">
            {t('buyerDiscoveryTitle')}
          </h2>
          <p className="text-base text-ink-muted">{t('buyerDiscoverySubtitle')}</p>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {SAMPLE_BUYERS.map((buyer) => (
            <article
              key={buyer.id}
              className="rounded-2xl border border-border bg-surface p-4 shadow-sm"
            >
              <div className="mb-2 flex items-start justify-between gap-2">
                <h3 className="text-lg font-bold text-ink">{buyer.name}</h3>
                <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-verified-bg px-2.5 py-0.5 text-base font-bold text-verified">
                  <ShieldIcon className="h-4 w-4" />
                  <span>{t('buyerVerifiedBadge')}</span>
                </span>
              </div>
              <p className="text-base text-ink-muted">
                {buyer.location} • {buyer.crops}
              </p>
              <dl className="mt-3 space-y-1 text-base">
                <div className="flex justify-between">
                  <dt className="text-ink-muted">{t('buyerPriceRangeLabel')}</dt>
                  <dd className="font-bold text-ink">{buyer.indicativePrice}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-ink-muted">{t('buyerCapacityLabel')}</dt>
                  <dd className="font-semibold text-ink">{buyer.capacityRange}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-ink-muted">{t('buyerPaymentTermsLabel')}</dt>
                  <dd className="font-semibold text-ink">{buyer.paymentTerms}</dd>
                </div>
              </dl>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
