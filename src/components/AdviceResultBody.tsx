/**
 * Presentational body for rendering Gemini AI suggestion or deterministic fallback summary.
 */
import type { Translator } from '../i18n/index.js';
import type { AdviseResponsePayload } from '../types/index.js';
import { SparkleIcon } from './Icons.js';

interface AdviceResultBodyProps {
  advisory: AdviseResponsePayload;
  loading: boolean;
  onRetryAi: () => void;
  t: Translator;
}

function AdviceBulletList({ title, items }: { title: string; items: readonly string[] }) {
  if (items.length === 0) return null;
  return (
    <div>
      <h3 className="text-base font-bold text-ink">{title}</h3>
      <ul className="mt-1 list-disc space-y-1 pl-5 text-base text-ink">
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </div>
  );
}

/** Renders advisory summary, cached badge, fallback retry CTA, risks, and checklist. */
export function AdviceResultBody({ advisory, loading, onRetryAi, t }: AdviceResultBodyProps) {
  const isFallback = advisory.source === 'fallback';

  return (
    <div className="space-y-3 rounded-xl border border-ai/30 bg-surface p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        {advisory.cached && (
          <span className="inline-block rounded-lg bg-bg px-2.5 py-0.5 text-base font-semibold text-ink-muted">
            {t('cachedResultBadge')}
          </span>
        )}
        {isFallback && (
          <button
            type="button"
            onClick={onRetryAi}
            disabled={loading}
            className="inline-flex min-h-[48px] items-center gap-1.5 rounded-xl border border-brand bg-surface px-4 text-base font-bold text-brand hover:bg-brand-tint disabled:opacity-60"
          >
            <SparkleIcon className="h-4 w-4" />
            <span>{t('tryAiAgainBtn')}</span>
          </button>
        )}
      </div>
      <p className="text-base leading-relaxed text-ink">
        {advisory.suggestion || advisory.summary}
      </p>
      <AdviceBulletList title={t('aiKeyRisksTitle')} items={advisory.keyRisks} />
      <AdviceBulletList title={t('aiChecklistTitle')} items={advisory.actionChecklist} />
      <p className="border-t border-border pt-2 text-base font-bold text-ai">
        {advisory.disclaimer}
      </p>
    </div>
  );
}
