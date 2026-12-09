import { useEffect, useRef, useState } from 'react';
import type { Translator } from '../i18n';
import type { Language } from '../lib/types';
import {
  createSpeechRecognition,
  getSpeechFallbackChain,
  isSpeechRecognitionSupported,
  mapSpeechErrorCode,
  parseVoiceTranscript,
  type BrowserSpeechRecognition,
  type SupportedCrop,
  type VoiceErrorCode,
} from '../lib/voice';
import { CheckIcon, MicIcon } from './Icons';

interface VoiceMicFabProps {
  language: Language;
  onVoiceResult: (result: { commodity?: SupportedCrop; quantity?: number }) => void;
  t: Translator;
}

interface PendingConfirmation {
  transcript: string;
  parsed: { commodity?: SupportedCrop; quantity?: number };
}

function getTranslatedVoiceError(code: VoiceErrorCode, t: Translator): string {
  switch (code) {
    case 'not-allowed':
      return t('voiceErrNotAllowed');
    case 'no-speech':
      return t('voiceErrNoSpeech');
    case 'network':
      return t('voiceErrNetwork');
    case 'language-not-supported':
      return t('voiceErrLangUnsupported');
    case 'audio-capture':
      return t('voiceErrAudioCapture');
    default:
      return t('voiceNoMatchError');
  }
}

/**
 * Round 56px mic-only floating action button using Web Speech API SpeechRecognition.
 * Gracefully hidden when unsupported. Shrinks & dims to 70% while scrolling down;
 * restores on scroll up, hover, or focus.
 */
export function VoiceMicFab({ language, onVoiceResult, t }: VoiceMicFabProps) {
  const supported = isSpeechRecognitionSupported();
  const [listening, setListening] = useState(false);
  const [scrollingDown, setScrollingDown] = useState(false);
  const [hintDismissed, setHintDismissed] = useState(false);
  const [hasUsedOnce, setHasUsedOnce] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [pending, setPending] = useState<PendingConfirmation | null>(null);
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const lastScrollYRef = useRef<number>(0);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    lastScrollYRef.current = window.scrollY;
    let ticking = false;

    function onScroll() {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(() => {
        const currentY = window.scrollY;
        if (currentY > lastScrollYRef.current + 6) {
          setScrollingDown(true);
        } else if (currentY < lastScrollYRef.current - 6) {
          setScrollingDown(false);
        }
        lastScrollYRef.current = currentY;
        ticking = false;
      });
    }

    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!statusMessage || listening || pending) return;
    const timer = window.setTimeout(() => {
      setStatusMessage(null);
    }, 5000);
    return () => window.clearTimeout(timer);
  }, [statusMessage, listening, pending]);

  if (!supported) {
    return null;
  }

  function startWithLangChain(langs: string[], index: number) {
    const langCode = langs[index];
    if (!langCode) {
      setStatusMessage(t('voiceErrLangUnsupported'));
      setListening(false);
      return;
    }

    const recognition = createSpeechRecognition(langCode);
    if (!recognition) {
      setListening(false);
      return;
    }

    recognitionRef.current = recognition;
    setHintDismissed(false);
    setPending(null);
    setStatusMessage(hasUsedOnce ? t('listeningStateLabel') : t('voiceHintLabel'));
    setListening(true);

    recognition.onresult = (event) => {
      const transcript = (event.results?.[0]?.[0]?.transcript ?? '').trim();
      const parsed = parseVoiceTranscript(transcript);
      setHasUsedOnce(true);
      setListening(false);

      if (parsed.commodity || parsed.quantity !== undefined) {
        setPending({ transcript, parsed });
        setStatusMessage(null);
      } else {
        setStatusMessage(t('voiceNoMatchError'));
      }
    };

    recognition.onerror = (event) => {
      const code = mapSpeechErrorCode(event?.error);
      if (code === 'language-not-supported' && index + 1 < langs.length) {
        startWithLangChain(langs, index + 1);
        return;
      }
      setHasUsedOnce(true);
      setListening(false);
      setStatusMessage(getTranslatedVoiceError(code, t));
    };

    recognition.onend = () => {
      setListening(false);
    };

    recognition.start();
  }

  function handleStop() {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
    }
    setListening(false);
  }

  function handleMicTap() {
    if (listening) {
      handleStop();
      return;
    }
    startWithLangChain(getSpeechFallbackChain(language), 0);
  }

  function handleConfirmPending() {
    if (!pending) return;
    onVoiceResult(pending.parsed);
    setPending(null);
    setStatusMessage(null);
  }

  const showTooltip = Boolean(statusMessage && !hintDismissed && !pending);
  const micLabel = listening ? t('listeningStateLabel') : t('speakBtnLabel');

  return (
    <div className="fixed right-4 bottom-[calc(var(--bottom-nav-height)+12px+env(safe-area-inset-bottom))] z-40 flex flex-col items-end gap-2 md:bottom-6">
      {/* Screen-reader live announcement for listening state */}
      <span className="sr-only" aria-live="polite">
        {listening ? t('listeningStateLabel') : ''}
      </span>

      {pending && (
        <div
          role="status"
          aria-live="polite"
          className="max-w-xs space-y-2 rounded-2xl border-2 border-brand bg-surface p-3.5 text-base text-ink shadow-lg"
        >
          <p className="font-semibold">
            {t('voiceParsedPrefix')} &ldquo;{pending.transcript}&rdquo;
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleConfirmPending}
              className="inline-flex min-h-[44px] items-center gap-1 rounded-xl bg-brand px-3.5 font-bold text-surface"
            >
              <CheckIcon className="h-4 w-4" />
              <span>{t('voiceConfirmBtn')}</span>
            </button>
            <button
              type="button"
              onClick={() => setPending(null)}
              className="min-h-[44px] rounded-xl border border-border bg-bg px-3.5 font-semibold text-ink"
            >
              {t('voiceCancelBtn')}
            </button>
          </div>
        </div>
      )}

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

      <div className="flex items-center gap-2">
        {listening && (
          <button
            type="button"
            onClick={handleStop}
            className="inline-flex min-h-[56px] items-center rounded-full border-2 border-deduction bg-deduction-bg px-4 text-base font-bold text-deduction shadow-md"
          >
            {t('stopListeningBtn')}
          </button>
        )}

        <button
          type="button"
          aria-label={micLabel}
          title={micLabel}
          aria-pressed={listening}
          onClick={handleMicTap}
          className={`inline-flex h-[56px] w-[56px] items-center justify-center rounded-full shadow-lg transition hover:scale-100 hover:opacity-100 focus-visible:scale-100 focus-visible:opacity-100 ${
            listening
              ? 'border-2 border-pool bg-pool-bg text-pool-ink ring-4 ring-pool/50 motion-safe:animate-pulse'
              : scrollingDown
                ? 'scale-90 bg-brand text-surface opacity-70'
                : 'scale-100 bg-brand text-surface opacity-100'
          }`}
        >
          <MicIcon className="h-6 w-6" />
        </button>
      </div>
    </div>
  );
}

export default VoiceMicFab;
