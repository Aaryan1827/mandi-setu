/**
 * Presentational Buyer Discovery list filtered by crop and quantity.
 */
import type { Translator } from '../i18n/index.js';
import type { VerifiedBuyerItem } from '../types/index.js';
import { ShieldIcon, TruckIcon } from './Icons.js';

interface BuyerListProps {
  buyers: readonly VerifiedBuyerItem[];
  onSendRequest: (buyer: VerifiedBuyerItem) => void;
  t: Translator;
}

/**
 * Displays filtered demo buyers with verification criteria tooltips and selling-request buttons.
 */
export function BuyerList({ buyers, onSendRequest, t }: BuyerListProps) {
  return (
    <section aria-labelledby="buyers-heading" className="space-y-3">
      <div>
        <h2 id="buyers-heading" className="text-xl font-bold text-ink">
          {t('buyerDiscoveryTitle')}
        </h2>
        <p className="text-base text-ink-muted">{t('buyerDiscoverySubtitle')}</p>
      </div>

      {buyers.length === 0 ? (
        <p className="rounded-2xl border border-border bg-surface p-4 text-base font-medium text-ink-muted">
          {t('noMatchingBuyers')}
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {buyers.map((buyer) => (
            <article
              key={buyer.id}
              className="flex flex-col justify-between rounded-2xl border border-border bg-surface p-4 shadow-sm"
            >
              <div>
                <div className="mb-2 flex items-start justify-between gap-2">
                  <h3 className="text-lg font-bold text-ink">{buyer.name}</h3>
                  <span
                    title={buyer.verificationCriteria}
                    aria-label={`${t('buyerVerifiedDemoBadge')}: ${buyer.verificationCriteria}`}
                    className="inline-flex shrink-0 items-center gap-1 rounded-full bg-verified-bg px-2.5 py-0.5 text-base font-bold text-verified"
                  >
                    <ShieldIcon className="h-4 w-4" />
                    <span>{t('buyerVerifiedDemoBadge')}</span>
                  </span>
                </div>
                <p className="text-base text-ink-muted">
                  {buyer.location} • {buyer.crops.join(', ')}
                </p>
                <dl className="mt-3 space-y-1 text-base">
                  <div className="flex justify-between gap-2">
                    <dt className="text-ink-muted">{t('buyerPriceRangeLabel')}</dt>
                    <dd className="font-bold text-ink">{buyer.indicativePrice}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-ink-muted">{t('buyerCapacityLabel')}</dt>
                    <dd className="font-semibold text-ink">
                      {buyer.minQuintals}–{buyer.maxQuintals} qtl
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-ink-muted">{t('buyerPaymentTermsLabel')}</dt>
                    <dd className="font-semibold text-ink">{buyer.paymentTerms}</dd>
                  </div>
                </dl>
              </div>

              <button
                type="button"
                onClick={() => onSendRequest(buyer)}
                className="mt-4 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border border-brand bg-surface px-4 text-base font-bold text-brand hover:bg-brand-tint"
              >
                <TruckIcon className="h-4 w-4" />
                <span>{t('sendSellingRequestBtn')}</span>
              </button>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
