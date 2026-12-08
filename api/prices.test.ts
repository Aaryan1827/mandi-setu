import { beforeEach, describe, expect, it, vi } from 'vitest';
import { resetRateLimiter, type ApiRequest, type ApiResponse } from './_rateLimit.js';
import {
  createPricesHandler,
  normalizeAgmarknetRecords,
  resetPricesCache,
  toIsoDate,
} from './prices.js';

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

describe('date conversion & normalization', () => {
  it('converts dd/mm/yyyy to ISO YYYY-MM-DD and rejects invalid dates', () => {
    expect(toIsoDate('08/12/2026')).toBe('2026-12-08');
    expect(toIsoDate('2026-12-08')).toBe('2026-12-08');
    expect(toIsoDate('31/02/2026')).toBeNull();
    expect(toIsoDate('invalid')).toBeNull();
  });

  it('normalizes valid Agmarknet rows and drops malformed or disallowed rows', () => {
    const rows = normalizeAgmarknetRecords([
      {
        market: 'Lasalgaon',
        commodity: 'Onion',
        variety: 'Red',
        modal_price: '2600',
        min_price: '2300',
        max_price: '2850',
        arrival_date: '08/12/2026',
      },
      {
        market: 'Pune',
        commodity: 'Wheat', // not in allowlist
        variety: 'FAQ',
        modal_price: '2500',
        min_price: '2400',
        max_price: '2600',
        arrival_date: '08/12/2026',
      },
      {
        market: 'Nashik',
        commodity: 'Tomato',
        variety: 'Grade A',
        modal_price: '-10', // invalid negative price
        min_price: '100',
        max_price: '200',
        arrival_date: '08/12/2026',
      },
      {
        market: 'Satara',
        commodity: 'Soybean',
        variety: 'Yellow',
        modal_price: '4700',
        min_price: '4500',
        max_price: '4900',
        arrival_date: 'bad-date',
      },
    ]);

    expect(rows).toHaveLength(1);
    expect(rows[0]).toEqual({
      market: 'Lasalgaon',
      commodity: 'Onion',
      grade: 'Red',
      unit: '₹/quintal',
      modalPrice: 2600,
      minPrice: 2300,
      maxPrice: 2850,
      date: '2026-12-08',
      source: 'data.gov.in Agmarknet',
    });
  });

  it('normalizes Maize and Cotton rows accurately', () => {
    const rows = normalizeAgmarknetRecords([
      {
        market: 'Pune',
        commodity: 'Maize',
        variety: 'Yellow',
        modal_price: '2340',
        min_price: '2180',
        max_price: '2480',
        arrival_date: '08/12/2026',
      },
      {
        market: 'Kolhapur',
        commodity: 'Cotton',
        variety: 'Long Staple',
        modal_price: '7510',
        min_price: '7240',
        max_price: '7780',
        arrival_date: '08/12/2026',
      },
    ]);

    expect(rows).toHaveLength(2);
    expect(rows[0]?.commodity).toBe('Maize');
    expect(rows[1]?.commodity).toBe('Cotton');
    expect(rows[1]?.modalPrice).toBe(7510);
  });
});

describe('/api/prices handler', () => {
  beforeEach(() => {
    resetRateLimiter();
    resetPricesCache();
  });

  it('returns 200 with normalized rows and Cache-Control on success, and caches for 30 min', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        records: [
          {
            market: 'Lasalgaon',
            commodity: 'Onion',
            variety: 'Grade A',
            modal_price: '2620',
            min_price: '2350',
            max_price: '2890',
            arrival_date: '08/12/2026',
          },
        ],
      }),
    }) as unknown as typeof fetch;

    let now = 1_000_000;
    const handler = createPricesHandler({
      fetchFn: mockFetch,
      nowFn: () => now,
      getApiKey: () => 'secret-key',
      getResourceId: () => '9ef84268-d588-465a-a308-a864a43d0070',
    });

    const req: ApiRequest = {
      method: 'GET',
      query: { commodity: 'Onion' },
      headers: { 'x-forwarded-for': '203.0.113.20' },
    };

    const first = createMockRes();
    await handler(req, first.res);
    expect(first.getStatus()).toBe(200);
    expect(first.getHeaders()['cache-control']).toContain('s-maxage=1800');
    const firstBody = first.getBody() as { rows: unknown[]; updatedDate: string; cached: boolean };
    expect(firstBody.rows).toHaveLength(1);
    expect(firstBody.updatedDate).toBe('2026-12-08');
    expect(firstBody.cached).toBe(false);

    now += 60_000;
    const second = createMockRes();
    await handler(req, second.res);
    expect(second.getStatus()).toBe(200);
    expect((second.getBody() as { cached: boolean }).cached).toBe(true);
    expect(mockFetch).toHaveBeenCalledTimes(1);
  });

  it('rejects disallowed commodity with 400 without calling upstream', async () => {
    const mockFetch = vi.fn() as unknown as typeof fetch;
    const handler = createPricesHandler({
      fetchFn: mockFetch,
      getApiKey: () => 'secret-key',
      getResourceId: () => 'res-123',
    });
    const mock = createMockRes();

    await handler(
      { method: 'GET', query: { commodity: 'https://evil.test' }, headers: {} },
      mock.res,
    );
    expect(mock.getStatus()).toBe(400);
    expect(mockFetch).not.toHaveBeenCalled();
  });

  it('returns 502 on upstream error and timeout (AbortError)', async () => {
    const errFetch = vi
      .fn()
      .mockResolvedValue({ ok: false, status: 500 }) as unknown as typeof fetch;
    const handlerErr = createPricesHandler({
      fetchFn: errFetch,
      getApiKey: () => 'secret-key',
      getResourceId: () => 'res-123',
    });
    const res1 = createMockRes();
    await handlerErr({ method: 'GET', headers: {} }, res1.res);
    expect(res1.getStatus()).toBe(502);

    const abortFetch = vi
      .fn()
      .mockRejectedValue(new DOMException('Aborted', 'AbortError')) as unknown as typeof fetch;
    const handlerAbort = createPricesHandler({
      fetchFn: abortFetch,
      getApiKey: () => 'secret-key',
      getResourceId: () => 'res-123',
    });
    const res2 = createMockRes();
    await handlerAbort({ method: 'GET', headers: {} }, res2.res);
    expect(res2.getStatus()).toBe(502);
  });

  it('enforces per-IP rate limiting with 429', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ records: [] }),
    }) as unknown as typeof fetch;

    const handler = createPricesHandler({
      fetchFn: mockFetch,
      nowFn: () => 2_000_000,
      getApiKey: () => 'secret-key',
      getResourceId: () => 'res-123',
    });

    for (let i = 0; i < 10; i++) {
      const mock = createMockRes();
      await handler({ method: 'GET', headers: { 'x-forwarded-for': '198.51.100.88' } }, mock.res);
      expect(mock.getStatus()).toBe(200);
    }

    const blocked = createMockRes();
    await handler({ method: 'GET', headers: { 'x-forwarded-for': '198.51.100.88' } }, blocked.res);
    expect(blocked.getStatus()).toBe(429);
  });
});
