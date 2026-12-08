import { describe, expect, it } from 'vitest';
import { getSpeechLang, parseVoiceTranscript } from './voice';

describe('voice helpers', () => {
  it('maps UI languages to Indian speech locales', () => {
    expect(getSpeechLang('mr')).toBe('mr-IN');
    expect(getSpeechLang('hi')).toBe('hi-IN');
    expect(getSpeechLang('en')).toBe('en-IN');
  });

  it('parses English, Hindi, and Marathi crop + Devanagari quantity transcripts', () => {
    expect(parseVoiceTranscript('कांदा २५')).toEqual({ commodity: 'Onion', quantity: 25 });
    expect(parseVoiceTranscript('टमाटर 12')).toEqual({ commodity: 'Tomato', quantity: 12 });
    expect(parseVoiceTranscript('Soybean 40 quintals')).toEqual({
      commodity: 'Soybean',
      quantity: 40,
    });
    expect(parseVoiceTranscript('मका 30')).toEqual({ commodity: 'Maize', quantity: 30 });
    expect(parseVoiceTranscript('cotton 12')).toEqual({ commodity: 'Cotton', quantity: 12 });
  });

  it('ignores quantities outside 1-1000 bounds', () => {
    expect(parseVoiceTranscript('onion 0')).toEqual({ commodity: 'Onion', quantity: undefined });
    expect(parseVoiceTranscript('onion 5000')).toEqual({
      commodity: 'Onion',
      quantity: undefined,
    });
  });
});
