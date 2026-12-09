/**
 * Confirmation card displaying a recognized voice transcript before applying to form state.
 */
import type { Translator } from '../i18n/index.js';
import { CheckIcon } from './Icons.js';

interface VoiceConfirmCardProps {
  transcript: string;
  onConfirm: () => void;
  onCancel: () => void;
  t: Translator;
}

/**
 * Prompts the user to confirm or discard a recognized voice transcript.
 */
export function VoiceConfirmCard({ transcript, onConfirm, onCancel, t }: VoiceConfirmCardProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="max-w-xs space-y-2 rounded-2xl border-2 border-brand bg-surface p-3.5 text-base text-ink shadow-lg"
    >
      <p className="font-semibold">
        {t('voiceParsedPrefix')} &ldquo;{transcript}&rdquo;
      </p>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onConfirm}
          className="inline-flex min-h-[44px] items-center gap-1 rounded-xl bg-brand px-3.5 font-bold text-surface"
        >
          <CheckIcon className="h-4 w-4" />
          <span>{t('voiceConfirmBtn')}</span>
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="min-h-[44px] rounded-xl border border-border bg-bg px-3.5 font-semibold text-ink"
        >
          {t('voiceCancelBtn')}
        </button>
      </div>
    </div>
  );
}
