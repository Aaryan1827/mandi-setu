import { SAMPLE_ORDERS, type MockOrderItem } from '../data/community';
import type { Translator } from '../i18n';
import { CheckIcon, ClipboardIcon, TruckIcon } from './Icons';

interface MySalesTabProps {
  t: Translator;
}

/**
 * Lazy-loaded My Sales tab displaying sample dispatch and payment tracking stages.
 */
export default function MySalesTab({ t }: MySalesTabProps) {
  function getStatusMeta(status: MockOrderItem['status']) {
    if (status === 'settled') {
      return {
        label: t('orderStatusSettled'),
        badgeClass: 'bg-brand-tint text-brand border-brand',
        icon: <CheckIcon className="h-4 w-4" />,
      };
    }
    if (status === 'weighed') {
      return {
        label: t('orderStatusWeighed'),
        badgeClass: 'bg-verified-bg text-verified border-verified',
        icon: <ClipboardIcon className="h-4 w-4" />,
      };
    }
    return {
      label: t('orderStatusDispatched'),
      badgeClass: 'bg-pool-bg text-pool-ink border-pool',
      icon: <TruckIcon className="h-4 w-4" />,
    };
  }

  return (
    <section aria-labelledby="orders-heading" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 id="orders-heading" className="text-xl font-bold text-ink">
            {t('ordersTitle')}
          </h2>
          <p className="text-base text-ink-muted">{t('ordersSubtitle')}</p>
        </div>
        <span className="rounded-full border border-border bg-surface px-3 py-1 text-base font-semibold text-ink-muted">
          {t('orderMockBadge')}
        </span>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {SAMPLE_ORDERS.map((order) => {
          const meta = getStatusMeta(order.status);
          return (
            <article
              key={order.id}
              className="rounded-2xl border border-border bg-surface p-4 shadow-sm"
            >
              <div className="mb-2 flex items-center justify-between gap-2">
                <span className="text-base font-bold text-ink-muted">
                  {t('orderLotLabel')}: {order.lotCode}
                </span>
                <span
                  className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-base font-bold ${meta.badgeClass}`}
                >
                  {meta.icon}
                  <span>{meta.label}</span>
                </span>
              </div>

              <h3 className="text-lg font-bold text-ink">{order.crop}</h3>
              <p className="mt-1 text-base text-ink">
                {order.quantityQuintals} {t('quintalsUnit')} • {order.market}
              </p>
              <p className="mt-2 text-base text-ink-muted">
                {t('orderUpdatedLabel')}: {order.updatedAt}
              </p>
            </article>
          );
        })}
      </div>
    </section>
  );
}
