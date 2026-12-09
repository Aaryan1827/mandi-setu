/**
 * Round 56px mic-only floating action button using Web Speech API SpeechRecognition.
 */
import { useEffect, useRef, useState } from 'react';
import { UI_CONFIG } from '../config/constants.js';
import type { Translator } from '../i18n/index.js';
import {
  createSpeechRecognition,
  getSpeechFallbackChain,
  isSpeechRecognitionSupported,
  mapSpeechErrorCode,
  parseVoiceTranscript,
  type BrowserSpeechRecognition,
  type VoiceErrorCode,
} from '../lib/voice.js';
import type { Language, SupportedCrop } from '../types/index.js';
import { MicIcon } from './Icons.js';
import { VoiceConfirmCard } from './VoiceConfirmCard.js';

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
  const map: Record<VoiceErrorCode, string> = {
    'not-allowed': t('voiceErrNotAllowed'),
    'no-speech': t('voiceErrNoSpeech'),
    network: t('voiceErrNetwork'),
    'language-not-supported': t('voiceErrLangUnsupported'),
    'audio-capture': t('voiceErrAudioCapture'),
    unknown: t('voiceNoMatchError'),
  };
  return map[code];
}

function getFabButtonStyle(listening: boolean, scrollingDown: boolean): string {
  if (listening) {
    return 'border-2 border-pool bg-pool-bg text-pool-ink ring-4 ring-pool/50 motion-safe:animate-pulse';
  }
  return scrollingDown
    ? 'scale-90 bg-brand text-surface opacity-70'
    : 'scale-100 bg-brand text-surface opacity-100';
}

function useScrollDirection(): boolean {
  const [scrollingDown, setScrollingDown] = useState(false);
  const lastYRef = useRef<number>(0);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    lastYRef.current = window.scrollY;
    let ticking = false;
    function onScroll() {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(() => {
        const currentY = window.scrollY;
        if (currentY > lastYRef.current + UI_CONFIG.scrollThresholdPx) setScrollingDown(true);
        else if (currentY < lastYRef.current - UI_CONFIG.scrollThresholdPx) setScrollingDown(false);
        lastYRef.current = currentY;
        ticking = false;
      });
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return scrollingDown;
}

/** Floating 56px mic button that dims while scrolling down and confirms transcripts. */
export default function VoiceMicFab({ language, onVoiceResult, t }: VoiceMicFabProps) {
  const scrollingDown = useScrollDirection();
  const [listening, setListening] = useState(false);
  const [hintDismissed, setHintDismissed] = useState(false);
  const [hasUsedOnce, setHasUsedOnce] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [pending, setPending] = useState<PendingConfirmation | null>(null);
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);

  useEffect(() => {
    if (!statusMessage || listening || pending) return;
    const timer = window.setTimeout(() => setStatusMessage(null), UI_CONFIG.voiceToastMs);
    return () => window.clearTimeout(timer);
  }, [statusMessage, listening, pending]);

  if (!isSpeechRecognitionSupported()) return null;

  function startWithLangChain(langs: string[], index: number) {
    const langCode = langs[index];
    const recognition = langCode ? createSpeechRecognition(langCode) : null;
    if (!recognition) {
      setStatusMessage(t('voiceErrLangUnsupported'));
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

    recognition.onend = () => setListening(false);
    recognition.start();
  }

  function handleStop() {
    recognitionRef.current?.stop();
    setListening(false);
  }

  const micLabel = listening ? t('listeningStateLabel') : t('speakBtnLabel');

  return (
    <div className="fixed right-4 bottom-[calc(var(--bottom-nav-height)+12px+env(safe-area-inset-bottom))] z-40 flex flex-col items-end gap-2 md:bottom-6">
      <span className="sr-only" aria-live="polite">
        {listening ? t('listeningStateLabel') : ''}
      </span>

      {pending && (
        <VoiceConfirmCard
          transcript={pending.transcript}
          onConfirm={() => {
            onVoiceResult(pending.parsed);
            setPending(null);
            setStatusMessage(null);
          }}
          onCancel={() => setPending(null)}
          t={t}
        />
      )}

      {statusMessage && !hintDismissed && !pending && (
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
          onClick={() =>
            listening ? handleStop() : startWithLangChain(getSpeechFallbackChain(language), 0)
          }
          className={`inline-flex h-[56px] w-[56px] items-center justify-center rounded-full shadow-lg transition hover:scale-100 hover:opacity-100 focus-visible:scale-100 focus-visible:opacity-100 ${getFabButtonStyle(listening, scrollingDown)}`}
        >
          <MicIcon className="h-6 w-6" />
        </button>
      </div>
    </div>
  );
}
