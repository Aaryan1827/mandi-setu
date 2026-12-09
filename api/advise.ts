/**
 * Resilient Vercel serverless endpoint for Gemini agricultural advisory with
 * model fallback, 8s timeout, 700ms retry on 429/503, and deterministic rule-based fallback.
 */
import { API_CONFIG, HTTP_STATUS, VALIDATION_BOUNDS } from '../src/config/constants.js';
import { buildRuleAdvice } from '../src/lib/ruleAdvice.js';
import { sanitizeText, validateAdviseRequest } from '../src/lib/validation.js';
import type {
  AdviseRequestPayload,
  AdviseResponsePayload,
  ApiRequest,
  ApiResponse,
  Language,
} from '../src/types/index.js';
import { checkRateLimit, getClientIp, resetRateLimiter } from './_rateLimit.js';

declare const process: { env: Record<string, string | undefined> };

export { resetRateLimiter };

const RETRYABLE_STATUS_CODES = new Set<number>([
  HTTP_STATUS.TOO_MANY_REQUESTS,
  HTTP_STATUS.SERVICE_UNAVAILABLE,
]);

const TARGET_LANG_NAMES: Record<Language, string> = {
  hi: 'Hindi (Devanagari script)',
  mr: 'Marathi (Devanagari script)',
  en: 'English',
};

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
  const targetLang = TARGET_LANG_NAMES[payload.language];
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
    `Commodity: ${payload.commodity}, Qty: ${payload.input.quantityQuintals} qtl`,
    payload.farmerNotes ? `Farmer note: ${payload.farmerNotes}` : 'Farmer note: None',
    'Verified Market Comparison:',
    marketLines,
    'Return JSON: {"summary": string, "keyRisks": string[], "actionChecklist": string[]}',
  ].join('\n');
}

function sanitizeList(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((item) => sanitizeText(item, VALIDATION_BOUNDS.maxChecklistLen))
    .filter((item) => item.length > 0)
    .slice(0, VALIDATION_BOUNDS.maxChecklistItems);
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
  if (!text) throw new Error('Empty response from Gemini');

  const parsed = JSON.parse(text) as {
    summary?: unknown;
    keyRisks?: unknown;
    actionChecklist?: unknown;
  };
  const summary = sanitizeText(parsed.summary, VALIDATION_BOUNDS.maxSummaryLen);
  if (!summary) throw new Error('Malformed advisory summary from Gemini');

  const verifiedFacts = payload.topMarkets
    .slice(0, API_CONFIG.factsPreviewCount)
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
    keyRisks: sanitizeList(parsed.keyRisks),
    actionChecklist: sanitizeList(parsed.actionChecklist),
    disclaimer: getDisclaimer(payload.language),
  };
}

function parseModelList(rawModels: string | undefined): string[] {
  if (!rawModels) return [...API_CONFIG.defaultGeminiModels];
  const parsed = rawModels
    .split(',')
    .map((m) => sanitizeText(m, VALIDATION_BOUNDS.maxModelNameLen))
    .filter((m) => /^[a-zA-Z0-9._-]+$/.test(m));
  return parsed.length > 0 ? parsed : [...API_CONFIG.defaultGeminiModels];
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
  const timer = setTimeout(() => controller.abort(), API_CONFIG.geminiTimeoutMs);

  try {
    const upstream = await fetchFn(endpoint, {
      method: 'POST',
      signal: controller.signal,
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: {
          responseMimeType: 'application/json',
          temperature: API_CONFIG.geminiTemperature,
          maxOutputTokens: API_CONFIG.geminiMaxTokens,
        },
      }),
    });
    if (!upstream.ok) {
      return { ok: false, retryable: RETRYABLE_STATUS_CODES.has(upstream.status) };
    }
    const rawJson = (await upstream.json()) as unknown;
    return { ok: true, data: parseGeminiResponse(rawJson, payload, model) };
  } catch {
    return { ok: false, retryable: false };
  } finally {
    clearTimeout(timer);
  }
}

