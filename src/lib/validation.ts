import type { AdviseRequestPayload, Language, RealizationInput } from './types.js';

export const INPUT_LIMITS = {
  quantityQuintals: { min: 0.1, max: 5000 },
  transportRatePerKmPerQuintal: { min: 0, max: 500 },
  handlingCostPerQuintal: { min: 0, max: 2000 },
  spoilagePercent: { min: 0, max: 50 },
  commodityMaxLength: 60,
  farmerNotesMaxLength: 300,
  maxMarketsInPrompt: 6,
} as const;

/**
 * Validation result wrapper.
 */
export interface ValidationResult<T> {
  ok: boolean;
  value?: T;
  errors: string[];
}

/**
 * Strips control characters, angle brackets, and excess whitespace from user text.
 *
 * @param raw - Untrusted input string.
 * @param maxLength - Maximum allowed character length after trimming.
 * @returns Sanitized plain text string.
 */
export function sanitizeText(raw: unknown, maxLength: number): string {
  if (typeof raw !== 'string') {
    return '';
  }
  // Remove ASCII control chars and HTML angle brackets to prevent injection
  let withoutControl = '';
  for (let i = 0; i < raw.length; i += 1) {
    const code = raw.charCodeAt(i);
    if ((code >= 0 && code <= 31) || code === 127) {
      withoutControl += ' ';
    } else {
      withoutControl += raw[i] ?? '';
    }
  }
  const cleaned = withoutControl.replace(/[<>]/g, ' ').replace(/\s+/g, ' ').trim();
  return cleaned.slice(0, maxLength);
}

/**
 * Validates that a number is finite and within [min, max].
 *
 * @param value - Unknown input value.
 * @param min - Inclusive lower bound.
 * @param max - Inclusive upper bound.
 * @returns Parsed finite number or null if invalid.
 */
export function parseBoundedNumber(value: unknown, min: number, max: number): number | null {
  const num = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(num) || num < min || num > max) {
    return null;
  }
  return num;
}

/**
 * Validates farmer realization parameters on both client and server.
 *
 * @param raw - Untrusted realization input object.
 * @returns ValidationResult containing sanitized RealizationInput or error keys.
 */
export function validateRealizationInput(raw: unknown): ValidationResult<RealizationInput> {
  const errors: string[] = [];
  if (!raw || typeof raw !== 'object') {
    return { ok: false, errors: ['Invalid input payload'] };
  }

  const record = raw as Record<string, unknown>;
  const quantityQuintals = parseBoundedNumber(
    record.quantityQuintals,
    INPUT_LIMITS.quantityQuintals.min,
    INPUT_LIMITS.quantityQuintals.max,
  );
  if (quantityQuintals === null) {
    errors.push(
      `Quantity must be between ${INPUT_LIMITS.quantityQuintals.min} and ${INPUT_LIMITS.quantityQuintals.max} quintals.`,
    );
  }

  const transportRatePerKmPerQuintal = parseBoundedNumber(
    record.transportRatePerKmPerQuintal,
    INPUT_LIMITS.transportRatePerKmPerQuintal.min,
    INPUT_LIMITS.transportRatePerKmPerQuintal.max,
  );
  if (transportRatePerKmPerQuintal === null) {
    errors.push(
      `Transport rate must be between ${INPUT_LIMITS.transportRatePerKmPerQuintal.min} and ${INPUT_LIMITS.transportRatePerKmPerQuintal.max} INR/km/qtl.`,
    );
  }

  const handlingCostPerQuintal = parseBoundedNumber(
    record.handlingCostPerQuintal,
    INPUT_LIMITS.handlingCostPerQuintal.min,
    INPUT_LIMITS.handlingCostPerQuintal.max,
  );
  if (handlingCostPerQuintal === null) {
    errors.push(
      `Handling cost must be between ${INPUT_LIMITS.handlingCostPerQuintal.min} and ${INPUT_LIMITS.handlingCostPerQuintal.max} INR/qtl.`,
    );
  }

  const spoilagePercent = parseBoundedNumber(
    record.spoilagePercent,
    INPUT_LIMITS.spoilagePercent.min,
    INPUT_LIMITS.spoilagePercent.max,
  );
  if (spoilagePercent === null) {
    errors.push(
      `Spoilage percentage must be between ${INPUT_LIMITS.spoilagePercent.min} and ${INPUT_LIMITS.spoilagePercent.max}%.`,
    );
  }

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

/**
 * Validates and sanitizes the full request body for /api/advise.
 *
 * @param raw - Untrusted JSON body from client.
 * @returns ValidationResult with sanitized AdviseRequestPayload.
 */
export function validateAdviseRequest(raw: unknown): ValidationResult<AdviseRequestPayload> {
  if (!raw || typeof raw !== 'object') {
    return { ok: false, errors: ['Request body must be a JSON object.'] };
  }

  const body = raw as Record<string, unknown>;
  const errors: string[] = [];

  const commodity = sanitizeText(body.commodity, INPUT_LIMITS.commodityMaxLength);
  if (!commodity) {
    errors.push('Commodity name is required.');
  }

  const language: Language = body.language === 'hi' ? 'hi' : body.language === 'mr' ? 'mr' : 'en';
  if (body.language !== 'en' && body.language !== 'hi' && body.language !== 'mr') {
    errors.push('Language must be "en", "hi", or "mr".');
  }

  const inputCheck = validateRealizationInput(body.input);
  if (!inputCheck.ok || !inputCheck.value) {
    errors.push(...inputCheck.errors);
  }

  const farmerNotes = sanitizeText(body.farmerNotes ?? '', INPUT_LIMITS.farmerNotesMaxLength);

  if (!Array.isArray(body.topMarkets) || body.topMarkets.length === 0) {
    errors.push('At least one verified market quote is required.');
  } else if (body.topMarkets.length > INPUT_LIMITS.maxMarketsInPrompt) {
    errors.push(`At most ${INPUT_LIMITS.maxMarketsInPrompt} markets may be submitted.`);
  }

  const sanitizedMarkets: AdviseRequestPayload['topMarkets'] = [];
  if (Array.isArray(body.topMarkets)) {
    for (const item of body.topMarkets.slice(0, INPUT_LIMITS.maxMarketsInPrompt)) {
      if (!item || typeof item !== 'object') {
        errors.push('Each market entry must be an object.');
        continue;
      }
      const m = item as Record<string, unknown>;
      const market = sanitizeText(m.market, 80);
      const state = sanitizeText(m.state, 40);
      const grade = sanitizeText(m.grade, 40);
      const unit = sanitizeText(m.unit, 40);
      const date = sanitizeText(m.date, 20);
      const source = sanitizeText(m.source, 80);
      const modalPricePerQuintal = parseBoundedNumber(m.modalPricePerQuintal, 1, 1000000);
      const distanceKm = parseBoundedNumber(m.distanceKm, 0, 5000);
      const estimatedNetRealization = parseBoundedNumber(
        m.estimatedNetRealization,
        -100000000,
        1000000000,
      );

      if (
        !market ||
        !state ||
        !grade ||
        !unit ||
        !date ||
        !source ||
        modalPricePerQuintal === null ||
        distanceKm === null ||
        estimatedNetRealization === null
      ) {
        errors.push('Market entry contains invalid or missing fields.');
        continue;
      }

      sanitizedMarkets.push({
        market,
        state,
        grade,
        unit,
        modalPricePerQuintal,
        distanceKm,
        estimatedNetRealization,
        date,
        source,
      });
    }
  }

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
