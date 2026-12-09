export interface PoolCalculationInput {
  qty: number;
  cap: number;
  poolFilled: number;
  transportPerKm: number;
  distanceKm: number;
  grossRevenue: number;
  handlingCost: number;
  commissionCost: number;
}

export interface PoolCalculationResult {
  truckCost: number;
  remainingSpace: number;
  fitQty: number;
  overflowQty: number;
  soloTransport: number;
  pooledTransport: number;
  saving: number;
  netSolo: number;
  netPooled: number;
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

/**
 * Computes solo vs FPO-pooled transport and net realization from shared revenue and costs.
 * Respects remaining truck capacity (cap - poolFilled) so savings never contradict the progress bar.
 */
export function calculatePoolComparison(input: PoolCalculationInput): PoolCalculationResult {
  const qty = Math.max(0, Number.isFinite(input.qty) ? input.qty : 0);
  const cap = Math.max(0, Number.isFinite(input.cap) ? input.cap : 0);
  const poolFilled = Math.min(
    cap,
    Math.max(0, Number.isFinite(input.poolFilled) ? input.poolFilled : 0),
  );
  const transportPerKm = Math.max(
    0,
    Number.isFinite(input.transportPerKm) ? input.transportPerKm : 0,
  );
  const distanceKm = Math.max(0, Number.isFinite(input.distanceKm) ? input.distanceKm : 0);
  const grossRevenue = Number.isFinite(input.grossRevenue) ? input.grossRevenue : 0;
  const handlingCost = Math.max(0, Number.isFinite(input.handlingCost) ? input.handlingCost : 0);
  const commissionCost = Math.max(
    0,
    Number.isFinite(input.commissionCost) ? input.commissionCost : 0,
  );

  const truckCost = round2(transportPerKm * distanceKm);
  const remainingSpace = Math.max(0, round2(cap - poolFilled));
  const fitQty = round2(Math.min(qty, remainingSpace));
  const overflowQty = round2(Math.max(0, qty - fitQty));

  if (qty === 0 || cap === 0) {
    const netBase = round2(grossRevenue - handlingCost - commissionCost);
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

  let pooledTransport: number;
  if (fitQty === 0) {
    pooledTransport = soloTransport;
  } else {
    const total = round2(poolFilled + fitQty);
    const pooledPartCost = round2(Math.ceil(total / cap) * truckCost * (fitQty / total));
    const overflowCost = overflowQty > 0 ? round2(Math.ceil(overflowQty / cap) * truckCost) : 0;
    pooledTransport = round2(pooledPartCost + overflowCost);
  }

  const saving = Math.max(0, round2(soloTransport - pooledTransport));
  const netSolo = round2(grossRevenue - soloTransport - handlingCost - commissionCost);
  const netPooled = round2(netSolo + saving);

  return {
    truckCost,
    remainingSpace,
    fitQty,
    overflowQty,
    soloTransport,
    pooledTransport,
    saving,
    netSolo,
    netPooled,
  };
}
