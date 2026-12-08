import type { AdviseRequestPayload, AdviseResponsePayload } from './types';

const SESSION_STORAGE_PREFIX = 'mandisetu:advise:';
const memoryCache = new Map<string, AdviseResponsePayload>();

function buildCacheKey(payload: AdviseRequestPayload): string {
  return JSON.stringify({
    c: payload.commodity,
    l: payload.language,
    i: payload.input,
    n: payload.farmerNotes,
    m: payload.topMarkets.map(
      (x) => `${x.market}:${x.modalPricePerQuintal}:${x.estimatedNetRealization}`,
    ),
  });
}

function readFromSessionStorage(key: string): AdviseResponsePayload | null {
  try {
    const raw = window.sessionStorage.getItem(`${SESSION_STORAGE_PREFIX}${key}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AdviseResponsePayload;
    return parsed.source === 'gemini' ? parsed : null;
  } catch {
    return null;
  }
}

function writeToSessionStorage(key: string, value: AdviseResponsePayload): void {
  if (value.source !== 'gemini') return;
  try {
    window.sessionStorage.setItem(`${SESSION_STORAGE_PREFIX}${key}`, JSON.stringify(value));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

/**
 * Requests AI advisory from /api/advise with in-memory and sessionStorage caching
 * for successful Gemini responses only. Fallback responses are never cached.
 *
 * @param payload - Validated advisory request payload.
 * @param options - Optional bypassCache flag for explicit retry.
 * @returns Structured AI or deterministic fallback advisory response.
 */
export async function fetchAiAdvisory(
  payload: AdviseRequestPayload,
  options: { bypassCache?: boolean } = {},
): Promise<AdviseResponsePayload> {
  const key = buildCacheKey(payload);

  if (!options.bypassCache) {
    const memHit = memoryCache.get(key);
    if (memHit && memHit.source === 'gemini') {
      return { ...memHit, cached: true };
    }

    const sessionHit = readFromSessionStorage(key);
    if (sessionHit) {
      memoryCache.set(key, sessionHit);
      return { ...sessionHit, cached: true };
    }
  }

  const response = await fetch('/api/advise', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    throw new Error('ADVISE_REQUEST_FAILED');
  }

  const data = (await response.json()) as AdviseResponsePayload;
  if (data.source === 'gemini') {
    memoryCache.set(key, data);
    writeToSessionStorage(key, data);
  }
  return { ...data, cached: false };
}
