import { describe, expect, it } from 'vitest';
import type { AdviseRequestPayload } from '../types/index.js';
import { buildRuleAdvice } from './ruleAdvice.js';

const basePayload: AdviseRequestPayload = {
  commodity: 'Onion',
  language: 'en',
  input: {
    quantityQuintals: 10,
    transportRatePerKmPerQuintal: 2.5,
    handlingCostPerQuintal: 25,
    spoilagePercent: 2,
  },
  farmerNotes: '',
  topMarkets: [
    {
      market: 'Pune Mandi',
      state: 'Maharashtra',
      grade: 'Grade A',
      unit: '₹/quintal',
      modalPricePerQuintal: 2580,
      distanceKm: 210,
      estimatedNetRealization: 22500,
      date: '2026-12-08',
      source: 'Sample data - replace with Agmarknet',
    },
    {
      market: 'Lasalgaon Mandi',
      state: 'Maharashtra',
      grade: 'Grade A',
      unit: '₹/quintal',
      modalPricePerQuintal: 2620,
      distanceKm: 18,
      estimatedNetRealization: 23200,
      date: '2026-12-08',
      source: 'Sample data - replace with Agmarknet',
    },
    {
      market: 'Solapur Mandi',
      state: 'Maharashtra',
      grade: 'FAQ',
      unit: '₹/quintal',
      modalPricePerQuintal: 2150,
      distanceKm: 390,
      estimatedNetRealization: 18000,
      date: '2026-12-03',
      source: 'Sample data - replace with Agmarknet',
    },
  ],
};

describe('buildRuleAdvice', () => {
  it('generates English fallback advice with best mandi, stale warning, and not-guaranteed note', () => {
    const res = buildRuleAdvice(basePayload);
    expect(res.source).toBe('fallback');
    expect(res.model).toBe('rule-based');
    expect(res.verifiedFacts).toHaveLength(3);
    expect(res.suggestion).toContain('Lasalgaon Mandi');
    expect(res.suggestion).toContain('₹23,200');
    expect(res.suggestion).toContain('older than 3 days');
    expect(res.suggestion).toContain('not guaranteed');
  });

  it('computes net difference vs nearest mandi when best is not nearest', () => {
    const firstMarket = basePayload.topMarkets[0];
    const secondMarket = basePayload.topMarkets[1];
    if (!firstMarket || !secondMarket) {
      throw new Error('Test fixture markets missing');
    }
    const payload: AdviseRequestPayload = {
      ...basePayload,
      topMarkets: [
        {
          ...firstMarket,
          market: 'Lasalgaon Mandi',
          distanceKm: 18,
          estimatedNetRealization: 21000,
        },
        {
          ...secondMarket,
          market: 'Pune Mandi',
          distanceKm: 210,
          estimatedNetRealization: 24500,
        },
      ],
    };
    const res = buildRuleAdvice(payload);
    expect(res.suggestion).toContain('Pune Mandi');
    expect(res.suggestion).toContain('₹3,500 higher than the nearest market, Lasalgaon Mandi');
  });

  it('generates Hindi and Marathi fallback advice with non-guaranteed disclaimers', () => {
    const hiRes = buildRuleAdvice({ ...basePayload, language: 'hi' });
    expect(hiRes.source).toBe('fallback');
    expect(hiRes.suggestion).toContain('Lasalgaon Mandi');
    expect(hiRes.suggestion).toContain('गारंटी नहीं');

    const mrRes = buildRuleAdvice({ ...basePayload, language: 'mr' });
    expect(mrRes.source).toBe('fallback');
    expect(mrRes.suggestion).toContain('Lasalgaon Mandi');
    expect(mrRes.suggestion).toContain('हमी नाही');
  });
});
