import { describe, expect, it } from 'vitest';
import { en, hi, mr } from './translations';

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
});
