import pricesJson from '../data/prices.json';
import { rankByNetRealization, type NetRealizationBreakdown } from './netRealization';
import { getStalenessWarning } from './stale';
import { validatePriceRow, type NetRealizationParams, type PriceRow } from './validate';
import type { SupportedCrop } from './voice';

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
  niphad: {
    Lasalgaon: 18,
    Nashik: 38,
    Pune: 210,
    Satara: 315,
    Solapur: 390,
    Kolhapur: 430,
  },
  pune: {
    Pune: 95,
    Satara: 120,
    Solapur: 185,
    Kolhapur: 235,
    Lasalgaon: 215,
    Nashik: 210,
  },
  satara: {
    Satara: 52,
    Kolhapur: 78,
    Pune: 165,
    Solapur: 225,
    Nashik: 370,
    Lasalgaon: 385,
  },
};

const VALIDATED_PRICES: readonly PriceRow[] = (pricesJson as unknown[])
  .map((row) => validatePriceRow(row))
  .filter(
    (res): res is { ok: true; value: PriceRow; errors: string[] } => res.ok && Boolean(res.value),
  )
  .map((res) => res.value);

/**
 * Returns validated sample market price rows from prices.json.
 */
export function getValidatedPrices(): readonly PriceRow[] {
  return VALIDATED_PRICES;
}

/**
 * Returns distinct grades available for a crop across the provided or bundled rows.
 */
export function getGradesForCrop(
  crop: SupportedCrop,
  sourceRows: readonly PriceRow[] = VALIDATED_PRICES,
): string[] {
  return Array.from(new Set(sourceRows.filter((r) => r.commodity === crop).map((r) => r.grade)));
}

/**
 * Builds ranked mandi card view models using netRealization.ts and stale.ts.
 * Mandis missing from the local distance map are excluded from net ranking and listed separately.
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
    referenceDate = '2026-12-08',
  } = options;
  const distances = DISTANCE_BY_HUB[village];

  const filtered = sourceRows.filter(
    (r) => r.commodity === crop && (grade === 'ALL' || r.grade === grade),
  );

  const withDistance: PriceRow[] = [];
  const excludedSet = new Set<string>();

  for (const row of filtered) {
    if (distances[row.market] === undefined) {
      excludedSet.add(row.market);
    } else {
      withDistance.push(row);
    }
  }

  const ranked = rankByNetRealization(withDistance, params);

  const cards = ranked.map((item) => {
    const distanceKm = distances[item.row.market] ?? 0;
    const staleness = getStalenessWarning(item.row.date, referenceDate);
    const perQuintalNet =
      params.quantity > 0 ? Math.round((item.netRealization / params.quantity) * 100) / 100 : 0;

    return {
      ...item,
      id: `${item.row.market}-${item.row.commodity}-${item.row.grade}`,
      distanceKm,
      perQuintalNet,
      stale: staleness.stale,
      staleMessage: staleness.message,
    };
  });

  return {
    cards,
    excludedMarkets: Array.from(excludedSet),
  };
}
