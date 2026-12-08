import type { RealizationInput, RealizationResult, VerifiedMandiQuote } from './types';

function roundTo2(value: number): number {
  return Math.round(value * 100) / 100;
}

/**
 * Computes estimated net realization for a single verified mandi quote.
 * Spoilage reduces saleable quantity, while transport and handling apply to the full loaded quantity.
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
    input.quantityQuintals * (1 - input.spoilagePercent / 100),
  );

  const computeNetForPrice = (pricePerQuintal: number): number => {
    const gross = effectiveQuantityQuintals * pricePerQuintal;
    const fee = gross * (quote.mandiFeePercent / 100);
    const transport =
      input.quantityQuintals * quote.distanceKm * input.transportRatePerKmPerQuintal;
    const handling = input.quantityQuintals * input.handlingCostPerQuintal;
    return roundTo2(gross - fee - transport - handling);
  };

  const grossRevenue = roundTo2(effectiveQuantityQuintals * quote.modalPricePerQuintal);
  const mandiDeduction = roundTo2(grossRevenue * (quote.mandiFeePercent / 100));
  const transportCost = roundTo2(
    input.quantityQuintals * quote.distanceKm * input.transportRatePerKmPerQuintal,
  );
  const handlingCost = roundTo2(input.quantityQuintals * input.handlingCostPerQuintal);
  const totalCosts = roundTo2(mandiDeduction + transportCost + handlingCost);
  const estimatedNetRealization = roundTo2(grossRevenue - totalCosts);
  const minEstimatedNet = computeNetForPrice(quote.minPricePerQuintal);
  const maxEstimatedNet = computeNetForPrice(quote.maxPricePerQuintal);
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
    minEstimatedNet,
    maxEstimatedNet,
    netPerQuintal,
  };
}

/**
 * Calculates and sorts net realization across multiple verified mandi quotes
 * from highest estimated net realization to lowest.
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
