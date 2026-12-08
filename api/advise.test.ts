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

  it('returns 503 when GEMINI_API_KEY is missing', async () => {
    const handler = createAdviseHandler({ getApiKey: () => undefined });
    const req: ApiRequest = { method: 'POST', headers: {}, body: validBody };
    const mock = createMockRes();

    await handler(req, mock.res);
    expect(mock.getStatus()).toBe(503);
  });

  it('returns 400 on invalid request payload', async () => {
    const handler = createAdviseHandler({ getApiKey: () => 'test-key' });
    const req: ApiRequest = { method: 'POST', headers: {}, body: { commodity: '' } };
    const mock = createMockRes();

    await handler(req, mock.res);
    expect(mock.getStatus()).toBe(400);
  });

  it('returns 200 with sanitized Gemini response and disclaimer', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        candidates: [
          {
            content: {
              parts: [
                {
                  text: JSON.stringify({
                    summary: 'Indore offers lower transit risk <script>.',
                    keyRisks: ['Moisture above 12% may attract cuts'],
                    actionChecklist: ['Verify weighbridge slip'],
                  }),
                },
              ],
            },
          },
        ],
      }),
    }) as unknown as typeof fetch;

    const handler = createAdviseHandler({
      fetchFn: mockFetch,
      getApiKey: () => 'test-key',
    });
    const req: ApiRequest = {
      method: 'POST',
      headers: { 'x-forwarded-for': '203.0.113.10' },
      body: validBody,
    };
    const mock = createMockRes();

    await handler(req, mock.res);
    expect(mock.getStatus()).toBe(200);
    const body = mock.getBody() as { summary: string; disclaimer: string };
    expect(body.summary).not.toContain('<script>');
    expect(body.disclaimer).toContain('never guaranteed');
    expect(mock.getHeaders()['x-content-type-options']).toBe('nosniff');
  });

  it('enforces per-IP rate limiting with 429', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        candidates: [
          {
            content: {
              parts: [
                {
                  text: JSON.stringify({
                    summary: 'Summary text.',
                    keyRisks: ['Risk 1'],
                    actionChecklist: ['Step 1'],
                  }),
                },
              ],
            },
          },
        ],
      }),
    }) as unknown as typeof fetch;

    const handler = createAdviseHandler({
      fetchFn: mockFetch,
      getApiKey: () => 'test-key',
      nowFn: () => 1_000_000,
    });

    for (let i = 0; i < 10; i++) {
      const mock = createMockRes();
      await handler(
        { method: 'POST', headers: { 'x-forwarded-for': '198.51.100.7' }, body: validBody },
        mock.res,
      );
      expect(mock.getStatus()).toBe(200);
    }

    const blocked = createMockRes();
    await handler(
      { method: 'POST', headers: { 'x-forwarded-for': '198.51.100.7' }, body: validBody },
      blocked.res,
    );
    expect(blocked.getStatus()).toBe(429);
    expect(blocked.getHeaders()['retry-after']).toBeDefined();
  });

  it('returns 502 when Gemini upstream fails', async () => {
    const mockFetch = vi
      .fn()
      .mockResolvedValue({ ok: false, status: 500 }) as unknown as typeof fetch;
    const handler = createAdviseHandler({
      fetchFn: mockFetch,
      getApiKey: () => 'test-key',
    });
    const mock = createMockRes();

    await handler({ method: 'POST', headers: {}, body: validBody }, mock.res);
    expect(mock.getStatus()).toBe(502);
  });
});
