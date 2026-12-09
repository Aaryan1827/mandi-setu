/**
 * Hook fetching live Maharashtra Agmarknet prices with 5-min client TTL cache
 * and silent fallback to bundled sample rows (`src/data/prices.json`).
 */
import { useEffect, useMemo, useState } from 'react';
import { API_CONFIG } from '../config/constants.js';
import pricesJson from '../data/prices.json';
import { filterValidPriceRows } from '../lib/validate.js';
import type { PriceRow, SupportedCrop } from '../types/index.js';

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

const clientPriceCache = new Map<SupportedCrop, ClientCacheEntry>();

/** Clears the client-side live price TTL cache (intended for unit tests). */
export function resetClientPriceCache(): void {
  clientPriceCache.clear();
}

const FALLBACK_ROWS: readonly PriceRow[] = filterValidPriceRows(pricesJson as unknown[]);

function getValidCachedEntry(commodity: SupportedCrop): ClientCacheEntry | undefined {
  const entry = clientPriceCache.get(commodity);
  return entry && entry.expiresAt > Date.now() ? entry : undefined;
}

async function fetchLiveCropPrices(
  commodity: SupportedCrop,
  signal: AbortSignal,
): Promise<{ rows: PriceRow[]; updatedDate: string } | null> {
  const res = await fetch(`/api/prices?commodity=${encodeURIComponent(commodity)}`, { signal });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const payload = (await res.json()) as { rows?: unknown[]; updatedDate?: string };
  const validated = filterValidPriceRows(Array.isArray(payload.rows) ? payload.rows : []);
  if (validated.length === 0) return null;
  const updatedDate = payload.updatedDate || validated[0]?.date || '';
  return { rows: validated, updatedDate };
}

function usePriceFetchEffect(options: {
  commodity: SupportedCrop;
  setLiveRows: (rows: readonly PriceRow[] | null) => void;
  setUpdatedDate: (d: string) => void;
  setLoading: (l: boolean) => void;
  setError: (e: string | null) => void;
}): void {
  const { commodity, setLiveRows, setUpdatedDate, setLoading, setError } = options;
  useEffect(() => {
    const cached = getValidCachedEntry(commodity);
    if (cached) {
      setLiveRows(cached.rows);
      setUpdatedDate(cached.updatedDate);
      setLoading(false);
      setError(null);
      return;
    }
    let active = true;
    const controller = new AbortController();
    fetchLiveCropPrices(commodity, controller.signal)
      .then((result) => {
        if (!active) return;
        if (!result) {
          setLiveRows(null);
          setUpdatedDate('');
          return;
        }
        clientPriceCache.set(commodity, {
          ...result,
          expiresAt: Date.now() + API_CONFIG.pricesClientCacheTtlMs,
        });
        setLiveRows(result.rows);
        setUpdatedDate(result.updatedDate);
      })
      .catch((err: unknown) => {
        if (!active || (err instanceof DOMException && err.name === 'AbortError')) return;
        setLiveRows(null);
        setUpdatedDate('');
        setError(err instanceof Error ? err.message : 'Unavailable');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
      controller.abort();
    };
  }, [commodity, setLiveRows, setUpdatedDate, setLoading, setError]);
}

/** Fetches live crop prices from `/api/prices` with silent fallback to `prices.json`. */
export function usePrices(commodity: SupportedCrop): UsePricesResult {
  const initialCache = getValidCachedEntry(commodity);
  const [liveRows, setLiveRows] = useState<readonly PriceRow[] | null>(
    initialCache ? initialCache.rows : null,
  );
  const [updatedDate, setUpdatedDate] = useState<string>(
    initialCache ? initialCache.updatedDate : '',
  );
  const [loading, setLoading] = useState<boolean>(!initialCache);
  const [error, setError] = useState<string | null>(null);

  usePriceFetchEffect({ commodity, setLiveRows, setUpdatedDate, setLoading, setError });

  return useMemo(() => {
    if (liveRows && liveRows.length > 0) {
      return { rows: liveRows, mode: 'live' as const, updatedDate, loading, error: null };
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
