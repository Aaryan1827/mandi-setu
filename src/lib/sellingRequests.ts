/**
 * Demo selling request state machine, activity log builder, and sessionStorage schema validator.
 */
import { UI_CONFIG, VALIDATION_BOUNDS } from '../config/constants.js';
import type {
  SellingActivityItem,
  SellingRequest,
  SellingRequestStatus,
  SupportedCrop,
} from '../types/index.js';
import { matchAllowlistedCommodity } from './commodities.js';
import { parseBoundedNumber, sanitizeText } from './validation.js';

export const SELLING_STATUS_ORDER: readonly SellingRequestStatus[] = [
  'requested',
  'buyer_matched',
  'confirmed',
  'dispatched',
  'paid',
];

const VALID_STATUSES = new Set<SellingRequestStatus>(SELLING_STATUS_ORDER);
const VALID_ACTORS = new Set<SellingActivityItem['actor']>(['farmer', 'fpo', 'buyer']);

const ACTOR_BY_STATUS: Record<SellingRequestStatus, SellingActivityItem['actor']> = {
  requested: 'farmer',
  buyer_matched: 'buyer',
  confirmed: 'fpo',
  dispatched: 'farmer',
  paid: 'buyer',
};

/** Returns the next status in the selling timeline, or null if already paid. */
export function getNextSellingStatus(current: SellingRequestStatus): SellingRequestStatus | null {
  const idx = SELLING_STATUS_ORDER.indexOf(current);
  if (idx < 0 || idx >= SELLING_STATUS_ORDER.length - 1) return null;
  return SELLING_STATUS_ORDER[idx + 1] ?? null;
}

/** Creates a new validated demo selling request with initial timestamped activity entry. */
export function createSellingRequest(options: {
  crop: SupportedCrop;
  quantity: number;
  targetMandi: string;
  channel: 'solo' | 'pool';
  estimatedNet: number;
  provenance: SellingRequest['provenance'];
  buyerName?: string;
  nowIso?: string;
}): SellingRequest {
  const timestamp = options.nowIso ?? new Date().toISOString();
  const token = Date.now().toString(UI_CONFIG.radixBase36).toUpperCase();
  const status: SellingRequestStatus = options.buyerName ? 'buyer_matched' : 'requested';
  const msg = options.buyerName
    ? `Request created for ${options.quantity} qtl ${options.crop} -> ${options.buyerName}`
    : `Request created for ${options.quantity} qtl ${options.crop} at ${options.targetMandi} (${options.channel})`;

  return {
    id: `REQ-${token}`,
    crop: options.crop,
    quantity: options.quantity,
    targetMandi: sanitizeText(options.targetMandi, VALIDATION_BOUNDS.maxMarketLen),
    channel: options.channel,
    buyerName: options.buyerName
      ? sanitizeText(options.buyerName, VALIDATION_BOUNDS.maxMarketLen)
      : undefined,
    estimatedNet: Math.round(options.estimatedNet),
    status,
    createdAt: timestamp,
    provenance: {
      commodity: sanitizeText(options.provenance.commodity, VALIDATION_BOUNDS.maxMarketLen),
      grade: sanitizeText(options.provenance.grade, VALIDATION_BOUNDS.maxGradeLen),
      unit: sanitizeText(options.provenance.unit, VALIDATION_BOUNDS.maxUnitLen),
      date: sanitizeText(options.provenance.date, VALIDATION_BOUNDS.maxDateLen),
      source: sanitizeText(options.provenance.source, VALIDATION_BOUNDS.maxSourceLen),
    },
    activityLog: [{ id: `ACT-${token}`, timestamp, message: msg, actor: 'farmer' }],
  };
}

/** Advances a selling request to its next status and appends a timestamped activity entry. */
export function advanceSellingRequest(
  request: SellingRequest,
  nowIso: string = new Date().toISOString(),
): SellingRequest {
  const next = getNextSellingStatus(request.status);
  if (!next) return request;
  const entry: SellingActivityItem = {
    id: `ACT-${nowIso}-${next}`,
    timestamp: nowIso,
    message: `Status updated to ${next.replace('_', ' ')}`,
    actor: ACTOR_BY_STATUS[next],
  };
  return {
    ...request,
    status: next,
    activityLog: [entry, ...request.activityLog].slice(0, UI_CONFIG.maxActivityEntries),
  };
}

