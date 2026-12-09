/**
 * Vercel serverless endpoint fetching Maharashtra Agmarknet daily prices from data.gov.in
 * with strict commodity allowlist validation, 4s timeout, 30-min cache, and per-IP rate limiting.
 */
import { API_CONFIG, HTTP_STATUS, VALIDATION_BOUNDS } from '../src/config/constants.js';
import { matchAllowlistedCommodity } from '../src/lib/commodities.js';
import { validatePriceRow } from '../src/lib/validate.js';
import { sanitizeText } from '../src/lib/validation.js';
import type { ApiRequest, ApiResponse, PriceRow, SupportedCrop } from '../src/types/index.js';
import { checkRateLimit, getClientIp } from './_rateLimit.js';

declare const process: { env: Record<string, string | undefined> };

const RESOURCE_ID_RE = /^[a-zA-Z0-9-]+$/;
const DMY_RE = /^(\d{2})\/(\d{2})\/(\d{4})$/;
const ISO_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const PAD_LEN = 2;

interface CacheEntry {
  rows: PriceRow[];
  updatedDate: string;
  expiresAt: number;
}

const pricesCache = new Map<string, CacheEntry>();

/** Clears the in-memory prices TTL cache (intended for unit tests). */
export function resetPricesCache(): void {
  pricesCache.clear();
}

function parseYmdParts(trimmed: string): { year: number; month: number; day: number } | null {
  const dmy = trimmed.match(DMY_RE);
  if (dmy?.[1] && dmy[2] && dmy[3]) {
    return { day: Number(dmy[1]), month: Number(dmy[2]), year: Number(dmy[3]) };
  }
  const iso = trimmed.match(ISO_RE);
  if (iso?.[1] && iso[2] && iso[3]) {
    return { year: Number(iso[1]), month: Number(iso[2]), day: Number(iso[3]) };
  }
  return null;
}

function isValidCalendarDate(year: number, month: number, day: number): boolean {
  const inBounds =
    month >= 1 &&
    month <= VALIDATION_BOUNDS.maxMonth &&
    day >= 1 &&
    day <= VALIDATION_BOUNDS.maxDay &&
    year >= VALIDATION_BOUNDS.minYear &&
    year <= VALIDATION_BOUNDS.maxYear;
  if (!inBounds) return false;
  const dt = new Date(Date.UTC(year, month - 1, day));
  return dt.getUTCFullYear() === year && dt.getUTCMonth() === month - 1 && dt.getUTCDate() === day;
}

/** Converts dd/mm/yyyy or YYYY-MM-DD into a validated ISO YYYY-MM-DD string. */
export function toIsoDate(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const parts = parseYmdParts(raw.trim());
  if (!parts || !isValidCalendarDate(parts.year, parts.month, parts.day)) {
    return null;
  }
  const mm = String(parts.month).padStart(PAD_LEN, '0');
  const dd = String(parts.day).padStart(PAD_LEN, '0');
  return `${parts.year}-${mm}-${dd}`;
}

function extractNormalizedRow(
  r: Record<string, unknown>,
  commodity: SupportedCrop,
  isoDate: string,
): PriceRow | null {
  const grade = sanitizeText(r.grade ?? r.variety ?? 'FAQ', VALIDATION_BOUNDS.maxGradeLen) || 'FAQ';
  const checked = validatePriceRow({
    market: sanitizeText(r.market, VALIDATION_BOUNDS.maxMarketLen),
    commodity,
    grade,
    unit: '₹/quintal',
    modalPrice: Number(r.modal_price ?? r.modalPrice),
    minPrice: Number(r.min_price ?? r.minPrice),
    maxPrice: Number(r.max_price ?? r.maxPrice),
    date: isoDate,
    source: 'data.gov.in Agmarknet',
  });
  return checked.ok && checked.value ? checked.value : null;
}

function normalizeSingleRecord(item: unknown): PriceRow | null {
  if (!item || typeof item !== 'object') return null;
  const r = item as Record<string, unknown>;
  const commodity = matchAllowlistedCommodity(r.commodity);
  const isoDate = toIsoDate(r.arrival_date ?? r.date);
  if (!commodity || !isoDate) return null;
  return extractNormalizedRow(r, commodity, isoDate);
}

/** Normalizes and validates raw data.gov.in Agmarknet records into PriceRow items. */
export function normalizeAgmarknetRecords(records: unknown[]): PriceRow[] {
  const validRows: PriceRow[] = [];
  for (const item of records) {
    const normalized = normalizeSingleRecord(item);
    if (normalized) validRows.push(normalized);
  }
  return validRows;
}

function buildUpstreamUrl(
  resourceId: string,
  apiKey: string,
  commodity: SupportedCrop | null,
): string {
  const params = new URLSearchParams({
    'api-key': apiKey,
    format: 'json',
    limit: API_CONFIG.upstreamLimit,
    'filters[state]': 'Maharashtra',
  });
  if (commodity) params.set('filters[commodity]', commodity);
  return `https://api.data.gov.in/resource/${encodeURIComponent(resourceId)}?${params.toString()}`;
}

