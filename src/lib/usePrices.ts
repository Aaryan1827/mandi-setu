import { useEffect, useMemo, useState } from 'react';
import pricesJson from '../data/prices.json';
import { validatePriceRow, type PriceRow } from './validate.js';
import type { SupportedCrop } from './voice.js';

export type PriceSourceMode = 'live' | 'fallback';

export interface UsePricesResult {
  rows: readonly PriceRow[];
  mode: PriceSourceMode;
  updatedDate: string;
  loading: boolean;
  error: string | null;
}

interface ClientCacheEntry {
  rows: readonly PriceRow[];
  updatedDate: string;
  expiresAt: number;
}

const CLIENT_CACHE_TTL_MS = 5 * 60 * 1000;
const clientPriceCache = new Map<SupportedCrop, ClientCacheEntry>();

/**
 * Clears the client-side live price TTL cache (intended for unit tests).
 */
export function resetClientPriceCache(): void {
  clientPriceCache.clear();
}

const FALLBACK_ROWS: readonly PriceRow[] = (pricesJson as unknown[])
  .map((row) => validatePriceRow(row))
  .filter(
    (res): res is { ok: true; value: PriceRow; errors: string[] } => res.ok && Boolean(res.value),
  )
  .map((res) => res.value);

/**
 * Fetches live Maharashtra Agmarknet prices from /api/prices (with 5-min client TTL cache)
 * and silently falls back to bundled sample data (src/data/prices.json) on any error or empty result.
 *
 * @param commodity - Selected crop allowlist value.
 * @returns Memoized price rows, source mode ('live' | 'fallback'), date, and status flags.
 */
export function usePrices(commodity: SupportedCrop): UsePricesResult {
  const cachedEntry = clientPriceCache.get(commodity);
  const validCache = cachedEntry && cachedEntry.expiresAt > Date.now() ? cachedEntry : undefined;

  const [liveRows, setLiveRows] = useState<readonly PriceRow[] | null>(
    validCache ? validCache.rows : null,
  );
  const [updatedDate, setUpdatedDate] = useState<string>(validCache ? validCache.updatedDate : '');
  const [loading, setLoading] = useState<boolean>(!validCache);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const entry = clientPriceCache.get(commodity);
    if (entry && entry.expiresAt > Date.now()) {
      setLiveRows(entry.rows);
      setUpdatedDate(entry.updatedDate);
      setLoading(false);
      setError(null);
      return;
    }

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
          const resolvedDate = payload.updatedDate || validated[0]?.date || '';
          clientPriceCache.set(commodity, {
            rows: validated,
            updatedDate: resolvedDate,
            expiresAt: Date.now() + CLIENT_CACHE_TTL_MS,
          });
          setLiveRows(validated);
          setUpdatedDate(resolvedDate);
        }
      } catch (err) {
        if (!active) return;
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setLiveRows(null);
        setUpdatedDate('');
        setError(err instanceof Error ? err.message : 'Unavailable');
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void load();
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
