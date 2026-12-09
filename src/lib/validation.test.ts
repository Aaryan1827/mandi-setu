import { describe, expect, it } from 'vitest';
import {
  INPUT_LIMITS,
  sanitizeText,
  validateAdviseRequest,
  validateRealizationInput,
} from './validation';

describe('sanitizeText', () => {
  it('removes angle brackets, control chars, and enforces maxLength', () => {
    const dirty = '  Hello <script>alert(1)</script>\n\tWorld  ';
    const clean = sanitizeText(dirty, 30);
    expect(clean).not.toContain('<');
    expect(clean).not.toContain('>');
    expect(clean.length).toBeLessThanOrEqual(30);
  });
});

describe('validateRealizationInput', () => {
  it('accepts valid bounded numbers', () => {
    const res = validateRealizationInput({
      quantityQuintals: 25,
      transportRatePerKmPerQuintal: 3.5,
      handlingCostPerQuintal: 30,
      spoilagePercent: 2,
    });
    expect(res.ok).toBe(true);
    expect(res.value?.quantityQuintals).toBe(25);
  });

  it('rejects out-of-range and non-finite inputs', () => {
    const res = validateRealizationInput({
      quantityQuintals: 0,
      transportRatePerKmPerQuintal: -5,
      handlingCostPerQuintal: Number.NaN,
      spoilagePercent: INPUT_LIMITS.spoilagePercent.max + 1,
    });
    expect(res.ok).toBe(false);
    expect(res.errors).toHaveLength(4);
  });
});

describe('validateAdviseRequest', () => {
  it('validates and sanitizes a full /api/advise payload', () => {
    const res = validateAdviseRequest({
      commodity: 'Wheat',
      language: 'hi',
      input: {
        quantityQuintals: 20,
        transportRatePerKmPerQuintal: 3,
        handlingCostPerQuintal: 25,
        spoilagePercent: 1,
      },
      farmerNotes: 'Check <b>moisture</b>',
      topMarkets: [
        {
          market: 'Indore Mandi',
          state: 'MP',
          grade: 'FAQ',
          unit: 'Quintal (100 kg)',
          modalPricePerQuintal: 2680,
          distanceKm: 35,
          estimatedNetRealization: 49500,
          date: '2026-12-08',
          source: 'Agmarknet',
        },
      ],
    });
    expect(res.ok).toBe(true);
    expect(res.value?.farmerNotes).toBe('Check b moisture /b');
  });

  it('rejects unsupported language or empty markets', () => {
    const res = validateAdviseRequest({
      commodity: 'Wheat',
      language: 'fr',
      input: {
        quantityQuintals: 20,
        transportRatePerKmPerQuintal: 3,
        handlingCostPerQuintal: 25,
        spoilagePercent: 1,
      },
      topMarkets: [],
    });
    expect(res.ok).toBe(false);
  });
});