async function runModelFallbackLoop(options: {
  fetchFn: typeof fetch;
  sleepFn: (ms: number) => Promise<void>;
  apiKey: string;
  models: string[];
  payload: AdviseRequestPayload;
}): Promise<AdviseResponsePayload> {
  const { fetchFn, sleepFn, apiKey, models, payload } = options;
  const prompt = buildGeminiPrompt(payload);

  for (const model of models) {
    const first = await callSingleModel({ fetchFn, apiKey, model, prompt, payload });
    if (first.ok) return first.data;
    if (!first.retryable) continue;
    await sleepFn(API_CONFIG.geminiRetryDelayMs);
    const second = await callSingleModel({ fetchFn, apiKey, model, prompt, payload });
    if (second.ok) return second.data;
  }

  return buildRuleAdvice(payload);
}

function checkRequestFormat(req: ApiRequest, res: ApiResponse): boolean {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    res.status(HTTP_STATUS.METHOD_NOT_ALLOWED).json({ error: 'Method not allowed. Use POST.' });
    return false;
  }
  const rawCt = req.headers['content-type'];
  const contentType = Array.isArray(rawCt) ? rawCt[0] : rawCt;
  if (!contentType?.toLowerCase().includes('application/json')) {
    res.status(HTTP_STATUS.UNSUPPORTED_MEDIA_TYPE).json({ error: 'Content-Type must be JSON.' });
    return false;
  }
  if (JSON.stringify(req.body ?? '').length > API_CONFIG.maxBodyBytes) {
    res.status(HTTP_STATUS.PAYLOAD_TOO_LARGE).json({ error: 'Request payload is too large.' });
    return false;
  }
  return true;
}

function validatePreconditions(
  req: ApiRequest,
  res: ApiResponse,
  now: number,
  apiKey: string | undefined,
): AdviseRequestPayload | null {
  if (!checkRequestFormat(req, res)) return null;
  const rate = checkRateLimit(getClientIp(req), now);
  if (!rate.allowed) {
    res.setHeader('Retry-After', String(rate.retryAfterSec));
    res.status(HTTP_STATUS.TOO_MANY_REQUESTS).json({ error: 'Too many requests. Please wait.' });
    return null;
  }
  if (!apiKey || apiKey === 'your_gemini_api_key_here') {
    res.status(HTTP_STATUS.SERVICE_UNAVAILABLE).json({ error: 'AI service not configured.' });
    return null;
  }
  const validation = validateAdviseRequest(req.body);
  if (!validation.ok || !validation.value) {
    res
      .status(HTTP_STATUS.BAD_REQUEST)
      .json({ error: 'Invalid request payload.', details: validation.errors });
    return null;
  }
  return validation.value;
}

export interface AdviseHandlerDeps {
  fetchFn?: typeof fetch;
  nowFn?: () => number;
  sleepFn?: (ms: number) => Promise<void>;
  getApiKey?: () => string | undefined;
  getModels?: () => string | undefined;
}

/** Creates the /api/advise handler with model fallback and rule-based fallback. */
export function createAdviseHandler(deps: AdviseHandlerDeps = {}) {
  const fetchFn = deps.fetchFn ?? fetch;
  const nowFn = deps.nowFn ?? (() => Date.now());
  const sleepFn = deps.sleepFn ?? ((ms: number) => new Promise((r) => setTimeout(r, ms)));
  const getApiKey = deps.getApiKey ?? (() => process.env.GEMINI_API_KEY);
  const getModels =
    deps.getModels ?? (() => process.env.GEMINI_MODELS || process.env.GEMINI_MODEL);

  return async function handler(req: ApiRequest, res: ApiResponse): Promise<void> {
    try {
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Cache-Control', 'no-store');

      const apiKey = getApiKey();
      const payload = validatePreconditions(req, res, nowFn(), apiKey);
      if (!payload || !apiKey) return;

      const result = await runModelFallbackLoop({
        fetchFn,
        sleepFn,
        apiKey,
        models: parseModelList(getModels()),
        payload,
      });
      res.status(HTTP_STATUS.OK).json(result);
    } catch {
      console.error('[api/advise] Unexpected handler failure');
      res.status(HTTP_STATUS.INTERNAL_ERROR).json({ error: 'Unable to process advisory request.' });
    }
  };
}

export default createAdviseHandler();
