import { describe, expect, it } from 'vitest';
import type { VerifiedMandiQuote } from '../types/index.js';
import { calculateNetRealization, rankMandiRealizations } from './realization.js';

const sampleQuote: VerifiedMandiQuote = {
  id: 'test-mandi',
  market: 'Test Mandi',
  district: 'Indore',
  state: 'Madhya Pradesh',
  commodity: 'Wheat',
  grade: 'FAQ',
  unit: 'Quintal (100 kg)',
  modalPricePerQuintal: 2500,
  minPricePerQuintal: 2400,
  maxPricePerQuintal: 2600,
  distanceKm: 100,
  mandiFeePercent: 2,
  date: '2026-12-08',
  source: 'Agmarknet',
};

describe('calculateNetRealization', () => {
  it('computes gross, deductions, and net realization accurately with spoilage', () => {
    const result = calculateNetRealization(sampleQuote, {
      quantityQuintals: 10,
      transportRatePerKmPerQuintal: 3,
      handlingCostPerQuintal: 20,
      spoilagePercent: 10,
    });

    // Effective qty = 10 * 0.9 = 9 qtl
    // Gross = 9 * 2500 = 22500
    // Mandi fee = 22500 * 0.02 = 450
    // Transport = 10 * 100 * 3 = 3000
    // Handling = 10 * 20 = 200
    // Total costs = 3650
    // Net = 22500 - 3650 = 18850
    expect(result.effectiveQuantityQuintals).toBe(9);
    expect(result.grossRevenue).toBe(22500);
    expect(result.mandiDeduction).toBe(450);
    expect(result.transportCost).toBe(3000);
    expect(result.handlingCost).toBe(200);
    expect(result.totalCosts).toBe(3650);
    expect(result.estimatedNetRealization).toBe(18850);
    expect(result.netPerQuintal).toBe(1885);
    expect(result.minEstimatedNet).toBeLessThan(result.estimatedNetRealization);
    expect(result.maxEstimatedNet).toBeGreaterThan(result.estimatedNetRealization);
  });

  it('ranks multiple markets from highest to lowest estimated net realization', () => {
    const farHigherPrice: VerifiedMandiQuote = {
      ...sampleQuote,
      id: 'far',
      market: 'Far Mandi',
      modalPricePerQuintal: 2900,
      distanceKm: 400,
    };

    const ranked = rankMandiRealizations([farHigherPrice, sampleQuote], {
      quantityQuintals: 10,
      transportRatePerKmPerQuintal: 3,
      handlingCostPerQuintal: 20,
      spoilagePercent: 0,
    });

    // Near mandi: 25000 - 500 - 3000 - 200 = 21300
    // Far mandi: 29000 - 580 - 12000 - 200 = 16220
    expect(ranked[0]?.quote.id).toBe('test-mandi');
    expect(ranked[1]?.quote.id).toBe('far');
  });
});
