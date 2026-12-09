/**
 * Lazy-loaded My Sales tab: Demo selling workflow timeline, provenance, and activity log.
 */
import { UI_CONFIG } from '../config/constants.js';
import type { Translator } from '../i18n/index.js';
import { formatInr } from '../lib/format.js';
import { getNextSellingStatus, SELLING_STATUS_ORDER } from '../lib/sellingRequests.js';
import type { Language, SellingRequest, SellingRequestStatus } from '../types/index.js';
import { CheckIcon } from './Icons.js';

interface MySalesTabProps {
  requests: readonly SellingRequest[];
  language: Language;
  onAdvanceStatus: (id: string) => void;
  t: Translator;
}

function getStatusLabel(status: SellingRequestStatus, t: Translator): string {
  const map: Record<SellingRequestStatus, string> = {
    requested: t('statusRequested'),
    buyer_matched: t('statusBuyerMatched'),
    confirmed: t('statusConfirmed'),
    dispatched: t('statusDispatched'),
    paid: t('statusPaid'),
  };
  return map[status];
}

/**
 * Displays farmer selling requests, FPO pool joins, buyer matches, status timelines, and logs.
 */
export default function MySalesTab({ requests, language, onAdvanceStatus, t }: MySalesTabProps) {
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

      <div className="space-y-4">
        {requests.map((req) => {
          const activeIndex = SELLING_STATUS_ORDER.indexOf(req.status);
          const hasNext = getNextSellingStatus(req.status) !== null;

          return (
            <article
              key={req.id}
              className="space-y-4 rounded-2xl border border-border bg-surface p-5 shadow-sm"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h3 className="text-lg font-bold text-ink">
                    {req.crop} • {req.quantity} {t('quintalsUnit')} → {req.targetMandi}
                  </h3>
                  <p className="text-base text-ink-muted">
                    {req.id} • {req.channel.toUpperCase()}
                    {req.buyerName ? ` • ${req.buyerName}` : ''}
                  </p>
                </div>
                <div className="text-right">
                  <span className="block text-xl font-bold text-cash">
                    {formatInr(req.estimatedNet, language)}
                  </span>
                  <span className="text-base text-ink-muted">{t('estimatedEditableLabel')}</span>
                </div>
              </div>

              <ol className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                {SELLING_STATUS_ORDER.map((stage, idx) => {
                  const done = idx <= activeIndex;
                  return (
                    <li
                      key={stage}
                      className={`flex items-center gap-1.5 rounded-xl border px-2.5 py-2 text-base font-semibold ${
                        done
                          ? 'border-brand bg-brand-tint text-brand'
                          : 'border-border bg-bg text-ink-muted'
                      }`}
                    >
                      {done && <CheckIcon className="h-4 w-4 shrink-0" />}
                      <span>{getStatusLabel(stage, t)}</span>
                    </li>
                  );
                })}
              </ol>

              <p className="text-base text-ink-muted">
                {t('verifiedMetaPrefix')}: {req.provenance.commodity} / {req.provenance.grade} /{' '}
                {req.provenance.unit} • {req.provenance.date} • {req.provenance.source}
              </p>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3">
                <details className="text-base">
                  <summary className="cursor-pointer font-bold text-ink">
                    {t('activityLogTitle')} ({req.activityLog.length})
                  </summary>
                  <ul className="mt-2 space-y-1 text-ink-muted">
                    {req.activityLog.map((entry) => (
                      <li key={entry.id}>
                        <span className="font-semibold text-ink">[{entry.actor}]</span>{' '}
                        {entry.message} ({entry.timestamp.slice(0, UI_CONFIG.isoDateLength)})
                      </li>
                    ))}
                  </ul>
                </details>

                {hasNext && (
                  <button
                    type="button"
                    onClick={() => onAdvanceStatus(req.id)}
                    className="min-h-[44px] rounded-xl border border-brand bg-surface px-4 text-base font-bold text-brand hover:bg-brand-tint"
                  >
                    {t('advanceStatusBtn')}
                  </button>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
