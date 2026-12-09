// @vitest-environment jsdom
import { renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetClientPriceCache, usePrices } from '../hooks/usePrices.js';

beforeEach(() => {
  resetClientPriceCache();
});

afterEach(() => {
  resetClientPriceCache();
  vi.restoreAllMocks();
});

describe('usePrices hook', () => {
  it('uses live /api/prices rows when available', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          rows: [
            {
              market: 'Lasalgaon',
              commodity: 'Onion',
              grade: 'Grade A',
              unit: '₹/quintal',
              modalPrice: 2700,
              minPrice: 2400,
              maxPrice: 2900,
              date: '2026-12-08',
              source: 'data.gov.in Agmarknet',
            },
          ],
          updatedDate: '2026-12-08',
        }),
      }),
    );

    const { result } = renderHook(() => usePrices('Onion'));
    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(result.current.mode).toBe('live');
    expect(result.current.updatedDate).toBe('2026-12-08');
    expect(result.current.rows).toHaveLength(1);
    expect(result.current.rows[0]?.source).toBe('data.gov.in Agmarknet');
  });

  it('silently falls back to offline prices.json on fetch failure or empty result', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('Network down')));

    const { result } = renderHook(() => usePrices('Onion'));
    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(result.current.mode).toBe('fallback');
    expect(result.current.rows.length).toBeGreaterThan(0);
    expect(result.current.rows[0]?.source).toBe('Sample data - replace with Agmarknet');

    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ rows: [], updatedDate: '' }),
      }),
    );

    const { result: emptyResult } = renderHook(() => usePrices('Tomato'));
    await waitFor(() => expect(emptyResult.current.loading).toBe(false));
    expect(emptyResult.current.mode).toBe('fallback');
    expect(emptyResult.current.rows.length).toBeGreaterThan(0);
  });
});
