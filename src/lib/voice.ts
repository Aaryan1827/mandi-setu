import { COMMODITIES, type SupportedCrop } from './commodities.js';
import type { Language } from './types.js';
import { parseBoundedNumber, sanitizeText } from './validation.js';

export type { SupportedCrop };

export type VoiceErrorCode =
  'not-allowed' | 'no-speech' | 'network' | 'language-not-supported' | 'audio-capture' | 'unknown';

/**
 * SpeechRecognition minimal interface for browser feature detection without extra dependencies.
 */
export interface BrowserSpeechRecognition {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: SpeechRecognitionResultEventLike) => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
}

interface SpeechRecognitionResultEventLike {
  results: ArrayLike<ArrayLike<{ transcript: string }>>;
}

type SpeechRecognitionCtor = new () => BrowserSpeechRecognition;

/**
 * Maps UI language to BCP-47 speech locale.
 */
export function getSpeechLang(language: Language): string {
  if (language === 'mr') return 'mr-IN';
  if (language === 'hi') return 'hi-IN';
  return 'en-IN';
}

/**
 * Returns the ordered speech recognition language fallback chain.
 * mr-IN -> hi-IN -> en-IN; hi-IN -> en-IN; en-IN.
 */
export function getSpeechFallbackChain(language: Language): string[] {
  if (language === 'mr') return ['mr-IN', 'hi-IN', 'en-IN'];
  if (language === 'hi') return ['hi-IN', 'en-IN'];
  return ['en-IN'];
}

/**
 * Maps a raw Web Speech API error string into a known VoiceErrorCode.
 */
export function mapSpeechErrorCode(rawError: unknown): VoiceErrorCode {
  if (typeof rawError !== 'string') return 'unknown';
  switch (rawError) {
    case 'not-allowed':
    case 'service-not-allowed':
      return 'not-allowed';
    case 'no-speech':
      return 'no-speech';
    case 'network':
      return 'network';
    case 'language-not-supported':
      return 'language-not-supported';
    case 'audio-capture':
      return 'audio-capture';
    default:
      return 'unknown';
  }
}

/**
 * Checks whether Web Speech API synthesis is supported in the current browser.
 */
export function isSpeechSynthesisSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof window.speechSynthesis?.speak === 'function' &&
    typeof SpeechSynthesisUtterance !== 'undefined'
  );
}

/**
 * Checks whether Web Speech API recognition is supported in the current browser.
 */
export function isSpeechRecognitionSupported(): boolean {
  if (typeof window === 'undefined') return false;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return Boolean(win.SpeechRecognition || win.webkitSpeechRecognition);
}

/**
 * Creates a SpeechRecognition instance if supported by the browser.
 */
export function createSpeechRecognition(langCode: string): BrowserSpeechRecognition | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  const Ctor = win.SpeechRecognition || win.webkitSpeechRecognition;
  if (!Ctor) return null;
  const recognition = new Ctor();
  recognition.lang = langCode;
  recognition.interimResults = false;
  recognition.maxAlternatives = 1;
  return recognition;
}

/**
 * Speaks a short summary string in the user's selected language via window.speechSynthesis.
 */
export function speakText(text: string, language: Language): boolean {
  if (!isSpeechSynthesisSupported()) return false;
  const clean = sanitizeText(text, 400);
  if (!clean) return false;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(clean);
  utterance.lang = getSpeechLang(language);
  utterance.rate = 0.95;
  window.speechSynthesis.speak(utterance);
  return true;
}

function normalizeDevanagariDigits(input: string): string {
  const devanagariZero = 0x0966;
  let out = '';
  for (let i = 0; i < input.length; i += 1) {
    const code = input.charCodeAt(i);
    if (code >= devanagariZero && code <= devanagariZero + 9) {
      out += String(code - devanagariZero);
    } else {
      out += input[i] ?? '';
    }
  }
  return out;
}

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

/**
 * Parses a transient voice transcript into validated crop and quantity values.
 * Supports Marathi/Hindi/English crop names, Devanagari digits (०-९), and simple number words.
 * Never persists audio or transcript text.
 */
export function parseVoiceTranscript(rawTranscript: string): {
  commodity?: SupportedCrop;
  quantity?: number;
} {
  const clean = normalizeDevanagariDigits(sanitizeText(rawTranscript, 120)).toLowerCase();
  if (!clean) return {};

  let commodity: SupportedCrop | undefined;
  for (const entry of COMMODITIES) {
    if (entry.voiceTerms.some((term) => clean.includes(term))) {
      commodity = entry.id;
      break;
    }
  }

  let quantity: number | undefined;
  const digitMatch = clean.match(/\b(\d{1,4})\b/);
  if (digitMatch && digitMatch[1]) {
    const parsed = parseBoundedNumber(Number(digitMatch[1]), 1, 1000);
    if (parsed !== null) {
      quantity = Math.round(parsed);
    }
  } else {
    const tokens = clean.split(/\s+/);
    for (const token of tokens) {
      const wordVal = NUMBER_WORDS[token];
      if (wordVal !== undefined) {
        const parsed = parseBoundedNumber(wordVal, 1, 1000);
        if (parsed !== null) {
          quantity = Math.round(parsed);
          break;
        }
      }
    }
  }

  return { commodity, quantity };
}
