/**
 * Shared domain, API, and UI types used across both client (`src/`) and serverless (`api/`).
 * Keep pure TypeScript only (zero DOM or browser dependencies).
 */

/** Supported UI and advisory languages. */
export type Language = 'en' | 'hi' | 'mr';

/** Supported agricultural commodities in MandiSetu. */
export type SupportedCrop = 'Onion' | 'Tomato' | 'Soybean' | 'Maize' | 'Cotton';

/** Metadata and localized labels for a supported commodity. */
export interface CommodityConfig {
  id: SupportedCrop;
  agmarknetName: string;
  labels: Record<Language, string>;
  bilingualLabel: string;
  imagePath: string | null;
  emoji: string;
  voiceTerms: readonly string[];
}

/** Market price row normalized from live Agmarknet or offline sample JSON. */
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

/** Parameters for net-realization calculation (`netRealization.ts`). */
export interface NetRealizationParams {
  quantity: number;
  truckCapacity: number;
  transportCostPerTrip: number;
  handlingPerUnit: number;
  commissionPercent: number;
}

/** Breakdown of gross revenue, deductions, trips, and estimated net realization. */
export interface NetRealizationBreakdown {
  row: PriceRow;
  trips: number;
  grossRevenue: number;
  transportCost: number;
  handlingCost: number;
  commissionCost: number;
  netRealization: number;
}

/** Legacy verified mandi quote record used by `realization.ts`. */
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

/** Farmer-entered parameters for legacy `realization.ts`. */
export interface RealizationInput {
  quantityQuintals: number;
  transportRatePerKmPerQuintal: number;
  handlingCostPerQuintal: number;
  spoilagePercent: number;
}

/** Computed net-realization breakdown for a legacy verified mandi quote. */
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

/** Request payload accepted by POST /api/advise. */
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

/** Structured AI or deterministic fallback advisory response returned by /api/advise. */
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

/** Generic validation outcome wrapper. */
export interface ValidationResult<T> {
  ok: boolean;
  value?: T;
  errors: string[];
}

/** FPO truck pool calculation input. */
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

/** FPO truck pool calculation result. */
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

/** Selling workflow timeline stages. */
export type SellingRequestStatus =
  'requested' | 'buyer_matched' | 'confirmed' | 'dispatched' | 'paid';

/** Timestamped entry in the selling workflow activity log. */
export interface SellingActivityItem {
  id: string;
  timestamp: string;
  message: string;
  actor: 'farmer' | 'fpo' | 'buyer';
}

/** Demo selling request stored in sessionStorage. */
export interface SellingRequest {
  id: string;
  crop: SupportedCrop;
  quantity: number;
  targetMandi: string;
  channel: 'solo' | 'pool';
  buyerName?: string;
  estimatedNet: number;
  status: SellingRequestStatus;
  createdAt: string;
  provenance: {
    commodity: string;
    grade: string;
    unit: string;
    date: string;
    source: string;
  };
  activityLog: SellingActivityItem[];
}

/** Verified (demo) buyer entry for Buyer Discovery. */
export interface VerifiedBuyerItem {
  id: string;
  name: string;
  location: string;
  crops: readonly SupportedCrop[];
  minQuintals: number;
  maxQuintals: number;
  indicativePrice: string;
  paymentTerms: string;
  verificationCriteria: string;
}

/** Minimal Vercel-compatible request interface. */
export interface ApiRequest {
  method?: string;
  body?: unknown;
  query?: Record<string, string | string[] | undefined>;
  headers: Record<string, string | string[] | undefined>;
  socket?: { remoteAddress?: string };
}

/** Minimal Vercel-compatible response interface. */
export interface ApiResponse {
  status(code: number): ApiResponse;
  setHeader(name: string, value: string): void;
  json(payload: unknown): void;
}
