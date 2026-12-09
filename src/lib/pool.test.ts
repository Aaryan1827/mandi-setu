import { describe, expect, it } from 'vitest';
import { calculatePoolComparison } from './pool.js';

const baseInput = {
  qty: 3.5,
  cap: 10,
  poolFilled: 6.5,
  transportPerKm: 100,
  distanceKm: 20,
  grossRevenue: 10000,
  handlingCost: 100,
  commissionCost: 200,
};

describe('calculatePoolComparison', () => {
  it('computes exact saving when qty fits remaining truck space', () => {
    const res = calculatePoolComparison(baseInput);
    // truckCost = 2000, soloTransport = 2000, total = 10, pooledTransport = 2000 * (3.5/10) = 700
    expect(res.remainingSpace).toBe(3.5);
    expect(res.fitQty).toBe(3.5);
    expect(res.overflowQty).toBe(0);
    expect(res.soloTransport).toBe(2000);
    expect(res.pooledTransport).toBe(700);
    expect(res.saving).toBe(1300);
    expect(res.netPooled - res.netSolo).toBe(res.saving);
  });

  it('splits load when qty is larger than remaining space', () => {
    const res = calculatePoolComparison({ ...baseInput, qty: 10 });
    // fitQty = 3.5 (cost 700), overflowQty = 6.5 (needs 1 new truck = 2000) -> pooledTransport = 2700 > soloTransport 2000 -> saving = 0
    expect(res.fitQty).toBe(3.5);
    expect(res.overflowQty).toBe(6.5);
    expect(res.saving).toBe(0);
    expect(res.netPooled - res.netSolo).toBe(res.saving);
  });

  it('handles empty pool, full pool, qty equal to capacity, and zero distance', () => {
    const emptyPool = calculatePoolComparison({ ...baseInput, poolFilled: 0, qty: 5 });
    expect(emptyPool.saving).toBe(0);
    expect(emptyPool.netPooled - emptyPool.netSolo).toBe(emptyPool.saving);

    const fullPool = calculatePoolComparison({ ...baseInput, poolFilled: 10, qty: 5 });
    expect(fullPool.remainingSpace).toBe(0);
    expect(fullPool.fitQty).toBe(0);
    expect(fullPool.saving).toBe(0);

    const eqCap = calculatePoolComparison({ ...baseInput, poolFilled: 0, qty: 10 });
    expect(eqCap.soloTransport).toBe(2000);
    expect(eqCap.saving).toBe(0);

    const zeroDist = calculatePoolComparison({ ...baseInput, distanceKm: 0 });
    expect(zeroDist.truckCost).toBe(0);
    expect(zeroDist.saving).toBe(0);
    expect(zeroDist.netPooled - zeroDist.netSolo).toBe(0);
  });
});