function isValidActivity(raw: unknown): raw is SellingActivityItem {
  if (!raw || typeof raw !== 'object') return false;
  const a = raw as Record<string, unknown>;
  const hasStrings =
    typeof a.id === 'string' && typeof a.timestamp === 'string' && typeof a.message === 'string';
  return hasStrings && VALID_ACTORS.has(a.actor as SellingActivityItem['actor']);
}

function parseProvenance(raw: unknown): SellingRequest['provenance'] | null {
  if (!raw || typeof raw !== 'object') return null;
  const p = raw as Record<string, unknown>;
  const fields = [p.commodity, p.grade, p.unit, p.date, p.source];
  if (!fields.every((f) => typeof f === 'string')) return null;
  return {
    commodity: sanitizeText(p.commodity, VALIDATION_BOUNDS.maxMarketLen),
    grade: sanitizeText(p.grade, VALIDATION_BOUNDS.maxGradeLen),
    unit: sanitizeText(p.unit, VALIDATION_BOUNDS.maxUnitLen),
    date: sanitizeText(p.date, VALIDATION_BOUNDS.maxDateLen),
    source: sanitizeText(p.source, VALIDATION_BOUNDS.maxSourceLen),
  };
}

function parseCoreNumbers(
  r: Record<string, unknown>,
): { quantity: number; estimatedNet: number } | null {
  const quantity = parseBoundedNumber(r.quantity, 1, VALIDATION_BOUNDS.maxQuantityParam);
  const estimatedNet = parseBoundedNumber(
    r.estimatedNet,
    VALIDATION_BOUNDS.minEstimatedNet,
    VALIDATION_BOUNDS.maxEstimatedNet,
  );
  return quantity !== null && estimatedNet !== null ? { quantity, estimatedNet } : null;
}

function hasValidRequestMeta(r: Record<string, unknown>): boolean {
  return (
    (r.channel === 'solo' || r.channel === 'pool') &&
    typeof r.id === 'string' &&
    typeof r.targetMandi === 'string' &&
    VALID_STATUSES.has(r.status as SellingRequestStatus)
  );
}

function extractActivityAndBuyer(r: Record<string, unknown>) {
  const log = Array.isArray(r.activityLog) ? r.activityLog.filter(isValidActivity) : [];
  const buyerName =
    typeof r.buyerName === 'string'
      ? sanitizeText(r.buyerName, VALIDATION_BOUNDS.maxMarketLen)
      : undefined;
  return { log: log.slice(0, UI_CONFIG.maxActivityEntries), buyerName };
}

function parseSingleStoredRequest(item: unknown): SellingRequest | null {
  if (!item || typeof item !== 'object') return null;
  const r = item as Record<string, unknown>;
  const crop = matchAllowlistedCommodity(r.crop);
  const nums = parseCoreNumbers(r);
  const prov = parseProvenance(r.provenance);
  if (!crop || !nums || !prov || !hasValidRequestMeta(r)) return null;

  const { log, buyerName } = extractActivityAndBuyer(r);
  return {
    id: sanitizeText(r.id, VALIDATION_BOUNDS.maxStateLen),
    crop,
    ...nums,
    targetMandi: sanitizeText(r.targetMandi, VALIDATION_BOUNDS.maxMarketLen),
    channel: r.channel as 'solo' | 'pool',
    buyerName,
    status: r.status as SellingRequestStatus,
    createdAt: sanitizeText(r.createdAt, VALIDATION_BOUNDS.maxDateLen),
    provenance: prov,
    activityLog: log,
  };
}

/** Validates untrusted JSON loaded from sessionStorage into safe SellingRequest items. */
export function parseStoredSellingRequests(rawJson: string | null): SellingRequest[] {
  if (!rawJson) return [];
  try {
    const parsed = JSON.parse(rawJson) as unknown;
    if (!Array.isArray(parsed)) return [];
    const valid: SellingRequest[] = [];
    for (const item of parsed.slice(0, UI_CONFIG.maxSellingRequests)) {
      const entry = parseSingleStoredRequest(item);
      if (entry) valid.push(entry);
    }
    return valid;
  } catch {
    return [];
  }
}
