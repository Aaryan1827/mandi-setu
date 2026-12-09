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

/**
 * Renders advisory summary, cached badge, fallback retry CTA, risks, and checklist.
 */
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

      {advisory.keyRisks.length > 0 && (
        <div>
          <h3 className="text-base font-bold text-ink">{t('aiKeyRisksTitle')}</h3>
          <ul className="mt-1 list-disc space-y-1 pl-5 text-base text-ink">
            {advisory.keyRisks.map((risk) => (
              <li key={risk}>{risk}</li>
            ))}
          </ul>
        </div>
      )}

      {advisory.actionChecklist.length > 0 && (
        <div>
          <h3 className="text-base font-bold text-ink">{t('aiChecklistTitle')}</h3>
          <ul className="mt-1 list-disc space-y-1 pl-5 text-base text-ink">
            {advisory.actionChecklist.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ul>
        </div>
      )}

      <p className="border-t border-border pt-2 text-base font-bold text-ai">
        {advisory.disclaimer}
      </p>
    </div>
  );
}
