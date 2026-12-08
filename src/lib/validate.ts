import { parseBoundedNumber, sanitizeText, type ValidationResult } from './validation.js';

/**
 * Verified or sample market price row from prices.json.
 */
export interface PriceRow {
  market: string;
  commodity: string;
  grade: string;
  unit: string;
  modalPrice: number;
  minPrice: number;
  maxPrice: number;
  date: string;
  source: string;
}

/**
 * Parameters for net-realization calculation.
 */
export interface NetRealizationParams {
  quantity: number;
  truckCapacity: number;
  transportCostPerTrip: number;
  handlingPerUnit: number;
  commissionPercent: number;
}

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Validates a market price row for required fields, positive finite prices, and valid ISO date.
 *
 * @param raw - Untrusted price row object.
 * @returns ValidationResult with sanitized PriceRow or error list.
 */
export function validatePriceRow(raw: unknown): ValidationResult<PriceRow> {
  if (!raw || typeof raw !== 'object') {
    return { ok: false, errors: ['Price row must be an object.'] };
  }

  const r = raw as Record<string, unknown>;
  const errors: string[] = [];

  const market = sanitizeText(r.market, 80);
  const commodity = sanitizeText(r.commodity, 60);
  const grade = sanitizeText(r.grade, 40);
  const unit = sanitizeText(r.unit, 40);
  const date = sanitizeText(r.date, 20);
  const source = sanitizeText(r.source, 100);

  if (!market) errors.push('Market is required.');
  if (!commodity) errors.push('Commodity is required.');
  if (!grade) errors.push('Grade is required.');
  if (!unit) errors.push('Unit is required.');
  if (!source) errors.push('Source is required.');
  if (!ISO_DATE_RE.test(date) || Number.isNaN(Date.parse(`${date}T00:00:00Z`))) {
    errors.push('Date must be a valid YYYY-MM-DD string.');
  }

  const modalPrice = parseBoundedNumber(r.modalPrice, 0.01, 1_000_000);
  const minPrice = parseBoundedNumber(r.minPrice, 0.01, 1_000_000);
  const maxPrice = parseBoundedNumber(r.maxPrice, 0.01, 1_000_000);

  if (modalPrice === null || minPrice === null || maxPrice === null) {
    errors.push('Prices must be positive finite numbers.');
  } else if (minPrice > modalPrice || modalPrice > maxPrice) {
    errors.push('Prices must satisfy minPrice <= modalPrice <= maxPrice.');
  }

  if (errors.length > 0 || modalPrice === null || minPrice === null || maxPrice === null) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    value: { market, commodity, grade, unit, modalPrice, minPrice, maxPrice, date, source },
    errors: [],
  };
}

/**
 * Validates net-realization parameters, rejecting negative costs, NaN, and invalid capacities.
 *
 * @param raw - Untrusted parameter object.
 * @returns ValidationResult with validated NetRealizationParams or error list.
 */
export function validateNetRealizationParams(raw: unknown): ValidationResult<NetRealizationParams> {
  if (!raw || typeof raw !== 'object') {
    return { ok: false, errors: ['Parameters must be an object.'] };
  }

  const p = raw as Record<string, unknown>;
  const errors: string[] = [];

  const quantity = parseBoundedNumber(p.quantity, 0, 1_000_000);
  if (quantity === null) errors.push('Quantity must be between 0 and 1,000,000.');

  const truckCapacity = parseBoundedNumber(p.truckCapacity, 0.1, 10_000);
  if (truckCapacity === null) errors.push('Truck capacity must be between 0.1 and 10,000.');

  const transportCostPerTrip = parseBoundedNumber(p.transportCostPerTrip, 0, 1_000_000);
  if (transportCostPerTrip === null) errors.push('Transport cost per trip must be >= 0.');

  const handlingPerUnit = parseBoundedNumber(p.handlingPerUnit, 0, 100_000);
  if (handlingPerUnit === null) errors.push('Handling cost per unit must be >= 0.');

  const commissionPercent = parseBoundedNumber(p.commissionPercent, 0, 50);
  if (commissionPercent === null) errors.push('Commission percent must be between 0 and 50.');

  if (
    errors.length > 0 ||
    quantity === null ||
    truckCapacity === null ||
    transportCostPerTrip === null ||
    handlingPerUnit === null ||
    commissionPercent === null
  ) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    value: {
      quantity,
      truckCapacity,
      transportCostPerTrip,
      handlingPerUnit,
      commissionPercent,
    },
    errors: [],
  };
}
