import { useEffect, useMemo, useState } from 'react';
import pricesJson from '../data/prices.json';
import { validatePriceRow, type PriceRow } from './validate';
import type { SupportedCrop } from './voice';

export type PriceSourceMode = 'live' | 'fallback';

export interface UsePricesResult {
  rows: readonly PriceRow[];
  mode: PriceSourceMode;
  updatedDate: string;
  loading: boolean;
  error: string | null;
}

const FALLBACK_ROWS: readonly PriceRow[] = (pricesJson as unknown[])
  .map((row) => validatePriceRow(row))
  .filter(
    (res): res is { ok: true; value: PriceRow; errors: string[] } => res.ok && Boolean(res.value),
  )
  .map((res) => res.value);

/**
 * Fetches live Maharashtra Agmarknet prices from /api/prices and silently falls back
 * to bundled sample data (src/data/prices.json) on any error or empty result.
 *
 * @param commodity - Selected crop allowlist value.
 * @returns Memoized price rows, source mode ('live' | 'fallback'), date, and status flags.
 */
export function usePrices(commodity: SupportedCrop): UsePricesResult {
  const [liveRows, setLiveRows] = useState<readonly PriceRow[] | null>(null);
  const [updatedDate, setUpdatedDate] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    async function load() {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`/api/prices?commodity=${encodeURIComponent(commodity)}`, {
          signal: controller.signal,
        });
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }
        const payload = (await res.json()) as {
          rows?: unknown[];
          updatedDate?: string;
        };
        const rawList = Array.isArray(payload.rows) ? payload.rows : [];
        const validated = rawList
          .map((item) => validatePriceRow(item))
          .filter(
            (v): v is { ok: true; value: PriceRow; errors: string[] } => v.ok && Boolean(v.value),
          )
          .map((v) => v.value);

        if (!active) return;
        if (validated.length === 0) {
          setLiveRows(null);
          setUpdatedDate('');
        } else {
          setLiveRows(validated);
          setUpdatedDate(payload.updatedDate || validated[0]?.date || '');
        }
      } catch (err) {
        if (!active) return;
        if (err instanceof DOMException && err.name === 'AbortError') return;
        // Silent fallback to offline sample dataset
        setLiveRows(null);
        setUpdatedDate('');
        setError(err instanceof Error ? err.message : 'Unavailable');
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    load();
    return () => {
      active = false;
      controller.abort();
    };
  }, [commodity]);

  return useMemo(() => {
    if (liveRows && liveRows.length > 0) {
      return {
        rows: liveRows,
        mode: 'live' as const,
        updatedDate,
        loading,
        error: null,
      };
    }

    const fallbackFiltered = FALLBACK_ROWS.filter((r) => r.commodity === commodity);
    const fallbackDate = fallbackFiltered.reduce(
      (latest, r) => (r.date > latest ? r.date : latest),
      fallbackFiltered[0]?.date ?? '',
    );

    return {
      rows: fallbackFiltered,
      mode: 'fallback' as const,
      updatedDate: fallbackDate,
      loading,
      error,
    };
  }, [liveRows, updatedDate, loading, error, commodity]);
}
