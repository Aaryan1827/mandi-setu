import { describe, expect, it } from 'vitest';
import { buildRankingExplanation } from './explainability.js';
import type { MandiCardViewModel } from './marketCatalog.js';

const cards: MandiCardViewModel[] = [
  {
    id: 'pune',
    row: {
      market: 'Pune',
      commodity: 'Onion',
      grade: 'Grade A',
      unit: 'Quintal (100 kg)',
      modalPrice: 2700,
      minPrice: 2400,
      maxPrice: 2900,
      date: '2026-12-08',
      source: 'Sample data - replace with Agmarknet',
    },
    trips: 1,
    grossRevenue: 27000,
    transportCost: 2500,
    handlingCost: 250,
    commissionCost: 540,
    netRealization: 23710,
    distanceKm: 210,
    perQuintalNet: 2371,
    stale: false,
    staleMessage: null,
  },
  {
    id: 'lasalgaon',
    row: {
      market: 'Lasalgaon',
      commodity: 'Onion',
      grade: 'Grade A',
      unit: 'Quintal (100 kg)',
      modalPrice: 2500,
      minPrice: 2200,
      maxPrice: 2700,
      date: '2026-12-08',
      source: 'Sample data - replace with Agmarknet',
    },
    trips: 1,
    grossRevenue: 25000,
    transportCost: 2500,
    handlingCost: 250,
    commissionCost: 500,
    netRealization: 21750,
    distanceKm: 18,
    perQuintalNet: 2175,
    stale: false,
    staleMessage: null,
  },
];

describe('buildRankingExplanation', () => {
  it('generates localized cost breakdown and nearest-mandi comparison in en/hi/mr', () => {
    const enExp = buildRankingExplanation(cards, 'en');
    expect(enExp?.headline).toContain('Pune');
    expect(enExp?.costLines).toHaveLength(4);
    expect(enExp?.comparisonLine).toContain('Lasalgaon');

    const hiExp = buildRankingExplanation(cards, 'hi');
    expect(hiExp?.headline).toContain('Pune');
    expect(hiExp?.comparisonLine).toContain('Lasalgaon');

    const mrExp = buildRankingExplanation(cards, 'mr');
    expect(mrExp?.headline).toContain('Pune');
    expect(mrExp?.comparisonLine).toContain('Lasalgaon');

    expect(buildRankingExplanation([], 'en')).toBeNull();
  });
});
