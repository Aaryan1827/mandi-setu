import type { AdviseRequestPayload, AdviseResponsePayload, Language } from '../src/lib/types';
import { sanitizeText, validateAdviseRequest } from '../src/lib/validation';

declare const process: { env: Record<string, string | undefined> };

/**
 * Minimal Vercel-compatible request interface.
 */
export interface ApiRequest {
  method?: string;
  body?: unknown;
  headers: Record<string, string | string[] | undefined>;
  socket?: { remoteAddress?: string };
}

/**
 * Minimal Vercel-compatible response interface.
 */
export interface ApiResponse {
  status(code: number): ApiResponse;
  setHeader(name: string, value: string): void;
  json(payload: unknown): void;
}

interface RateBucket {
  count: number;
  resetAt: number;
}

const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_REQUESTS = 10;
const MAX_TRACKED_IPS = 1000;
const rateBuckets = new Map<string, RateBucket>();

/**
 * Clears the in-memory per-IP rate limiter (intended for unit tests).
 */
export function resetRateLimiter(): void {
  rateBuckets.clear();
}

function getClientIp(req: ApiRequest): string {
  const forwarded = req.headers['x-forwarded-for'];
  const first = Array.isArray(forwarded) ? forwarded[0] : forwarded;
  if (typeof first === 'string' && first.trim().length > 0) {
    return first.split(',')[0]?.trim().slice(0, 64) || 'unknown';
  }
  return req.socket?.remoteAddress?.slice(0, 64) || 'unknown';
}

function checkRateLimit(ip: string, now: number): { allowed: boolean; retryAfterSec: number } {
  if (rateBuckets.size >= MAX_TRACKED_IPS) {
    for (const [key, bucket] of rateBuckets.entries()) {
      if (bucket.resetAt <= now) {
        rateBuckets.delete(key);
      }
    }
  }

  const existing = rateBuckets.get(ip);
  if (!existing || existing.resetAt <= now) {
    rateBuckets.set(ip, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return { allowed: true, retryAfterSec: 0 };
  }

  if (existing.count >= RATE_LIMIT_MAX_REQUESTS) {
    const retryAfterSec = Math.max(1, Math.ceil((existing.resetAt - now) / 1000));
    return { allowed: false, retryAfterSec };
  }

  existing.count += 1;
  return { allowed: true, retryAfterSec: 0 };
}

function getDisclaimer(language: Language): string {
  if (language === 'hi') {
    return 'AI सुझाव केवल जानकारी के लिए है। मंडी भाव, परिवहन लागत और मुनाफा बाजार की स्थिति के अनुसार बदल सकते हैं और इनकी कोई गारंटी नहीं है।';
  }
  if (language === 'mr') {
    return 'AI सल्ला केवळ माहितीसाठी आहे. बाजारभाव, वाहतूक खर्च आणि नफा बाजार परिस्थितीनुसार बदलू शकतात आणि त्याची कोणतीही हमी नाही.';
  }
  return 'AI suggestion is informational only. Auction prices, transit losses, and profits vary with market conditions and are never guaranteed.';
}

function buildGeminiPrompt(payload: AdviseRequestPayload): string {
  const targetLang =
    payload.language === 'hi'
      ? 'Hindi (Devanagari script)'
      : payload.language === 'mr'
        ? 'Marathi (Devanagari script)'
        : 'English';
  const marketLines = payload.topMarkets
    .map(
      (m, idx) =>
        `${idx + 1}. ${m.market} (${m.state}) | Grade: ${m.grade} | Unit: ${m.unit} | Verified Modal: ₹${m.modalPricePerQuintal} | Distance: ${m.distanceKm} km | Est. Net: ₹${m.estimatedNetRealization} | Date: ${m.date} | Source: ${m.source}`,
    )
    .join('\n');

  return [
    'You are MandiSetu, an agricultural market intelligence assistant for Indian farmers.',
    `Respond ONLY in ${targetLang}.`,
    'Strictly separate verified market data from your non-binding advisory.',
    'Never promise or guarantee any auction price or profit.',
    '',
    `Commodity: ${payload.commodity}`,
    `Harvest quantity: ${payload.input.quantityQuintals} quintals`,
    `Transport rate: ₹${payload.input.transportRatePerKmPerQuintal}/km/quintal`,
    `Handling cost: ₹${payload.input.handlingCostPerQuintal}/quintal`,
    `Expected spoilage: ${payload.input.spoilagePercent}%`,
    payload.farmerNotes ? `Farmer note: ${payload.farmerNotes}` : 'Farmer note: None',
    '',
    'Verified Market Comparison:',
    marketLines,
    '',
    'Return valid JSON with exact keys:',
    '{"summary": string (2-3 concise sentences), "keyRisks": string[] (2-4 short items), "actionChecklist": string[] (2-4 short pre-dispatch steps)}',
  ].join('\n');
}

function parseGeminiResponse(rawJson: unknown, language: Language): AdviseResponsePayload {
  const data = rawJson as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) {
    throw new Error('Empty response from Gemini');
  }

  const parsed = JSON.parse(text) as {
    summary?: unknown;
    keyRisks?: unknown;
    actionChecklist?: unknown;
  };

  const summary = sanitizeText(parsed.summary, 600);
  const keyRisks = Array.isArray(parsed.keyRisks)
    ? parsed.keyRisks
        .map((item) => sanitizeText(item, 200))
        .filter((item) => item.length > 0)
        .slice(0, 5)
    : [];
  const actionChecklist = Array.isArray(parsed.actionChecklist)
    ? parsed.actionChecklist
        .map((item) => sanitizeText(item, 200))
        .filter((item) => item.length > 0)
        .slice(0, 5)
    : [];

  if (!summary) {
    throw new Error('Malformed advisory summary from Gemini');
  }

  return {
    summary,
    keyRisks,
    actionChecklist,
    disclaimer: getDisclaimer(language),
  };
}

