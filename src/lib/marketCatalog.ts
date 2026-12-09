/**
 * Builds ranked mandi card view models using bundled or live prices, hub distances, and staleness.
 */
import { UI_CONFIG, VALIDATION_BOUNDS } from '../config/constants.js';
import pricesJson from '../data/prices.json';
import type {
  NetRealizationBreakdown,
  NetRealizationParams,
  PriceRow,
  SupportedCrop,
} from '../types/index.js';
import { rankByNetRealization } from './netRealization.js';
import { getStalenessWarning } from './stale.js';
import { filterValidPriceRows } from './validate.js';

export type VillageHub = 'niphad' | 'pune' | 'satara';

export interface MandiCardViewModel extends NetRealizationBreakdown {
  id: string;
  distanceKm: number;
  perQuintalNet: number;
  stale: boolean;
  staleMessage: string | null;
}

export interface MandiCatalogResult {
  cards: MandiCardViewModel[];
  excludedMarkets: string[];
}

const DISTANCE_BY_HUB: Record<VillageHub, Record<string, number>> = {
  niphad: { Lasalgaon: 18, Nashik: 38, Pune: 210, Satara: 315, Solapur: 390, Kolhapur: 430 },
  pune: { Pune: 95, Satara: 120, Solapur: 185, Kolhapur: 235, Lasalgaon: 215, Nashik: 210 },
  satara: { Satara: 52, Kolhapur: 78, Pune: 165, Solapur: 225, Nashik: 370, Lasalgaon: 385 },
};

const VALIDATED_PRICES: readonly PriceRow[] = filterValidPriceRows(pricesJson as unknown[]);

/** Returns validated sample market price rows from prices.json. */
export function getValidatedPrices(): readonly PriceRow[] {
  return VALIDATED_PRICES;
}

/** Returns distinct grades available for a crop across the provided or bundled rows. */
export function getGradesForCrop(
  crop: SupportedCrop,
  sourceRows: readonly PriceRow[] = VALIDATED_PRICES,
): string[] {
  return Array.from(new Set(sourceRows.filter((r) => r.commodity === crop).map((r) => r.grade)));
}

/**
 * Builds ranked mandi card view models and lists markets lacking local distance metadata.
 */
export function buildMandiCards(options: {
  crop: SupportedCrop;
  grade: string;
  village: VillageHub;
  params: NetRealizationParams;
  sourceRows?: readonly PriceRow[];
  referenceDate?: string;
}): MandiCatalogResult {
  const {
    crop,
    grade,
    village,
    params,
    sourceRows = VALIDATED_PRICES,
    referenceDate = UI_CONFIG.defaultReferenceDate,
  } = options;
  const distances = DISTANCE_BY_HUB[village];

  const withDistance: PriceRow[] = [];
  const excludedSet = new Set<string>();

  for (const row of sourceRows) {
    if (row.commodity !== crop) continue;
    if (grade !== 'ALL' && row.grade !== grade) continue;
    if (distances[row.market] === undefined) {
      excludedSet.add(row.market);
    } else {
      withDistance.push(row);
    }
  }

  const cards = rankByNetRealization(withDistance, params).map((item) => {
    const distanceKm = distances[item.row.market] ?? 0;
    const staleness = getStalenessWarning(item.row.date, referenceDate);
    const perQuintalNet =
      params.quantity > 0
        ? Math.round((item.netRealization / params.quantity) * VALIDATION_BOUNDS.roundFactor) /
          VALIDATION_BOUNDS.roundFactor
        : 0;

    return {
      ...item,
      id: `${item.row.market}-${item.row.commodity}-${item.row.grade}`,
      distanceKm,
      perQuintalNet,
      stale: staleness.stale,
      staleMessage: staleness.message,
    };
  });

  return { cards, excludedMarkets: Array.from(excludedSet) };
}
