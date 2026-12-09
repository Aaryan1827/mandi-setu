/**
 * Web Speech API feature detection, locale fallback, speech synthesis, and transcript parsing.
 */
import { UI_CONFIG, WEIGHT_BOUNDS } from '../config/constants.js';
import type { Language, SupportedCrop } from '../types/index.js';
import { COMMODITIES } from './commodities.js';
import { parseBoundedNumber, sanitizeText } from './validation.js';

export type { SupportedCrop };

export type VoiceErrorCode =
  'not-allowed' | 'no-speech' | 'network' | 'language-not-supported' | 'audio-capture' | 'unknown';

export interface BrowserSpeechRecognition {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
}

type SpeechRecognitionCtor = new () => BrowserSpeechRecognition;

const ERROR_CODE_MAP: Record<string, VoiceErrorCode> = {
  'not-allowed': 'not-allowed',
  'service-not-allowed': 'not-allowed',
  'no-speech': 'no-speech',
  network: 'network',
  'language-not-supported': 'language-not-supported',
  'audio-capture': 'audio-capture',
};

const NUMBER_WORDS: Record<string, number> = {
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  ten: 10,
  fifteen: 15,
  twenty: 20,
  thirty: 30,
  forty: 40,
  fifty: 50,
  hundred: 100,
  एक: 1,
  दोन: 2,
  दो: 2,
  तीन: 3,
  चार: 4,
  पाच: 5,
  पांच: 5,
  दहा: 10,
  दस: 10,
  वीस: 20,
  बीस: 20,
  पन्नास: 50,
  पचास: 50,
  शंभर: 100,
  सौ: 100,
};

/** Maps UI language to BCP-47 speech locale. */
export function getSpeechLang(language: Language): string {
  if (language === 'mr') return 'mr-IN';
  if (language === 'hi') return 'hi-IN';
  return 'en-IN';
}

/** Returns ordered speech recognition fallback locales (`mr-IN` -> `hi-IN` -> `en-IN`). */
export function getSpeechFallbackChain(language: Language): string[] {
  if (language === 'mr') return ['mr-IN', 'hi-IN', 'en-IN'];
  if (language === 'hi') return ['hi-IN', 'en-IN'];
  return ['en-IN'];
}

/** Maps a raw Web Speech API error string into a typed VoiceErrorCode. */
export function mapSpeechErrorCode(rawError: unknown): VoiceErrorCode {
  if (typeof rawError !== 'string') return 'unknown';
  return ERROR_CODE_MAP[rawError] ?? 'unknown';
}

/** Checks whether Web Speech synthesis is supported. */
export function isSpeechSynthesisSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof window.speechSynthesis?.speak === 'function' &&
    typeof SpeechSynthesisUtterance !== 'undefined'
  );
}

function getSpeechCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

/** Checks whether Web Speech recognition is supported. */
export function isSpeechRecognitionSupported(): boolean {
  return getSpeechCtor() !== null;
}

/** Creates a SpeechRecognition instance configured for `langCode`, or null if unsupported. */
export function createSpeechRecognition(langCode: string): BrowserSpeechRecognition | null {
  const Ctor = getSpeechCtor();
  if (!Ctor) return null;
  const recognition = new Ctor();
  recognition.lang = langCode;
  recognition.interimResults = false;
  recognition.maxAlternatives = 1;
  return recognition;
}

/** Speaks a short summary string via `window.speechSynthesis`. */
export function speakText(text: string, language: Language): boolean {
  if (!isSpeechSynthesisSupported()) return false;
  const clean = sanitizeText(text, UI_CONFIG.ttsMaxChars);
  if (!clean) return false;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(clean);
  utterance.lang = getSpeechLang(language);
  utterance.rate = UI_CONFIG.ttsRate;
  window.speechSynthesis.speak(utterance);
  return true;
}

function normalizeDevanagariDigits(input: string): string {
  let out = '';
  for (let i = 0; i < input.length; i += 1) {
    const code = input.charCodeAt(i);
    const offset = code - UI_CONFIG.devanagariZeroCode;
    out += offset >= 0 && offset <= UI_CONFIG.digitsCount ? String(offset) : (input[i] ?? '');
  }
  return out;
}

function extractQuantity(cleanText: string): number | undefined {
  const digitMatch = cleanText.match(/\b(\d{1,4})\b/);
  if (digitMatch?.[1]) {
    const parsed = parseBoundedNumber(Number(digitMatch[1]), WEIGHT_BOUNDS.min, WEIGHT_BOUNDS.max);
    return parsed !== null ? Math.round(parsed) : undefined;
  }
  for (const token of cleanText.split(/\s+/)) {
    const wordVal = NUMBER_WORDS[token];
    if (wordVal !== undefined) {
      const parsed = parseBoundedNumber(wordVal, WEIGHT_BOUNDS.min, WEIGHT_BOUNDS.max);
      if (parsed !== null) return Math.round(parsed);
    }
  }
  return undefined;
}

/**
 * Parses a transient voice transcript into validated crop and quantity values.
 * Never persists audio or transcript text.
 */
export function parseVoiceTranscript(rawTranscript: string): {
  commodity?: SupportedCrop;
  quantity?: number;
} {
  const clean = normalizeDevanagariDigits(
    sanitizeText(rawTranscript, UI_CONFIG.voiceMaxChars),
  ).toLowerCase();
  if (!clean) return {};

  const matchedCrop = COMMODITIES.find((entry) =>
    entry.voiceTerms.some((term) => clean.includes(term)),
  );
  return {
    commodity: matchedCrop?.id,
    quantity: extractQuantity(clean),
  };
}
