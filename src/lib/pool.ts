/**
 * Capacity-aware FPO truck pool freight & net comparison math.
 */
import { VALIDATION_BOUNDS } from '../config/constants.js';
import type { PoolCalculationInput, PoolCalculationResult } from '../types/index.js';

function round2(value: number): number {
  return Math.round(value * VALIDATION_BOUNDS.roundFactor) / VALIDATION_BOUNDS.roundFactor;
}

function clampNonNeg(value: number): number {
  return Number.isFinite(value) ? Math.max(0, value) : 0;
}

function computePooledTransport(options: {
  fitQty: number;
  overflowQty: number;
  poolFilled: number;
  cap: number;
  truckCost: number;
  soloTransport: number;
}): number {
  const { fitQty, overflowQty, poolFilled, cap, truckCost, soloTransport } = options;
  if (fitQty === 0) return soloTransport;
  const total = round2(poolFilled + fitQty);
  const pooledPartCost = round2(Math.ceil(total / cap) * truckCost * (fitQty / total));
  const overflowCost = overflowQty > 0 ? round2(Math.ceil(overflowQty / cap) * truckCost) : 0;
  return round2(pooledPartCost + overflowCost);
}

/**
 * Computes solo vs FPO-pooled transport and net realization from shared revenue and costs.
 * Respects remaining truck capacity (`cap - poolFilled`) so savings never contradict the progress bar.
 *
 * @param input - Pool and farmer load parameters.
 * @returns Solo/pooled net comparison, fit/overflow breakdown, and estimated freight saving.
 */
export function calculatePoolComparison(input: PoolCalculationInput): PoolCalculationResult {
  const qty = clampNonNeg(input.qty);
  const cap = clampNonNeg(input.cap);
  const poolFilled = Math.min(cap, clampNonNeg(input.poolFilled));
  const truckCost = round2(clampNonNeg(input.transportPerKm) * clampNonNeg(input.distanceKm));
  const remainingSpace = Math.max(0, round2(cap - poolFilled));
  const fitQty = round2(Math.min(qty, remainingSpace));
  const overflowQty = round2(Math.max(0, qty - fitQty));
  const grossRevenue = Number.isFinite(input.grossRevenue) ? input.grossRevenue : 0;
  const baseDeductions = clampNonNeg(input.handlingCost) + clampNonNeg(input.commissionCost);

  if (qty === 0 || cap === 0) {
    const netBase = round2(grossRevenue - baseDeductions);
    return {
      truckCost,
      remainingSpace,
      fitQty: 0,
      overflowQty: qty,
      soloTransport: 0,
      pooledTransport: 0,
      saving: 0,
      netSolo: netBase,
      netPooled: netBase,
    };
  }

  const soloTransport = round2(Math.ceil(qty / cap) * truckCost);
  const pooledTransport = computePooledTransport({
    fitQty,
    overflowQty,
    poolFilled,
    cap,
    truckCost,
    soloTransport,
  });
  const saving = Math.max(0, round2(soloTransport - pooledTransport));
  const netSolo = round2(grossRevenue - soloTransport - baseDeductions);

  return {
    truckCost,
    remainingSpace,
    fitQty,
    overflowQty,
    soloTransport,
    pooledTransport,
    saving,
    netSolo,
    netPooled: round2(netSolo + saving),
  };
}
