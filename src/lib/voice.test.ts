import { describe, expect, it } from 'vitest';
import {
  getSpeechFallbackChain,
  getSpeechLang,
  mapSpeechErrorCode,
  parseVoiceTranscript,
} from './voice.js';

describe('voice helpers', () => {
  it('maps UI languages to Indian speech locales and fallback chains', () => {
    expect(getSpeechLang('mr')).toBe('mr-IN');
    expect(getSpeechLang('hi')).toBe('hi-IN');
    expect(getSpeechLang('en')).toBe('en-IN');
    expect(getSpeechFallbackChain('mr')).toEqual(['mr-IN', 'hi-IN', 'en-IN']);
    expect(getSpeechFallbackChain('hi')).toEqual(['hi-IN', 'en-IN']);
    expect(getSpeechFallbackChain('en')).toEqual(['en-IN']);
  });

  it('maps SpeechRecognition error codes to typed VoiceErrorCode values', () => {
    expect(mapSpeechErrorCode('not-allowed')).toBe('not-allowed');
    expect(mapSpeechErrorCode('service-not-allowed')).toBe('not-allowed');
    expect(mapSpeechErrorCode('no-speech')).toBe('no-speech');
    expect(mapSpeechErrorCode('network')).toBe('network');
    expect(mapSpeechErrorCode('language-not-supported')).toBe('language-not-supported');
    expect(mapSpeechErrorCode('audio-capture')).toBe('audio-capture');
    expect(mapSpeechErrorCode('other')).toBe('unknown');
  });

  it('parses English, Hindi, Marathi crops, Devanagari digits, and number words', () => {
    expect(parseVoiceTranscript('कांदा २५')).toEqual({ commodity: 'Onion', quantity: 25 });
    expect(parseVoiceTranscript('टमाटर 12')).toEqual({ commodity: 'Tomato', quantity: 12 });
    expect(parseVoiceTranscript('Soybean 40 quintals')).toEqual({
      commodity: 'Soybean',
      quantity: 40,
    });
    expect(parseVoiceTranscript('मका दहा')).toEqual({ commodity: 'Maize', quantity: 10 });
    expect(parseVoiceTranscript('cotton twenty')).toEqual({ commodity: 'Cotton', quantity: 20 });
  });

  it('ignores quantities outside 1-1000 bounds and bad inputs', () => {
    expect(parseVoiceTranscript('onion 0')).toEqual({ commodity: 'Onion', quantity: undefined });
    expect(parseVoiceTranscript('onion 5000')).toEqual({
      commodity: 'Onion',
      quantity: undefined,
    });
    expect(parseVoiceTranscript('hello world')).toEqual({
      commodity: undefined,
      quantity: undefined,
    });
  });
});
