/**
 * Hook managing demo selling requests, FPO pool joins, and buyer match activity in sessionStorage.
 */
import { useCallback, useState } from 'react';
import { UI_CONFIG } from '../config/constants.js';
import { INITIAL_DEMO_ORDERS } from '../data/community.js';
import {
  advanceSellingRequest,
  createSellingRequest,
  parseStoredSellingRequests,
} from '../lib/sellingRequests.js';
import type { SellingRequest, SupportedCrop } from '../types/index.js';

const STORAGE_KEY = 'mandisetu:selling-requests:v1';

function loadInitialRequests(): SellingRequest[] {
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    const parsed = parseStoredSellingRequests(raw);
    return parsed.length > 0 ? parsed : [...INITIAL_DEMO_ORDERS];
  } catch {
    return [...INITIAL_DEMO_ORDERS];
  }
}

function persistRequests(items: readonly SellingRequest[]): void {
  try {
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage quota errors
  }
}

/**
 * Manages selling requests, pool joins, buyer matches, and status transitions in sessionStorage.
 */
export function useSellingRequests() {
  const [requests, setRequests] = useState<SellingRequest[]>(loadInitialRequests);

  const addRequest = useCallback(
    (options: {
      crop: SupportedCrop;
      quantity: number;
      targetMandi: string;
      channel: 'solo' | 'pool';
      estimatedNet: number;
      provenance: SellingRequest['provenance'];
      buyerName?: string;
    }) => {
      const created = createSellingRequest(options);
      setRequests((prev) => {
        const next = [created, ...prev].slice(0, UI_CONFIG.maxSellingRequests);
        persistRequests(next);
        return next;
      });
      return created;
    },
    [],
  );

  const advanceRequest = useCallback((id: string) => {
    setRequests((prev) => {
      const next = prev.map((req) => (req.id === id ? advanceSellingRequest(req) : req));
      persistRequests(next);
      return next;
    });
  }, []);

  return { requests, addRequest, advanceRequest };
}
