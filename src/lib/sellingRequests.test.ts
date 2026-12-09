import { describe, expect, it } from 'vitest';
import {
  advanceSellingRequest,
  createSellingRequest,
  getNextSellingStatus,
  parseStoredSellingRequests,
} from './sellingRequests.js';

describe('sellingRequests state machine & persistence validation', () => {
  it('transitions through Requested -> Buyer matched -> Confirmed -> Dispatched -> Paid', () => {
    let req = createSellingRequest({
      crop: 'Onion',
      quantity: 10,
      targetMandi: 'Lasalgaon Mandi',
      channel: 'solo',
      estimatedNet: 23000,
      provenance: {
        commodity: 'Onion',
        grade: 'Grade A',
        unit: 'Quintal (100 kg)',
        date: '2026-12-08',
        source: 'Sample data - replace with Agmarknet',
      },
      nowIso: '2026-12-09T10:00:00Z',
    });

    expect(req.status).toBe('requested');
    expect(req.provenance.source).toBe('Sample data - replace with Agmarknet');
    expect(req.activityLog).toHaveLength(1);

    req = advanceSellingRequest(req, '2026-12-09T10:05:00Z');
    expect(req.status).toBe('buyer_matched');
    req = advanceSellingRequest(req, '2026-12-09T10:10:00Z');
    expect(req.status).toBe('confirmed');
    req = advanceSellingRequest(req, '2026-12-09T10:15:00Z');
    expect(req.status).toBe('dispatched');
    req = advanceSellingRequest(req, '2026-12-09T10:20:00Z');
    expect(req.status).toBe('paid');
    expect(getNextSellingStatus(req.status)).toBeNull();
    expect(req.activityLog).toHaveLength(5);
  });

  it('validates sessionStorage JSON and drops corrupt or disallowed entries', () => {
    const validReq = createSellingRequest({
      crop: 'Maize',
      quantity: 15,
      targetMandi: 'Pune Mandi',
      channel: 'pool',
      estimatedNet: 32000,
      provenance: {
        commodity: 'Maize',
        grade: 'Yellow / FAQ',
        unit: 'Quintal (100 kg)',
        date: '2026-12-08',
        source: 'Sample data - replace with Agmarknet',
      },
    });

    const corruptEntry = {
      id: 'BAD-1',
      crop: 'Sugarcane', // disallowed
      quantity: -5,
      status: 'requested',
    };

    const parsed = parseStoredSellingRequests(JSON.stringify([validReq, corruptEntry]));
    expect(parsed).toHaveLength(1);
    expect(parsed[0]?.crop).toBe('Maize');
    expect(parseStoredSellingRequests('not-json{')).toEqual([]);
  });
});
