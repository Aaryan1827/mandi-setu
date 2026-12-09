import { buildRuleAdvice } from '../src/lib/ruleAdvice.js';
import type { AdviseRequestPayload, AdviseResponsePayload, Language } from '../src/lib/types.js';
import { sanitizeText, validateAdviseRequest } from '../src/lib/validation.js';
import {
  checkRateLimit,
  getClientIp,
  resetRateLimiter,
  type ApiRequest,
  type ApiResponse,
} from './_rateLimit.js';

declare const process: { env: Record<string, string | undefined> };

export { resetRateLimiter, type ApiRequest, type ApiResponse };

const DEFAULT_GEMINI_MODELS = ['gemini-2.5-flash', 'gemini-2.5-flash-lite'] as const;
const MODEL_TIMEOUT_MS = 8000;
const RETRY_DELAY_MS = 700;
const MAX_BODY_BYTES = 32_768;
const RETRYABLE_STATUS_CODES = new Set([429, 503]);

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

function parseGeminiResponse(
  rawJson: unknown,
  payload: AdviseRequestPayload,
  model: string,
): AdviseResponsePayload {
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

  const verifiedFacts = payload.topMarkets
    .slice(0, 3)
    .map(
      (m) =>
        `${m.market}: ₹${Math.round(m.modalPricePerQuintal)} (${m.unit}, ${m.grade}, ${m.date}, ${m.source})`,
    );

  return {
    source: 'gemini',
    model,
    verifiedFacts,
    suggestion: summary,
    summary,
    keyRisks,
    actionChecklist,
    disclaimer: getDisclaimer(payload.language),
  };
}

function parseModelList(rawModels: string | undefined): string[] {
  if (!rawModels) {
    return [...DEFAULT_GEMINI_MODELS];
  }
  const parsed = rawModels
    .split(',')
    .map((m) => sanitizeText(m, 64))
    .filter((m) => /^[a-zA-Z0-9._-]+$/.test(m));
  return parsed.length > 0 ? parsed : [...DEFAULT_GEMINI_MODELS];
}

async function callSingleModel(options: {
  fetchFn: typeof fetch;
  apiKey: string;
  model: string;
  prompt: string;
  payload: AdviseRequestPayload;
}): Promise<{ ok: true; data: AdviseResponsePayload } | { ok: false; retryable: boolean }> {
  const { fetchFn, apiKey, model, prompt, payload } = options;
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), MODEL_TIMEOUT_MS);

  try {
    const upstream = await fetchFn(endpoint, {
      method: 'POST',
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: {
          responseMimeType: 'application/json',
          temperature: 0.3,
          maxOutputTokens: 600,
        },
      }),
    });

    if (!upstream.ok) {
      return { ok: false, retryable: RETRYABLE_STATUS_CODES.has(upstream.status) };
    }

    const rawJson = (await upstream.json()) as unknown;
    const structured = parseGeminiResponse(rawJson, payload, model);
    return { ok: true, data: structured };
  } catch {
    return { ok: false, retryable: false };
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Dependencies injectable for unit testing.
 */
export interface AdviseHandlerDeps {
  fetchFn?: typeof fetch;
  nowFn?: () => number;
  sleepFn?: (ms: number) => Promise<void>;
  getApiKey?: () => string | undefined;
  getModels?: () => string | undefined;
}

/**
 * Creates the /api/advise handler with model fallback, 8s timeout, 700ms retry on 429/503,
 * and deterministic rule-based fallback when all Gemini models fail.
 */
export function createAdviseHandler(deps: AdviseHandlerDeps = {}) {
  const fetchFn = deps.fetchFn ?? fetch;
  const nowFn = deps.nowFn ?? (() => Date.now());
  const sleepFn =
    deps.sleepFn ?? ((ms: number) => new Promise((resolve) => setTimeout(resolve, ms)));
  const getApiKey = deps.getApiKey ?? (() => process.env.GEMINI_API_KEY);
  const getModels = deps.getModels ?? (() => process.env.GEMINI_MODELS || process.env.GEMINI_MODEL);

  return async function handler(req: ApiRequest, res: ApiResponse): Promise<void> {
    try {
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Cache-Control', 'no-store');

      if (req.method !== 'POST') {
        res.setHeader('Allow', 'POST');
        res.status(405).json({ error: 'Method not allowed. Use POST.' });
        return;
      }

      const rawContentType = req.headers['content-type'];
      const contentType = Array.isArray(rawContentType) ? rawContentType[0] : rawContentType;
      if (!contentType || !contentType.toLowerCase().includes('application/json')) {
        res.status(415).json({ error: 'Content-Type must be application/json.' });
        return;
      }

      const serializedSize = JSON.stringify(req.body ?? '').length;
      if (serializedSize > MAX_BODY_BYTES) {
        res.status(413).json({ error: 'Request payload is too large.' });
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
      const models = parseModelList(getModels());
      const prompt = buildGeminiPrompt(payload);

      for (const model of models) {
        const firstAttempt = await callSingleModel({ fetchFn, apiKey, model, prompt, payload });
        if (firstAttempt.ok) {
          res.status(200).json(firstAttempt.data);
          return;
        }

        if (firstAttempt.retryable) {
          await sleepFn(RETRY_DELAY_MS);
          const secondAttempt = await callSingleModel({
            fetchFn,
            apiKey,
            model,
            prompt,
            payload,
          });
          if (secondAttempt.ok) {
            res.status(200).json(secondAttempt.data);
            return;
          }
        }
      }

      const fallback = buildRuleAdvice(payload);
      res.status(200).json(fallback);
    } catch {
      console.error('[api/advise] Unexpected handler failure');
      res.status(500).json({ error: 'Unable to process advisory request.' });
    }
  };
}

export default createAdviseHandler();
