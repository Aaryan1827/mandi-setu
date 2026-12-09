import { describe, expect, it } from 'vitest';
import { SAMPLE_BUYERS } from '../data/community.js';
import { filterBuyersByCropAndQty } from './buyers.js';

describe('filterBuyersByCropAndQty', () => {
  it('filters buyers by crop and quantity bounds', () => {
    const cottonSmall = filterBuyersByCropAndQty(SAMPLE_BUYERS, 'Cotton', 2);
    expect(cottonSmall).toHaveLength(0);

    const cottonMedium = filterBuyersByCropAndQty(SAMPLE_BUYERS, 'Cotton', 20);
    expect(cottonMedium).toHaveLength(1);
    expect(cottonMedium[0]?.name).toContain('Panchganga');

    const onionMedium = filterBuyersByCropAndQty(SAMPLE_BUYERS, 'Onion', 20);
    expect(onionMedium).toHaveLength(2);
  });
});
