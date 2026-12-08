import { useEffect, useRef, useState } from 'react';
import type { Translator } from '../i18n';
import type { Language } from '../lib/types';
import {
  createSpeechRecognition,
  isSpeechRecognitionSupported,
  parseVoiceTranscript,
  type BrowserSpeechRecognition,
  type SupportedCrop,
} from '../lib/voice';
import { MicIcon } from './Icons';

interface VoiceMicFabProps {
  language: Language;
  onVoiceResult: (result: { commodity?: SupportedCrop; quantity?: number }) => void;
  t: Translator;
}

/**
 * Floating "Speak / बोला" voice button using Web Speech API SpeechRecognition.
 * Gracefully hidden when SpeechRecognition is unsupported.
 * Hint tooltip is dismissible and auto-hides after first use.
 */
export function VoiceMicFab({ language, onVoiceResult, t }: VoiceMicFabProps) {
  const supported = isSpeechRecognitionSupported();
  const [listening, setListening] = useState(false);
  const [hintDismissed, setHintDismissed] = useState(false);
  const [hasUsedOnce, setHasUsedOnce] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);

  useEffect(() => {
    if (!statusMessage || listening) return;
    const timer = window.setTimeout(() => {
      setStatusMessage(null);
    }, 4000);
    return () => window.clearTimeout(timer);
  }, [statusMessage, listening]);

  if (!supported) {
    return null;
  }

  function handleMicTap() {
    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
      return;
    }

    const recognition = createSpeechRecognition(language);
    if (!recognition) {
      return;
    }

    recognitionRef.current = recognition;
    setHintDismissed(false);
    setStatusMessage(hasUsedOnce ? null : t('voiceHintLabel'));
    setListening(true);

    recognition.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript ?? '';
      const parsed = parseVoiceTranscript(transcript);
      setHasUsedOnce(true);
      if (parsed.commodity || parsed.quantity !== undefined) {
        onVoiceResult(parsed);
        const parts = [
          parsed.commodity ?? '',
          parsed.quantity !== undefined ? `${parsed.quantity} ${t('quintalsUnit')}` : '',
        ]
          .filter(Boolean)
          .join(' ');
        setStatusMessage(`${t('voiceParsedPrefix')} ${parts}`);
      } else {
        setStatusMessage(t('voiceNoMatchError'));
      }
      setListening(false);
    };

    recognition.onerror = () => {
      setHasUsedOnce(true);
      setStatusMessage(t('voiceNoMatchError'));
      setListening(false);
    };

    recognition.onend = () => {
      setListening(false);
    };

    recognition.start();
  }

  const showTooltip = Boolean(statusMessage && !hintDismissed);

  return (
    <div className="fixed right-4 bottom-[calc(var(--bottom-nav-height)+12px+env(safe-area-inset-bottom))] z-40 flex flex-col items-end gap-2 md:bottom-6">
      {showTooltip && (
        <div
          role="status"
          aria-live="polite"
          className="flex max-w-xs items-start gap-2 rounded-2xl border border-border bg-surface px-3.5 py-2 text-base font-semibold text-ink shadow-md"
        >
          <span>{statusMessage}</span>
          <button
            type="button"
            aria-label={t('dismissLabel')}
            onClick={() => setHintDismissed(true)}
            className="ml-1 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-ink-muted hover:bg-bg hover:text-ink"
          >
            ×
          </button>
        </div>
      )}

      <button
        type="button"
        aria-pressed={listening}
        onClick={handleMicTap}
        className={`inline-flex min-h-[56px] min-w-[56px] items-center gap-2 rounded-full px-5 text-base font-bold shadow-lg transition ${
          listening
            ? 'border-2 border-pool bg-pool-bg text-pool-ink'
            : 'bg-brand text-surface hover:opacity-95'
        }`}
      >
        <MicIcon />
        <span>{listening ? t('listeningStateLabel') : t('speakBtnLabel')}</span>
      </button>
    </div>
  );
}
