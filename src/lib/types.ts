/**
 * Supported UI and advisory languages.
 */
export type Language = 'en' | 'hi' | 'mr';

/**
 * Verified mandi price record with full provenance metadata.
 */
export interface VerifiedMandiQuote {
  id: string;
  market: string;
  district: string;
  state: string;
  commodity: string;
  grade: string;
  unit: string;
  modalPricePerQuintal: number;
  minPricePerQuintal: number;
  maxPricePerQuintal: number;
  distanceKm: number;
  mandiFeePercent: number;
  date: string;
  source: string;
}

/**
 * Farmer-entered parameters for net-realization estimation.
 */
export interface RealizationInput {
  quantityQuintals: number;
  transportRatePerKmPerQuintal: number;
  handlingCostPerQuintal: number;
  spoilagePercent: number;
}

/**
 * Computed net-realization breakdown for a single verified mandi quote.
 * All monetary figures are estimates in INR, never guaranteed.
 */
export interface RealizationResult {
  quote: VerifiedMandiQuote;
  effectiveQuantityQuintals: number;
  grossRevenue: number;
  mandiDeduction: number;
  transportCost: number;
  handlingCost: number;
  totalCosts: number;
  estimatedNetRealization: number;
  minEstimatedNet: number;
  maxEstimatedNet: number;
  netPerQuintal: number;
}

/**
 * Request payload accepted by POST /api/advise.
 */
export interface AdviseRequestPayload {
  commodity: string;
  language: Language;
  input: RealizationInput;
  farmerNotes: string;
  topMarkets: Array<{
    market: string;
    state: string;
    grade: string;
    unit: string;
    modalPricePerQuintal: number;
    distanceKm: number;
    estimatedNetRealization: number;
    date: string;
    source: string;
  }>;
}

/**
 * Structured AI or deterministic fallback advisory response returned by /api/advise.
 */
export interface AdviseResponsePayload {
  source: 'gemini' | 'fallback';
  model: string;
  verifiedFacts: string[];
  suggestion: string;
  summary: string;
  keyRisks: string[];
  actionChecklist: string[];
  disclaimer: string;
  cached?: boolean;
}
