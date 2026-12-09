/**
 * Client-and-server input validation and text sanitization helpers.
 * Pure TypeScript module with zero DOM dependencies.
 */
import { INPUT_LIMITS, UI_CONFIG, VALIDATION_BOUNDS } from '../config/constants.js';
import type {
  AdviseRequestPayload,
  Language,
  RealizationInput,
  ValidationResult,
} from '../types/index.js';

export { INPUT_LIMITS };

/**
 * Strips ASCII control characters, angle brackets, and excess whitespace from untrusted text.
 */
export function sanitizeText(raw: unknown, maxLength: number): string {
  if (typeof raw !== 'string') return '';
  let withoutControl = '';
  for (let i = 0; i < raw.length; i += 1) {
    const code = raw.charCodeAt(i);
    const isControl = code <= UI_CONFIG.asciiControlMax || code === UI_CONFIG.asciiDelCode;
    withoutControl += isControl ? ' ' : (raw[i] ?? '');
  }
  return withoutControl.replace(/[<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, maxLength);
}

/**
 * Parses and validates that a numeric value is finite and within [min, max].
 */
export function parseBoundedNumber(value: unknown, min: number, max: number): number | null {
  const num = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(num) || num < min || num > max) return null;
  return num;
}

function checkBound(
  record: Record<string, unknown>,
  field: keyof typeof INPUT_LIMITS,
  label: string,
  errors: string[],
): number | null {
  const bounds = INPUT_LIMITS[field] as { min: number; max: number };
  const parsed = parseBoundedNumber(record[field], bounds.min, bounds.max);
  if (parsed === null) errors.push(`${label} must be between ${bounds.min} and ${bounds.max}.`);
  return parsed;
}

/**
 * Validates farmer realization parameters on both client and server.
 */
export function validateRealizationInput(raw: unknown): ValidationResult<RealizationInput> {
  if (!raw || typeof raw !== 'object') {
    return { ok: false, errors: ['Invalid input payload'] };
  }
  const record = raw as Record<string, unknown>;
  const errors: string[] = [];

  const quantityQuintals = checkBound(record, 'quantityQuintals', 'Quantity', errors);
  const transportRatePerKmPerQuintal = checkBound(
    record,
    'transportRatePerKmPerQuintal',
    'Transport rate',
    errors,
  );
  const handlingCostPerQuintal = checkBound(
    record,
    'handlingCostPerQuintal',
    'Handling cost',
    errors,
  );
  const spoilagePercent = checkBound(record, 'spoilagePercent', 'Spoilage percentage', errors);

  if (
    errors.length > 0 ||
    quantityQuintals === null ||
    transportRatePerKmPerQuintal === null ||
    handlingCostPerQuintal === null ||
    spoilagePercent === null
  ) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    value: {
      quantityQuintals,
      transportRatePerKmPerQuintal,
      handlingCostPerQuintal,
      spoilagePercent,
    },
    errors: [],
  };
}

function extractMarketStrings(m: Record<string, unknown>) {
  return {
    market: sanitizeText(m.market, VALIDATION_BOUNDS.maxMarketLen),
    state: sanitizeText(m.state, VALIDATION_BOUNDS.maxStateLen),
    grade: sanitizeText(m.grade, VALIDATION_BOUNDS.maxGradeLen),
    unit: sanitizeText(m.unit, VALIDATION_BOUNDS.maxUnitLen),
    date: sanitizeText(m.date, VALIDATION_BOUNDS.maxDateLen),
    source: sanitizeText(m.source, VALIDATION_BOUNDS.maxMarketLen),
  };
}

function extractMarketNumbers(m: Record<string, unknown>) {
  return {
    modalPricePerQuintal: parseBoundedNumber(m.modalPricePerQuintal, 1, VALIDATION_BOUNDS.maxPrice),
    distanceKm: parseBoundedNumber(m.distanceKm, 0, VALIDATION_BOUNDS.maxDistanceKm),
    estimatedNetRealization: parseBoundedNumber(
      m.estimatedNetRealization,
      VALIDATION_BOUNDS.minEstimatedNet,
      VALIDATION_BOUNDS.maxEstimatedNet,
    ),
  };
}

function validateMarketItem(
  item: unknown,
  errors: string[],
): AdviseRequestPayload['topMarkets'][number] | null {
  if (!item || typeof item !== 'object') {
    errors.push('Each market entry must be an object.');
    return null;
  }
  const m = item as Record<string, unknown>;
  const str = extractMarketStrings(m);
  const nums = extractMarketNumbers(m);

  const hasText = Object.values(str).every((v) => v.length > 0);
  if (
    !hasText ||
    nums.modalPricePerQuintal === null ||
    nums.distanceKm === null ||
    nums.estimatedNetRealization === null
  ) {
    errors.push('Market entry contains invalid or missing fields.');
    return null;
  }
  return {
    ...str,
    modalPricePerQuintal: nums.modalPricePerQuintal,
    distanceKm: nums.distanceKm,
    estimatedNetRealization: nums.estimatedNetRealization,
  };
}

function parseLanguage(raw: unknown, errors: string[]): Language {
  if (raw === 'en' || raw === 'hi' || raw === 'mr') return raw;
  errors.push('Language must be "en", "hi", or "mr".');
  return 'en';
}

function validateMarketList(
  rawMarkets: unknown,
  errors: string[],
): AdviseRequestPayload['topMarkets'] {
  if (!Array.isArray(rawMarkets) || rawMarkets.length === 0) {
    errors.push('At least one verified market quote is required.');
    return [];
  }
  if (rawMarkets.length > INPUT_LIMITS.maxMarketsInPrompt) {
    errors.push(`At most ${INPUT_LIMITS.maxMarketsInPrompt} markets may be submitted.`);
  }
  const out: AdviseRequestPayload['topMarkets'] = [];
  for (const item of rawMarkets.slice(0, INPUT_LIMITS.maxMarketsInPrompt)) {
    const parsed = validateMarketItem(item, errors);
    if (parsed) out.push(parsed);
  }
  return out;
}

/**
 * Validates and sanitizes the full request body for /api/advise.
 */
export function validateAdviseRequest(raw: unknown): ValidationResult<AdviseRequestPayload> {
  if (!raw || typeof raw !== 'object') {
    return { ok: false, errors: ['Request body must be a JSON object.'] };
  }
  const body = raw as Record<string, unknown>;
  const errors: string[] = [];

  const commodity = sanitizeText(body.commodity, INPUT_LIMITS.commodityMaxLength);
  if (!commodity) errors.push('Commodity name is required.');

  const language = parseLanguage(body.language, errors);
  const inputCheck = validateRealizationInput(body.input);
  if (!inputCheck.ok) errors.push(...inputCheck.errors);

  const farmerNotes = sanitizeText(body.farmerNotes ?? '', INPUT_LIMITS.farmerNotesMaxLength);
  const sanitizedMarkets = validateMarketList(body.topMarkets, errors);

  if (errors.length > 0 || !inputCheck.value) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    value: {
      commodity,
      language,
      input: inputCheck.value,
      farmerNotes,
      topMarkets: sanitizedMarkets,
    },
    errors: [],
  };
}