function parseCommodityQuery(
  req: ApiRequest,
  res: ApiResponse,
): { ok: true; commodity: SupportedCrop | null } | { ok: false } {
  const raw = Array.isArray(req.query?.commodity) ? req.query?.commodity[0] : req.query?.commodity;
  if (!raw) return { ok: true, commodity: null };
  const matched = matchAllowlistedCommodity(raw);
  if (matched) return { ok: true, commodity: matched };
  res.setHeader('Cache-Control', 'no-store');
  res.status(HTTP_STATUS.BAD_REQUEST).json({ error: 'Unsupported commodity filter.' });
  return { ok: false };
}

function validatePricesRequest(options: {
  req: ApiRequest;
  res: ApiResponse;
  now: number;
  apiKey: string | undefined;
  resourceId: string | undefined;
}): { commodity: SupportedCrop | null; apiKey: string; resourceId: string } | null {
  const { req, res, now, apiKey, resourceId } = options;
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    res.setHeader('Cache-Control', 'no-store');
    res.status(HTTP_STATUS.METHOD_NOT_ALLOWED).json({ error: 'Method not allowed. Use GET.' });
    return null;
  }
  const rate = checkRateLimit(getClientIp(req), now);
  if (!rate.allowed) {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Retry-After', String(rate.retryAfterSec));
    res.status(HTTP_STATUS.TOO_MANY_REQUESTS).json({ error: 'Too many requests.' });
    return null;
  }
  const parsedCrop = parseCommodityQuery(req, res);
  if (!parsedCrop.ok) return null;
  const missingCreds =
    !apiKey ||
    !resourceId ||
    apiKey === 'your_data_gov_api_key_here' ||
    !RESOURCE_ID_RE.test(resourceId);
  if (missingCreds) {
    res.setHeader('Cache-Control', 'no-store');
    res.status(HTTP_STATUS.SERVICE_UNAVAILABLE).json({ error: 'Live feed not configured.' });
    return null;
  }
  return { commodity: parsedCrop.commodity, apiKey, resourceId };
}

async function fetchAndRespond(options: {
  fetchFn: typeof fetch;
  res: ApiResponse;
  url: string;
  cacheKey: string;
  now: number;
}): Promise<void> {
  const { fetchFn, res, url, cacheKey, now } = options;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), API_CONFIG.pricesTimeoutMs);
  try {
    const upstream = await fetchFn(url, { method: 'GET', signal: controller.signal });
    if (!upstream.ok) {
      res.setHeader('Cache-Control', 'no-store');
      res.status(HTTP_STATUS.BAD_GATEWAY).json({ error: 'Upstream market service unavailable.' });
      return;
    }
    const payload = (await upstream.json()) as { records?: unknown[] };
    const rows = normalizeAgmarknetRecords(Array.isArray(payload.records) ? payload.records : []);
    const updatedDate = rows.reduce((lat, r) => (r.date > lat ? r.date : lat), rows[0]?.date ?? '');
    pricesCache.set(cacheKey, {
      rows,
      updatedDate,
      expiresAt: now + API_CONFIG.pricesServerCacheTtlMs,
    });
    res.setHeader('Cache-Control', 'public, s-maxage=1800, stale-while-revalidate=300');
    res
      .status(HTTP_STATUS.OK)
      .json({ rows, updatedDate, source: 'data.gov.in Agmarknet', cached: false });
  } catch {
    console.error('[api/prices] Upstream fetch or parse failed');
    res.setHeader('Cache-Control', 'no-store');
    res.status(HTTP_STATUS.BAD_GATEWAY).json({ error: 'Failed to fetch live market prices.' });
  } finally {
    clearTimeout(timer);
  }
}

export interface PricesHandlerDeps {
  fetchFn?: typeof fetch;
  nowFn?: () => number;
  getApiKey?: () => string | undefined;
  getResourceId?: () => string | undefined;
}

/** Creates the /api/prices Vercel handler. */
export function createPricesHandler(deps: PricesHandlerDeps = {}) {
  const fetchFn = deps.fetchFn ?? fetch;
  const nowFn = deps.nowFn ?? (() => Date.now());
  const getApiKey = deps.getApiKey ?? (() => process.env.DATA_GOV_API_KEY);
  const getResourceId = deps.getResourceId ?? (() => process.env.AGMARKNET_RESOURCE_ID);

  return async function handler(req: ApiRequest, res: ApiResponse): Promise<void> {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    const now = nowFn();
    const valid = validatePricesRequest({
      req,
      res,
      now,
      apiKey: getApiKey(),
      resourceId: getResourceId(),
    });
    if (!valid) return;

    const cacheKey = valid.commodity ?? 'ALL';
    const cached = pricesCache.get(cacheKey);
    if (cached && cached.expiresAt > now) {
      res.setHeader('Cache-Control', 'public, s-maxage=1800, stale-while-revalidate=300');
      res.status(HTTP_STATUS.OK).json({ ...cached, source: 'data.gov.in Agmarknet', cached: true });
      return;
    }

    await fetchAndRespond({
      fetchFn,
      res,
      url: buildUpstreamUrl(valid.resourceId, valid.apiKey, valid.commodity),
      cacheKey,
      now,
    });
  };
}

export default createPricesHandler();
