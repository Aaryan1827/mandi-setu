import { describe, expect, it } from 'vitest';
import { computeNetRealization, rankByNetRealization } from './netRealization';
import type { PriceRow } from './validate';

const baseRow: PriceRow = {
  market: 'Pune',
  commodity: 'Onion',
  grade: 'Grade A',
  unit: 'Quintal (100 kg)',
  modalPrice: 2500,
  minPrice: 2200,
  maxPrice: 2800,
  date: '2026-12-08',
  source: 'Sample data - replace with Agmarknet',
};

describe('computeNetRealization', () => {
  it('computes trips = ceil(qty / truckCapacity) and deducts transport, handling, and commission', () => {
    const res = computeNetRealization(baseRow, {
      quantity: 120,
      truckCapacity: 50,
      transportCostPerTrip: 3000,
      handlingPerUnit: 20,
      commissionPercent: 2,
    });

    // trips = ceil(120 / 50) = 3
    // gross = 2500 * 120 = 300000
    // transport = 3 * 3000 = 9000
    // handling = 120 * 20 = 2400
    // commission = 300000 * 0.02 = 6000
    // net = 300000 - 9000 - 2400 - 6000 = 282600
    expect(res.trips).toBe(3);
    expect(res.grossRevenue).toBe(300000);
    expect(res.transportCost).toBe(9000);
    expect(res.handlingCost).toBe(2400);
    expect(res.commissionCost).toBe(6000);
    expect(res.netRealization).toBe(282600);
  });

  it('handles qty 0 with zero trips and zero revenue/costs', () => {
    const res = computeNetRealization(baseRow, {
      quantity: 0,
      truckCapacity: 50,
      transportCostPerTrip: 3000,
      handlingPerUnit: 20,
      commissionPercent: 2,
    });
    expect(res.trips).toBe(0);
    expect(res.grossRevenue).toBe(0);
    expect(res.netRealization).toBe(0);
  });

  it('handles huge quantity without precision loss or overflow', () => {
    const res = computeNetRealization(baseRow, {
      quantity: 50_000,
      truckCapacity: 100,
      transportCostPerTrip: 4000,
      handlingPerUnit: 15,
      commissionPercent: 1.5,
    });
    // trips = 500, gross = 125,000,000, transport = 2,000,000, handling = 750,000, commission = 1,875,000
    expect(res.trips).toBe(500);
    expect(res.netRealization).toBe(120_375_000);
  });

  it('throws on negative cost inputs', () => {
    expect(() =>
      computeNetRealization(baseRow, {
        quantity: 50,
        truckCapacity: 50,
        transportCostPerTrip: -100,
        handlingPerUnit: 20,
        commissionPercent: 2,
      }),
    ).toThrow();
  });

  it('ranks equal prices deterministically by market name ascending', () => {
    const nashik: PriceRow = { ...baseRow, market: 'Nashik' };
    const satara: PriceRow = { ...baseRow, market: 'Satara' };
    const ranked = rankByNetRealization([satara, baseRow, nashik], {
      quantity: 40,
      truckCapacity: 50,
      transportCostPerTrip: 2000,
      handlingPerUnit: 20,
      commissionPercent: 2,
    });
    expect(ranked.map((r) => r.row.market)).toEqual(['Nashik', 'Pune', 'Satara']);
  });
});
