import { validatePriceRow, type PriceRow } from '../src/lib/validate.js';
import { sanitizeText } from '../src/lib/validation.js';
import { checkRateLimit, getClientIp, type ApiRequest, type ApiResponse } from './_rateLimit.js';

declare const process: { env: Record<string, string | undefined> };

export const ALLOWED_COMMODITIES = ['Onion', 'Tomato', 'Soybean'] as const;
export type AllowedCommodity = (typeof ALLOWED_COMMODITIES)[number];

const CACHE_TTL_MS = 30 * 60 * 1000;
const UPSTREAM_TIMEOUT_MS = 4000;
const RESOURCE_ID_RE = /^[a-zA-Z0-9-]+$/;

interface CacheEntry {
  rows: PriceRow[];
  updatedDate: string;
  expiresAt: number;
}

const pricesCache = new Map<string, CacheEntry>();

/**
 * Clears the in-memory prices TTL cache (intended for unit tests).
 */
export function resetPricesCache(): void {
  pricesCache.clear();
}

/**
 * Converts dd/mm/yyyy (Agmarknet format) or YYYY-MM-DD into a validated ISO YYYY-MM-DD string.
 * Returns null if the date is invalid.
 */
export function toIsoDate(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();

  let year: number;
  let month: number;
  let day: number;

  const dmy = trimmed.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (dmy && dmy[1] && dmy[2] && dmy[3]) {
    day = Number(dmy[1]);
    month = Number(dmy[2]);
    year = Number(dmy[3]);
  } else {
    const iso = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!iso || !iso[1] || !iso[2] || !iso[3]) {
      return null;
    }
    year = Number(iso[1]);
    month = Number(iso[2]);
    day = Number(iso[3]);
  }

  if (month < 1 || month > 12 || day < 1 || day > 31 || year < 2000 || year > 2100) {
    return null;
  }

  const dt = new Date(Date.UTC(year, month - 1, day));
  if (dt.getUTCFullYear() !== year || dt.getUTCMonth() !== month - 1 || dt.getUTCDate() !== day) {
    return null;
  }

  const mm = String(month).padStart(2, '0');
  const dd = String(day).padStart(2, '0');
  return `${year}-${mm}-${dd}`;
}

function matchAllowlistedCommodity(raw: unknown): AllowedCommodity | null {
  if (typeof raw !== 'string') return null;
  const normalized = raw.trim().toLowerCase();
  for (const item of ALLOWED_COMMODITIES) {
    if (item.toLowerCase() === normalized) {
      return item;
    }
  }
  return null;
}

/**
 * Normalizes and validates raw data.gov.in Agmarknet records into PriceRow items,
 * dropping any malformed or out-of-range rows.
 */
export function normalizeAgmarknetRecords(records: unknown[]): PriceRow[] {
  const validRows: PriceRow[] = [];

  for (const item of records) {
    if (!item || typeof item !== 'object') continue;
    const r = item as Record<string, unknown>;

    const commodity = matchAllowlistedCommodity(r.commodity);
    const isoDate = toIsoDate(r.arrival_date ?? r.date);
    if (!commodity || !isoDate) continue;

    const market = sanitizeText(r.market, 80);
    const grade = sanitizeText(r.grade ?? r.variety ?? 'FAQ', 40) || 'FAQ';

    const candidate = {
      market,
      commodity,
      grade,
      unit: '₹/quintal',
      modalPrice: Number(r.modal_price ?? r.modalPrice),
      minPrice: Number(r.min_price ?? r.minPrice),
      maxPrice: Number(r.max_price ?? r.maxPrice),
      date: isoDate,
      source: 'data.gov.in Agmarknet',
    };

    const checked = validatePriceRow(candidate);
    if (checked.ok && checked.value) {
      validRows.push(checked.value);
    }
  }

  return validRows;
}

function buildUpstreamUrl(
  resourceId: string,
  apiKey: string,
  commodity: AllowedCommodity | null,
): string {
  const params = new URLSearchParams({
    'api-key': apiKey,
    format: 'json',
    limit: '100',
    'filters[state]': 'Maharashtra',
  });
  if (commodity) {
    params.set('filters[commodity]', commodity);
  }
  return `https://api.data.gov.in/resource/${encodeURIComponent(resourceId)}?${params.toString()}`;
}

/**
 * Injectable dependencies for unit testing /api/prices.
 */
