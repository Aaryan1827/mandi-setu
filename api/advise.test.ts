import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  createAdviseHandler,
  resetRateLimiter,
  type ApiRequest,
  type ApiResponse,
} from './advise.js';

function createMockRes() {
  let statusCode = 200;
  let jsonBody: unknown = null;
  const headers: Record<string, string> = {};

  const res: ApiResponse = {
    status(code: number) {
      statusCode = code;
      return res;
    },
    setHeader(name: string, value: string) {
      headers[name.toLowerCase()] = value;
    },
    json(payload: unknown) {
      jsonBody = payload;
    },
  };

  return {
    res,
    getStatus: () => statusCode,
    getBody: () => jsonBody,
    getHeaders: () => headers,
  };
}

const jsonHeaders = { 'content-type': 'application/json' };

const validBody = {
  commodity: 'Wheat',
  language: 'en',
  input: {
    quantityQuintals: 20,
    transportRatePerKmPerQuintal: 3.5,
    handlingCostPerQuintal: 30,
    spoilagePercent: 2,
  },
  farmerNotes: 'Moisture is 13%',
  topMarkets: [
    {
      market: 'Indore Krishi Upaj Mandi',
      state: 'Madhya Pradesh',
      grade: 'Sharbati / FAQ',
      unit: 'Quintal (100 kg)',
      modalPricePerQuintal: 2680,
      distanceKm: 35,
      estimatedNetRealization: 48500,
      date: '2026-12-08',
      source: 'Agmarknet / e-NAM Verified Feed',
    },
  ],
};

function makeGeminiOk(summary: string) {
  return {
    ok: true,
    json: async () => ({
      candidates: [
        {
          content: {
            parts: [
              {
                text: JSON.stringify({
                  summary,
                  keyRisks: ['Moisture above 12% may attract cuts'],
                  actionChecklist: ['Verify weighbridge slip'],
                }),
              },
            ],
          },
        },
      ],
    }),
  };
}

