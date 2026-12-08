import { describe, expect, it } from 'vitest';
import { createPluralTranslator, type PluralKey } from './index';
import { en, hi, mr } from './translations';

const PLURAL_BASES: readonly PluralKey[] = ['trips', 'quintals', 'farmers'];

describe('i18n translation parity', () => {
  it('has identical keys across English, Hindi, and Marathi dictionaries', () => {
    const enKeys = Object.keys(en).sort();
    const hiKeys = Object.keys(hi).sort();
    const mrKeys = Object.keys(mr).sort();
    expect(hiKeys).toEqual(enKeys);
    expect(mrKeys).toEqual(enKeys);
  });

  it('has non-empty strings for every key in all three languages', () => {
    for (const [key, value] of Object.entries(en)) {
      expect(value.trim().length, `en.${key} is empty`).toBeGreaterThan(0);
    }
    for (const [key, value] of Object.entries(hi)) {
      expect(value.trim().length, `hi.${key} is empty`).toBeGreaterThan(0);
    }
    for (const [key, value] of Object.entries(mr)) {
      expect(value.trim().length, `mr.${key} is empty`).toBeGreaterThan(0);
    }
  });

  it('includes both _one and _other plural keys for trips, quintals, and farmers', () => {
    for (const dict of [en, hi, mr]) {
      for (const base of PLURAL_BASES) {
        expect(dict[`${base}_one`]).toBeTruthy();
        expect(dict[`${base}_other`]).toBeTruthy();
      }
    }
  });
});

describe('createPluralTranslator (Intl.PluralRules)', () => {
  it('formats counts 0, 1, and 2 correctly in English', () => {
    const tPlural = createPluralTranslator('en');
    expect(tPlural('trips', 0)).toBe('0 trips');
    expect(tPlural('trips', 1)).toBe('1 trip');
    expect(tPlural('trips', 2)).toBe('2 trips');
    expect(tPlural('quintals', 1)).toBe('1 quintal');
    expect(tPlural('quintals', 2)).toBe('2 quintals');
    expect(tPlural('farmers', 0)).toBe('0 farmers');
    expect(tPlural('farmers', 1)).toBe('1 farmer');
  });

  it('formats counts 0, 1, and 2 in Hindi and Marathi', () => {
    const tHi = createPluralTranslator('hi');
    expect(tHi('trips', 1)).toBe('1 फेरा');
    expect(tHi('trips', 2)).toBe('2 फेरे');

    const tMr = createPluralTranslator('mr');
    expect(tMr('trips', 1)).toBe('१ फेरी');
    expect(tMr('trips', 2)).toBe('2 फेऱ्या');
    expect(tMr('quintals', 0)).toBe('0 क्विंटल');
  });
});