export interface PricesHandlerDeps {
  fetchFn?: typeof fetch;
  nowFn?: () => number;
  getApiKey?: () => string | undefined;
  getResourceId?: () => string | undefined;
}

/**
 * Creates the /api/prices Vercel handler with allowlist validation, 4s timeout,
 * 30-min in-memory TTL cache, and per-IP rate limiting.
 */
export function createPricesHandler(deps: PricesHandlerDeps = {}) {
  const fetchFn = deps.fetchFn ?? fetch;
  const nowFn = deps.nowFn ?? (() => Date.now());
  const getApiKey = deps.getApiKey ?? (() => process.env.DATA_GOV_API_KEY);
  const getResourceId = deps.getResourceId ?? (() => process.env.AGMARKNET_RESOURCE_ID);

  return async function handler(req: ApiRequest, res: ApiResponse): Promise<void> {
    res.setHeader('X-Content-Type-Options', 'nosniff');

    if (req.method !== 'GET') {
      res.setHeader('Allow', 'GET');
      res.setHeader('Cache-Control', 'no-store');
      res.status(405).json({ error: 'Method not allowed. Use GET.' });
      return;
    }

    const now = nowFn();
    const clientIp = getClientIp(req);
    const rate = checkRateLimit(clientIp, now);
    if (!rate.allowed) {
      res.setHeader('Cache-Control', 'no-store');
      res.setHeader('Retry-After', String(rate.retryAfterSec));
      res.status(429).json({ error: 'Too many requests. Please try again later.' });
      return;
    }

    const rawCommodity = Array.isArray(req.query?.commodity)
      ? req.query?.commodity[0]
      : req.query?.commodity;
    let selectedCommodity: AllowedCommodity | null = null;
    if (rawCommodity !== undefined && rawCommodity !== '') {
      selectedCommodity = matchAllowlistedCommodity(rawCommodity);
      if (!selectedCommodity) {
        res.setHeader('Cache-Control', 'no-store');
        res.status(400).json({ error: 'Unsupported commodity filter.' });
        return;
      }
    }

    const apiKey = getApiKey();
    const resourceId = getResourceId();
    if (
      !apiKey ||
      !resourceId ||
      apiKey === 'your_data_gov_api_key_here' ||
      !RESOURCE_ID_RE.test(resourceId)
    ) {
      res.setHeader('Cache-Control', 'no-store');
      res.status(503).json({ error: 'Live market price feed is not configured.' });
      return;
    }

    const cacheKey = selectedCommodity ?? 'ALL';
    const cached = pricesCache.get(cacheKey);
    if (cached && cached.expiresAt > now) {
      res.setHeader('Cache-Control', 'public, s-maxage=1800, stale-while-revalidate=300');
      res.status(200).json({
        rows: cached.rows,
        updatedDate: cached.updatedDate,
        source: 'data.gov.in Agmarknet',
        cached: true,
      });
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), UPSTREAM_TIMEOUT_MS);

    try {
      const upstreamUrl = buildUpstreamUrl(resourceId, apiKey, selectedCommodity);
      const upstream = await fetchFn(upstreamUrl, {
        method: 'GET',
        signal: controller.signal,
      });

      if (!upstream.ok) {
        res.setHeader('Cache-Control', 'no-store');
        res.status(502).json({ error: 'Upstream market price service unavailable.' });
        return;
      }

      const payload = (await upstream.json()) as { records?: unknown[] };
      const rawRecords = Array.isArray(payload.records) ? payload.records : [];
      const rows = normalizeAgmarknetRecords(rawRecords);
      const updatedDate = rows.reduce(
        (latest, row) => (row.date > latest ? row.date : latest),
        rows[0]?.date ?? '',
      );

      pricesCache.set(cacheKey, {
        rows,
        updatedDate,
        expiresAt: now + CACHE_TTL_MS,
      });

      res.setHeader('Cache-Control', 'public, s-maxage=1800, stale-while-revalidate=300');
      res.status(200).json({
        rows,
        updatedDate,
        source: 'data.gov.in Agmarknet',
        cached: false,
      });
    } catch {
      res.setHeader('Cache-Control', 'no-store');
      res.status(502).json({ error: 'Failed to fetch live market prices.' });
    } finally {
      clearTimeout(timer);
    }
  };
}

export default createPricesHandler();