describe('/api/advise handler', () => {
  beforeEach(() => {
    resetRateLimiter();
  });

  it('rejects non-POST methods with 405', async () => {
    const handler = createAdviseHandler({ getApiKey: () => 'test-key' });
    const req: ApiRequest = { method: 'GET', headers: {} };
    const mock = createMockRes();

    await handler(req, mock.res);
    expect(mock.getStatus()).toBe(405);
  });

  it('rejects non-JSON Content-Type with 415 and oversized payload with 413', async () => {
    const handler = createAdviseHandler({ getApiKey: () => 'test-key' });

    const nonJson = createMockRes();
    await handler(
      { method: 'POST', headers: { 'content-type': 'text/plain' }, body: validBody },
      nonJson.res,
    );
    expect(nonJson.getStatus()).toBe(415);

    const oversized = createMockRes();
    await handler(
      {
        method: 'POST',
        headers: jsonHeaders,
        body: { ...validBody, farmerNotes: 'x'.repeat(40_000) },
      },
      oversized.res,
    );
    expect(oversized.getStatus()).toBe(413);
  });

  it('returns 503 when GEMINI_API_KEY is missing', async () => {
    const handler = createAdviseHandler({ getApiKey: () => undefined });
    const req: ApiRequest = { method: 'POST', headers: jsonHeaders, body: validBody };
    const mock = createMockRes();

    await handler(req, mock.res);
    expect(mock.getStatus()).toBe(503);
  });

  it('returns 400 on invalid request payload', async () => {
    const handler = createAdviseHandler({ getApiKey: () => 'test-key' });
    const req: ApiRequest = { method: 'POST', headers: jsonHeaders, body: { commodity: '' } };
    const mock = createMockRes();

    await handler(req, mock.res);
    expect(mock.getStatus()).toBe(400);
  });

  it('returns 200 with source="gemini", model, and sanitized response on primary success', async () => {
    const mockFetch = vi
      .fn()
      .mockResolvedValue(
        makeGeminiOk('Indore offers lower transit risk <script>.'),
      ) as unknown as typeof fetch;

    const handler = createAdviseHandler({
      fetchFn: mockFetch,
      getApiKey: () => 'test-key',
      getModels: () => 'gemini-2.5-flash,gemini-2.5-flash-lite',
    });
    const req: ApiRequest = {
      method: 'POST',
      headers: { ...jsonHeaders, 'x-forwarded-for': '203.0.113.10' },
      body: validBody,
    };
    const mock = createMockRes();

    await handler(req, mock.res);
    expect(mock.getStatus()).toBe(200);
    const body = mock.getBody() as {
      source: string;
      model: string;
      summary: string;
      disclaimer: string;
    };
    expect(body.source).toBe('gemini');
    expect(body.model).toBe('gemini-2.5-flash');
    expect(body.summary).not.toContain('<script>');
    expect(body.disclaimer).toContain('never guaranteed');
    expect(mock.getHeaders()['x-content-type-options']).toBe('nosniff');
  });

  it('retries model 1 on 503 after 700ms and falls back to model 2 on second 503', async () => {
    const sleepFn = vi.fn().mockResolvedValue(undefined);
    const mockFetch = vi
      .fn()
      .mockResolvedValueOnce({ ok: false, status: 503 })
      .mockResolvedValueOnce({ ok: false, status: 503 })
      .mockResolvedValueOnce(
        makeGeminiOk('Fallback model 2 succeeded.'),
      ) as unknown as typeof fetch;

    const handler = createAdviseHandler({
      fetchFn: mockFetch,
      sleepFn,
      getApiKey: () => 'test-key',
      getModels: () => 'gemini-2.5-flash,gemini-2.5-flash-lite',
    });
    const mock = createMockRes();

    await handler({ method: 'POST', headers: jsonHeaders, body: validBody }, mock.res);
    expect(mock.getStatus()).toBe(200);
    expect(sleepFn).toHaveBeenCalledWith(700);
    expect(mockFetch).toHaveBeenCalledTimes(3);
    const body = mock.getBody() as { source: string; model: string; suggestion: string };
    expect(body.source).toBe('gemini');
    expect(body.model).toBe('gemini-2.5-flash-lite');
    expect(body.suggestion).toBe('Fallback model 2 succeeded.');
  });

  it('returns 200 rule-based fallback when all models fail (503, timeout, malformed JSON)', async () => {
    const sleepFn = vi.fn().mockResolvedValue(undefined);
    const mockFetch = vi
      .fn()
      .mockRejectedValueOnce(new DOMException('Aborted', 'AbortError'))
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          candidates: [{ content: { parts: [{ text: '{not-valid-json' }] } }],
        }),
      }) as unknown as typeof fetch;

    const handler = createAdviseHandler({
      fetchFn: mockFetch,
      sleepFn,
      getApiKey: () => 'test-key',
      getModels: () => 'gemini-2.5-flash,gemini-2.5-flash-lite',
    });
    const mock = createMockRes();

    await handler({ method: 'POST', headers: jsonHeaders, body: validBody }, mock.res);
    expect(mock.getStatus()).toBe(200);
    const body = mock.getBody() as {
      source: string;
      model: string;
      verifiedFacts: string[];
      suggestion: string;
    };
    expect(body.source).toBe('fallback');
    expect(body.model).toBe('rule-based');
    expect(body.verifiedFacts.length).toBeGreaterThan(0);
    expect(body.suggestion).toContain('Indore Krishi Upaj Mandi');
    expect(body.suggestion).toContain('not guaranteed');
  });

  it('enforces per-IP rate limiting with 429', async () => {
    const mockFetch = vi
      .fn()
      .mockResolvedValue(makeGeminiOk('Summary text.')) as unknown as typeof fetch;

    const handler = createAdviseHandler({
      fetchFn: mockFetch,
      getApiKey: () => 'test-key',
      nowFn: () => 1_000_000,
    });

    for (let i = 0; i < 10; i++) {
      const mock = createMockRes();
      await handler(
        {
          method: 'POST',
          headers: { ...jsonHeaders, 'x-forwarded-for': '198.51.100.7' },
          body: validBody,
        },
        mock.res,
      );
      expect(mock.getStatus()).toBe(200);
    }

    const blocked = createMockRes();
    await handler(
      {
        method: 'POST',
        headers: { ...jsonHeaders, 'x-forwarded-for': '198.51.100.7' },
        body: validBody,
      },
      blocked.res,
    );
    expect(blocked.getStatus()).toBe(429);
    expect(blocked.getHeaders()['retry-after']).toBeDefined();
  });
});
