/**
 * Centralized application, validation, API, and UI constants (eliminates magic numbers).
 * Pure TypeScript module safe for both client (`src/`) and serverless (`api/`).
 */

export const HTTP_STATUS = {
  OK: 200,
  BAD_REQUEST: 400,
  METHOD_NOT_ALLOWED: 405,
  PAYLOAD_TOO_LARGE: 413,
  UNSUPPORTED_MEDIA_TYPE: 415,
  TOO_MANY_REQUESTS: 429,
  INTERNAL_ERROR: 500,
  BAD_GATEWAY: 502,
  SERVICE_UNAVAILABLE: 503,
} as const;

export const INPUT_LIMITS = {
  quantityQuintals: { min: 0.1, max: 5000 },
  transportRatePerKmPerQuintal: { min: 0, max: 500 },
  handlingCostPerQuintal: { min: 0, max: 2000 },
  spoilagePercent: { min: 0, max: 50 },
  commodityMaxLength: 60,
  farmerNotesMaxLength: 300,
  maxMarketsInPrompt: 6,
} as const;

export const WEIGHT_BOUNDS = {
  min: 1,
  max: 1000,
  kgPerQuintal: 100,
} as const;

export const DEFAULT_LOGISTICS = {
  quantity: 10,
  transportCostPerTrip: 2500,
  handlingPerUnit: 25,
  commissionPercent: 2,
  truckCapacity: 50,
  spoilageFallbackPct: 2,
  transportScaleDivisor: 100,
} as const;

export const POOL_CONFIG = {
  filledQtl: 6.5,
  capacityQtl: 10,
  percentMultiplier: 100,
} as const;

export const VALIDATION_BOUNDS = {
  maxMarketLen: 80,
  maxStateLen: 40,
  maxGradeLen: 40,
  maxUnitLen: 40,
  maxDateLen: 20,
  maxSourceLen: 100,
  maxModelNameLen: 64,
  maxSummaryLen: 600,
  maxChecklistLen: 200,
  maxChecklistItems: 5,
  maxPrice: 1_000_000,
  minPrice: 0.01,
  maxDistanceKm: 5000,
  minEstimatedNet: -100_000_000,
  maxEstimatedNet: 1_000_000_000,
  maxQuantityParam: 1_000_000,
  minTruckCapacity: 0.1,
  maxTruckCapacity: 10_000,
  maxHandlingUnit: 100_000,
  maxCommissionPct: 50,
  minYear: 2000,
  maxYear: 2100,
  maxMonth: 12,
  maxDay: 31,
  roundFactor: 100,
  percentDivisor: 100,
} as const;

export const API_CONFIG = {
  defaultGeminiModels: ['gemini-2.5-flash', 'gemini-2.5-flash-lite'] as const,
  geminiTimeoutMs: 8000,
  geminiRetryDelayMs: 700,
  geminiTemperature: 0.3,
  geminiMaxTokens: 600,
  maxBodyBytes: 32_768,
  pricesTimeoutMs: 4000,
  pricesServerCacheTtlMs: 30 * 60 * 1000,
  pricesClientCacheTtlMs: 5 * 60 * 1000,
  rateLimitWindowMs: 60_000,
  rateLimitMaxRequests: 10,
  maxTrackedIps: 1000,
  maxIpLen: 64,
  msPerSecond: 1000,
  msPerDay: 86_400_000,
  staleThresholdDays: 3,
  upstreamLimit: '100',
  factsPreviewCount: 3,
} as const;

export const UI_CONFIG = {
  inputDebounceMs: 150,
  voiceToastMs: 5000,
  voiceMaxChars: 120,
  ttsMaxChars: 400,
  ttsRate: 0.95,
  scrollThresholdPx: 6,
  devanagariZeroCode: 0x0966,
  digitsCount: 9,
  asciiControlMax: 31,
  asciiDelCode: 127,
  defaultReferenceDate: '2026-12-08',
  defaultDistanceFallbackKm: 150,
  maxSellingRequests: 10,
  maxActivityEntries: 20,
  isoDateLength: 10,
  radixBase36: 36,
} as const;
