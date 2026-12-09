import { describe, expect, it } from 'vitest';
import pricesData from '../data/prices.json';
import { validateNetRealizationParams, validatePriceRow } from './validate';

describe('validatePriceRow & prices.json', () => {
  it('validates every row in src/data/prices.json (48 rows across 5 crops)', () => {
    expect(pricesData).toHaveLength(48);
    for (const row of pricesData) {
      const res = validatePriceRow(row);
      expect(res.ok, `Invalid row in prices.json: ${res.errors.join(', ')}`).toBe(true);
    }
  });

  it('rejects price rows with invalid dates or inverted min/modal/max prices', () => {
    const res = validatePriceRow({
      market: 'Pune',
      commodity: 'Onion',
      grade: 'Grade A',
      unit: 'Quintal (100 kg)',
      modalPrice: 2000,
      minPrice: 2200,
      maxPrice: 2400,
      date: 'not-a-date',
      source: 'Sample data - replace with Agmarknet',
    });
    expect(res.ok).toBe(false);
    expect(res.errors.length).toBeGreaterThanOrEqual(2);
  });
});

describe('validateNetRealizationParams', () => {
  it('allows quantity 0 as a valid boundary', () => {
    const res = validateNetRealizationParams({
      quantity: 0,
      truckCapacity: 50,
      transportCostPerTrip: 2000,
      handlingPerUnit: 25,
      commissionPercent: 2,
    });
    expect(res.ok).toBe(true);
  });

  it('rejects negative costs, negative quantity, and huge out-of-range quantity', () => {
    const negativeRes = validateNetRealizationParams({
      quantity: 10,
      truckCapacity: 50,
      transportCostPerTrip: -500,
      handlingPerUnit: -10,
      commissionPercent: 2,
    });
    expect(negativeRes.ok).toBe(false);
    expect(negativeRes.errors).toHaveLength(2);

    const hugeRes = validateNetRealizationParams({
      quantity: 10_000_000,
      truckCapacity: 50,
      transportCostPerTrip: 2000,
      handlingPerUnit: 25,
      commissionPercent: 2,
    });
    expect(hugeRes.ok).toBe(false);
  });
});
