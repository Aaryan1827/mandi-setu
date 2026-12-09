/**
 * Market quote freshness and staleness warning calculations.
 * Pure TypeScript module safe for both client and serverless runtimes.
 */
import { API_CONFIG } from '../config/constants.js';

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function toUtcMidnightMs(input: Date | string): number | null {
  if (input instanceof Date) {
    if (Number.isNaN(input.getTime())) return null;
    return Date.UTC(input.getUTCFullYear(), input.getUTCMonth(), input.getUTCDate());
  }
  if (!ISO_DATE_RE.test(input)) return null;
  const ms = Date.parse(`${input}T00:00:00Z`);
  return Number.isNaN(ms) ? null : ms;
}

/**
 * Computes the whole-day age of a quote date relative to a reference date (defaults to today).
 *
 * @param quoteDate - ISO date string (YYYY-MM-DD).
 * @param referenceDate - Comparison date (defaults to current UTC date).
 * @returns Non-negative day difference, or null if either date is invalid.
 */
export function getQuoteAgeDays(
  quoteDate: string,
  referenceDate: Date | string = new Date(),
): number | null {
  const quoteMs = toUtcMidnightMs(quoteDate);
  const refMs = toUtcMidnightMs(referenceDate);
  if (quoteMs === null || refMs === null) {
    return null;
  }
  return Math.max(0, Math.floor((refMs - quoteMs) / API_CONFIG.msPerDay));
}

/**
 * Returns true if the quote is older than maxAgeDays (default >3 days) or has an invalid date.
 *
 * @param quoteDate - ISO date string (YYYY-MM-DD).
 * @param referenceDate - Comparison date (defaults to current UTC date).
 * @param maxAgeDays - Freshness limit in days.
 * @returns Whether the quote should show a staleness warning.
 */
export function isQuoteStale(
  quoteDate: string,
  referenceDate: Date | string = new Date(),
  maxAgeDays: number = API_CONFIG.staleThresholdDays,
): boolean {
  const age = getQuoteAgeDays(quoteDate, referenceDate);
  if (age === null) return true;
  return age > maxAgeDays;
}

/**
 * Produces a structured staleness status and human-readable warning when age > 3 days.
 *
 * @param quoteDate - ISO date string (YYYY-MM-DD).
 * @param referenceDate - Comparison date (defaults to current UTC date).
 * @param maxAgeDays - Freshness limit in days.
 * @returns Staleness flag, computed age in days, and optional warning message.
 */
export function getStalenessWarning(
  quoteDate: string,
  referenceDate: Date | string = new Date(),
  maxAgeDays: number = API_CONFIG.staleThresholdDays,
): { stale: boolean; ageDays: number | null; message: string | null } {
  const ageDays = getQuoteAgeDays(quoteDate, referenceDate);
  if (ageDays === null) {
    return { stale: true, ageDays: null, message: 'Quote date is invalid or missing.' };
  }
  if (ageDays > maxAgeDays) {
    return {
      stale: true,
      ageDays,
      message: `Quote is ${ageDays} days old (older than ${maxAgeDays} days). Verify live mandi rates before dispatch.`,
    };
  }
  return { stale: false, ageDays, message: null };
}