/**
 * Dependencies injectable for unit testing.
 */
export interface AdviseHandlerDeps {
  fetchFn?: typeof fetch;
  nowFn?: () => number;
  getApiKey?: () => string | undefined;
  getModel?: () => string;
}

/**
 * Creates the /api/advise handler with optional injected dependencies for testing.
 *
 * @param deps - Optional overrides for fetch, clock, and env access.
 * @returns Async Vercel-compatible request handler.
 */
export function createAdviseHandler(deps: AdviseHandlerDeps = {}) {
  const fetchFn = deps.fetchFn ?? fetch;
  const nowFn = deps.nowFn ?? (() => Date.now());
  const getApiKey = deps.getApiKey ?? (() => process.env.GEMINI_API_KEY);
  const getModel = deps.getModel ?? (() => process.env.GEMINI_MODEL || 'gemini-2.5-flash');

  return async function handler(req: ApiRequest, res: ApiResponse): Promise<void> {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'no-store');

    if (req.method !== 'POST') {
      res.setHeader('Allow', 'POST');
      res.status(405).json({ error: 'Method not allowed. Use POST.' });
      return;
    }

    const clientIp = getClientIp(req);
    const rate = checkRateLimit(clientIp, nowFn());
    if (!rate.allowed) {
      res.setHeader('Retry-After', String(rate.retryAfterSec));
      res.status(429).json({ error: 'Too many requests. Please wait before retrying.' });
      return;
    }

    const apiKey = getApiKey();
    if (!apiKey || apiKey === 'your_gemini_api_key_here') {
      res.status(503).json({ error: 'AI advisory service is not configured on the server.' });
      return;
    }

    const validation = validateAdviseRequest(req.body);
    if (!validation.ok || !validation.value) {
      res.status(400).json({ error: 'Invalid request payload.', details: validation.errors });
      return;
    }

    const payload = validation.value;
    const model = sanitizeText(getModel(), 64) || 'gemini-2.5-flash';
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;

    try {
      const upstream = await fetchFn(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey,
        },
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: buildGeminiPrompt(payload) }] }],
          generationConfig: {
            responseMimeType: 'application/json',
            temperature: 0.3,
            maxOutputTokens: 600,
          },
        }),
      });

      if (!upstream.ok) {
        res.status(502).json({ error: 'Upstream AI service returned an error.' });
        return;
      }

      const rawJson = (await upstream.json()) as unknown;
      const structured = parseGeminiResponse(rawJson, payload.language);
      res.status(200).json(structured);
    } catch {
      res.status(502).json({ error: 'Unable to process AI advisory response.' });
    }
  };
}

export default createAdviseHandler();
