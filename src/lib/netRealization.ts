import { validateNetRealizationParams, type NetRealizationParams, type PriceRow } from './validate';

/**
 * Result of net-realization calculation for a single market price row.
 */
export interface NetRealizationBreakdown {
  row: PriceRow;
  trips: number;
  grossRevenue: number;
  transportCost: number;
  handlingCost: number;
  commissionCost: number;
  netRealization: number;
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

/**
 * Computes net realization as:
 *   price * qty - transport (trips * costPerTrip) - handling - commission
 * where trips = Math.ceil(qty / truckCapacity).
 *
 * @param row - Market price row.
 * @param params - Quantity, truck capacity, transport, handling, and commission inputs.
 * @returns Detailed breakdown of gross, deductions, trips, and estimated net realization.
 */
export function computeNetRealization(
  row: PriceRow,
  params: NetRealizationParams,
): NetRealizationBreakdown {
  const check = validateNetRealizationParams(params);
  if (!check.ok || !check.value) {
    throw new Error(`Invalid net-realization parameters: ${check.errors.join(' ')}`);
  }

  const { quantity, truckCapacity, transportCostPerTrip, handlingPerUnit, commissionPercent } =
    check.value;

  if (quantity === 0) {
    return {
      row,
      trips: 0,
      grossRevenue: 0,
      transportCost: 0,
      handlingCost: 0,
      commissionCost: 0,
      netRealization: 0,
    };
  }

  const trips = Math.ceil(quantity / truckCapacity);
  const grossRevenue = round2(row.modalPrice * quantity);
  const transportCost = round2(trips * transportCostPerTrip);
  const handlingCost = round2(quantity * handlingPerUnit);
  const commissionCost = round2(grossRevenue * (commissionPercent / 100));
  const netRealization = round2(grossRevenue - transportCost - handlingCost - commissionCost);

  return {
    row,
    trips,
    grossRevenue,
    transportCost,
    handlingCost,
    commissionCost,
    netRealization,
  };
}

/**
 * Ranks market price rows by estimated net realization descending,
 * breaking equal-net ties deterministically by modalPrice desc then market name asc.
 *
 * @param rows - Array of market price rows.
 * @param params - Net-realization calculation parameters.
 * @returns Sorted array of NetRealizationBreakdown.
 */
export function rankByNetRealization(
  rows: readonly PriceRow[],
  params: NetRealizationParams,
): NetRealizationBreakdown[] {
  return rows
    .map((row) => computeNetRealization(row, params))
    .sort((a, b) => {
      if (b.netRealization !== a.netRealization) {
        return b.netRealization - a.netRealization;
      }
      if (b.row.modalPrice !== a.row.modalPrice) {
        return b.row.modalPrice - a.row.modalPrice;
      }
      return a.row.market.localeCompare(b.row.market);
    });
}
