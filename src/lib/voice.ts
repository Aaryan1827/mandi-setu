import type { Language } from './types';
import { parseBoundedNumber, sanitizeText } from './validation';

export type SupportedCrop = 'Onion' | 'Tomato' | 'Soybean';

/**
 * SpeechRecognition minimal interface for browser feature detection without extra dependencies.
 */
export interface BrowserSpeechRecognition {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: SpeechRecognitionResultEventLike) => void) | null;
  onerror: (() => void) | null;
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
export function createSpeechRecognition(language: Language): BrowserSpeechRecognition | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  const Ctor = win.SpeechRecognition || win.webkitSpeechRecognition;
  if (!Ctor) return null;
  const recognition = new Ctor();
  recognition.lang = getSpeechLang(language);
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

const CROP_KEYWORDS: Array<{ crop: SupportedCrop; terms: readonly string[] }> = [
  { crop: 'Onion', terms: ['onion', 'kanda', 'pyaz', 'कांदा', 'प्याज', 'प्याज़'] },
  { crop: 'Tomato', terms: ['tomato', 'tamatar', 'टोमॅटो', 'टमाटर'] },
  { crop: 'Soybean', terms: ['soybean', 'soya', 'soyabean', 'सोयाबीन'] },
];

/**
 * Parses a transient voice transcript into validated crop and quantity values.
 * Never persists audio or transcript text.
 */
export function parseVoiceTranscript(rawTranscript: string): {
  commodity?: SupportedCrop;
  quantity?: number;
} {
  const clean = normalizeDevanagariDigits(sanitizeText(rawTranscript, 120)).toLowerCase();
  if (!clean) return {};

  let commodity: SupportedCrop | undefined;
  for (const entry of CROP_KEYWORDS) {
    if (entry.terms.some((term) => clean.includes(term))) {
      commodity = entry.crop;
      break;
    }
  }

  let quantity: number | undefined;
  const match = clean.match(/\b(\d{1,4})\b/);
  if (match && match[1]) {
    const parsed = parseBoundedNumber(Number(match[1]), 1, 1000);
    if (parsed !== null) {
      quantity = Math.round(parsed);
    }
  }

  return { commodity, quantity };
}
