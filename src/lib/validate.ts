/**
 * Validation helpers for market price rows and net-realization calculation inputs.
 * Pure TypeScript module safe for both client and serverless runtimes.
 */
import { VALIDATION_BOUNDS } from '../config/constants.js';
import type { NetRealizationParams, PriceRow, ValidationResult } from '../types/index.js';
import { parseBoundedNumber, sanitizeText } from './validation.js';

export type { NetRealizationParams, PriceRow };

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function parsePriceFields(
  r: Record<string, unknown>,
  errors: string[],
): { modalPrice: number; minPrice: number; maxPrice: number } | null {
  const modalPrice = parseBoundedNumber(
    r.modalPrice,
    VALIDATION_BOUNDS.minPrice,
    VALIDATION_BOUNDS.maxPrice,
  );
  const minPrice = parseBoundedNumber(
    r.minPrice,
    VALIDATION_BOUNDS.minPrice,
    VALIDATION_BOUNDS.maxPrice,
  );
  const maxPrice = parseBoundedNumber(
    r.maxPrice,
    VALIDATION_BOUNDS.minPrice,
    VALIDATION_BOUNDS.maxPrice,
  );

  if (modalPrice === null || minPrice === null || maxPrice === null) {
    errors.push('Prices must be positive finite numbers.');
    return null;
  }
  if (minPrice > modalPrice || modalPrice > maxPrice) {
    errors.push('Prices must satisfy minPrice <= modalPrice <= maxPrice.');
    return null;
  }
  return { modalPrice, minPrice, maxPrice };
}

function extractRowStrings(r: Record<string, unknown>) {
  return {
    market: sanitizeText(r.market, VALIDATION_BOUNDS.maxMarketLen),
    commodity: sanitizeText(r.commodity, VALIDATION_BOUNDS.maxMarketLen),
    grade: sanitizeText(r.grade, VALIDATION_BOUNDS.maxGradeLen),
    unit: sanitizeText(r.unit, VALIDATION_BOUNDS.maxUnitLen),
    date: sanitizeText(r.date, VALIDATION_BOUNDS.maxDateLen),
    source: sanitizeText(r.source, VALIDATION_BOUNDS.maxSourceLen),
  };
}

/** Validates a market price row for required fields, positive finite prices, and valid ISO date. */
export function validatePriceRow(raw: unknown): ValidationResult<PriceRow> {
  if (!raw || typeof raw !== 'object') {
    return { ok: false, errors: ['Price row must be an object.'] };
  }
  const r = raw as Record<string, unknown>;
  const errors: string[] = [];
  const str = extractRowStrings(r);
  const allPresent = Object.values(str).every((v) => v.length > 0);
  if (!allPresent) errors.push('Market, commodity, grade, unit, and source are required.');
  if (!ISO_DATE_RE.test(str.date) || Number.isNaN(Date.parse(`${str.date}T00:00:00Z`))) {
    errors.push('Date must be a valid YYYY-MM-DD string.');
  }
  const prices = parsePriceFields(r, errors);
  if (errors.length > 0 || !prices) return { ok: false, errors };
  return { ok: true, value: { ...str, ...prices }, errors: [] };
}

/** Validates an array of raw rows and returns only valid PriceRow entries. */
export function filterValidPriceRows(rawRows: readonly unknown[]): PriceRow[] {
  const valid: PriceRow[] = [];
  for (const item of rawRows) {
    const res = validatePriceRow(item);
    if (res.ok && res.value) valid.push(res.value);
  }
  return valid;
}

const PARAM_SPECS: ReadonlyArray<{
  key: keyof NetRealizationParams;
  min: number;
  max: number;
  msg: string;
}> = [
  {
    key: 'quantity',
    min: 0,
    max: VALIDATION_BOUNDS.maxQuantityParam,
    msg: 'Quantity out of range.',
  },
  {
    key: 'truckCapacity',
    min: VALIDATION_BOUNDS.minTruckCapacity,
    max: VALIDATION_BOUNDS.maxTruckCapacity,
    msg: 'Truck capacity out of range.',
  },
  {
    key: 'transportCostPerTrip',
    min: 0,
    max: VALIDATION_BOUNDS.maxQuantityParam,
    msg: 'Transport cost must be >= 0.',
  },
  {
    key: 'handlingPerUnit',
    min: 0,
    max: VALIDATION_BOUNDS.maxHandlingUnit,
    msg: 'Handling cost must be >= 0.',
  },
  {
    key: 'commissionPercent',
    min: 0,
    max: VALIDATION_BOUNDS.maxCommissionPct,
    msg: 'Commission percent out of range.',
  },
];

/** Validates net-realization parameters, rejecting negative costs, NaN, and invalid capacities. */
export function validateNetRealizationParams(raw: unknown): ValidationResult<NetRealizationParams> {
  if (!raw || typeof raw !== 'object') {
    return { ok: false, errors: ['Parameters must be an object.'] };
  }
  const p = raw as Record<string, unknown>;
  const errors: string[] = [];
  const parsed: Partial<NetRealizationParams> = {};

  for (const spec of PARAM_SPECS) {
    const val = parseBoundedNumber(p[spec.key], spec.min, spec.max);
    if (val === null) errors.push(spec.msg);
    else parsed[spec.key] = val;
  }

  if (errors.length > 0) return { ok: false, errors };
  return { ok: true, value: parsed as NetRealizationParams, errors: [] };
}
