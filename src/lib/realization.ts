/**
 * Legacy net-realization calculation helpers with spoilage adjustment.
 */
import { VALIDATION_BOUNDS } from '../config/constants.js';
import type { RealizationInput, RealizationResult, VerifiedMandiQuote } from '../types/index.js';

function roundTo2(value: number): number {
  return Math.round(value * VALIDATION_BOUNDS.roundFactor) / VALIDATION_BOUNDS.roundFactor;
}

function computeNetForPrice(
  effectiveQty: number,
  pricePerQuintal: number,
  quote: VerifiedMandiQuote,
  input: RealizationInput,
): number {
  const gross = effectiveQty * pricePerQuintal;
  const fee = gross * (quote.mandiFeePercent / VALIDATION_BOUNDS.percentDivisor);
  const transport = input.quantityQuintals * quote.distanceKm * input.transportRatePerKmPerQuintal;
  const handling = input.quantityQuintals * input.handlingCostPerQuintal;
  return roundTo2(gross - fee - transport - handling);
}

/**
 * Computes estimated net realization for a single verified mandi quote.
 *
 * @param quote - Verified mandi price quote with fee and distance metadata.
 * @param input - Farmer-supplied quantity and logistics assumptions.
 * @returns Detailed breakdown of gross revenue, deductions, and estimated net realization.
 */
export function calculateNetRealization(
  quote: VerifiedMandiQuote,
  input: RealizationInput,
): RealizationResult {
  const effectiveQuantityQuintals = roundTo2(
    input.quantityQuintals * (1 - input.spoilagePercent / VALIDATION_BOUNDS.percentDivisor),
  );
  const grossRevenue = roundTo2(effectiveQuantityQuintals * quote.modalPricePerQuintal);
  const mandiDeduction = roundTo2(
    grossRevenue * (quote.mandiFeePercent / VALIDATION_BOUNDS.percentDivisor),
  );
  const transportCost = roundTo2(
    input.quantityQuintals * quote.distanceKm * input.transportRatePerKmPerQuintal,
  );
  const handlingCost = roundTo2(input.quantityQuintals * input.handlingCostPerQuintal);
  const totalCosts = roundTo2(mandiDeduction + transportCost + handlingCost);
  const estimatedNetRealization = roundTo2(grossRevenue - totalCosts);
  const netPerQuintal =
    input.quantityQuintals > 0 ? roundTo2(estimatedNetRealization / input.quantityQuintals) : 0;

  return {
    quote,
    effectiveQuantityQuintals,
    grossRevenue,
    mandiDeduction,
    transportCost,
    handlingCost,
    totalCosts,
    estimatedNetRealization,
    minEstimatedNet: computeNetForPrice(
      effectiveQuantityQuintals,
      quote.minPricePerQuintal,
      quote,
      input,
    ),
    maxEstimatedNet: computeNetForPrice(
      effectiveQuantityQuintals,
      quote.maxPricePerQuintal,
      quote,
      input,
    ),
    netPerQuintal,
  };
}

/**
 * Calculates and sorts net realization across multiple verified mandi quotes.
 *
 * @param quotes - Array of verified mandi quotes.
 * @param input - Farmer-supplied quantity and logistics assumptions.
 * @returns Sorted array of RealizationResult.
 */
export function rankMandiRealizations(
  quotes: readonly VerifiedMandiQuote[],
  input: RealizationInput,
): RealizationResult[] {
  return quotes
    .map((quote) => calculateNetRealization(quote, input))
    .sort((a, b) => b.estimatedNetRealization - a.estimatedNetRealization);
}
