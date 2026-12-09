/**
 * Lazy-loaded Group Pool tab: FPO Truck Pool card + crop/quantity-filtered Buyer Discovery.
 */
import { useMemo, useState } from 'react';
import { POOL_CONFIG } from '../config/constants.js';
import { SAMPLE_BUYERS } from '../data/community.js';
import type { Translator } from '../i18n/index.js';
import { filterBuyersByCropAndQty } from '../lib/buyers.js';
import { formatInr } from '../lib/format.js';
import type { MandiCardViewModel } from '../lib/marketCatalog.js';
import { calculatePoolComparison } from '../lib/pool.js';
import type {
  Language,
  PoolCalculationResult,
  SupportedCrop,
  VerifiedBuyerItem,
} from '../types/index.js';
import { BuyerList } from './BuyerList.js';
import { CheckIcon, TruckIcon } from './Icons.js';

interface GroupPoolTabProps {
  crop: SupportedCrop;
  topCard: MandiCardViewModel | undefined;
  quantity: number;
  truckCapacity: number;
  transportCostPerTrip: number;
  language: Language;
  onJoinPool: (pooledNet: number) => void;
  onSendBuyerRequest: (buyer: VerifiedBuyerItem) => void;
  t: Translator;
}

function getCapacityNotice(calc: PoolCalculationResult, t: Translator): string | null {
  if (calc.remainingSpace === 0) return t('poolFullNote');
  if (calc.overflowQty > 0) {
    return t('poolFitsPartNote')
      .replace('{fit}', String(calc.fitQty))
      .replace('{overflow}', String(calc.overflowQty));
  }
  return null;
}

function PoolComparisonGrid({
  calc,
  language,
  t,
}: {
  calc: PoolCalculationResult;
  language: Language;
  t: Translator;
}) {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
      <div className="rounded-xl border border-border bg-bg p-3.5">
        <p className="text-base font-medium text-ink-muted">{t('soloNetLabel')}</p>
        <p className="mt-1 text-xl font-bold text-ink">{formatInr(calc.netSolo, language)}</p>
      </div>
      <div className="rounded-xl border border-cash/30 bg-cash-bg p-3.5">
        <p className="text-base font-medium text-ink-muted">{t('pooledNetLabel')}</p>
        <p className="mt-1 text-[28px] leading-tight font-bold text-cash">
          {formatInr(calc.netPooled, language)}
        </p>
      </div>
      <div className="rounded-xl border border-pool bg-pool-bg p-3.5">
        <p className="text-base font-semibold text-pool-ink">{t('poolSavingsLabel')}</p>
        <p className="mt-1 text-xl font-bold text-pool-ink">+ {formatInr(calc.saving, language)}</p>
      </div>
    </div>
  );
}

/** Displays FPO Truck Pool capacity-aware comparison and filtered verified-demo buyers. */
export default function GroupPoolTab(props: GroupPoolTabProps) {
  const {
    crop,
    topCard,
    quantity,
    truckCapacity,
    transportCostPerTrip,
    language,
    onJoinPool,
    onSendBuyerRequest,
    t,
  } = props;
  const [joinedPool, setJoinedPool] = useState(false);

  const fillPercent = Math.round(
    (POOL_CONFIG.filledQtl / POOL_CONFIG.capacityQtl) * POOL_CONFIG.percentMultiplier,
  );
  const distanceKm = topCard?.distanceKm ?? 0;
  const transportPerKm = distanceKm > 0 ? transportCostPerTrip / distanceKm : 0;

  const poolCalc = useMemo(
    () =>
      calculatePoolComparison({
        qty: quantity,
        cap: Math.min(POOL_CONFIG.capacityQtl, Math.max(1, truckCapacity)),
        poolFilled: POOL_CONFIG.filledQtl,
        transportPerKm,
        distanceKm,
        grossRevenue: topCard?.grossRevenue ?? 0,
        handlingCost: topCard?.handlingCost ?? 0,
        commissionCost: topCard?.commissionCost ?? 0,
      }),
    [quantity, truckCapacity, transportPerKm, distanceKm, topCard],
  );

  const matchingBuyers = useMemo(
    () => filterBuyersByCropAndQty(SAMPLE_BUYERS, crop, quantity),
    [crop, quantity],
  );
  const capacityNotice = getCapacityNotice(poolCalc, t);
  const formulaSummary = t('poolFormulaSummary')
    .replace('{solo}', formatInr(poolCalc.soloTransport, language))
    .replace('{qty}', String(quantity))
    .replace('{cap}', String(POOL_CONFIG.capacityQtl))
    .replace('{truckCost}', formatInr(poolCalc.truckCost, language))
    .replace('{fit}', String(poolCalc.fitQty))
    .replace('{pooled}', formatInr(poolCalc.pooledTransport, language))
    .replace('{saving}', formatInr(poolCalc.saving, language));

  return (
    <div className="space-y-6">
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
          <p className="mt-1 text-lg font-bold">{t('poolTargetMarket')}</p>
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
              aria-valuenow={POOL_CONFIG.filledQtl}
              aria-valuemin={0}
              aria-valuemax={POOL_CONFIG.capacityQtl}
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
          <PoolComparisonGrid calc={poolCalc} language={language} t={t} />
          <details className="rounded-xl border border-border bg-bg p-3">
            <summary className="cursor-pointer text-base font-bold text-ink">
              {t('howCalculatedTitle')}
            </summary>
            <p className="mt-2 text-base text-ink-muted">{formulaSummary}</p>
          </details>
          <button
            type="button"
            aria-pressed={joinedPool}
            onClick={() => {
              if (!joinedPool) {
                setJoinedPool(true);
                onJoinPool(poolCalc.netPooled);
              }
            }}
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
      <BuyerList buyers={matchingBuyers} onSendRequest={onSendBuyerRequest} t={t} />
    </div>
  );
}
